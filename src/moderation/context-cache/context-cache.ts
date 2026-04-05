import type { CachedMessage } from "./context-cache.types";
import { formatCachedMessage } from "./context-cache.validation";

export class ContextCache {
  private cache = new Map<string, CachedMessage[]>();

  constructor(private readonly windowSize: number) {}

  add(channelId: string, message: CachedMessage): void {
    const history = this.cache.get(channelId) ?? [];
    history.push(message);

    if (history.length > this.windowSize) {
      history.shift();
    }

    this.cache.set(channelId, history);
  }

  get(channelId: string): CachedMessage[] {
    return this.cache.get(channelId) ?? [];
  }

  format(channelId: string, excludeId?: string): string {
    const history = this.get(channelId).filter(
      (message) => message.id !== excludeId
    );

    if (history.length === 0) {
      return "(no prior messages in context)";
    }

    return history.map(formatCachedMessage).join("\n");
  }
}
