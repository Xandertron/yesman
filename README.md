slop coded ai moderator

# ai generated readme:

# 🛡️ Discord AI Moderator Bot

An AI-powered Discord moderation bot built with **Bun**, **TypeScript**, and **Ollama**. The bot evaluates every message in real-time and takes appropriate moderation actions via tool-calling.

---

## Features

- 🤖 **AI-driven decisions** — uses Ollama (local LLM) with structured tool calls
- 🔨 **Ban** — permanent removal for severe violations
- 👢 **Kick** — removals that allow rejoin for moderate violations
- ⏱️ **Timeout** — temporary mute (configurable duration)
- 🗑️ **Delete message** — remove content without punishing the user
- ⚠️ **Warn** — DM warning + channel notice for minor infractions
- ✅ **No action** — model explicitly decides the message is fine
- 📋 **Audit log** — rich embeds posted to a dedicated log channel
- 🧠 **Context-aware** — maintains a rolling message history window per channel

---

## Prerequisites

| Tool | Version |
|------|---------|
| [Bun](https://bun.sh) | ≥ 1.1 |
| [Ollama](https://ollama.ai) | ≥ 0.3 |
| Discord Bot Token | — |

### Recommended Ollama models

The model **must support tool/function calling**. Good options:

| Model | Notes |
|-------|-------|
| `llama3.2` | Recommended — fast, good tool calling |
| `llama3.1` | Larger, slightly more accurate |
| `mistral-nemo` | Good alternative |
| `qwen2.5` | Excellent tool calling support |

```bash
ollama pull llama3.2
```

---

## Setup

### 1. Clone & install

```bash
git clone <repo>
cd discord-ai-mod
bun install
```

### 2. Create your `.env`

```bash
cp .env.example .env
```

Edit `.env`:

```env
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here

OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.2
OLLAMA_API_KEY=

# Optional: comma-separated channel IDs to monitor (empty = all channels)
MONITORED_CHANNELS=

# Optional: comma-separated role IDs exempt from moderation
EXEMPT_ROLES=

# Optional: comma-separated user IDs exempt from moderation
EXEMPT_USERS=

# Optional: channel ID where moderation logs are posted
LOG_CHANNEL_ID=

# Messages to keep in context window per channel (1–50)
CONTEXT_WINDOW=10
```

### 3. Discord bot permissions

In the [Discord Developer Portal](https://discord.com/developers/applications):

**Bot Intents (required):**
- `Server Members Intent`
- `Message Content Intent`

**Bot Permissions (required):**
- `Ban Members`
- `Kick Members`
- `Moderate Members` (for timeouts)
- `Manage Messages` (for deletion)
- `Send Messages`
- `View Channels`
- `Read Message History`

Generate an invite URL with OAuth2 → Bot, select the permissions above, and invite the bot to your server.

### 4. Run

```bash
# Production
bun start

# Development (hot reload)
bun dev
```

---

## Architecture

```
src/
├── index.ts          # Discord client, event handling, orchestration
├── config.ts         # Env-based config loader with Zod validation
├── moderation.ts     # Ollama integration + AI prompt engineering
├── context.ts        # Per-channel rolling message context cache
└── tools/
    ├── definitions.ts # Tool schemas sent to Ollama
    └── executor.ts    # Executes Discord API calls based on AI decisions
```

### How it works

```
Message received
      │
      ▼
  isExempt()? ──Yes──▶ Skip
      │ No
      ▼
contextCache.add()          ← cache message for future context
      │
      ▼
ModerationEngine.evaluate() ← send message + context to Ollama
      │                        model picks one of 6 tools
      ▼
ToolExecutor.execute()      ← perform the Discord API action
      │
      ▼
ToolExecutor.postLog()      ← embed in #mod-log channel
      │
      ▼
 Channel notice (if actioned)
```

---

## Customising the rules

Edit the `SYSTEM_PROMPT` constant in `src/moderation.ts` to adjust:
- Which rules to enforce
- Severity thresholds
- How to handle context/repeat offenders
- Server-specific guidelines

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `DISCORD_TOKEN is required` | Set the env variable in `.env` |
| `Model not found` | Run `ollama pull <model>` |
| Bot doesn't see messages | Enable **Message Content Intent** in Dev Portal |
| Cannot ban/kick | Ensure bot role is above target roles in the hierarchy |
| Timeouts not working | Bot needs `Moderate Members` permission |
