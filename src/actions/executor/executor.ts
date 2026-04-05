import { Colors, EmbedBuilder } from "discord.js";
import type { Guild, GuildMember, Message } from "discord.js";
import type { Config } from "../../config/config";
import type { ToolCall } from "../../tools/definitions";
import {
  assertModeratableMember,
  assertTrustedToolTarget,
} from "./executor.validation";
import type { ActionResult, ExecutionContext } from "./executor.types";

export class ToolExecutor {
  constructor(private readonly config: Config) {
    void this.config;
  }

  async execute(
    call: ToolCall,
    message: Message,
    guild: Guild,
    context: ExecutionContext
  ): Promise<ActionResult> {
    try {
      assertTrustedToolTarget(call, context);

      switch (call.name) {
        case "ban_member":
          return await this.banMember(call, guild);
        case "kick_member":
          return await this.kickMember(call, guild);
        case "timeout_member":
          return await this.timeoutMember(call, guild);
        case "delete_message":
          return await this.deleteMessage(call, message);
        case "warn_member":
          return await this.warnMember(call, guild);
        case "no_action":
          return {
            success: true,
            action: "no_action",
            description: call.arguments.reason,
          };
      }
    } catch (error) {
      const messageText =
        error instanceof Error ? error.message : String(error);
      console.error(`[ToolExecutor] Error executing ${call.name}:`, error);
      return {
        success: false,
        action: call.name,
        description: "",
        error: messageText,
      };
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
    call: Extract<ToolCall, { name: "ban_member" }>,
    guild: Guild
  ): Promise<ActionResult> {
    const member = await this.resolveMember(call.arguments.userId, guild);
    if (member) {
      assertModeratableMember(member, "ban");
    }

    const deleteMessageDays = Math.min(
      7,
      Math.max(0, call.arguments.deleteMessageDays ?? 1)
    );

    await guild.members.ban(call.arguments.userId, {
      reason: `[AI Mod] ${call.arguments.reason}`,
      deleteMessageSeconds: deleteMessageDays * 86400,
    });

    return {
      success: true,
      action: "ban_member",
      description: `Banned <@${call.arguments.userId}>: ${call.arguments.reason}`,
    };
  }

  private async kickMember(
    call: Extract<ToolCall, { name: "kick_member" }>,
    guild: Guild
  ): Promise<ActionResult> {
    const member = await this.resolveMember(call.arguments.userId, guild);
    if (!member) {
      return {
        success: false,
        action: "kick_member",
        description: "",
        error: `Member ${call.arguments.userId} not found in guild`,
      };
    }

    assertModeratableMember(member, "kick");
    await member.kick(`[AI Mod] ${call.arguments.reason}`);

    return {
      success: true,
      action: "kick_member",
      description: `Kicked <@${call.arguments.userId}>: ${call.arguments.reason}`,
    };
  }

  private async timeoutMember(
    call: Extract<ToolCall, { name: "timeout_member" }>,
    guild: Guild
  ): Promise<ActionResult> {
    const member = await this.resolveMember(call.arguments.userId, guild);
    if (!member) {
      return {
        success: false,
        action: "timeout_member",
        description: "",
        error: `Member ${call.arguments.userId} not found in guild`,
      };
    }

    assertModeratableMember(member, "timeout");

    const minutes = Math.min(
      40320,
      Math.max(1, call.arguments.durationMinutes)
    );
    const until = new Date(Date.now() + minutes * 60 * 1000);
    await member.disableCommunicationUntil(
      until,
      `[AI Mod] ${call.arguments.reason}`
    );

    const duration =
      minutes < 60
        ? `${minutes}m`
        : minutes < 1440
          ? `${Math.round(minutes / 60)}h`
          : `${Math.round(minutes / 1440)}d`;

    return {
      success: true,
      action: "timeout_member",
      description: `Timed out <@${call.arguments.userId}> for ${duration}: ${call.arguments.reason}`,
    };
  }

  private async deleteMessage(
    call: Extract<ToolCall, { name: "delete_message" }>,
    message: Message
  ): Promise<ActionResult> {
    if (message.id !== call.arguments.messageId) {
      throw new Error("Refusing to delete an untrusted message target.");
    }

    await message.delete();

    return {
      success: true,
      action: "delete_message",
      description: `Deleted message from <@${message.author.id}>: ${call.arguments.reason}`,
    };
  }

  private async warnMember(
    call: Extract<ToolCall, { name: "warn_member" }>,
    guild: Guild
  ): Promise<ActionResult> {
    const member = await this.resolveMember(call.arguments.userId, guild);

    if (member) {
      try {
        const dmEmbed = new EmbedBuilder()
          .setTitle("Warning")
          .setDescription(call.arguments.reason)
          .addFields({ name: "Server", value: guild.name })
          .setColor(Colors.Yellow)
          .setTimestamp();

        await member.send({ embeds: [dmEmbed] });
      } catch {
        // DM delivery is best-effort.
      }
    }

    return {
      success: true,
      action: "warn_member",
      description: `Warned <@${call.arguments.userId}>: ${call.arguments.reason}`,
    };
  }
}
