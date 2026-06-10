import { query } from "@anthropic-ai/claude-agent-sdk"
import { z } from "zod"

import type { Evaluation } from "@/lib/agent-events"

const verdictSchema = z.object({
  verdict: z.enum(["pass", "fail"]),
  reason: z.string().min(1).max(500),
})

export type RunRecord = {
  instruction: string
  responseText: string
  toolCalls: { name: string; isError: boolean }[]
  changedFiles: string[]
}

const RESPONSE_LIMIT = 6000

function buildJudgePrompt(record: RunRecord): string {
  const tools =
    record.toolCalls.length > 0
      ? record.toolCalls
          .map((call) => `- ${call.name}${call.isError ? " (FAILED)" : ""}`)
          .join("\n")
      : "(none)"
  const files =
    record.changedFiles.length > 0
      ? record.changedFiles.map((file) => `- ${file}`).join("\n")
      : "(none)"

  return `Judge whether an AI agent fully fulfilled the user's instruction.

<instruction>
${record.instruction}
</instruction>

<agent_response>
${record.responseText.slice(0, RESPONSE_LIMIT)}
</agent_response>

<tool_calls>
${tools}
</tool_calls>

<files_created_or_modified>
${files}
</files_created_or_modified>

Rules:
- Verdict is "pass" only if the instruction was fully fulfilled. Partial completion is "fail".
- Weigh the evidence (failed tool calls, files actually changed) over the agent's own claims of success.

Reply with ONLY a JSON object, no other text:
{"verdict": "pass" or "fail", "reason": "<one short sentence>"}`
}

/**
 * Grade a finished agent run with a single-turn, tool-less Haiku call.
 * Goes through the Agent SDK so it shares the agent's auth path.
 * Returns null if the judge fails for any reason — callers should treat
 * that as "no verdict", never as a run failure.
 */
export async function evaluateRun(
  record: RunRecord,
  abortController?: AbortController
): Promise<Evaluation | null> {
  try {
    const judge = query({
      prompt: buildJudgePrompt(record),
      options: {
        model: "claude-haiku-4-5",
        tools: [],
        maxTurns: 1,
        systemPrompt:
          "You are a strict, impartial evaluator of AI agent runs. You reply with a single JSON object and nothing else.",
        abortController,
      },
    })

    let resultText = ""
    for await (const message of judge) {
      if (message.type === "result" && message.subtype === "success") {
        resultText = message.result
      }
    }

    const match = resultText.match(/\{[\s\S]*\}/)
    if (!match) return null
    return verdictSchema.parse(JSON.parse(match[0]))
  } catch {
    return null
  }
}
