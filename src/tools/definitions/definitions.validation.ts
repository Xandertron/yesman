import { z } from "zod";
import type { RawToolCall, ToolCall } from "./definitions.types";

const banMemberSchema = z.object({
  userId: z.string().min(1),
  reason: z.string().min(1),
  deleteMessageDays: z.number().min(0).max(7).optional(),
});

const kickMemberSchema = z.object({
  userId: z.string().min(1),
  reason: z.string().min(1),
});

const timeoutMemberSchema = z.object({
  userId: z.string().min(1),
  durationMinutes: z.number().min(1).max(40320),
  reason: z.string().min(1),
});

const deleteMessageSchema = z.object({
  messageId: z.string().min(1),
  reason: z.string().min(1),
});

const warnMemberSchema = z.object({
  userId: z.string().min(1),
  reason: z.string().min(1),
});

const noActionSchema = z.object({
  reason: z.string().min(1),
});

export function parseToolCall(raw: RawToolCall): ToolCall {
  switch (raw.name) {
    case "ban_member":
      return {
        name: raw.name,
        arguments: banMemberSchema.parse(raw.arguments),
      };
    case "kick_member":
      return {
        name: raw.name,
        arguments: kickMemberSchema.parse(raw.arguments),
      };
    case "timeout_member":
      return {
        name: raw.name,
        arguments: timeoutMemberSchema.parse(raw.arguments),
      };
    case "delete_message":
      return {
        name: raw.name,
        arguments: deleteMessageSchema.parse(raw.arguments),
      };
    case "warn_member":
      return {
        name: raw.name,
        arguments: warnMemberSchema.parse(raw.arguments),
      };
    case "no_action":
      return { name: raw.name, arguments: noActionSchema.parse(raw.arguments) };
    default:
      throw new Error(`Unsupported tool name: ${raw.name}`);
  }
}
