import type { Config } from "../../../config/config";
import type { ModerationEngine } from "../../../moderation/moderation";

export interface ReadyDependencies {
  config: Config;
  engine: ModerationEngine;
}
