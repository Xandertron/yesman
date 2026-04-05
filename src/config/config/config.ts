import type { Config } from "./config.types";
import { buildRawConfig, parseConfig } from "./config.validation";

export function loadConfig(): Config {
  return parseConfig(buildRawConfig(process.env));
}
