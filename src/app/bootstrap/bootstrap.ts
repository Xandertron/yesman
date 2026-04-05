import { Client, Events, GatewayIntentBits, Partials } from "discord.js";
import { ToolExecutor } from "../../actions/executor";
import { loadConfig } from "../../config/config";
import { registerMessageCreateEvent } from "../../discord/events/message-create";
import { registerReadyEvent } from "../../discord/events/ready";
import { ContextCache } from "../../moderation/context-cache";
import { ModerationEngine } from "../../moderation/moderation";
import { createInFlightRegistry } from "./bootstrap.validation";

export async function bootstrapApplication(): Promise<void> {
  const config = loadConfig();

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildModeration,
    ],
    partials: [Partials.Message, Partials.Channel],
  });

  const engine = new ModerationEngine(config);
  const executor = new ToolExecutor(config);
  const contextCache = new ContextCache(config.contextWindow);
  const inFlight = createInFlightRegistry();

  registerReadyEvent(client, { config, engine });
  registerMessageCreateEvent(client, {
    config,
    engine,
    executor,
    contextCache,
    inFlight,
  });

  client.on(Events.Error, (error) => {
    console.error("[Discord] Client error:", error);
  });

  console.log("Starting AI Moderation Bot...");
  await client.login(config.discord.token);
}
