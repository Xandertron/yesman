import {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  Message,
  Guild,
  GuildMember,
  TextChannel,
} from "discord.js";
import { loadConfig } from "./config";
import { ModerationEngine } from "./moderation";
import { ToolExecutor } from "./tools/executor";
import { ContextCache } from "./context";

// ─── Initialise ──────────────────────────────────────────────────────────────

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

// Track messages currently being evaluated to avoid double-processing
const inFlight = new Set<string>();

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isExempt(message: Message): boolean {
  // Ignore bots
  if (message.author.bot) return true;

  // Ignore DMs
  if (!message.guild) return true;

  // Exempt specific users
  if (config.discord.exemptUsers.includes(message.author.id)) return true;

  // Exempt specific roles
  const member = message.member;
  if (member && config.discord.exemptRoles.length > 0) {
    const hasExemptRole = config.discord.exemptRoles.some((roleId) =>
      member.roles.cache.has(roleId)
    );
    if (hasExemptRole) return true;
  }

  // Check channel filter
  if (
    config.discord.monitoredChannels.length > 0 &&
    !config.discord.monitoredChannels.includes(message.channelId)
  ) {
    return true;
  }

  return false;
}

function getChannelName(message: Message): string {
  const channel = message.channel;
  return "name" in channel ? (channel as TextChannel).name : message.channelId;
}

function stripSnowflakes(input: string): string {
  return input
    // Remove <@123>, <@!123>, <#123>, <@&123>, <123>
    .replace(/<[@#!&]?\d{17,20}>/g, "")
    // Remove raw snowflakes
    .replace(/\b\d{17,20}\b/g, "")
    // Clean extra spaces left behind
    .replace(/\s+/g, " ")
    .trim();
}

// ─── Events ──────────────────────────────────────────────────────────────────

client.once(Events.ClientReady, async (c) => {
  console.log(`✅ Logged in as ${c.user.tag}`);
  console.log(`🤖 Moderation model: ${config.ollama.model} @ ${config.ollama.host}`);

  const healthy = await engine.healthCheck();
  if (!healthy) {
    console.warn("⚠️  Ollama health check failed. Moderation may not work correctly.");
  } else {
    console.log("🟢 Ollama is healthy and model is available.");
  }

  console.log("🛡️  AI Moderator is active and watching.");
});

client.on(Events.MessageCreate, async (message: Message) => {
  // Skip exempt messages
  if (isExempt(message)) return;

  // Skip empty messages (attachments only, etc.)
  if (!message.content.trim()) return;

  // Deduplicate
  if (inFlight.has(message.id)) return;
  inFlight.add(message.id);

  const guild = message.guild!;
  const channelName = getChannelName(message);

  const content = stripSnowflakes(message.content)

  // Cache before evaluating (so context includes the current message)
  contextCache.add(message.channelId, {
    id: message.id,
    authorId: message.author.id,
    authorTag: message.author.tag,
    content: content,
    timestamp: message.createdTimestamp,
  });

  const contextHistory = contextCache.format(message.channelId, message.id);

  console.log(
    `[${guild.name} #${channelName}] Evaluating message from ${message.author.tag}: "${message.content.slice(0, 80)}"`
  );

  try {
    const toolCall = await engine.evaluate({
      messageId: message.id,
      authorId: message.author.id,
      authorTag: message.author.tag,
      content: content,
      channelName,
      guildName: guild.name,
      contextHistory,
    });

    if (!toolCall) {
      console.warn("[Bot] Engine returned null — skipping.");
      return;
    }

    console.log(`[Bot] AI decision: ${toolCall.name}`, toolCall.arguments);

    const result = await executor.execute(toolCall, message, guild);

    if (result.success) {
      console.log(`[Bot] ✅ ${result.description}`);
    } else {
      console.error(`[Bot] ❌ Action failed: ${result.error}`);
    }

    // Post to log channel (if configured)
    await executor.postLog(result, guild, message);

    // If action was NOT no_action, also post a brief notice in the channel
    if (
      result.success &&
      toolCall.name !== "no_action" &&
      toolCall.name !== "delete_message"
    ) {
      try {
        await (message.channel as TextChannel).send({
          content: `🛡️ **Moderation action taken:** ${result.description}`,
        });
      } catch {
        // Channel may be unavailable
      }
    }
  } finally {
    inFlight.delete(message.id);
  }
});

client.on(Events.Error, (err) => {
  console.error("[Discord] Client error:", err);
});

// ─── Start ───────────────────────────────────────────────────────────────────

console.log("🚀 Starting AI Moderation Bot...");
client.login(config.discord.token);
