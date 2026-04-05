import type { Message, TextChannel } from "discord.js";
import type { ActionResult } from "../../../actions/executor";
import { shouldSendModerationNotice } from "./moderation-notice.validation";

export async function postModerationNotice(
  result: ActionResult,
  message: Message
): Promise<void> {
  if (!shouldSendModerationNotice(result)) {
    return;
  }

  try {
    await (message.channel as TextChannel).send({
      content: `Moderation action taken: ${result.description}`,
    });
  } catch {
    // Channel may be unavailable.
  }
}
