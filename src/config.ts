import { z } from "zod";

const configSchema = z.object({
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
  }),
  contextWindow: z.number().int().min(1).max(50),
});

export type Config = z.infer<typeof configSchema>;

function parseList(value: string | undefined): string[] {
  if (!value || value.trim() === "") return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function loadConfig(): Config {
  const raw = {
    discord: {
      token: process.env.DISCORD_TOKEN,
      clientId: process.env.DISCORD_CLIENT_ID,
      monitoredChannels: parseList(process.env.MONITORED_CHANNELS),
      exemptRoles: parseList(process.env.EXEMPT_ROLES),
      exemptUsers: parseList(process.env.EXEMPT_USERS),
      logChannelId: process.env.LOG_CHANNEL_ID || undefined,
    },
    ollama: {
      host: process.env.OLLAMA_HOST || "http://localhost:11434",
      model: process.env.OLLAMA_MODEL || "llama3.2",
    },
    contextWindow: parseInt(process.env.CONTEXT_WINDOW || "10", 10),
  };

  const result = configSchema.safeParse(raw);
  if (!result.success) {
    console.error("❌ Invalid configuration:");
    for (const issue of result.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }

  return result.data;
}
