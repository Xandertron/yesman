/**
 * Maintains a rolling window of recent messages per channel
 * so the AI has conversational context when evaluating a new message.
 */

export interface CachedMessage {
  id: string;
  authorId: string;
  authorTag: string;
  content: string;
  timestamp: number;
}

export class ContextCache {
  private cache = new Map<string, CachedMessage[]>();

  constructor(private windowSize: number) {}

  add(channelId: string, msg: CachedMessage): void {
    if (!this.cache.has(channelId)) {
      this.cache.set(channelId, []);
    }
    const history = this.cache.get(channelId)!;
    history.push(msg);
    if (history.length > this.windowSize) {
      history.shift();
    }
  }

  get(channelId: string): CachedMessage[] {
    return this.cache.get(channelId) ?? [];
  }

  /** Format history as a readable string for the AI prompt. */
  format(channelId: string, excludeId?: string): string {
    const history = this.get(channelId).filter((m) => m.id !== excludeId);
    if (history.length === 0) return "(no prior messages in context)";
    return history
      .map(
        (m) =>
          `[${new Date(m.timestamp).toISOString()}] ${m.authorTag}: ${m.content}`
      )
      .join("\n");
  }
}
