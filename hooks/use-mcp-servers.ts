"use client"

import { useCallback, useSyncExternalStore } from "react"

import type { McpServerInput, StoredMcpServer } from "@/lib/mcp"

const STORAGE_KEY = "mcp-servers"
const EMPTY: StoredMcpServer[] = []

// Module-level store so every component sees the same list and
// localStorage reads happen outside render (no hydration mismatch).
let cache: StoredMcpServer[] | null = null
const listeners = new Set<() => void>()

function loadServers(): StoredMcpServer[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StoredMcpServer[]) : EMPTY
  } catch {
    return EMPTY
  }
}

function getSnapshot(): StoredMcpServer[] {
  if (cache === null) cache = loadServers()
  return cache
}

function getServerSnapshot(): StoredMcpServer[] {
  return EMPTY
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function setServers(
  update: (prev: StoredMcpServer[]) => StoredMcpServer[]
): void {
  cache = update(getSnapshot())
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
  } catch {
    // storage unavailable — keep in-memory state only
  }
  for (const listener of listeners) listener()
}

export function useMcpServers() {
  const servers = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )

  const addServer = useCallback((input: McpServerInput) => {
    setServers((prev) => [
      ...prev.filter((server) => server.name !== input.name),
      { ...input, id: crypto.randomUUID(), enabled: true },
    ])
  }, [])

  const removeServer = useCallback((id: string) => {
    setServers((prev) => prev.filter((server) => server.id !== id))
  }, [])

  const toggleServer = useCallback((id: string, enabled: boolean) => {
    setServers((prev) =>
      prev.map((server) => (server.id === id ? { ...server, enabled } : server))
    )
  }, [])

  return { servers, addServer, removeServer, toggleServer }
}
