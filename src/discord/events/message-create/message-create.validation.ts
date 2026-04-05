import type { Message, TextChannel } from "discord.js";

export function getChannelName(message: Message): string {
  const channel = message.channel;
  return "name" in channel ? (channel as TextChannel).name : message.channelId;
}

export function stripSnowflakes(input: string): string {
  return input
    .replace(/<[@#!&]?\d{17,20}>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
