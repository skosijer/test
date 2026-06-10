"use client"

import { useEffect, useRef } from "react"

import type { ChatMessage } from "@/lib/agent-events"
import type { ChatStatus } from "@/hooks/use-agent-chat"

import { FileDownloads } from "./file-downloads"
import { Markdown } from "./markdown"
import { ResultFooter } from "./result-footer"
import { ToolStep } from "./tool-step"

function AssistantMessage({
  message,
  isStreaming,
}: {
  message: ChatMessage
  isStreaming: boolean
}) {
  return (
    <div className="space-y-3">
      {message.parts.length === 0 && isStreaming && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-primary" />
          Thinking…
        </div>
      )}
      {message.parts.map((part, index) =>
        part.kind === "text" ? (
          <Markdown key={index}>{part.text}</Markdown>
        ) : (
          <ToolStep key={part.id} part={part} />
        )
      )}
      {message.files && message.files.length > 0 && (
        <FileDownloads files={message.files} />
      )}
      {message.error && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {message.error}
        </p>
      )}
      {message.stats && (
        <ResultFooter
          stats={message.stats}
          evaluation={message.evaluation}
          isEvaluating={isStreaming}
        />
      )}
    </div>
  )
}

export function MessageList({
  messages,
  status,
}: {
  messages: ChatMessage[]
  status: ChatStatus
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const stickToBottomRef = useRef(true)

  const handleScroll = () => {
    const el = containerRef.current
    if (!el) return
    stickToBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 100
  }

  useEffect(() => {
    const el = containerRef.current
    if (el && stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages])

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
        {messages.map((message, index) =>
          message.role === "user" ? (
            <div key={message.id} className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl bg-secondary px-4 py-2.5 text-[15px] leading-7 whitespace-pre-wrap text-secondary-foreground">
                {message.parts[0]?.kind === "text" ? message.parts[0].text : ""}
              </div>
            </div>
          ) : (
            <AssistantMessage
              key={message.id}
              message={message}
              isStreaming={
                status === "streaming" && index === messages.length - 1
              }
            />
          )
        )}
      </div>
    </div>
  )
}
