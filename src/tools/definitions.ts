/**
 * Tool definitions sent to Ollama so the AI can take moderation actions.
 * Each tool maps to a real Discord API action executed in tools/executor.ts.
 */

export interface OllamaTool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, unknown>;
      required: string[];
    };
  };
}

export type ToolName =
  | "ban_member"
  | "kick_member"
  | "timeout_member"
  | "delete_message"
  | "warn_member"
  | "no_action";

export const MODERATION_TOOLS: OllamaTool[] = [
  {
    type: "function",
    function: {
      name: "ban_member",
      description:
        "Permanently ban a member from the server. Use only for severe rule violations such as hate speech, NSFW content, doxxing, or repeated serious offences.",
      parameters: {
        type: "object",
        properties: {
          userId: {
            type: "string",
            description: "The Discord user ID of the member to ban.",
          },
          reason: {
            type: "string",
            description:
              "A concise human-readable reason for the ban that will be logged.",
          },
          deleteMessageDays: {
            type: "number",
            description:
              "Number of days of message history to delete (0-7). Default 1.",
          },
        },
        required: ["userId", "reason"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "kick_member",
      description:
        "Kick a member from the server. The member can rejoin. Use for moderate offences or when a warning was already ignored.",
      parameters: {
        type: "object",
        properties: {
          userId: {
            type: "string",
            description: "The Discord user ID of the member to kick.",
          },
          reason: {
            type: "string",
            description: "A concise human-readable reason for the kick.",
          },
        },
        required: ["userId", "reason"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "timeout_member",
      description:
        "Temporarily mute a member (timeout/communication disabled). Use for minor to moderate offences like spam, mild insults, or first-time rule breaks.",
      parameters: {
        type: "object",
        properties: {
          userId: {
            type: "string",
            description: "The Discord user ID of the member to timeout.",
          },
          durationMinutes: {
            type: "number",
            description:
              "Timeout duration in minutes. Typical values: 5 (minor), 60 (moderate), 1440 (severe). Maximum is 40320 (28 days).",
          },
          reason: {
            type: "string",
            description: "A concise human-readable reason for the timeout.",
          },
        },
        required: ["userId", "durationMinutes", "reason"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_message",
      description:
        "Delete the offending message without punishing the user. Use for accidental rule breaks, stray links, or when context suggests no malicious intent.",
      parameters: {
        type: "object",
        properties: {
          messageId: {
            type: "string",
            description: "The Discord message ID to delete.",
          },
          reason: {
            type: "string",
            description: "Reason the message was removed.",
          },
        },
        required: ["messageId", "reason"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "warn_member",
      description:
        "Send the member a formal warning as a DM and post a public notice in the channel. Use for first-time minor infractions.",
      parameters: {
        type: "object",
        properties: {
          userId: {
            type: "string",
            description: "The Discord user ID of the member to warn.",
          },
          reason: {
            type: "string",
            description: "The warning message explaining what rule was broken.",
          },
        },
        required: ["userId", "reason"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "no_action",
      description:
        "Take no moderation action. The message is fine or borderline but does not require intervention.",
      parameters: {
        type: "object",
        properties: {
          reason: {
            type: "string",
            description: "Brief note explaining why no action is needed.",
          },
        },
        required: ["reason"],
      },
    },
  },
];
