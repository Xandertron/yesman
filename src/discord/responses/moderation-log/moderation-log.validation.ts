import { escapeMarkdown } from "discord.js";

export function summarizeTriggerContent(content: string): string {
  const escaped = escapeMarkdown(content)
    .replace(/<@!?(\d+)>/g, "@user")
    .replace(/<@&(\d+)>/g, "@role");

  return escaped.slice(0, 300) || "*[no text content]*";
}
