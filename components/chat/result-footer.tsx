import { CircleCheck, CircleX } from "lucide-react"

import type { Evaluation, RunStats } from "@/lib/agent-events"
import { cn } from "@/lib/utils"

function formatDuration(ms: number): string {
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  const minutes = Math.floor(seconds / 60)
  return `${minutes}m ${Math.round(seconds % 60)}s`
}

function EvaluationBadge({ evaluation }: { evaluation: Evaluation }) {
  const passed = evaluation.verdict === "pass"
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium",
        passed ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
      )}
      title={evaluation.reason}
    >
      {passed ? (
        <CircleCheck className="size-3.5" />
      ) : (
        <CircleX className="size-3.5" />
      )}
      {passed ? "Fulfilled" : "Not fulfilled"}
      <span className="font-normal text-muted-foreground/70">
        — {evaluation.reason}
      </span>
    </span>
  )
}

export function ResultFooter({
  stats,
  evaluation,
  isEvaluating,
}: {
  stats: RunStats
  evaluation?: Evaluation
  isEvaluating: boolean
}) {
  return (
    <div className="space-y-1 text-xs">
      <div
        className={cn(
          "flex items-center gap-1.5",
          stats.isError ? "text-destructive" : "text-muted-foreground/70"
        )}
      >
        <span>{formatDuration(stats.durationMs)}</span>
        <span aria-hidden="true">·</span>
        <span>${stats.costUsd.toFixed(4)}</span>
        <span aria-hidden="true">·</span>
        <span>
          {stats.numTurns} {stats.numTurns === 1 ? "turn" : "turns"}
        </span>
        {stats.errors && stats.errors.length > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span>{stats.errors.join("; ")}</span>
          </>
        )}
      </div>
      {evaluation ? (
        <EvaluationBadge evaluation={evaluation} />
      ) : isEvaluating ? (
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <span className="size-1.5 animate-pulse rounded-full bg-primary" />
          Evaluating…
        </span>
      ) : null}
    </div>
  )
}
