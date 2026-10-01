import type { TicketQuoteJob } from "./ticket-quote-workflow";

/** Bound browser usage: at most three exact combinations recently searched. */
export async function warmTicketQuotes(env: { DB: D1Database; TICKET_QUOTES: Workflow<TicketQuoteJob> }, scheduledTime: number) {
  const rows = await env.DB.prepare(`SELECT l.first_park_date, l.theme_park_days, l.guests_10_plus, l.guests_3_to_9,
    e.event_page_url, e.ticket_booking_url, MAX(l.created_at) AS last_search
    FROM leads l JOIN events e ON e.id=l.matched_event_id
    WHERE l.first_park_date >= date('now') AND l.created_at > datetime('now', '-6 hours')
      AND e.event_start_date > date('now') AND e.ticket_booking_url IS NOT NULL
    GROUP BY l.first_park_date,l.theme_park_days,l.guests_10_plus,l.guests_3_to_9,e.event_page_url,e.ticket_booking_url
    ORDER BY last_search DESC LIMIT 3`).all<{
      first_park_date: string; theme_park_days: number; guests_10_plus: number; guests_3_to_9: number;
      event_page_url: string; ticket_booking_url: string;
    }>();
  for (const [index, row] of (rows.results ?? []).entries()) {
    const id = `warm-${Math.floor(scheduledTime / 1200000)}-${index}`;
    await env.TICKET_QUOTES.createBatch([{ id, params: {
      leadId: id, prewarm: true,
      input: { startDate: row.first_park_date, ticketDays: row.theme_park_days, adults: row.guests_10_plus, children: row.guests_3_to_9 },
      offer: { eventPageUrl: row.event_page_url, ticketBookingUrl: row.ticket_booking_url },
    } }]);
  }
}
