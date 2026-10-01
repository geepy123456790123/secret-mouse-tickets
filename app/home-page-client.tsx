"use client";

import { PRICE_LABEL } from "@/lib/pricing";
import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  ShieldCheck,
  ChevronDown,
  ExternalLink,
  Mail,
  Quote,
  Search,
} from "lucide-react";
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { addDays, formatDate } from "@/lib/dates";
import { MarketingHeader } from "@/components/marketing-header";
import { homeFaqItems as faqItems } from "@/lib/homepage-copy";
import { SiteFooter } from "@/components/site-footer";
import type { TopBannerSettings } from "@/lib/site-settings";
import type { TicketComparison } from "@/lib/ticket-quotes";
import { SupportChat } from "./support-chat";

type EventSummary = {
  eventPageUrl: string;
  infoBannerFirst: string;
  eventStartDate: string;
  eventEndDate: string;
  validStartDate: string;
  validEndDate: string;

};

type EligibilityResult =
  | {
      outcome: "matched";
      leadId: string;
      comparison: TicketComparison | null;
      quoteStatus: "pending" | "ready" | "unavailable";
      progress?: number;
      progressLabel?: string;
      event: EventSummary;
    }
  | {
      outcome: "not_found";
      message: string;
    };

type Attribution = {
  visitId: string | null;
  sessionId: string | null;
  visitorId: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  landingPage: string | null;
  referrer: string | null;
  referrerDomain: string | null;
  gclid: string | null;
  fbclid: string | null;
  msclkid: string | null;
};

type PartnerLanding = {
  welcomeText: string;
  handle: string;
  couponCode: string;
  discountLabel: string;
};

const defaultForm = {
  visitStartDate: "",
  visitEndDate: "",
  themeParkDays: 3,
  guests10Plus: 2,
  guests3To9: 1,
  email: "",
};

const testimonials = [
  {
    name: "Megan R.",
    initials: "MR",
    amount: "$327",
    text: "Secret Mouse Tickets found an incredible discount for our family of four doing five days at WDW. We used their link, bought directly from Disney, and saved $327!",
    bg: "bg-[#ffbd38]",
  },
  {
    name: "Jason P.",
    initials: "JP",
    amount: "$312",
    text: "I had no idea these group and convention rates were out there. Our dates matched, and our Disney ticket savings were over $300.",
    bg: "bg-[#8f72f2]",
  },
  {
    name: "Priya S.",
    initials: "PS",
    amount: "$289",
    text: "We checked our dates on a whim and got the Disney ticket sale link after checkout. The process was clear, and we saved $289 buying from Disney.",
    bg: "bg-[#ff7f98]",
  },
];

export function HomePageClient({
  topBanner,
  partnerLanding,
}: {
  topBanner: TopBannerSettings;
  partnerLanding?: PartnerLanding;
}) {
  const [form, setForm] = useState(defaultForm);
  const [result, setResult] = useState<EligibilityResult | null>(null);
  const [status, setStatus] = useState<"idle" | "checking" | "checkout">("idle");
  const [error, setError] = useState("");
  const [couponCode, setCouponCode] = useState(partnerLanding?.couponCode ?? "");
  const matchCardRef = useRef<HTMLElement | null>(null);
  const matchedLeadId = result?.outcome === "matched" ? result.leadId : null;
  const pendingLeadId = result?.outcome === "matched" && result.quoteStatus === "pending" ? result.leadId : null;

  useEffect(() => {
    if (!pendingLeadId) return;
    const controller = new AbortController();
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    const update = (quoteStatus: "pending" | "ready" | "unavailable", comparison: TicketComparison | null = null) => {
      if (controller.signal.aborted) return;
      setResult(current => current?.outcome === "matched" && current.leadId === pendingLeadId
        ? { ...current, quoteStatus, comparison } : current);
    };
    const poll = async () => {
      if (Date.now() - started > 5 * 60 * 1000) { update("unavailable"); return; }
      try {
        const response = await fetch(`/api/ticket-quote?leadId=${encodeURIComponent(pendingLeadId)}`, {
          cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (!response.ok) throw new Error("Price status unavailable");
        const payload = await response.json() as { quoteStatus: "pending" | "ready" | "unavailable"; comparison: TicketComparison | null; progress?: number; progressLabel?: string };
        failures = 0;
        if (payload.quoteStatus !== "pending") { update(payload.quoteStatus, payload.comparison); return; }
        if (!controller.signal.aborted) setResult(current => current?.outcome === "matched" && current.leadId === pendingLeadId
          ? { ...current, progress: Math.max(current.progress ?? 0, payload.progress ?? 0), progressLabel: payload.progressLabel } : current);
      } catch {
        if (controller.signal.aborted) return;
        if (++failures >= 5) { update("unavailable"); return; }
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, 2500);
    };
    timer = setTimeout(poll, 1500);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [pendingLeadId]);

  const totalGuests = useMemo(
    () => Number(form.guests10Plus) + Number(form.guests3To9),
    [form.guests10Plus, form.guests3To9]
  );

  useEffect(() => {
    const attribution = getAttribution(partnerLanding);
    if (!attribution.visitId) {
      return;
    }

    void fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(attribution),
      keepalive: true,
    }).catch(() => undefined);
  }, [partnerLanding]);

  useEffect(() => {
    if (!matchedLeadId) return;

    const handle = window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        const matchCard = matchCardRef.current;
        if (!matchCard) return;

        const targetTop = matchCard.getBoundingClientRect().top + window.scrollY - 18;
        window.scrollTo({ top: Math.max(targetTop, 0), behavior: "smooth" });
      });
    }, 100);

    return () => window.clearTimeout(handle);
  }, [matchedLeadId]);

  function updateVisitStartDate(visitStartDate: string) {
    setForm((current) => ({
      ...current,
      visitStartDate,
      visitEndDate: /^\d{4}-\d{2}-\d{2}$/.test(visitStartDate)
        ? addDays(visitStartDate, 3)
        : current.visitEndDate,
    }));
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setStatus("checking");

    try {
      const response = await fetch("/api/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, firstParkDate: form.visitStartDate, attribution: getAttribution(partnerLanding) }),
        signal: AbortSignal.timeout(15000),
      });
      const payload = await response.json() as EligibilityResult & { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to search right now.");
        return;
      }
      setResult(payload);
    } catch {
      setError("We couldn’t finish your ticket search. Please try again.");
    } finally {
      setStatus("idle");
    }
  }

  async function startCheckout() {
    if (!result || result.outcome !== "matched") {
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Enter your email so we can deliver your Disney purchase link.");
      return;
    }
    setError("");
    setStatus("checkout");

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: result.leadId, couponCode, email: form.email }),
      });
      const payload = await response.json() as { checkoutUrl?: string; error?: string };
      if (!response.ok || !payload.checkoutUrl) {
        setError(payload.error ?? "Checkout is unavailable right now.");
        return;
      }
      window.location.href = payload.checkoutUrl;
    } catch {
      setError("Checkout could not be opened. Please try again.");
    } finally {
      setStatus("idle");
    }
  }

  return (
    <main className="brand-page polished-page home-redesign relative isolate min-h-screen">
      <MarketingHeader />
      {topBanner.enabled ? (
        <div className="promotion-wrap">
          <div
            className="promotion-banner"
            style={{ color: topBanner.textColor }}
          >
            {topBanner.prefix}{" "}
            <span style={{ color: topBanner.highlightColor }}>{topBanner.highlight}</span>{" "}
            {topBanner.suffix}
          </div>
        </div>
      ) : null}

      <section className="home-hero">
        <div className="hero-grid">
        <div className="hero-story">
          {partnerLanding ? (
            <div className="partner-welcome">
              <p>{partnerLanding.welcomeText}</p>
              <strong>
                Use code {partnerLanding.couponCode} for {partnerLanding.discountLabel}.
              </strong>
              <span>{partnerLanding.handle} sent you here to check your Disney World dates for free.</span>
            </div>
          ) : null}
          <div className="hero-copy">
            <a className="founder-eyebrow" href="#founders"><Image src="/grant-kristen-family-pixar-pier.jpg" alt="" width={42} height={42} unoptimized />Hi, we&apos;re Grant &amp; Kristen.</a>
            <h1>More Disney magic.<br /><span>Less ticket guesswork.</span></h1>
            <p className="hero-description">
              Save up to 20% off Disney&apos;s normal ticket prices with Group &amp; Convention offers matched to your dates.
              Check for free, then buy your park tickets directly from Disney.
            </p>
          </div>
          <div className="hero-price">
            <strong>{PRICE_LABEL} <span>one-time matching fee</span></strong>
            <p>Only if you find a match and choose to continue. Disney tickets are purchased separately.</p>
          </div>
          <div className="savings-guarantee">
            <ShieldCheck size={25} aria-hidden="true" />
            <div><strong>Save more than our fee. Guaranteed.</strong>
              <p>If you don&apos;t come out ahead after our service fee, we&apos;ll refund it. <Link href="/terms-of-service">See guarantee details</Link>.</p>
            </div>
          </div>
          <div className="hero-photo">
            <Image src="/secret-mouse-tickets-hero.jpg" alt="A family enjoying a sunny day on Main Street at Walt Disney World" width={1536} height={1024} unoptimized priority />
          </div>
        </div>

        <div className="hero-checker">
          <form
            onSubmit={submitForm}
            onChange={() => setResult(null)}
            id="check-dates"
            className="date-checker"
          >
            <div className="checker-heading">
              <h2>Find discounted Disney tickets for my dates</h2>
              <span className="rounded-full border-[3px] border-[#120f17] bg-[#d8c6ff] px-3 py-1 text-sm font-bold">
                {totalGuests} guests
              </span>
            </div>

            <p className="checker-intro">Free search · No email or payment details needed</p>

            <fieldset disabled={status !== "idle"} className="checker-fields min-w-0">
              <label className="grid gap-2 text-sm font-bold">
                First park day
                <input
                  type="date"
                  required
                  value={form.visitStartDate}
                  onChange={(event) => updateVisitStartDate(event.target.value)}
                  className="h-12 rounded-[14px] border-[3px] border-[#120f17] bg-[#fffaf0] px-3 text-base font-black"
                />
              </label>
              <label className="grid gap-2 text-sm font-bold">
                Last park day
                <input
                  type="date"
                  required
                  min={form.visitStartDate}
                  value={form.visitEndDate}
                  onChange={(event) => setForm({ ...form, visitEndDate: event.target.value })}
                  className="h-12 rounded-[14px] border-[3px] border-[#120f17] bg-[#fffaf0] px-3 text-base font-black"
                />
              </label>
              <label className="grid gap-2 text-sm font-bold">
                Ticket days
                <input
                  type="number"
                  min="2"
                  max="10"
                  required
                  value={form.themeParkDays}
                  onChange={(event) =>
                    setForm({ ...form, themeParkDays: Number(event.target.value) })
                  }
                  className="h-12 rounded-[14px] border-[3px] border-[#120f17] bg-[#fffaf0] px-3 text-base font-semibold"
                />
              </label>
              <label className="grid gap-2 text-sm font-bold">
                Adults (ages 10+)
                <input
                  type="number"
                  min="0"
                  max="9"
                  required
                  value={form.guests10Plus}
                  onChange={(event) =>
                    setForm({ ...form, guests10Plus: Number(event.target.value) })
                  }
                  className="h-12 rounded-[14px] border-[3px] border-[#120f17] bg-[#fffaf0] px-3 text-base font-semibold"
                />
              </label>
              <label className="grid gap-2 text-sm font-bold">
                Children (ages 3–9)
                <input
                  type="number"
                  min="0"
                  max="9"
                  required
                  value={form.guests3To9}
                  onChange={(event) =>
                    setForm({ ...form, guests3To9: Number(event.target.value) })
                  }
                  className="h-12 rounded-[14px] border-[3px] border-[#120f17] bg-[#fffaf0] px-3 text-base font-semibold"
                />
              </label>
            </fieldset>

            <button
              type="submit"
              disabled={status === "checking"}
              className="mt-5 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[16px] border-4 border-[#120f17] bg-[#ffbd38] px-5 text-lg font-bold text-[#120f17] shadow-[5px_5px_0_#120f17] transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#120f17] disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Search size={20} aria-hidden="true" />
              {status === "checking" ? "Checking your dates…" : "Find my Disney ticket offer"}
            </button>
            {status === "checking" && <p role="status" className="mt-3 text-center text-sm">Finding offers for your dates…</p>}
            <p className="mt-3 text-center text-sm font-bold leading-6 text-[#3e304d]">
              Ticket days are the number of days you’ll visit a park between these dates. Compare 2–10 day tickets for one park per day. Children under 3 don’t need tickets. Our {PRICE_LABEL} fee applies only if you continue.
            </p>
          </form>

          {error && (
            <p className="rounded-[18px] border-4 border-[#120f17] bg-[#ffdfe7] px-4 py-3 text-sm font-bold text-[#120f17] shadow-[5px_5px_0_#120f17]">
              {error}
            </p>
          )}

          {result?.outcome === "not_found" && (
            <section className="rounded-[20px] border-4 border-[#120f17] bg-white p-5 shadow-[6px_6px_0_#120f17]">
              <p className="text-lg font-bold">{result.message}</p>
            </section>
          )}

          {result?.outcome === "matched" && (
            <section
              ref={matchCardRef}
              className="matched-offer relative overflow-hidden rounded-[24px] border-4 border-[#120f17] bg-[#efe8ff] p-5 shadow-[8px_8px_0_#120f17]"
            >
              <div className="relative z-10">
              <p className="inline-flex items-center gap-2 rounded-full border-[3px] border-[#120f17] bg-white px-3 py-2 text-sm font-bold text-[#5d45b5]">
                <BadgeCheck size={17} aria-hidden="true" />
                Disney ticket offer
              </p>
              <h2 className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">
                We found a Disney ticket offer for your dates.
              </h2>

              {result.comparison ? <TicketPriceComparison comparison={result.comparison} /> : result.quoteStatus === "pending" ? (
                <div className="mt-4 rounded-[18px] border-[3px] border-[#120f17] bg-white p-4" role="status" aria-live="polite">
                  <p className="flex items-center gap-3 font-bold"><span aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin rounded-full border-[3px] border-[#efe8ff] border-t-[#5d45b5] motion-reduce:animate-none" />Checking Disney prices for your party…</p>
                  <div className="ticket-price-progress" role="progressbar" aria-label="Disney price verification" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.progress ?? 0} aria-valuetext={result.progressLabel ?? "Connecting to Disney"}>
                    <div className="ticket-price-progress-fill" style={{ width: `${Math.max(5, result.progress ?? 0)}%` }} />
                  </div>
                  <p className="mt-2 text-sm font-semibold">{result.progressLabel ?? "Connecting to Disney’s ticket prices…"}</p>
                  <p className="mt-2 text-sm">Your comparison will appear here automatically. We’re confirming both ticket prices and taxes before you decide whether to continue.</p>
                </div>
              ) : (
                <div className="mt-4 rounded-[18px] border-[3px] border-[#120f17] bg-white p-4" role="status">
                  <p className="font-bold">Your dates match an offer, but we couldn’t confirm the exact ticket prices.</p>
                  <p className="mt-2 text-sm">Please search again to see a verified comparison before you pay.</p>
                </div>
              )}

              {result.comparison && result.comparison.netSavingsCents > 0 && <>
              <div className="mt-4 grid grid-cols-1 gap-3">
                <MatchStep number="1" text={`Pay our one-time ${PRICE_LABEL} matching fee.`} />
                <MatchStep number="2" text="Receive your matched Disney sale-page link by email." />
                <MatchStep number="3" text="Buy your park tickets directly from Disney." />
              </div>

              <label className="mt-5 grid gap-2 text-sm font-bold">
                Email for your Disney purchase link
                <input type="email" autoComplete="email" required value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  className="h-12 w-full rounded-[14px] border-[3px] border-[#120f17] bg-white px-3 text-base"
                  placeholder="you@example.com" />
              </label>
              <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                <label className="grid gap-2 text-sm font-bold">
                  Coupon Code
                  <input
                    value={couponCode}
                    onChange={(event) => setCouponCode(event.target.value)}
                    className="h-12 rounded-[14px] border-[3px] border-[#120f17] bg-white px-3 text-base font-semibold uppercase"
                    placeholder={partnerLanding?.couponCode ?? "Optional"}
                  />
                </label>
                <button
                  type="button"
                  onClick={startCheckout}
                  disabled={status === "checkout"}
                  className="inline-flex h-12 items-center justify-center gap-2 self-end rounded-[16px] border-4 border-[#120f17] bg-[#8f72f2] px-5 font-bold text-white shadow-[5px_5px_0_#120f17] transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#120f17] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <ExternalLink size={18} aria-hidden="true" />
                  {status === "checkout" ? "Opening..." : `Get my Disney link — ${PRICE_LABEL}`}
                </button>
              </div>
              <p className="mt-3 text-center text-xs font-bold leading-5 text-[#3e304d]">
                One-time fee. No subscription. Secure payment through Square or PayPal.
              </p>
              </>}
              </div>
            </section>
          )}

          <section className="purchase-reassurance" aria-label="How your purchase works">
            <CompactBenefit icon={<BadgeCheck size={19} aria-hidden="true" />} iconBackground="bg-[#f1ecf8]" text="Your park tickets come directly from Disney." />
            <CompactBenefit icon={<Mail size={19} aria-hidden="true" />} iconBackground="bg-[#f1ecf8]" text="Your matched purchase link is delivered by email." />
          </section>
          <p className="service-note">
            Independent matching service. Not affiliated with Disney.
            Offer eligibility, pricing, and park reservations are subject to Disney&apos;s terms.
          </p>
        </div>
        </div>
      </section>

      <section id="founders" className="founder-section" aria-labelledby="founder-heading">
        <div className="section-container founder-layout">
          <div className="founder-family-photo">
            <Image src="/grant-kristen-family-pixar-pier.jpg" alt="Grant and Kristen with their two daughters at Pixar Pier in Disney California Adventure" width={2160} height={1440} unoptimized />
          </div>
          <div className="founder-copy">
            <p className="section-label">The family behind the search</p>
            <h2 id="founder-heading">We found these offers for our family. Now we look for yours.</h2>
            <p>We&apos;re Grant and Kristen—healthcare professionals, parents of two, and longtime Disney World visitors. We discovered Disney&apos;s Group &amp; Convention ticket offers through conferences and continuing education events at Disney World that we frequently attend for work. We&apos;ve used these special ticket offers, available for specific park visit dates, to help our family and friends save on park tickets and want to help you do the same.</p>
            <p>We built Secret Mouse Tickets to find offers that match your travel dates. Searching is free. If we find a match, you&apos;ll see the ticket prices and estimated savings after our {PRICE_LABEL} fee before deciding whether to continue. If you do, we email you the offer link and you buy your tickets directly from Disney.</p>
            <a href="#check-dates" className="founder-link">See if your dates match <Search size={18} aria-hidden="true" /></a>
          </div>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="section-container">
          <div className="section-heading"><p className="section-label">A simpler way to plan</p><h2>From your dates to Disney&apos;s checkout.</h2></div>
          <div className="how-steps">
            <div><span className="step-number">01</span><h3>Check your dates</h3><p>Enter your travel dates and party details. We check active ticket offer windows.</p></div>
            <div><span className="step-number">02</span><h3>Compare your ticket prices</h3><p>See your whole-party ticket prices and what you could save after our {PRICE_LABEL} fee before choosing to continue.</p></div>
            <div><span className="step-number">03</span><h3>Buy directly from Disney</h3><p>Review Disney&apos;s prices and offer terms, then purchase your park tickets on Disney&apos;s site.</p></div>
          </div>
        </div>
      </section>

      <section className="stories-section">
        <div className="mx-auto w-full max-w-7xl px-5 pb-16 pt-3 lg:px-8 lg:pb-20 lg:pt-4">
        <div className="section-heading">
          <p className="section-label">Customer stories</p>
          <h2>A little planning. More room in the budget.</h2>
          <p>Individual customer experiences. Savings vary by dates and tickets.</p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <article key={testimonial.name} className="testimonial-card">
              <div className="cartoon-panel relative min-h-[220px] rounded-[24px] bg-white p-5">
                <div className="relative z-10">
                  <div className="mb-4 flex items-center gap-2">
                    <Quote className="text-[#b8afc4]" size={34} aria-hidden="true" />
                  </div>
                  <p className="text-base font-semibold leading-7 text-[#6a6170]">
                    &ldquo;{testimonial.text}&rdquo;
                  </p>
                  <p className="mt-5 inline-flex rounded-full border-[3px] border-[#120f17] bg-[#fff7de] px-3 py-1 text-sm font-black text-[#5d45b5]">
                    Savings: {testimonial.amount}
                  </p>
                </div>
              </div>

              <div className="ml-8 flex items-center gap-4">
                <span
                  className={`inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-[#120f17] ${testimonial.bg} text-xl font-black text-white shadow-[4px_4px_0_#120f17]`}
                >
                  {testimonial.initials}
                </span>
                <div>
                  <h3 className="text-xl font-black text-[#5d45b5]">{testimonial.name}</h3>
                  <p className="text-sm font-bold text-[#6a6170]">Secret Mouse Tickets customer</p>
                </div>
              </div>
            </article>
          ))}
        </div>
        </div>
      </section>

      <section className="faq-section" id="faq">
        <div className="mx-auto w-full max-w-7xl px-5 pb-8 lg:px-8 lg:pb-12">
        <div className="faq-layout">
          <div className="faq-heading">
            <p className="section-label">Before you book</p>
            <h2 className="mt-2 text-2xl font-bold leading-tight text-[#120f17]">
              Good questions. Clear answers.
            </h2>
          </div>

          <div className="faq-list">
            {faqItems.map((item, index) => (
              <details
                key={item.question}
                open={index === 0}
                className="group rounded-[18px] border-[3px] border-[#120f17] bg-[#fffaf0] px-4 py-3"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-black text-[#120f17] marker:content-none">
                  <span>{item.question}</span>
                  <ChevronDown
                    size={20}
                    strokeWidth={3}
                    className="shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 text-sm font-semibold leading-6 text-[#3e304d]">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-3 border-t-[3px] border-[#120f17] pt-5 text-sm font-black text-[#5d45b5]">
            <Link
              href="/how-it-works"
              className="underline decoration-2 underline-offset-4"
            >
              How it works
            </Link>
            <Link
              href="/disney-world-group-convention-tickets"
              className="underline decoration-2 underline-offset-4"
            >
              Group &amp; Convention Tickets Explained
            </Link>
          </div>
        </div>
        </div>
      </section>
      <section className="final-cta section-container">
        <div><h2>Start with your dates.</h2><p>Your date check is free. You decide what happens next.</p></div>
        <a className="primary-link" href="#check-dates">Check my dates — free <Search size={18} aria-hidden="true" /></a>
      </section>
      <div className="marketing-footer"><p>Secret Mouse Tickets · Independent matching service</p>

        <SiteFooter compact className="max-w-[calc(100%-2.5rem)]" />
      </div>
      <SupportChat />
    </main>
  );
}

function TicketPriceComparison({ comparison: q }: { comparison: TicketComparison }) {
  const dollars = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
  return <div className="mt-4 rounded-[18px] border-[3px] border-[#120f17] bg-white p-4">
    <div className="pb-4">
      <p className="text-lg font-bold text-[#3e304d]">{q.input.ticketDays}-day tickets</p>
      <p className="mt-1 text-sm text-[#6a6170]">1 park per day</p>
      <dl className="mt-4 grid gap-3 text-sm leading-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <dt className="text-[#6a6170]">Guests ages 10+</dt>
          <dd className="font-bold text-[#3e304d]">{q.input.adults}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <dt className="text-[#6a6170]">Children ages 3–9</dt>
          <dd className="font-bold text-[#3e304d]">{q.input.children}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pt-3">
          <dt className="text-[#6a6170]">First park day</dt>
          <dd className="font-bold text-[#3e304d]">{formatDate(q.input.startDate)}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <dt className="text-[#6a6170]">Use by</dt>
          <dd className="font-bold text-[#3e304d]">{formatDate(q.validThrough)}</dd>
        </div>
      </dl>
    </div>
    <dl className="mt-5 grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><dt>Disney Group &amp; Convention price</dt><dd className="text-2xl font-black text-[#5d45b5]">{dollars(q.discountedCents)}</dd></div>
      <div className="flex flex-wrap items-baseline justify-between gap-2"><dt>Regular Disney price</dt><dd className="text-xl font-bold">{dollars(q.regularCents)}</dd></div>
    </dl>
    <div className="mt-5 rounded-xl bg-[#efe8ff] p-4">
      <p className="text-xl font-black">{q.savingsCents > 0 ? `You could save ${dollars(q.savingsCents)}` : "No ticket savings for this selection"}</p>
      <p className="mt-1 text-sm">{q.netSavingsCents > 0 ? `${dollars(q.netSavingsCents)} after our ${dollars(q.serviceFeeCents)} one-time fee.` : "This offer doesn’t save you money after our fee. Try different dates or ticket days."}</p>
    </div>
    <p className="mt-3 text-xs leading-5">Totals for your whole party, including Disney ticket tax. Prices checked {new Date(q.collectedAt).toLocaleString("en-US")}.</p>
    <p className="mt-2 text-xs leading-5">Disney uses demand-based ticket pricing, so prices may fluctuate. Your final ticket price is confirmed when you purchase directly from Disney.</p>
    <p className="mt-2 text-xs leading-5">Any coupon reduces your service fee at checkout.</p>
  </div>;
}

function CompactBenefit({
  icon,
  iconBackground,
  text,
}: {
  icon: ReactNode;
  iconBackground: string;
  text: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] border-[#120f17] ${iconBackground}`}
      >
        {icon}
      </span>
      <p className="text-sm font-black leading-6 text-[#3e304d]">{text}</p>
    </div>
  );
}

function MatchStep({ number, text }: { number: string; text: string }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-[16px] border-[3px] border-[#120f17] bg-white p-3">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#8f72f2] text-sm font-black text-white">
        {number}
      </span>
      <p className="min-w-0 flex-1 text-sm font-bold leading-5 text-[#3e304d]">{text}</p>
    </div>
  );
}

function getAttribution(partnerLanding?: PartnerLanding): Attribution {
  if (typeof window === "undefined") {
    return {
      visitId: null,
      sessionId: null,
      visitorId: null,
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      utmContent: null,
      utmTerm: null,
      landingPage: null,
      referrer: null,
      referrerDomain: null,
      gclid: null,
      fbclid: null,
      msclkid: null,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const referrer = normalizeAttributionValue(document.referrer);
  const landingPage = normalizeAttributionValue(`${window.location.pathname}${window.location.search}`);
  const partnerSlug = partnerLanding?.handle.replace(/^@/, "").toLowerCase();

  return {
    visitId: getPersistentId("smt_visit_id", window.sessionStorage),
    sessionId: getPersistentId("smt_session_id", window.sessionStorage),
    visitorId: getPersistentId("smt_visitor_id", window.localStorage),
    utmSource: normalizeAttributionValue(params.get("utm_source")) ?? (partnerLanding ? "instagram" : null),
    utmMedium: normalizeAttributionValue(params.get("utm_medium")) ?? (partnerLanding ? "influencer" : null),
    utmCampaign:
      normalizeAttributionValue(params.get("utm_campaign")) ??
      (partnerSlug ? `partner_${partnerSlug}` : null),
    utmContent: normalizeAttributionValue(params.get("utm_content")) ?? partnerSlug ?? null,
    utmTerm: normalizeAttributionValue(params.get("utm_term")),
    gclid: normalizeAttributionValue(params.get("gclid")),
    fbclid: normalizeAttributionValue(params.get("fbclid")),
    msclkid: normalizeAttributionValue(params.get("msclkid")),
    landingPage,
    referrer,
    referrerDomain: getReferrerDomain(referrer),
  };
}

function normalizeAttributionValue(value: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, 500) : null;
}

function getPersistentId(key: string, storage: Storage) {
  const existing = storage.getItem(key);
  if (existing) {
    return existing;
  }

  const next = crypto.randomUUID();
  storage.setItem(key, next);
  return next;
}

function getReferrerDomain(referrer: string | null) {
  if (!referrer) {
    return null;
  }

  try {
    return normalizeAttributionValue(new URL(referrer).hostname.replace(/^www\./, ""));
  } catch {
    return null;
  }
}
