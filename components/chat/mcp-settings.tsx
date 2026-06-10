"use client"

import { useState } from "react"
import { Plug, Plus, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  mcpServerSchema,
  type McpServerInput,
  type StoredMcpServer,
} from "@/lib/mcp"

type Transport = "stdio" | "http" | "sse"

function serverDetail(server: StoredMcpServer): string {
  if (server.transport === "stdio") {
    return [server.command, ...(server.args ?? [])].join(" ")
  }
  return server.url
}

export function McpSettings({
  servers,
  onAdd,
  onRemove,
  onToggle,
}: {
  servers: StoredMcpServer[]
  onAdd: (input: McpServerInput) => void
  onRemove: (id: string) => void
  onToggle: (id: string, enabled: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [transport, setTransport] = useState<Transport>("stdio")
  const [command, setCommand] = useState("")
  const [url, setUrl] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  const enabledCount = servers.filter((server) => server.enabled).length

  const resetForm = () => {
    setName("")
    setCommand("")
    setUrl("")
    setFormError(null)
  }

  const addServer = () => {
    const input =
      transport === "stdio"
        ? (() => {
            const [cmd, ...args] = command.trim().split(/\s+/)
            return { name: name.trim(), transport, command: cmd ?? "", args }
          })()
        : { name: name.trim(), transport, url: url.trim() }

    const result = mcpServerSchema.safeParse(input)
    if (!result.success) {
      const issue = result.error.issues[0]
      setFormError(issue ? `${issue.path.join(".")}: ${issue.message}` : null)
      return
    }
    onAdd(result.data)
    resetForm()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Plug className="size-3.5" />
          MCP
          {enabledCount > 0 && (
            <Badge variant="secondary" className="px-1.5 text-[10px]">
              {enabledCount}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>MCP servers</DialogTitle>
          <DialogDescription>
            Servers toggled on are connected to the agent for every new
            instruction.
          </DialogDescription>
        </DialogHeader>

        {servers.length > 0 && (
          <ul className="space-y-2">
            {servers.map((server) => (
              <li
                key={server.id}
                className="flex items-center gap-3 rounded-lg border px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">
                      {server.name}
                    </span>
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {server.transport}
                    </Badge>
                  </div>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {serverDetail(server)}
                  </p>
                </div>
                <Switch
                  checked={server.enabled}
                  aria-label={`Toggle ${server.name}`}
                  onCheckedChange={(checked) => onToggle(server.id, checked)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${server.name}`}
                  className="size-7 text-muted-foreground hover:text-destructive"
                  onClick={() => onRemove(server.id)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
          <p className="text-sm font-medium">Add a server</p>
          <div className="flex gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="mcp-name">Name</Label>
              <Input
                id="mcp-name"
                value={name}
                placeholder="github"
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mcp-transport">Transport</Label>
              <Select
                value={transport}
                onValueChange={(value) => setTransport(value as Transport)}
              >
                <SelectTrigger id="mcp-transport" className="w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="stdio">stdio</SelectItem>
                  <SelectItem value="http">HTTP</SelectItem>
                  <SelectItem value="sse">SSE</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {transport === "stdio" ? (
            <div className="space-y-1">
              <Label htmlFor="mcp-command">Command</Label>
              <Input
                id="mcp-command"
                value={command}
                placeholder="npx -y @modelcontextprotocol/server-filesystem ."
                className="font-mono"
                onChange={(e) => setCommand(e.target.value)}
              />
            </div>
          ) : (
            <div className="space-y-1">
              <Label htmlFor="mcp-url">URL</Label>
              <Input
                id="mcp-url"
                value={url}
                placeholder="https://example.com/mcp"
                className="font-mono"
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
          )}
          {formError && <p className="text-xs text-destructive">{formError}</p>}
          <Button size="sm" className="gap-1.5" onClick={addServer}>
            <Plus className="size-3.5" />
            Add server
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
