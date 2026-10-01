import { env } from "cloudflare:workers";
import { ensureDatabase, getRawDb } from "@/db";
import type { TicketComparison } from "@/lib/ticket-quotes";
import type { TicketQuoteJob } from "@/worker/ticket-quote-workflow";

export async function GET(request: Request) {
  const respond = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  const leadId = new URL(request.url).searchParams.get("leadId");
  if (!leadId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(leadId)) {
    return respond({ error: "Invalid search." }, 400);
  }
  try {
    await ensureDatabase();
    const lead = await getRawDb().prepare("SELECT ticket_comparison_json, created_at FROM leads WHERE id = ? AND status = 'matched' AND first_park_date IS NOT NULL")
      .bind(leadId).first<{ ticket_comparison_json: string | null; created_at: string }>();
    if (!lead) return respond({ error: "Search not found." }, 404);
    if (lead.ticket_comparison_json) {
      const comparison = JSON.parse(lead.ticket_comparison_json) as TicketComparison;
      if (Date.parse(comparison.expiresAt) > Date.now()) return respond({ quoteStatus: "ready", comparison });
      return respond({ quoteStatus: "unavailable", comparison: null });
    }
    if (Date.now() - Date.parse(lead.created_at.replace(" ", "T") + "Z") > 5 * 60 * 1000) {
      return respond({ quoteStatus: "unavailable", comparison: null });
    }
    const job = await (env as typeof env & { TICKET_QUOTES: Workflow<TicketQuoteJob> }).TICKET_QUOTES.get(leadId);
    const { status } = await job.status();
    if (status === "complete") {
      // The job may have committed between our first DB read and status check.
      const latest = await getRawDb().prepare("SELECT ticket_comparison_json FROM leads WHERE id = ?")
        .bind(leadId).first<{ ticket_comparison_json: string | null }>();
      const comparison = latest?.ticket_comparison_json ? JSON.parse(latest.ticket_comparison_json) as TicketComparison : null;
      if (comparison && Date.parse(comparison.expiresAt) > Date.now()) return respond({ quoteStatus: "ready", comparison });
    }
    const pending = ["queued", "running", "waiting"].includes(status);
    const stages = await getRawDb().prepare("SELECT source, stage FROM ticket_quote_progress WHERE lead_id = ?").bind(leadId).all<{ source: string; stage: string }>();
    const scores: Record<string, number> = { "Connecting to Disney": 5, "Convention admission opened": 20, "Calendar loaded": 45, "Start date selected": 75, "Price verified": 100 };
    const progress = Math.min(95, Math.round((stages.results ?? []).reduce((sum, row) => sum + (scores[row.stage] ?? (row.stage.startsWith("Advancing") ? 50 : 5)), 0) / 2));
    const progressLabel = stages.results?.some(row => row.stage === "Retrying Disney connection") ? "Disney is taking longer than usual. Retrying automatically…"
      : progress >= 75 ? "Confirming prices and taxes…" : progress >= 35 ? "Checking your dates and party…" : "Connecting to Disney’s ticket prices…";
    // A completed job with no persisted comparison failed price validation.
    return respond({ quoteStatus: pending ? "pending" : "unavailable", comparison: null, progress, progressLabel });
  } catch {
    return respond({ error: "Unable to check prices right now." }, 503);
  }
}
