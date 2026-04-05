import { Colors, EmbedBuilder } from "discord.js";
import type { Guild, Message, TextChannel } from "discord.js";
import type { Config } from "../../../config/config";
import type { ActionResult } from "../../../actions/executor";
import { summarizeTriggerContent } from "./moderation-log.validation";

function getActionColor(action: ActionResult["action"]): number {
  switch (action) {
    case "ban_member":
      return Colors.Red;
    case "kick_member":
      return Colors.Orange;
    case "timeout_member":
      return Colors.Yellow;
    case "warn_member":
      return Colors.Gold;
    default:
      return Colors.Blurple;
  }
}

function getActionLabel(action: ActionResult["action"]): string {
  switch (action) {
    case "ban_member":
      return "Ban";
    case "kick_member":
      return "Kick";
    case "timeout_member":
      return "Timeout";
    case "delete_message":
      return "Delete Message";
    case "warn_member":
      return "Warn";
    case "no_action":
      return "No Action";
  }
}

export async function postModerationLog(
  config: Config,
  result: ActionResult,
  guild: Guild,
  triggerMessage: Message
): Promise<void> {
  if (result.action === "no_action" || !config.discord.logChannelId) {
    return;
  }

  try {
    const channel = await guild.channels.fetch(config.discord.logChannelId);
    if (!channel?.isTextBased()) {
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle(`AI Moderation - ${getActionLabel(result.action)}`)
      .setDescription(result.description || result.error || "-")
      .addFields(
        {
          name: "Trigger Channel",
          value: `<#${triggerMessage.channelId}>`,
          inline: true,
        },
        {
          name: "Trigger Message",
          value: summarizeTriggerContent(triggerMessage.content),
          inline: false,
        },
        {
          name: "Status",
          value: result.success ? "Success" : "Failed",
          inline: true,
        }
      )
      .setColor(getActionColor(result.action))
      .setTimestamp()
      .setFooter({ text: "AI Moderator | Powered by Ollama" });

    await (channel as TextChannel).send({ embeds: [embed] });
  } catch (error) {
    console.error("[ModerationLog] Failed to post log:", error);
  }
}
