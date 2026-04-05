import type { ToolCall } from "../../tools/definitions";

export interface EvaluationInput {
  messageId: string;
  authorId: string;
  authorTag: string;
  content: string;
  channelName: string;
  guildName: string;
  contextHistory: string;
}

export interface EvaluationResult {
  toolCall: ToolCall;
}
