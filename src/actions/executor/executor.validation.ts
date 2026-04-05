import type { GuildMember } from "discord.js";
import type { ToolCall } from "../../tools/definitions";
import type { ExecutionContext } from "./executor.types";

export function assertTrustedToolTarget(
  call: ToolCall,
  context: ExecutionContext
): void {
  switch (call.name) {
    case "ban_member":
    case "kick_member":
    case "timeout_member":
    case "warn_member":
      if (call.arguments.userId !== context.trustedAuthorId) {
        throw new Error(`Tool target mismatch for ${call.name}.`);
      }
      return;
    case "delete_message":
      if (call.arguments.messageId !== context.trustedMessageId) {
        throw new Error("Tool target mismatch for delete_message.");
      }
      return;
    case "no_action":
      return;
  }
}

export function assertModeratableMember(
  member: GuildMember,
  action: "ban" | "kick" | "timeout"
): void {
  if (member.user.bot) {
    throw new Error(`Cannot ${action} bot users.`);
  }

  if (member.guild.ownerId === member.id) {
    throw new Error(`Cannot ${action} the guild owner.`);
  }

  if (action === "ban" && !member.bannable) {
    throw new Error("Member is not bannable by the bot.");
  }

  if (action === "kick" && !member.kickable) {
    throw new Error("Member is not kickable by the bot.");
  }

  if (action === "timeout" && !member.moderatable) {
    throw new Error("Member is not moderatable by the bot.");
  }
}
