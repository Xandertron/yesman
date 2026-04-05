import type { Message } from "discord.js";
import type { Config } from "../../../config/config";

export interface MessageExemptionInput {
  message: Message;
  config: Config;
}
