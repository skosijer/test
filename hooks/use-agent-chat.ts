"use client"

import { useCallback, useRef, useState } from "react"

import type {
  AgentStreamEvent,
  ChatMessage,
  MessagePart,
} from "@/lib/agent-events"
import type { McpServerInput } from "@/lib/mcp"

export type ChatStatus = "idle" | "streaming"

function updateLastAssistant(
  messages: ChatMessage[],
  update: (message: ChatMessage) => ChatMessage
): ChatMessage[] {
  const last = messages[messages.length - 1]
  if (!last || last.role !== "assistant") return messages
  return [...messages.slice(0, -1), update(last)]
}

function applyEvent(
  message: ChatMessage,
  event: AgentStreamEvent
): ChatMessage {
  switch (event.type) {
    case "text-delta": {
      const parts = [...message.parts]
      const tail = parts[parts.length - 1]
      if (tail && tail.kind === "text") {
        parts[parts.length - 1] = { ...tail, text: tail.text + event.text }
      } else {
        parts.push({ kind: "text", text: event.text })
      }
      return { ...message, parts }
    }
    case "tool-start":
      return {
        ...message,
        parts: [
          ...message.parts,
          {
            kind: "tool",
            id: event.id,
            name: event.name,
            input: event.input,
            status: "running",
          },
        ],
      }
    case "tool-end":
      return {
        ...message,
        parts: message.parts.map((part) =>
          part.kind === "tool" && part.id === event.id
            ? {
                ...part,
                status: event.isError ? "error" : "done",
                output: event.output,
              }
            : part
        ),
      }
    case "files":
      return { ...message, files: event.files }
    case "done":
      return {
        ...message,
        stats: {
          durationMs: event.durationMs,
          costUsd: event.costUsd,
          numTurns: event.numTurns,
          isError: event.isError,
          errors: event.errors,
        },
      }
    case "evaluation":
      return {
        ...message,
        evaluation: { verdict: event.verdict, reason: event.reason },
      }
    case "error":
      return { ...message, error: event.message }
  }
}

function interruptRunningTools(message: ChatMessage): ChatMessage {
  const hasRunning = message.parts.some(
    (part) => part.kind === "tool" && part.status === "running"
  )
  if (!hasRunning) return message
  const parts: MessagePart[] = message.parts.map((part) =>
    part.kind === "tool" && part.status === "running"
      ? { ...part, status: "error", output: "Interrupted" }
      : part
  )
  return { ...message, parts }
}

export function useAgentChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [status, setStatus] = useState<ChatStatus>("idle")
  const abortRef = useRef<AbortController | null>(null)

  const send = useCallback(
    async (prompt: string, mcpServers: McpServerInput[] = []) => {
      const trimmed = prompt.trim()
      if (!trimmed || abortRef.current) return

      const controller = new AbortController()
      abortRef.current = controller
      setStatus("streaming")
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "user",
          parts: [{ kind: "text", text: trimmed }],
        },
        { id: crypto.randomUUID(), role: "assistant", parts: [] },
      ])

      const dispatch = (event: AgentStreamEvent) =>
        setMessages((prev) =>
          updateLastAssistant(prev, (message) => applyEvent(message, event))
        )

      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: trimmed, mcpServers }),
          signal: controller.signal,
        })
        if (!res.ok || !res.body) {
          const detail = await res.json().catch(() => null)
          throw new Error(detail?.error ?? `Request failed (${res.status})`)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ""
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split("\n")
          buffer = lines.pop() ?? ""
          for (const line of lines) {
            if (line.trim()) dispatch(JSON.parse(line) as AgentStreamEvent)
          }
        }
        if (buffer.trim()) dispatch(JSON.parse(buffer) as AgentStreamEvent)
      } catch (err) {
        if (controller.signal.aborted) {
          setMessages((prev) =>
            updateLastAssistant(prev, interruptRunningTools)
          )
        } else {
          dispatch({
            type: "error",
            message:
              err instanceof Error ? err.message : "Something went wrong",
          })
        }
      } finally {
        abortRef.current = null
        setStatus("idle")
      }
    },
    []
  )

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  return { messages, status, send, stop }
}
