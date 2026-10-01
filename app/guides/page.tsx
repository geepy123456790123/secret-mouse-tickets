import type { Metadata } from "next";
import Link from "next/link";
import { MarketingHeader } from "@/components/marketing-header";
import { SiteFooter } from "@/components/site-footer";
import { ticketGuides } from "@/lib/ticket-guides";
import { GuideImage } from "@/components/guide-image";
const shareImage = { url: "https://secretmousetickets.com/images/guides/save-money-disney-world-tickets.webp", width: 1536, height: 1024, alt: ticketGuides[0].imageAlt };
import "./guides.css";

const title = "Disney World Ticket Savings Guides";
const description = "Practical help finding a better Disney World ticket deal: where to look, how to compare prices, and when to buy.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "https://secretmousetickets.com/guides" },
  openGraph: { title, description, url: "https://secretmousetickets.com/guides", images: [shareImage] },
  twitter: { card: "summary_large_image", title, description, images: [shareImage] },
};
export default function GuidesPage() {
  return <main className="brand-page polished-page ticket-guides min-h-screen">
    <MarketingHeader />
    <section className="guide-paper">
      <header className="guide-heading">
        <p className="guide-eyebrow">Before you buy your tickets</p>
        <h1>Save money on Disney World tickets.</h1>
        <p className="guide-intro">Disney tickets are a big purchase, especially when you&apos;re buying for the whole family. We&apos;ve put together the things we&apos;d check before paying: where to look for a discount, how to compare the prices, and whether it&apos;s worth waiting to book.</p>
      </header>
      <div className="guide-cards">{ticketGuides.map((guide, index) => <article key={guide.slug}>
        <Link href={`/guides/${guide.slug}`} tabIndex={-1} aria-hidden="true"><GuideImage slug={guide.slug} alt="" priority={index === 0} /></Link>
        <p className="guide-eyebrow">{index === 0 ? "Start here" : index === 1 ? "Compare your options" : "Before you book"}</p>
        <h2><Link href={`/guides/${guide.slug}`}>{guide.title}</Link></h2>
        <p>{guide.description}</p>
        <Link href={`/guides/${guide.slug}`} className="guide-read">Read the guide <span aria-hidden="true">→</span></Link>
      </article>)}</div>
      <p className="guide-source"><Link href="/disney-world-group-convention-tickets">Wondering how our group and convention ticket matches work? Read this first.</Link></p>
    </section>
    <SiteFooter />
  </main>;
}
