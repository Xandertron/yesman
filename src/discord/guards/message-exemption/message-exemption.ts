import type { Message } from "discord.js";
import type { Config } from "../../../config/config";
import { isGuildMessage } from "./message-exemption.validation";

export async function isExemptMessage(
  message: Message,
  config: Config
): Promise<boolean> {
  if (message.author.bot) {
    return true;
  }

  if (!isGuildMessage(message)) {
    return true;
  }

  if (config.discord.exemptUsers.includes(message.author.id)) {
    return true;
  }

  if (
    config.discord.monitoredChannels.length > 0 &&
    !config.discord.monitoredChannels.includes(message.channelId)
  ) {
    return true;
  }

  if (config.discord.exemptRoles.length === 0) {
    return false;
  }

  const member =
    message.member ??
    (await message.guild!.members.fetch(message.author.id).catch(() => null));

  if (!member) {
    return false;
  }

  return config.discord.exemptRoles.some((roleId) =>
    member.roles.cache.has(roleId)
  );
}
