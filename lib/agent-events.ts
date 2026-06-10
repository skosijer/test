// Wire protocol streamed as NDJSON from /api/agent, plus the client-side
// chat model built from those events.

export type FileInfo = {
  path: string
  size: number
}

export type Evaluation = {
  verdict: "pass" | "fail"
  reason: string
}

export type AgentStreamEvent =
  | { type: "text-delta"; text: string }
  | { type: "tool-start"; id: string; name: string; input: unknown }
  | { type: "tool-end"; id: string; isError: boolean; output?: string }
  | { type: "files"; files: FileInfo[] }
  | {
      type: "done"
      durationMs: number
      costUsd: number
      numTurns: number
      isError: boolean
      errors?: string[]
    }
  | { type: "evaluation"; verdict: Evaluation["verdict"]; reason: string }
  | { type: "error"; message: string }

export type RunStats = {
  durationMs: number
  costUsd: number
  numTurns: number
  isError: boolean
  errors?: string[]
}

export type ToolStatus = "running" | "done" | "error"

export type MessagePart =
  | { kind: "text"; text: string }
  | {
      kind: "tool"
      id: string
      name: string
      input: unknown
      status: ToolStatus
      output?: string
    }

export type ChatMessage = {
  id: string
  role: "user" | "assistant"
  parts: MessagePart[]
  files?: FileInfo[]
  stats?: RunStats
  evaluation?: Evaluation
  error?: string
}
