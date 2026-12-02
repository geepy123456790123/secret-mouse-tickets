import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { sendTrustpilotReviewRequests } from "../lib/trustpilot-review-requests";

export class TrustpilotReviewWorkflow extends WorkflowEntrypoint<{
  DB: D1Database;
  TRUSTPILOT_REVIEW_URL?: string;
}> {
  async run(_event: WorkflowEvent<unknown>, step: WorkflowStep) {
    return step.do("Send eligible review invitations", async () => {
      const { considered, sent, failed } = await sendTrustpilotReviewRequests({
        db: this.env.DB,
        reviewUrl: this.env.TRUSTPILOT_REVIEW_URL?.trim() || undefined,
      });
      if (failed) {
        throw new Error(`${failed} of ${considered} review invitations failed.`);
      }
      return { considered, sent, failed };
    });
  }
}
