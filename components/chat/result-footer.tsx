import type { RunStats } from "@/lib/agent-events"
import { cn } from "@/lib/utils"

function formatDuration(ms: number): string {
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  const minutes = Math.floor(seconds / 60)
  return `${minutes}m ${Math.round(seconds % 60)}s`
}

export function ResultFooter({ stats }: { stats: RunStats }) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 text-xs",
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
  )
}
