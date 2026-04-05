import { Events } from "discord.js";
import type { Client } from "discord.js";
import type { ReadyDependencies } from "./ready.types";
import { formatReadyModelMessage } from "./ready.validation";

export function registerReadyEvent(
  client: Client,
  dependencies: ReadyDependencies
): void {
  client.once(Events.ClientReady, async (readyClient) => {
    console.log(`Logged in as ${readyClient.user.tag}`);
    console.log(
      formatReadyModelMessage(
        dependencies.config.ollama.model,
        dependencies.config.ollama.host
      )
    );

    const healthy = await dependencies.engine.healthCheck();
    if (!healthy) {
      console.warn(
        "Ollama health check failed. Moderation may not work correctly."
      );
    } else {
      console.log("Ollama is healthy and model is available.");
    }

    console.log("AI Moderator is active and watching.");
  });
}
