import { mkdir, readdir, stat } from "node:fs/promises"
import path from "node:path"

import { query } from "@anthropic-ai/claude-agent-sdk"
import type { McpServerConfig } from "@anthropic-ai/claude-agent-sdk"

import type { AgentStreamEvent, FileInfo } from "@/lib/agent-events"
import { evaluateRun } from "@/lib/evaluate"
import { mcpServersSchema, type McpServerInput } from "@/lib/mcp"

// The Agent SDK spawns the bundled Claude Code CLI as a subprocess
export const runtime = "nodejs"
export const maxDuration = 300

const ALLOWED_TOOLS = [
  "Read",
  "Write",
  "Edit",
  "Bash",
  "Glob",
  "Grep",
  "WebSearch",
  "WebFetch",
]

const OUTPUT_PREVIEW_LIMIT = 500
const MAX_REPORTED_FILES = 50

type WorkspaceSnapshot = Map<string, number>

async function snapshotWorkspace(dir: string): Promise<WorkspaceSnapshot> {
  const snapshot: WorkspaceSnapshot = new Map()
  const entries = await readdir(dir, { recursive: true, withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isFile()) continue
    const fullPath = path.join(entry.parentPath, entry.name)
    const relativePath = path.relative(dir, fullPath)
    // Skip dotfiles and anything inside hidden directories (e.g. .git)
    if (relativePath.split(path.sep).some((part) => part.startsWith("."))) {
      continue
    }
    const stats = await stat(fullPath)
    snapshot.set(relativePath, stats.mtimeMs)
  }
  return snapshot
}

async function diffWorkspace(
  dir: string,
  before: WorkspaceSnapshot
): Promise<FileInfo[]> {
  const after = await snapshotWorkspace(dir)
  const changed: FileInfo[] = []
  for (const [relativePath, mtimeMs] of after) {
    if (before.get(relativePath) === mtimeMs) continue
    const stats = await stat(path.join(dir, relativePath))
    changed.push({
      path: relativePath.split(path.sep).join("/"),
      size: stats.size,
    })
    if (changed.length >= MAX_REPORTED_FILES) break
  }
  return changed.sort((a, b) => a.path.localeCompare(b.path))
}

function toMcpServerConfig(input: McpServerInput): McpServerConfig {
  if (input.transport === "stdio") {
    return { type: "stdio", command: input.command, args: input.args }
  }
  return { type: input.transport, url: input.url }
}

function toOutputPreview(content: unknown): string | undefined {
  if (typeof content === "string") return content.slice(0, OUTPUT_PREVIEW_LIMIT)
  if (Array.isArray(content)) {
    const text = content
      .filter(
        (block): block is { type: "text"; text: string } =>
          typeof block === "object" &&
          block !== null &&
          "type" in block &&
          block.type === "text"
      )
      .map((block) => block.text)
      .join("\n")
    return text ? text.slice(0, OUTPUT_PREVIEW_LIMIT) : undefined
  }
  return undefined
}

export async function POST(request: Request) {
  let prompt: unknown
  let mcpServersRaw: unknown
  try {
    ;({ prompt, mcpServers: mcpServersRaw } = await request.json())
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (typeof prompt !== "string" || prompt.trim() === "") {
    return Response.json(
      { error: "prompt must be a non-empty string" },
      { status: 400 }
    )
  }
  const instruction = prompt

  const parsedServers = mcpServersSchema.safeParse(mcpServersRaw ?? [])
  if (!parsedServers.success) {
    return Response.json(
      { error: "mcpServers is not a valid MCP server list" },
      { status: 400 }
    )
  }
  const mcpServers = Object.fromEntries(
    parsedServers.data.map((server) => [server.name, toMcpServerConfig(server)])
  )

  const workspaceDir = path.join(process.cwd(), "workspace")
  await mkdir(workspaceDir, { recursive: true })
  const workspaceBefore = await snapshotWorkspace(workspaceDir)

  const abortController = new AbortController()
  request.signal.addEventListener("abort", () => abortController.abort())

  const agentQuery = query({
    prompt,
    options: {
      cwd: workspaceDir,
      model: "claude-opus-4-8",
      mcpServers,
      // Allow every tool from each connected MCP server (mcp__<server> prefix)
      allowedTools: [
        ...ALLOWED_TOOLS,
        ...Object.keys(mcpServers).map((name) => `mcp__${name}`),
      ],
      permissionMode: "bypassPermissions",
      allowDangerouslySkipPermissions: true,
      includePartialMessages: true,
      maxTurns: 50,
      systemPrompt: { type: "preset", preset: "claude_code" },
      abortController,
    },
  })

  // Evidence collected during the run for the post-run evaluation
  let responseText = ""
  const toolCalls: { id: string; name: string; isError: boolean }[] = []
  let runSucceeded = false

  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AgentStreamEvent) =>
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"))

      try {
        for await (const message of agentQuery) {
          // Skip subagent traffic — only render the top-level conversation
          if ("parent_tool_use_id" in message && message.parent_tool_use_id) {
            continue
          }

          switch (message.type) {
            case "stream_event": {
              const { event } = message
              if (
                event.type === "content_block_delta" &&
                event.delta.type === "text_delta"
              ) {
                responseText += event.delta.text
                send({ type: "text-delta", text: event.delta.text })
              }
              break
            }
            case "assistant": {
              if (message.error) {
                send({
                  type: "error",
                  message:
                    message.error === "authentication_failed"
                      ? "Authentication failed — set ANTHROPIC_API_KEY in .env.local"
                      : `Agent error: ${message.error}`,
                })
                break
              }
              for (const block of message.message.content) {
                if (block.type === "tool_use") {
                  toolCalls.push({
                    id: block.id,
                    name: block.name,
                    isError: false,
                  })
                  send({
                    type: "tool-start",
                    id: block.id,
                    name: block.name,
                    input: block.input,
                  })
                }
              }
              break
            }
            case "user": {
              const content = message.message.content
              if (!Array.isArray(content)) break
              for (const block of content) {
                if (typeof block === "object" && block.type === "tool_result") {
                  if (block.is_error === true) {
                    const call = toolCalls.find(
                      (c) => c.id === block.tool_use_id
                    )
                    if (call) call.isError = true
                  }
                  send({
                    type: "tool-end",
                    id: block.tool_use_id,
                    isError: block.is_error === true,
                    output: toOutputPreview(block.content),
                  })
                }
              }
              break
            }
            case "result": {
              runSucceeded = message.subtype === "success" && !message.is_error
              send({
                type: "done",
                durationMs: message.duration_ms,
                costUsd: message.total_cost_usd,
                numTurns: message.num_turns,
                isError: message.is_error,
                errors:
                  message.subtype === "success" ? undefined : message.errors,
              })
              break
            }
          }
        }

        // Report files the run created or modified so the UI can offer downloads
        const changedFiles = await diffWorkspace(workspaceDir, workspaceBefore)
        if (changedFiles.length > 0) {
          send({ type: "files", files: changedFiles })
        }

        // Grade the run: errored runs fail outright, successful runs get the
        // LLM judge. A null verdict (judge unavailable) sends nothing.
        if (!abortController.signal.aborted) {
          if (runSucceeded) {
            const evaluation = await evaluateRun(
              {
                instruction,
                responseText,
                toolCalls: toolCalls.map(({ name, isError }) => ({
                  name,
                  isError,
                })),
                changedFiles: changedFiles.map((file) => file.path),
              },
              abortController
            )
            if (evaluation) send({ type: "evaluation", ...evaluation })
          } else {
            send({
              type: "evaluation",
              verdict: "fail",
              reason: "The run ended with an error.",
            })
          }
        }
      } catch (err) {
        if (!abortController.signal.aborted) {
          send({
            type: "error",
            message: err instanceof Error ? err.message : String(err),
          })
        }
      } finally {
        try {
          controller.close()
        } catch {
          // already closed
        }
      }
    },
    cancel() {
      abortController.abort()
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  })
}
