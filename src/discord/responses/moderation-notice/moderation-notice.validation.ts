import type { ActionResult } from "../../../actions/executor";

export function shouldSendModerationNotice(result: ActionResult): boolean {
  return (
    result.success &&
    result.action !== "no_action" &&
    result.action !== "delete_message"
  );
}
