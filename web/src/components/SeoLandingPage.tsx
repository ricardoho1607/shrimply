import "@/app/globals.css";
import "@/components/landing/ocean-home.css";
import Link from "next/link";
import Cursor from "@/components/Cursor";
import FeatureExample from "@/components/FeatureExample";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { canonicalUrl } from "@/config/seo";
import { SITE_CONFIG } from "@/config/site";

export type SeoLandingPageProps = {
  path: string;
  eyebrow: string;
  showFinalCta?: boolean;
  title: string;
  intro: string;
  workflow?: Array<{
    step: string;
    title: string;
    body: string;
  }>;
  sections: Array<{
    title: string;
    body: string;
  }>;
  related: Array<{
    href: string;
    label: string;
    description?: string;
  }>;
  checklist?: string[];
  faqs?: Array<{
    question: string;
    answer: string;
  }>;
};

function renderHeroTitle(fullTitle: string) {
  if (fullTitle.includes(" for ")) {
    const parts = fullTitle.split(" for ");
    return (
      <>
        {parts[0]} <br />
        <span>for {parts.slice(1).join(" for ")}</span>
      </>
    );
  }
  if (fullTitle.includes(": ")) {
    const parts = fullTitle.split(": ");
    return (
      <>
        {parts[0]} <br />
        <span>{parts.slice(1).join(": ")}</span>
      </>
    );
  }
  return fullTitle;
}

export default function SeoLandingPage({
  path,
  eyebrow,
  showFinalCta = true,
  title,
  intro,
  workflow = [],
  sections,
  related,
  checklist = [],
  faqs = [],
}: SeoLandingPageProps) {
  const pageUrl = canonicalUrl(path);

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description: intro,
    url: pageUrl,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_CONFIG.name,
      url: canonicalUrl("/"),
    },
    about: [eyebrow, "Shrimp farming", "Aquaculture management", "Vannamei shrimp farming"],
    significantLink: related.map(link => canonicalUrl(link.href)),
    relatedLink: related.map(link => canonicalUrl(link.href)),
  };

  const softwareApplicationJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: `Shrimply ${eyebrow}`,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, Android",
    description: intro,
    url: pageUrl,
    isPartOf: {
      "@type": "SoftwareApplication",
      name: SITE_CONFIG.name,
      url: canonicalUrl("/shrimp-farm-management-software"),
    },
    featureList: [
      ...sections.map(section => section.title),
      ...checklist.slice(0, 5),
    ],
    offers: {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: canonicalUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: eyebrow,
        item: pageUrl,
      },
    ],
  };

  const faqJsonLd = faqs.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map(faq => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      }
    : null;

  const relatedPagesJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Related Shrimply pages for ${eyebrow}`,
    itemListElement: related.map((link, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: link.label,
      description: link.description,
      url: canonicalUrl(link.href),
    })),
  };

  return (
    <main className="ocean-home">
      <Cursor />
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {faqJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      ) : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(relatedPagesJsonLd) }}
      />

      {/* Hero Section styled with main landing page typography & layout */}
      <section className="hero wrap" style={{ minHeight: "auto", paddingTop: "35px", paddingBottom: "64px" }}>
        <div className="hero-copy">
          <h1>{renderHeroTitle(title)}</h1>
          <p>{intro}</p>
          <div className="hero-actions">
            <Link className="button" href="/auth/join?lang=en" prefetch={false}>
              Start for free
            </Link>
            <a className="text-link" href="#workflow">
              {workflow.length ? "See the workflow" : "See what you can record"} →
            </a>
          </div>
        </div>
        <FeatureExample path={path} />
      </section>

      {/* Core Capabilities */}
      <section id="features" className="section wrap">
        <div id={workflow.length ? undefined : "workflow"} className="section-heading">
          <h2>What you can record and review</h2>
        </div>
        <div className="capabilities" style={{ borderTop: "1px solid #e1ebf0", paddingTop: "40px" }}>
          {sections.map(section => (
            <article key={section.title} style={{ display: "flex", flexDirection: "column" }}>
              <h3 className="feature-title" style={{ marginBottom: "10px" }}>{section.title}</h3>
              <p>{section.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Farm Operational Workflow */}
      {workflow.length ? (
        <section id="workflow" className="section wrap workflow">
          <div className="section-heading"><h2>How the team uses it</h2></div>
          <div className="steps">
            {workflow.map((step, idx) => (
              <article key={step.step}>
                <div className="step-top">
                  <span>0{idx + 1}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* Checklist */}
      {checklist.length ? (
        <section className="section wrap">
          <div style={{ background: "#f3f8fc", border: "1px solid #dce8f0", borderRadius: "12px", padding: "40px 48px" }}>
            <div className="eyebrow">OPERATIONAL CHECKLIST</div>
            <h2 style={{ fontSize: "32px", margin: "16px 0 24px", fontWeight: 600, letterSpacing: "-1px", color: "#092232" }}>
              What this software helps your farm control
            </h2>
            <ul style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "16px", paddingLeft: "20px", color: "#365f7c", fontSize: "15px", fontWeight: 500, lineHeight: 1.6 }}>
              {checklist.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* FAQs */}
      {faqs.length ? (
        <section className="section wrap">
          <div className="section-heading">
            <div>
              <div className="eyebrow">QUESTIONS & ANSWERS</div>
              <h2>
                Frequently Asked Questions<br />
                <span>About {eyebrow}</span>
              </h2>
            </div>
            <p className="section-intro">
              Practical answers for shrimp farm operators and production managers.
            </p>
          </div>
          <div style={{ display: "grid", gap: "16px", borderTop: "1px solid #e1ebf0", paddingTop: "24px" }}>
            {faqs.map(faq => (
              <article key={faq.question} style={{ padding: "16px 0", borderBottom: "1px solid #edf3f7" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 650, color: "#092232", marginBottom: "10px" }}>{faq.question}</h3>
                <p style={{ color: "#586f7e", fontSize: "15px", lineHeight: 1.8, margin: 0 }}>{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {showFinalCta && (
        <section className="final-cta wrap">
          <div>
            <h2>Start recording a crop</h2>
          </div>
          <div className="final-actions">
            <Link className="button" href="/auth/join?lang=en" prefetch={false}>
              Start for free
            </Link>
            <span>Mobile in the field. Web in the office.</span>
          </div>
        </section>
      )}

      {/* Related Shrimply Solutions */}
      <section className="section wrap" style={{ paddingTop: 0, paddingBottom: "70px" }}>
        <div className="section-heading">
          <h2>Related guides and features</h2>
        </div>
        <div className="capabilities" style={{ borderTop: "none", paddingTop: 0, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
          {related.map(link => (
            <Link key={link.href} href={link.href} style={{ background: "#fff", border: "1px solid #e1ebf0", borderRadius: "10px", padding: "24px" }}>
              <h4>{link.label}</h4>
              <p>{link.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
