"use client"

import { useRef, useState } from "react"
import { ArrowUp, Square } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { ChatStatus } from "@/hooks/use-agent-chat"

export function ChatInput({
  status,
  onSend,
  onStop,
}: {
  status: ChatStatus
  onSend: (prompt: string) => void
  onStop: () => void
}) {
  const [value, setValue] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const isStreaming = status === "streaming"

  const submit = () => {
    if (isStreaming || !value.trim()) return
    onSend(value)
    setValue("")
    const el = textareaRef.current
    if (el) el.style.height = "auto"
  }

  return (
    <div className="flex items-end gap-2 rounded-3xl border bg-card p-2 pl-4 shadow-sm transition-shadow focus-within:shadow-md">
      <Textarea
        ref={textareaRef}
        value={value}
        rows={1}
        autoFocus
        placeholder="Give the agent an instruction…"
        aria-label="Instruction for the agent"
        className="max-h-48 min-h-0 flex-1 resize-none border-0 bg-transparent p-0 py-2 text-[15px] shadow-none focus-visible:ring-0 dark:bg-transparent"
        onChange={(e) => {
          setValue(e.target.value)
          e.target.style.height = "auto"
          e.target.style.height = `${e.target.scrollHeight}px`
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            submit()
          }
        }}
      />
      {isStreaming ? (
        <Button
          size="icon"
          variant="outline"
          aria-label="Stop the agent"
          className="shrink-0 rounded-full"
          onClick={onStop}
        >
          <Square className="size-3.5 fill-current" />
        </Button>
      ) : (
        <Button
          size="icon"
          aria-label="Send instruction"
          className="shrink-0 rounded-full"
          disabled={!value.trim()}
          onClick={submit}
        >
          <ArrowUp className="size-4" />
        </Button>
      )}
    </div>
  )
}
