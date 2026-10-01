import { PRICE_CENTS } from "./pricing";

export type QuoteInput = {
  startDate: string;
  ticketDays: number;
  adults: number;
  children: number;
};

export type DisneyQuote = QuoteInput & {
  source: "disney_retail" | "disney_group";
  sourceUrl: string;
  collectedAt: string;
  currency: "USD";
  ticketType: "one_park_per_day";
  adultUnitCents: number | null;
  childUnitCents: number | null;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  validThrough: string;
};

export type TicketComparison = {
  input: QuoteInput;
  regularCents: number;
  discountedCents: number;
  savingsCents: number;
  serviceFeeCents: number;
  netSavingsCents: number;
  collectedAt: string;
  expiresAt: string;
  validThrough: string;
};

export const QUOTE_MAX_AGE_MS = 30 * 60 * 1000;

/** Never compare catalog minimums, stale prices, different products or different parties. */
export function compareTicketQuotes(
  regular: DisneyQuote,
  discounted: DisneyQuote,
  input: QuoteInput,
  now = Date.now(),
): TicketComparison | null {
  if (!validQuote(regular, "disney_retail", input, now) ||
      !validQuote(discounted, "disney_group", input, now) ||
      regular.validThrough !== discounted.validThrough) return null;
  const collected = Math.min(Date.parse(regular.collectedAt), Date.parse(discounted.collectedAt));
  const savingsCents = regular.totalCents - discounted.totalCents;
  return {
    input, regularCents: regular.totalCents, discountedCents: discounted.totalCents,
    savingsCents, serviceFeeCents: PRICE_CENTS, netSavingsCents: savingsCents - PRICE_CENTS,
    collectedAt: new Date(collected).toISOString(),
    expiresAt: new Date(collected + QUOTE_MAX_AGE_MS).toISOString(),
    validThrough: regular.validThrough,
  };
}

function validQuote(quote: DisneyQuote, source: DisneyQuote["source"], input: QuoteInput, now: number) {
  if (!quote || quote.source !== source || quote.currency !== "USD" ||
      quote.ticketType !== "one_park_per_day" ||
      !Object.entries(input).every(([key, value]) => quote[key as keyof QuoteInput] === value)) return false;
  const collected = Date.parse(quote.collectedAt);
  if (!Number.isFinite(collected) || collected > now + 60000 || now - collected >= QUOTE_MAX_AGE_MS) return false;
  if (![quote.subtotalCents, quote.taxCents, quote.totalCents].every(n => Number.isSafeInteger(n) && n >= 0) ||
      quote.subtotalCents <= 0 || quote.subtotalCents + quote.taxCents !== quote.totalCents) return false;
  if (input.adults && (!Number.isSafeInteger(quote.adultUnitCents) || quote.adultUnitCents! <= 0)) return false;
  if (input.children && (!Number.isSafeInteger(quote.childUnitCents) || quote.childUnitCents! <= 0)) return false;
  if ((quote.adultUnitCents ?? 0) * input.adults + (quote.childUnitCents ?? 0) * input.children !== quote.subtotalCents) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(quote.validThrough) || quote.validThrough < input.startDate) return false;
  try {
    const url = new URL(quote.sourceUrl);
    if (url.protocol !== "https:" || url.hostname !== "disneyworld.disney.go.com") return false;
    return source === "disney_group" ? url.pathname.startsWith("/reservations/") : !url.pathname.startsWith("/reservations/");
  } catch { return false; }
}
