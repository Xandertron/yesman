import { Events } from "discord.js";
import type { Client, Message } from "discord.js";
import { isExemptMessage } from "../../guards/message-exemption";
import { postModerationLog } from "../../responses/moderation-log";
import { postModerationNotice } from "../../responses/moderation-notice";
import type { MessageCreateDependencies } from "./message-create.types";
import { getChannelName, stripSnowflakes } from "./message-create.validation";

export function registerMessageCreateEvent(
  client: Client,
  dependencies: MessageCreateDependencies
): void {
  client.on(Events.MessageCreate, async (message: Message) => {
    if (await isExemptMessage(message, dependencies.config)) {
      return;
    }

    const content = stripSnowflakes(message.content);
    if (!content) {
      return;
    }

    if (dependencies.inFlight.has(message.id)) {
      return;
    }

    dependencies.inFlight.add(message.id);

    try {
      const guild = message.guild!;
      const channelName = getChannelName(message);

      dependencies.contextCache.add(message.channelId, {
        id: message.id,
        authorId: message.author.id,
        authorTag: message.author.tag,
        content,
        timestamp: message.createdTimestamp,
      });

      const contextHistory = dependencies.contextCache.format(
        message.channelId,
        message.id
      );

      console.log(
        `[${guild.name} #${channelName}] Evaluating message from ${message.author.tag}: "${message.content.slice(0, 80)}"`
      );

      const toolCall = await dependencies.engine.evaluate({
        messageId: message.id,
        authorId: message.author.id,
        authorTag: message.author.tag,
        content,
        channelName,
        guildName: guild.name,
        contextHistory,
      });

      if (!toolCall) {
        console.warn("[Bot] Engine returned null - skipping.");
        return;
      }

      console.log(`[Bot] AI decision: ${toolCall.name}`, toolCall.arguments);

      const result = await dependencies.executor.execute(
        toolCall,
        message,
        guild,
        {
          trustedAuthorId: message.author.id,
          trustedMessageId: message.id,
        }
      );

      if (result.success) {
        console.log(`[Bot] ${result.description}`);
      } else {
        console.error(`[Bot] Action failed: ${result.error}`);
      }

      await postModerationLog(dependencies.config, result, guild, message);
      await postModerationNotice(result, message);
    } finally {
      dependencies.inFlight.delete(message.id);
    }
  });
}
