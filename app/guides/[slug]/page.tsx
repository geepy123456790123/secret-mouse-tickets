import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingHeader } from "@/components/marketing-header";
import { SiteFooter } from "@/components/site-footer";
import { ticketGuides, guidesCheckedDate } from "@/lib/ticket-guides";
import { GuideImage } from "@/components/guide-image";
import "../guides.css";

const siteUrl = "https://secretmousetickets.com";
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return ticketGuides.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = ticketGuides.find((item) => item.slug === slug);
  if (!guide) return {};
  const url = `${siteUrl}/guides/${slug}`;
  const image = { url: `${siteUrl}/images/guides/${slug}.webp`, width: 1536, height: 1024, alt: guide.imageAlt };
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: url },
    openGraph: { type: "article", title: guide.title, description: guide.description, url, images: [image] },
    twitter: { card: "summary_large_image", title: guide.title, description: guide.description, images: [image] },
  };
}
export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = ticketGuides.find((item) => item.slug === slug);
  if (!guide) notFound();
  const url = `${siteUrl}/guides/${slug}`;
  const schema = [
    {
      "@context": "https://schema.org", "@type": "Article",
      headline: guide.title, description: guide.description, url, mainEntityOfPage: url,
      image: `${siteUrl}/images/guides/${slug}.webp`,
      author: { "@type": "Organization", name: "Secret Mouse Tickets", url: siteUrl },
      publisher: { "@type": "Organization", name: "Secret Mouse Tickets", url: siteUrl },
      dateModified: guidesCheckedDate,
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: "Ticket savings guides", item: `${siteUrl}/guides` },
        { "@type": "ListItem", position: 3, name: guide.title, item: url },
      ],
    },
  ];
  return (
    <main className="brand-page polished-page ticket-guides min-h-screen">
      <MarketingHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <article className="guide-paper">
        <nav className="guide-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/guides">Ticket savings guides</Link></nav>
        <header className="guide-heading">
          <p className="guide-eyebrow">Disney World ticket advice</p>
          <h1>{guide.title}</h1>
          <p className="guide-byline">By Secret Mouse Tickets · Updated September 30, 2026</p>
          <p className="guide-intro">{guide.intro}</p>
        </header>
        <GuideImage slug={guide.slug} alt={guide.imageAlt} priority />
        <nav className="guide-contents" aria-label="In this guide">
          <h2>In this guide</h2>
          <ol>{guide.sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ol>
        </nav>
        <div className="guide-body">
          {guide.sections.map((section) => <section key={section.id} id={section.id}>
            <h2>{section.title}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.bullets ? <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul> : null}
            {section.link ? <p className="guide-source"><Link href={section.link.href}>{section.link.label} <span aria-hidden="true">↗</span></Link></p> : null}
          </section>)}
        </div>
        <aside className="guide-cta">
          <h2>Already know when you’re going?</h2>
          <p>Check your dates for free. If we find a matching ticket offer, you can see whether it makes sense for your family.</p>
          <Link href="/#check-dates">Check my dates</Link>
          <p className="guide-disclosure">Secret Mouse Tickets is an independent matching service and is not affiliated with Disney. Tickets are purchased separately from Disney.</p>
        </aside>
        <nav className="guide-related" aria-label="Related guides">
          <h2>You might also find these useful</h2>
          {ticketGuides.filter((item) => item.slug !== slug).map((item) => <Link key={item.slug} href={`/guides/${item.slug}`}>{item.title} <span aria-hidden="true">→</span></Link>)}
          <Link href="/disney-world-group-convention-tickets">How group and convention ticket offers work <span aria-hidden="true">→</span></Link>
        </nav>
      </article>
      <SiteFooter />
    </main>
  );
}
