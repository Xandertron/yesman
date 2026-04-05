import type { Message } from "discord.js";

export function isGuildMessage(message: Message): boolean {
  return Boolean(message.guild);
}
