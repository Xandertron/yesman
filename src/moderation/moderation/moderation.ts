import { Ollama } from "ollama";
import type { Config } from "../../config/config";
import {
  MODERATION_TOOLS,
  parseToolCall,
  type RawToolCall,
  type ToolCall,
} from "../../tools/definitions";
import type { EvaluationInput } from "./moderation.types";
import {
  buildModerationPrompt,
  getSystemPrompt,
} from "./moderation.validation";

export class ModerationEngine {
  private readonly ollama: InstanceType<typeof Ollama>;

  constructor(private readonly config: Config) {
    this.ollama = new Ollama({
      host: config.ollama.host,
      headers: config.ollama.apiKey
        ? {
            Authorization: `Bearer ${config.ollama.apiKey}`,
          }
        : undefined,
    });
  }

  async evaluate(input: EvaluationInput): Promise<ToolCall | null> {
    try {
      const response = await this.ollama.chat({
        model: this.config.ollama.model,
        messages: [
          { role: "system", content: getSystemPrompt() },
          { role: "user", content: buildModerationPrompt(input) },
        ],
        tools: MODERATION_TOOLS as never,
        options: {
          temperature: 0.1,
        },
      });

      const toolCalls = response.message.tool_calls;
      if (!toolCalls || toolCalls.length === 0) {
        return {
          name: "no_action",
          arguments: { reason: "Model returned no decision." },
        };
      }

      const firstToolCall = toolCalls[0];
      const rawToolCall: RawToolCall = {
        name: firstToolCall.function.name,
        arguments: firstToolCall.function.arguments as Record<string, unknown>,
      };

      return parseToolCall(rawToolCall);
    } catch (error) {
      console.error("[ModerationEngine] Ollama error:", error);
      return null;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const models = await this.ollama.list();

      return models.models.some(
        (model) =>
          model.name === this.config.ollama.model ||
          model.name.startsWith(`${this.config.ollama.model}:`)
      );
    } catch (error) {
      console.error("[ModerationEngine] Cannot reach Ollama:", error);
      return false;
    }
  }
}
