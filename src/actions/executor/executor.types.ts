import type { ToolName } from "../../tools/definitions";

export interface ActionResult {
  success: boolean;
  action: ToolName;
  description: string;
  error?: string;
}

export interface ExecutionContext {
  trustedAuthorId: string;
  trustedMessageId: string;
}
