import { z } from "zod"

const serverName = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "Use letters, numbers, dashes, underscores")

export const mcpServerSchema = z.discriminatedUnion("transport", [
  z.object({
    name: serverName,
    transport: z.literal("stdio"),
    command: z.string().min(1),
    args: z.array(z.string()).optional(),
  }),
  z.object({
    name: serverName,
    transport: z.literal("http"),
    url: z.url(),
  }),
  z.object({
    name: serverName,
    transport: z.literal("sse"),
    url: z.url(),
  }),
])

export type McpServerInput = z.infer<typeof mcpServerSchema>

export const mcpServersSchema = z.array(mcpServerSchema).max(10)

/** A configured server as stored in the browser, with its UI toggle state. */
export type StoredMcpServer = McpServerInput & {
  id: string
  enabled: boolean
}
