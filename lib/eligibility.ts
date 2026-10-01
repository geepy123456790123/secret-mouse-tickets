import { compareIsoDates, isIsoDate, todayIso } from "./dates";

export type EligibilityInput = {
  visitStartDate: string;
  visitEndDate: string;
  firstParkDate: string;
  themeParkDays: number;
  guests10Plus: number;
  guests3To9: number;
  email: string;
};

export type EventRecord = {
  id: number;
  event_page_url: string;
  info_banner_first: string;
  info_banner_second: string;
  event_start_date: string;
  event_end_date: string;
  valid_start_date: string;
  valid_end_date: string;
  destination: "disney_world" | "disneyland" | "unknown";
  ticket_prices_json: string | null;
  ticket_prices_collected_at: string | null;
  ticket_booking_url: string | null;
};

export type ValidationResult =
  | { ok: true; input: EligibilityInput }
  | { ok: false; error: string };

export function parseEligibilityInput(payload: unknown): ValidationResult {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Request body is required." };
  }

  const body = payload as Record<string, unknown>;
  const input: EligibilityInput = {
    visitStartDate: String(body.visitStartDate ?? ""),
    visitEndDate: String(body.visitEndDate ?? ""),
    firstParkDate: String(body.firstParkDate ?? body.visitStartDate ?? ""),
    themeParkDays: Number(body.themeParkDays),
    guests10Plus: Number(body.guests10Plus),
    guests3To9: Number(body.guests3To9),
    email: String(body.email ?? "").trim().toLowerCase(),
  };

  if (!isIsoDate(input.visitStartDate) || !isIsoDate(input.visitEndDate)) {
    return { ok: false, error: "Enter valid first and last park days." };
  }

  if (compareIsoDates(input.visitStartDate, input.visitEndDate) > 0) {
    return { ok: false, error: "Last park day must be on or after your first park day." };
  }

  if (input.visitStartDate < todayIso() || !isIsoDate(input.firstParkDate) ||
      input.firstParkDate < input.visitStartDate || input.firstParkDate > input.visitEndDate) {
    return { ok: false, error: "Choose future park dates with your first park day within the selected date range." };
  }

  if (!Number.isInteger(input.themeParkDays) || input.themeParkDays < 2 || input.themeParkDays > 10) {
    return { ok: false, error: "Choose 2 to 10 ticket days." };
  }
  const availableDays = Math.round((Date.parse(input.visitEndDate) - Date.parse(input.firstParkDate)) / 86400000) + 1;
  if (input.themeParkDays > availableDays) return { ok: false, error: "Ticket days cannot exceed the number of days between your first and last park days." };

  if (!Number.isInteger(input.guests10Plus) || input.guests10Plus < 0 || input.guests10Plus > 9) {
    return { ok: false, error: "Enter 0 to 9 guests ages 10+." };
  }

  if (!Number.isInteger(input.guests3To9) || input.guests3To9 < 0 || input.guests3To9 > 9) {
    return { ok: false, error: "Enter 0 to 9 children ages 3–9." };
  }
  if (input.guests10Plus + input.guests3To9 === 0) return { ok: false, error: "Add at least one guest who needs a ticket." };

  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  return { ok: true, input };
}

export function disqualificationReason(matchedEvent: EventRecord | null) {
  if (!matchedEvent) {
    return "Sorry, we couldn't find any savings for your visit.";
  }

  return null;
}
