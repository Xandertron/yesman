import {
  GuildMember,
  Message,
  EmbedBuilder,
  TextChannel,
  Guild,
  Colors,
} from "discord.js";
import type { ToolName } from "./definitions.ts";
import type { Config } from "../config.ts";

export interface ToolCall {
  name: ToolName;
  arguments: Record<string, unknown>;
}

export interface ActionResult {
  success: boolean;
  action: ToolName;
  description: string;
  error?: string;
}

export class ToolExecutor {
  constructor(private config: Config) { }

  async execute(
    call: ToolCall,
    message: Message,
    guild: Guild
  ): Promise<ActionResult> {
    try {
      switch (call.name) {
        case "ban_member":
          return await this.banMember(call, message, guild);
        case "kick_member":
          return await this.kickMember(call, message, guild);
        case "timeout_member":
          return await this.timeoutMember(call, message, guild);
        case "delete_message":
          return await this.deleteMessage(call, message);
        case "warn_member":
          return await this.warnMember(call, message, guild);
        case "no_action":
          return {
            success: true,
            action: "no_action",
            description: String(call.arguments.reason ?? "No action taken."),
          };
        default:
          return {
            success: false,
            action: call.name,
            description: "Unknown tool",
            error: `Unrecognised tool: ${call.name}`,
          };
      }
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      console.error(`[ToolExecutor] Error executing ${call.name}:`, error);
      return { success: false, action: call.name, description: "", error };
    }
  }

  private async resolveMember(
    userId: string,
    guild: Guild
  ): Promise<GuildMember | null> {
    try {
      return await guild.members.fetch(userId);
    } catch {
      return null;
    }
  }

  private async banMember(
    call: ToolCall,
    message: Message,
    guild: Guild
  ): Promise<ActionResult> {
    const userId = String(call.arguments.userId);
    const reason = String(call.arguments.reason ?? "Rule violation");
    const days = Math.min(
      7,
      Math.max(0, Number(call.arguments.deleteMessageDays ?? 1))
    );

    await guild.members.ban(userId, {
      reason: `[AI Mod] ${reason}`,
      deleteMessageSeconds: days * 86400,
    });

    return {
      success: true,
      action: "ban_member",
      description: `Banned <@${userId}>: ${reason}`,
    };
  }

  private async kickMember(
    call: ToolCall,
    message: Message,
    guild: Guild
  ): Promise<ActionResult> {
    const userId = String(call.arguments.userId);
    const reason = String(call.arguments.reason ?? "Rule violation");
    const member = await this.resolveMember(userId, guild);

    if (!member) {
      return {
        success: false,
        action: "kick_member",
        description: "",
        error: `Member ${userId} not found in guild`,
      };
    }

    await member.kick(`[AI Mod] ${reason}`);

    return {
      success: true,
      action: "kick_member",
      description: `Kicked <@${userId}>: ${reason}`,
    };
  }

  private async timeoutMember(
    call: ToolCall,
    message: Message,
    guild: Guild
  ): Promise<ActionResult> {
    const userId = String(call.arguments.userId);
    const minutes = Math.min(
      40320,
      Math.max(1, Number(call.arguments.durationMinutes ?? 5))
    );
    const reason = String(call.arguments.reason ?? "Rule violation");
    const member = await this.resolveMember(userId, guild);

    if (!member) {
      return {
        success: false,
        action: "timeout_member",
        description: "",
        error: `Member ${userId} not found in guild`,
      };
    }

    const until = new Date(Date.now() + minutes * 60 * 1000);
    await member.disableCommunicationUntil(until, `[AI Mod] ${reason}`);

    const duration =
      minutes < 60
        ? `${minutes}m`
        : minutes < 1440
          ? `${Math.round(minutes / 60)}h`
          : `${Math.round(minutes / 1440)}d`;

    return {
      success: true,
      action: "timeout_member",
      description: `Timed out <@${userId}> for ${duration}: ${reason}`,
    };
  }

  private async deleteMessage(
    call: ToolCall,
    message: Message
  ): Promise<ActionResult> {
    const reason = String(call.arguments.reason ?? "Rule violation");

    // If the messageId matches the triggering message, delete it directly
    //@ts-ignore
    if (!message.deleted) {
      await message.delete();
    }

    return {
      success: true,
      action: "delete_message",
      description: `Deleted message from <@${message.author.id}>: ${reason}`,
    };
  }

  private async warnMember(
    call: ToolCall,
    message: Message,
    guild: Guild
  ): Promise<ActionResult> {
    const userId = String(call.arguments.userId);
    const reason = String(call.arguments.reason ?? "You have broken a rule.");
    const member = await this.resolveMember(userId, guild);

    // Try to DM the user
    if (member) {
      try {
        const dmEmbed = new EmbedBuilder()
          .setTitle("⚠️ Warning")
          .setDescription(reason)
          .addFields({ name: "Server", value: guild.name })
          .setColor(Colors.Yellow)
          .setTimestamp();
        await member.send({ embeds: [dmEmbed] });
      } catch {
        // DMs disabled — that's fine, we'll still log it
      }
    }

    return {
      success: true,
      action: "warn_member",
      description: `Warned <@${userId}>: ${reason}`,
    };
  }

  /** Post a moderation action embed to the configured log channel. */
  async postLog(result: ActionResult, guild: Guild, triggerMessage: Message) {
    if (result.action == "no_action") return;
    if (!this.config.discord.logChannelId) return;

    try {
      const channel = await guild.channels.fetch(
        this.config.discord.logChannelId
      );
      if (!channel?.isTextBased()) return;

      const colour =
        result.action === "ban_member"
          ? Colors.Red
          : result.action === "kick_member"
            ? Colors.Orange
            : result.action === "timeout_member"
              ? Colors.Yellow
              : result.action === "warn_member"
                ? Colors.Gold
                : Colors.Blurple;

      const actionLabel: Record<string, string> = {
        ban_member: "🔨 Ban",
        kick_member: "👢 Kick",
        timeout_member: "⏱️ Timeout",
        delete_message: "🗑️ Delete Message",
        warn_member: "⚠️ Warn",
        no_action: "✅ No Action",
      };

      const embed = new EmbedBuilder()
        .setTitle(`AI Moderation — ${actionLabel[result.action] ?? result.action}`)
        .setDescription(result.description || result.error || "—")
        .addFields(
          {
            name: "Trigger Channel",
            value: `<#${triggerMessage.channelId}>`,
            inline: true,
          },
          {
            name: "Trigger Message",
            value:
              triggerMessage.content.slice(0, 300) ||
              "*[no text content]*",
            inline: false,
          },
          { name: "Status", value: result.success ? "✅ Success" : "❌ Failed", inline: true }
        )
        .setColor(colour)
        .setTimestamp()
        .setFooter({ text: "AI Moderator • Powered by Ollama" });

      await (channel as TextChannel).send({ embeds: [embed] });
    } catch (err) {
      console.error("[ToolExecutor] Failed to post log:", err);
    }
  }
}
