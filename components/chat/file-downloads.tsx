import { FileDown } from "lucide-react"

import type { FileInfo } from "@/lib/agent-events"

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function FileDownloads({ files }: { files: FileInfo[] }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">
        Files from this run
      </p>
      <div className="flex flex-wrap gap-2">
        {files.map((file) => (
          <a
            key={file.path}
            href={`/api/files/${file.path.split("/").map(encodeURIComponent).join("/")}`}
            download
            className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-sm transition-colors hover:border-primary/40 hover:bg-accent"
          >
            <FileDown className="size-4 text-primary" />
            <span className="font-mono text-[13px]">{file.path}</span>
            <span className="text-xs text-muted-foreground">
              {formatBytes(file.size)}
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}
