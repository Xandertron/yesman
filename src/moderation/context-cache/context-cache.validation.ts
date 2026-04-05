import type { CachedMessage } from "./context-cache.types";

export function formatCachedMessage(message: CachedMessage): string {
  return `[${new Date(message.timestamp).toISOString()}] ${message.authorTag}: ${message.content}`;
}
