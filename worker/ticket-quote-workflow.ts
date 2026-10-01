import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { loadTicketQuote, type Offer } from "../lib/ticket-quote-service";
import { compareTicketQuotes, type QuoteInput } from "../lib/ticket-quotes";

export type TicketQuoteJob = { leadId: string; input: QuoteInput; offer: Offer; prewarm?: boolean };

export class TicketQuoteWorkflow extends WorkflowEntrypoint<{
  DB: D1Database;
  BROWSERLESS_API_TOKEN?: string;
}, TicketQuoteJob> {
  async run(event: WorkflowEvent<TicketQuoteJob>, step: WorkflowStep) {
    const { leadId, input, offer } = event.payload;
    const options = { timeout: "2 minutes", retries: { limit: 1, delay: "2 seconds" } } as const;
    const collect = async (source: "regular" | "group", attempt: number) => {
      const progress = async (stage: string) => {
        if (event.payload.prewarm) return;
        await this.env.DB.prepare("INSERT INTO ticket_quote_progress (lead_id, source, stage, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(lead_id, source) DO UPDATE SET stage=excluded.stage, updated_at=excluded.updated_at")
          .bind(leadId, source, stage, new Date().toISOString()).run();
      };
      await progress(attempt > 1 ? "Retrying Disney connection" : "Connecting to Disney");
      try {
        const quote = await loadTicketQuote(this.env.DB, input, offer, source, this.env.BROWSERLESS_API_TOKEN, false, progress, event.payload.prewarm);
        await progress("Price verified");
        return quote;
      } catch (error) {
        await progress(attempt > 1 ? "Price unavailable" : "Retrying Disney connection");
        throw error;
      }
    };
    // Independent durable steps preserve separate retail/convention sessions.
    const [regular, group] = await Promise.all([
      step.do("regular Disney price", options, ctx => collect("regular", ctx.attempt)),
      step.do("convention Disney price", options, ctx => collect("group", ctx.attempt)),
    ]);
    return step.do("verify and save comparison", async () => {
      const comparison = regular && group ? compareTicketQuotes(regular, group, input) : null;
      if (!event.payload.prewarm) await this.env.DB.prepare("UPDATE leads SET ticket_comparison_json = ? WHERE id = ?")
        .bind(comparison ? JSON.stringify(comparison) : null, leadId).run();
      return { verified: Boolean(comparison) };
    });
  }
}
