import { z } from "zod";
import type { Config, RawConfigInput } from "./config.types";

export const configSchema = z.object({
  discord: z.object({
    token: z.string().min(1, "DISCORD_TOKEN is required"),
    clientId: z.string().min(1, "DISCORD_CLIENT_ID is required"),
    monitoredChannels: z.array(z.string()),
    exemptRoles: z.array(z.string()),
    exemptUsers: z.array(z.string()),
    logChannelId: z.string().optional(),
  }),
  ollama: z.object({
    host: z.string().url(),
    model: z.string().min(1),
    apiKey: z.string().optional(),
  }),
  contextWindow: z.number().int().min(1).max(50),
});

export function parseList(value: string | undefined): string[] {
  if (!value || value.trim() === "") {
    return [];
  }

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function buildRawConfig(env: NodeJS.ProcessEnv): RawConfigInput {
  return {
    discord: {
      token: env.DISCORD_TOKEN,
      clientId: env.DISCORD_CLIENT_ID,
      monitoredChannels: parseList(env.MONITORED_CHANNELS),
      exemptRoles: parseList(env.EXEMPT_ROLES),
      exemptUsers: parseList(env.EXEMPT_USERS),
      logChannelId: env.LOG_CHANNEL_ID || undefined,
    },
    ollama: {
      host: env.OLLAMA_HOST || "http://localhost:11434",
      model: env.OLLAMA_MODEL || "llama3.2",
      apiKey: env.OLLAMA_API_KEY || undefined,
    },
    contextWindow: parseInt(env.CONTEXT_WINDOW || "10", 10),
  };
}

export function parseConfig(raw: RawConfigInput): Config {
  const result = configSchema.safeParse(raw);

  if (!result.success) {
    console.error("Invalid configuration:");
    for (const issue of result.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }

  return result.data;
}
