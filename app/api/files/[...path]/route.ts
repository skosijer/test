import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import path from "node:path"
import { Readable } from "node:stream"

export const runtime = "nodejs"

const MIME_TYPES: Record<string, string> = {
  ".csv": "text/csv",
  ".json": "application/json",
  ".md": "text/markdown",
  ".txt": "text/plain",
  ".html": "text/html",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params
  const workspaceDir = path.join(process.cwd(), "workspace")
  const target = path.resolve(workspaceDir, segments.join("/"))

  // Reject anything that escapes the workspace directory
  if (!target.startsWith(workspaceDir + path.sep)) {
    return Response.json({ error: "Not found" }, { status: 404 })
  }

  let stats
  try {
    stats = await stat(target)
  } catch {
    return Response.json({ error: "Not found" }, { status: 404 })
  }
  if (!stats.isFile()) {
    return Response.json({ error: "Not found" }, { status: 404 })
  }

  const filename = path.basename(target).replace(/["\\\r\n]/g, "")
  const mimeType =
    MIME_TYPES[path.extname(target).toLowerCase()] ?? "application/octet-stream"

  const stream = Readable.toWeb(
    createReadStream(target)
  ) as ReadableStream<Uint8Array>

  return new Response(stream, {
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(stats.size),
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
