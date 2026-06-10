"use client"

import {
  ChevronRight,
  FilePen,
  FileText,
  Globe,
  Search,
  Terminal,
  Wrench,
  type LucideIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import type { MessagePart } from "@/lib/agent-events"
import { cn } from "@/lib/utils"

type ToolPart = Extract<MessagePart, { kind: "tool" }>

const TOOL_ICONS: Record<string, LucideIcon> = {
  Bash: Terminal,
  Read: FileText,
  Write: FilePen,
  Edit: FilePen,
  Glob: Search,
  Grep: Search,
  WebSearch: Globe,
  WebFetch: Globe,
}

function summarizeToolInput(name: string, input: unknown): string {
  if (typeof input !== "object" || input === null) return ""
  const record = input as Record<string, unknown>
  const pick = (key: string) =>
    typeof record[key] === "string" ? (record[key] as string) : ""
  switch (name) {
    case "Bash":
      return pick("command")
    case "Read":
    case "Write":
    case "Edit":
      return pick("file_path")
    case "Glob":
    case "Grep":
      return pick("pattern")
    case "WebSearch":
      return pick("query")
    case "WebFetch":
      return pick("url")
    default: {
      const first = Object.values(record).find((v) => typeof v === "string")
      return typeof first === "string" ? first : ""
    }
  }
}

export function ToolStep({ part }: { part: ToolPart }) {
  const Icon = TOOL_ICONS[part.name] ?? Wrench
  const summary = summarizeToolInput(part.name, part.input)

  return (
    <Collapsible className="group rounded-xl border bg-card/60">
      <CollapsibleTrigger className="flex w-full items-center gap-2.5 px-3 py-2 text-left">
        <span
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            part.status === "running" && "animate-pulse bg-primary",
            part.status === "done" && "bg-primary/50",
            part.status === "error" && "bg-destructive"
          )}
        />
        <Badge
          variant="secondary"
          className="gap-1 font-mono text-[11px] font-medium"
        >
          <Icon className="size-3" />
          {part.name}
        </Badge>
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
          {summary}
        </span>
        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="space-y-2 border-t px-3 py-2.5">
          <pre className="overflow-x-auto rounded-lg bg-muted/60 p-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">
            {JSON.stringify(part.input, null, 2)}
          </pre>
          {part.output && (
            <pre
              className={cn(
                "overflow-x-auto rounded-lg bg-muted/60 p-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap",
                part.status === "error"
                  ? "text-destructive"
                  : "text-foreground/80"
              )}
            >
              {part.output}
            </pre>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
