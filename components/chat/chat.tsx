"use client"

import { useCallback } from "react"

import { useAgentChat } from "@/hooks/use-agent-chat"
import { useMcpServers } from "@/hooks/use-mcp-servers"
import { mcpServerSchema } from "@/lib/mcp"

import { ChatInput } from "./chat-input"
import { McpSettings } from "./mcp-settings"
import { MessageList } from "./message-list"

function ClaudeMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3 5.3 18.7" />
    </svg>
  )
}

export function Chat() {
  const { messages, status, send, stop } = useAgentChat()
  const { servers, addServer, removeServer, toggleServer } = useMcpServers()
  const isEmpty = messages.length === 0

  const handleSend = useCallback(
    (prompt: string) => {
      send(
        prompt,
        servers
          .filter((server) => server.enabled)
          // parse() strips the UI-only id/enabled fields
          .map((server) => mcpServerSchema.parse(server))
      )
    },
    [send, servers]
  )

  return (
    <div className="flex h-svh flex-col">
      <header className="flex items-center gap-2 px-5 py-3.5">
        <ClaudeMark className="size-4 text-primary" />
        <span className="font-heading text-[15px] font-medium">
          Claude Agent
        </span>
        <span className="ml-auto text-xs text-muted-foreground/60">
          press <kbd className="rounded border bg-muted px-1 font-mono">d</kbd>{" "}
          for dark mode
        </span>
        <McpSettings
          servers={servers}
          onAdd={addServer}
          onRemove={removeServer}
          onToggle={toggleServer}
        />
      </header>

      {isEmpty ? (
        <main className="flex flex-1 flex-col items-center justify-center px-4 pb-24">
          <div className="w-full max-w-2xl space-y-8">
            <div className="flex items-center justify-center gap-3">
              <ClaudeMark className="size-8 text-primary" />
              <h1 className="font-heading text-4xl font-medium tracking-tight">
                What can I do for you?
              </h1>
            </div>
            <ChatInput status={status} onSend={handleSend} onStop={stop} />
            <p className="text-center text-sm text-muted-foreground">
              The agent runs your instruction with file, shell, and web tools
              inside the project&apos;s{" "}
              <code className="font-mono">workspace/</code> directory.
            </p>
          </div>
        </main>
      ) : (
        <>
          <MessageList messages={messages} status={status} />
          <div className="mx-auto w-full max-w-3xl px-4 pb-5">
            <ChatInput status={status} onSend={handleSend} onStop={stop} />
          </div>
        </>
      )}
    </div>
  )
}
