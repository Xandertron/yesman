export type ToolName =
  | "ban_member"
  | "kick_member"
  | "timeout_member"
  | "delete_message"
  | "warn_member"
  | "no_action";

export interface OllamaTool {
  type: "function";
  function: {
    name: ToolName;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, unknown>;
      required: string[];
    };
  };
}

export interface BanMemberArguments {
  userId: string;
  reason: string;
  deleteMessageDays?: number;
}

export interface KickMemberArguments {
  userId: string;
  reason: string;
}

export interface TimeoutMemberArguments {
  userId: string;
  durationMinutes: number;
  reason: string;
}

export interface DeleteMessageArguments {
  messageId: string;
  reason: string;
}

export interface WarnMemberArguments {
  userId: string;
  reason: string;
}

export interface NoActionArguments {
  reason: string;
}

export type ToolCall =
  | { name: "ban_member"; arguments: BanMemberArguments }
  | { name: "kick_member"; arguments: KickMemberArguments }
  | { name: "timeout_member"; arguments: TimeoutMemberArguments }
  | { name: "delete_message"; arguments: DeleteMessageArguments }
  | { name: "warn_member"; arguments: WarnMemberArguments }
  | { name: "no_action"; arguments: NoActionArguments };

export interface RawToolCall {
  name: string;
  arguments: Record<string, unknown>;
}
