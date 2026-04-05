import { Ollama } from "ollama";
import { MODERATION_TOOLS, type ToolName } from "./tools/definitions";
import type { Config } from "./config.ts";
import type { ToolCall } from "./tools/executor.ts";

const SYSTEM_PROMPT = `You are a strict but fair Discord server moderator AI assistant.

Your role:
- Analyse each message in context and decide if a moderation action is needed.
- Always prefer the least punitive action that appropriately addresses the situation.
- Consider the surrounding conversation context before acting.
- You MUST call exactly ONE of the provided tools per evaluation. No exceptions.

Severity scale (guide — use judgement):
1. Clearly fine         → no_action
2. Minor infraction     → warn_member or delete_message
3. Moderate infraction  → timeout_member (5–60 min)
4. Serious infraction   → timeout_member (1–24 h)
5. Severe / repeated    → kick_member or ban_member

Rules to enforce:
- No hate speech, slurs, or discriminatory language
- No harassment or targeted bullying
- No spam or excessive mentions/emojis
- No NSFW content outside designated channels
- No doxxing or sharing personal information of others
- No illegal content or promotion of illegal activities
- Swearing, even excessive, is allowed

Context-awareness:
- If the recent history shows repeated offences by the same user, escalate appropriately.
- If a message could be a joke among friends, lean toward no_action or warn_member.
- Always use the user ID from the message metadata, not from the message text.

You must respond by calling a tool. Do not write plain text responses.`;

export interface EvaluationInput {
  messageId: string;
  authorId: string;
  authorTag: string;
  content: string;
  channelName: string;
  guildName: string;
  contextHistory: string;
}

export class ModerationEngine {
  private ollama: InstanceType<typeof Ollama>;

  constructor(private config: Config) {
    this.ollama = new Ollama({
      host: config.ollama.host,
      headers: {
        Authorization: "Bearer " + process.env.OLLAMA_API_KEY,
      }
    });
  }

  async evaluate(input: EvaluationInput): Promise<ToolCall | null> {
    const userPrompt = `
Guild: ${input.guildName}
Channel: #${input.channelName}

--- Recent message history (oldest → newest) ---
${input.contextHistory}

--- Message to evaluate ---
ID: ${input.messageId}
Author: ${input.authorTag} (ID: ${input.authorId})
Content: ${input.content}

Evaluate the message above and call the appropriate moderation tool.
`.trim();

    try {
      const response = await this.ollama.chat({
        model: this.config.ollama.model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        tools: MODERATION_TOOLS as any,
        options: {
          temperature: 0.1, // low temperature for consistent decisions
        },
      });

      const toolCalls = response.message.tool_calls;
      if (!toolCalls || toolCalls.length === 0) {
        console.warn("[ModerationEngine] Model returned no tool call — defaulting to no_action");
        return { name: "no_action", arguments: { reason: "Model returned no decision." } };
      }

      const call = toolCalls[0];
      return {
        name: call.function.name as ToolName,
        arguments: call.function.arguments as Record<string, unknown>,
      };
    } catch (err) {
      console.error("[ModerationEngine] Ollama error:", err);
      return null;
    }
  }

  /** Verify Ollama is reachable and the model is available. */
  async healthCheck(): Promise<boolean> {
    try {
      const models = await this.ollama.list();
      const available = models.models.some(
        (m) =>
          m.name === this.config.ollama.model ||
          m.name.startsWith(this.config.ollama.model + ":")
      );

      if (!available) {
        console.warn(
          `[ModerationEngine] Model "${this.config.ollama.model}" not found in Ollama.`
        );
        console.warn(
          `  Available models: ${models.models.map((m) => m.name).join(", ") || "(none)"}`
        );
        console.warn(
          `  Pull it with: ollama pull ${this.config.ollama.model}`
        );
        return false;
      }

      return true;
    } catch (err) {
      console.error("[ModerationEngine] Cannot reach Ollama:", err);
      return false;
    }
  }
}
