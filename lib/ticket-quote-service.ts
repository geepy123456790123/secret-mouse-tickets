import type { getRawDb } from "@/db";
import { collectDisneyQuote } from "@/scripts/disney-regular-quote.mjs";
import { compareTicketQuotes, QUOTE_MAX_AGE_MS, type DisneyQuote, type QuoteInput } from "./ticket-quotes";

export type Offer = { eventPageUrl: string; ticketBookingUrl: string };

function quoteCacheKey(source: "regular" | "group", input: QuoteInput, offer: Offer) {
  // Include the referral as well as the shared storefront: distinct events can
  // use the same Disney booking path with different campaign terms.
  return JSON.stringify([source, source === "group" ? [offer.eventPageUrl, offer.ticketBookingUrl] : "retail", input]);
}

export async function loadTicketQuote(db: ReturnType<typeof getRawDb>, input: QuoteInput, offer: Offer, source: "regular" | "group", token?: string, cacheOnly = false, onProgress: (stage: string) => Promise<void> = async () => {}, refresh = false) {
    const cacheKey = quoteCacheKey(source, input, offer);
    const saved = await db.prepare("SELECT quote_json FROM ticket_quote_cache WHERE cache_key = ? AND expires_at > ?")
      .bind(cacheKey, new Date().toISOString()).first<{ quote_json: string }>();
    if (saved && !refresh) {
      try { return JSON.parse(saved.quote_json) as DisneyQuote; } catch { /* Recollect corrupt cache entries. */ }
    }
    if (cacheOnly) return null;
    if (!token) throw new Error("Ticket price collection is not configured.");
    const quote = await collectDisneyQuote(input, token, source === "group" ? offer : undefined, onProgress).catch((error: unknown) => {
      throw new Error(`${source}: ${error instanceof Error ? error.message : "Collection failed"}`);
    }) as DisneyQuote;
    // A failed collection never replaces a successful cached quote.
    await db.prepare("INSERT INTO ticket_quote_cache (cache_key, quote_json, expires_at) VALUES (?, ?, ?) ON CONFLICT(cache_key) DO UPDATE SET quote_json = excluded.quote_json, expires_at = excluded.expires_at")
      .bind(cacheKey, JSON.stringify(quote), new Date(Date.parse(quote.collectedAt) + QUOTE_MAX_AGE_MS).toISOString()).run();
    return quote;
}

export async function getCachedTicketComparison(db: ReturnType<typeof getRawDb>, input: QuoteInput, offer: Offer) {
  const [regular, group] = await Promise.all([
    loadTicketQuote(db, input, offer, "regular", undefined, true),
    loadTicketQuote(db, input, offer, "group", undefined, true),
  ]);
  return regular && group ? compareTicketQuotes(regular, group, input) : null;
}
