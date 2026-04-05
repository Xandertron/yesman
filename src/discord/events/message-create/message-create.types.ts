import type { ToolExecutor } from "../../../actions/executor";
import type { Config } from "../../../config/config";
import type { ContextCache } from "../../../moderation/context-cache";
import type { ModerationEngine } from "../../../moderation/moderation";

export interface MessageCreateDependencies {
  config: Config;
  engine: ModerationEngine;
  executor: ToolExecutor;
  contextCache: ContextCache;
  inFlight: Set<string>;
}
