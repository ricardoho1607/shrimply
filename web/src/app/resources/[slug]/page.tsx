import RecordResourceWithShrimply from "@/components/RecordResourceWithShrimply";
import ResourceKeyTakeaways from "@/components/ResourceKeyTakeaways";
import { bioflocRoundTankSlug } from "@/data/bioflocRoundTank";
import "@/app/globals.css";
import type { Metadata } from "next";
import Image from "@/components/ResourceImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import StockingDensityCalculator from "@/components/StockingDensityCalculator";
import ShrimpFeedCalculator from "@/components/ShrimpFeedCalculator";
import { resourceLanguagePaths, canonicalUrl, seoMetadata } from "@/config/seo";
import { SITE_CONFIG } from "@/config/site";
import { ammoniaSlug } from "@/data/shrimpPondAmmonia";
import { vannameiSeedSelectionSlug } from "@/data/vannameiSeedSelection";
import { vannameiProbioticsSlug } from "@/data/vannameiProbiotics";
import { getResourceArticle, resourceArticles } from "@/data/resourceLibrary";

type ResourcePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const stripSubtitle = (title: string) => title.split(":")[0];

const renderInlineLinks = (text: string): React.ReactNode => {
  if (!text.includes("[") || !text.includes("](") || !text.includes(")")) {
    return text;
  }

  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    const [fullMatch, linkText, href] = match;
    const matchIndex = match.index;

    if (matchIndex > lastIndex) {
      parts.push(text.substring(lastIndex, matchIndex));
    }

    const isExternal = href.startsWith("http://") || href.startsWith("https://");
    if (isExternal) {
      parts.push(
        <a
          key={matchIndex}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "var(--navy)", fontWeight: 600, textDecoration: "underline" }}
        >
          {linkText}
        </a>
      );
    } else {
      parts.push(
        <Link
          key={matchIndex}
          href={href}
          style={{ color: "var(--navy)", fontWeight: 600, textDecoration: "underline" }}
        >
          {linkText}
        </Link>
      );
    }

    lastIndex = matchIndex + fullMatch.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts;
};

const relatedFeatureLabels: Record<string, string> = {
  "/shrimp-farm-management-software": "Shrimp farm management software",
  "/vannamei-shrimp-farming-app": "Vannamei shrimp farming app",
  "/shrimp-feed-management-software": "Shrimp feed management software",
  "/shrimp-water-quality-monitoring-software": "Shrimp water quality monitoring software",
  "/shrimp-growth-sampling-software": "Shrimp growth and sampling software",
  "/features/feed-inventory": "Shrimp feed inventory tracking",
  "/features/water-quality-monitoring": "Shrimp pond water quality monitoring",
  "/features/growth-sampling": "Shrimp growth sampling and MBW tracking",
  "/features/shrimp-harvest-tracking": "Shrimp harvest tracking software",
  "/features/shrimp-farm-finance": "Shrimp farm finance tracking",
  "/features/disease-alerts": "Shrimp disease alerts and biosecurity",
  "/resources": "Shrimp farming resources library",
};

const buildArticleFaqs = (article: NonNullable<ReturnType<typeof getResourceArticle>>) => {
  if (article.faqs?.length) {
    return article.faqs;
  }

  const topic = stripSubtitle(article.title).toLowerCase();
  const primaryTag = article.tags?.[0] ?? article.section.toLowerCase();
  const firstSection = article.sections[0];

  return [
    {
      question: `What is ${topic}?`,
      answer: firstSection
        ? `${firstSection.body[0]} ${article.takeaways[0]}`
        : article.description,
    },
    {
      question: `Why does ${primaryTag} matter for shrimp farmers?`,
      answer: article.takeaways.join(" "),
    },
    {
      question: `What should farmers review when managing ${primaryTag}?`,
      answer: article.checklist.join(" "),
    },
  ];
};

export function generateStaticParams() {
  return resourceArticles.map(article => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({ params }: ResourcePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getResourceArticle(slug);

  if (!article) {
    return {};
  }

  const metadata = seoMetadata({
    path: `/resources/${article.slug}`,
    title: article.seoTitle ?? `${article.title} | Shrimply Resources`,
    description: article.seoDescription ?? article.description,
  });

  if (!article.image) {
    return metadata;
  }

  const imageUrl = `${SITE_CONFIG.url}${article.image.src}`;
  const includeLocalizedSocialMetadata = article.slug === bioflocRoundTankSlug || article.slug === "vannamei-stocking-density" || article.slug === ammoniaSlug || article.slug === vannameiSeedSelectionSlug || article.slug === vannameiProbioticsSlug;

  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      ...((includeLocalizedSocialMetadata || article.slug === "slow-shrimp-growth-adg-troubleshooting") && {
        alternateLocale: ["id_ID", "vi_VN", "th_TH"],
      }),
      images: [
        {
          url: imageUrl,
          width: article.image.width,
          height: article.image.height,
          alt: article.image.alt,
        },
      ],
    },
    twitter: {
      ...metadata.twitter,
      images: [includeLocalizedSocialMetadata ? { url: imageUrl, alt: article.image.alt } : imageUrl],
    },
  };
}

export default async function ResourceArticlePage({ params }: ResourcePageProps) {
  const { slug } = await params;
  const article = getResourceArticle(slug);

  if (!article) {
    notFound();
  }

  const relatedArticles = resourceArticles
    .filter(item => item.slug !== article.slug
      && (article.relatedArticleSlugs?.includes(item.slug) ?? item.section === article.section))
    .slice(0, 2);
  const primaryRelatedLabel = relatedFeatureLabels[article.relatedFeature.href] ?? article.relatedFeature.label;
  const relatedInternalLinks = article.relatedLinks ?? [
    {
      href: article.relatedFeature.href,
      label: primaryRelatedLabel,
      description: article.relatedFeature.href === "/resources"
        ? "Browse more Shrimply guides for feed, water quality, growth, disease, harvest, and finance workflows."
        : `Explore how ${primaryRelatedLabel.toLowerCase()} connects with this farm guide in Shrimply.`,
    },
    ...relatedArticles.map(related => ({
      href: `/resources/${related.slug}`,
      label: related.title,
      description: related.description,
    })),
  ];
  if (!article.relatedLinks && !relatedInternalLinks.some(link => link.href === "/resources")) {
    relatedInternalLinks.push({
      href: "/resources",
      label: "Shrimp farming resources library",
      description: "Browse more practical Shrimply guides for vannamei farm operations and management.",
    });
  }
  const faqs = buildArticleFaqs(article);
  const authorByline = `Written by ${article.author?.name ?? "Shrimply Technical Operations Team"}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    url: canonicalUrl(`/resources/${article.slug}`),
    inLanguage: "en",
    author: {
      "@type": article.author?.type ?? "Person",
      url: article.author?.type === "Organization" && article.authorHref ? canonicalUrl(article.authorHref) : undefined,
      name: article.author?.name ?? "Shrimply Technical Operations Team",
      jobTitle: article.author?.type === "Organization" ? undefined : article.author?.role ?? "Aquaculture Specialists",
    },
    editor: article.reviewer ? {
      "@type": "Person",
      name: article.reviewer.name,
      jobTitle: article.reviewer.role,
      description: article.reviewer.credentials,
    } : undefined,
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_CONFIG.url}/shrimplylogo_v2.png`,
      },
    },
    mainEntityOfPage: canonicalUrl(`/resources/${article.slug}`),
    about: [article.section, "Shrimp farming", "Vannamei shrimp farming", "Aquaculture management"],
    keywords: article.tags,
    relatedLink: relatedInternalLinks.map(link => canonicalUrl(link.href)),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt ?? article.publishedAt,
    image: article.image ? `${SITE_CONFIG.url}${article.image.src}` : undefined,
  };
  const faqJsonLd = {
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
        name: "Resources",
        item: canonicalUrl("/resources"),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: canonicalUrl(`/resources/${article.slug}`),
      },
    ],
  };
  const relatedPagesJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Related Shrimply pages for ${article.title}`,
    itemListElement: relatedInternalLinks.map((link, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: link.label,
      description: link.description,
      url: canonicalUrl(link.href),
    })),
  };

  const webAppJsonLd = article.slug === "vannamei-stocking-density" ? {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Vannamei Shrimp Stocking Density & Biomass Calculator",
    applicationCategory: "BusinessApplication",
    operatingSystem: "All",
    browserRequirements: "Requires JavaScript",
    url: canonicalUrl(`/resources/${article.slug}#calculator`),
    description: "Free interactive aquaculture calculator for shrimp farmers to calculate PL stocking counts, expected harvest biomass, aeration horsepower, and carrying capacity.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  } : article.slug === "vannamei-feeding-rate" ? {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Vannamei Shrimp Feed Calculator & Feeding Rate Table",
    applicationCategory: "BusinessApplication",
    operatingSystem: "All",
    browserRequirements: "Requires JavaScript",
    url: canonicalUrl(`/resources/${article.slug}#calculator`),
    description: "Free interactive aquaculture calculator to estimate Pacific white shrimp daily feed rations, per-meal distribution, and feed tray allocations from biomass and body weight.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  } : null;

  const articleImage = article.image ? (
    <Image
      src={article.image.src}
      alt={article.image.alt}
      width={article.image.width}
      height={article.image.height}
      loading={article.imageBeforeQuickAnswer ? "eager" : undefined}
      style={{
        width: "100%",
        aspectRatio: "16 / 9",
        height: "auto",
        maxHeight: article.slug === vannameiProbioticsSlug ? "340px" : undefined,
        objectFit: "cover",
        border: "1px solid var(--slate)",
        borderRadius: "18px",
        marginTop: article.imageBeforeQuickAnswer ? undefined : "48px",
        marginBottom: article.imageBeforeQuickAnswer ? "24px" : undefined,
        boxShadow: "0 24px 64px rgba(13, 33, 55, 0.10)",
      }}
    />
  ) : null;

  return (
    <main>
      <Cursor />
      <Navbar articlePaths={resourceLanguagePaths(article.slug)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {relatedInternalLinks.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(relatedPagesJsonLd) }}
        />
      )}
      {webAppJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }}
        />
      ) : null}

      <article style={{ background: "var(--off-white)" }}>
        <header className="section" style={{ paddingBottom: "72px", minHeight: "72vh", display: "flex", alignItems: "center" }}>
          <div className="container" style={{ maxWidth: "1040px" }}>
            <Link href="/resources" className="eyebrow" style={{ display: "inline-block", marginBottom: "24px" }}>
              Shrimply Resources / {article.label}
            </Link>
            <h1 style={{ maxWidth: "980px", fontSize: "clamp(3rem, 5vw, 5.8rem)", lineHeight: 0.98, marginBottom: "30px" }}>
              {article.heading ?? article.title}
            </h1>
            {article.imageBeforeQuickAnswer && articleImage}
            {!article.quickAnswerLabel ? (
              <p style={{ maxWidth: "760px", fontSize: "1.12rem", fontWeight: 500, color: "var(--ocean)" }}>
                {article.quickAnswer ?? article.description}
              </p>
            ) : null}
            {article.intro && (
              <p style={{ maxWidth: "760px", marginTop: "16px", color: "var(--ocean)" }}>
                {article.intro}
              </p>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", marginTop: "34px", alignItems: "center" }}>
              <span className="eyebrow" style={{ color: "var(--blue)" }}>{article.readTime}</span>
              <span style={{ color: "var(--fog)" }}>/</span>
              <span className="eyebrow" style={{ color: "var(--blue)" }}>Farm management guide</span>
              {article.updatedAt ? (
                <>
                  <span style={{ color: "var(--fog)" }}>/</span>
                  <span style={{ fontSize: "0.85rem", color: "var(--primary)", fontWeight: 700 }}>
                    Updated: {article.updatedAt}
                  </span>
                </>
              ) : article.publishedAt ? (
                <>
                  <span style={{ color: "var(--fog)" }}>/</span>
                  <span style={{ fontSize: "0.85rem", color: "var(--ocean)", fontWeight: 600 }}>
                    Published: {article.publishedAt}
                  </span>
                </>
              ) : null}
            </div>
            {article.slug === "vannamei-stocking-density" ? (
              <div style={{ marginTop: "28px" }}>
                <a
                  href="#calculator"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    background: "rgba(187, 225, 250, 0.28)",
                    color: "var(--navy)",
                    padding: "12px 22px",
                    border: "1px solid rgba(50, 130, 184, 0.35)",
                    borderRadius: "999px",
                    fontWeight: 700,
                    fontSize: "0.92rem",
                    textDecoration: "none",
                  }}
                >
                  Open Stocking Calculator
                </a>
              </div>
            ) : article.slug === "vannamei-feeding-rate" ? (
              <div style={{ marginTop: "28px" }}>
                <a
                  href="#calculator"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    background: "rgba(187, 225, 250, 0.28)",
                    color: "var(--navy)",
                    padding: "12px 22px",
                    border: "1px solid rgba(50, 130, 184, 0.35)",
                    borderRadius: "999px",
                    fontWeight: 700,
                    fontSize: "0.92rem",
                    textDecoration: "none",
                  }}
                >
                  Open Shrimp Feed Calculator
                </a>
              </div>
            ) : null}
            {!article.imageBeforeQuickAnswer && articleImage}
          </div>
        </header>

        <section className="section" style={{ paddingTop: "72px", background: "var(--white)" }}>
          <div className="container" style={{ maxWidth: "1120px" }}>
            <div className="mobile-stack-grid resource-article-layout" style={{ display: "grid", gridTemplateColumns: "0.34fr 0.66fr", gap: "72px", alignItems: "start" }}>
              <aside className="resource-article-takeaways" style={{ position: "sticky", top: "110px" }}>
                <div style={{ background: "var(--off-white)", border: "1px solid var(--slate)", borderRadius: "16px", padding: "28px" }}>
                  {article.quickAnswerLabel ? (
                    <>
                      <h2 className="eyebrow" style={{ marginBottom: "18px" }}>{article.quickAnswerLabel}</h2>
                      <p style={{ color: "var(--ocean)", fontWeight: 500 }}>{article.takeaways[0]}</p>
                    </>
                  ) : (
                    <>
                      <div className="eyebrow" style={{ marginBottom: "18px" }}>Key Takeaways</div>
                      <ul style={{ display: "grid", gap: "14px", listStyle: "none" }}>
                        {article.takeaways.map(takeaway => (
                          <li key={takeaway} style={{ color: "var(--ocean)", fontWeight: 500 }}>
                            {takeaway}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </aside>

              <div className="resource-article-content">
                <div style={{ display: "grid", gap: "54px" }}>
                  {article.sections.flatMap(section => [
                    section.keyTakeawaysBefore ? (
                      <ResourceKeyTakeaways key="key-takeaways" locale="en" items={article.keyTakeaways} withinSections />
                    ) : null,
                    <section key={section.heading}>
                      <h2 className="section-title" style={{ fontSize: "clamp(2rem, 3vw, 3rem)", marginBottom: "24px" }}>
                        {section.heading}
                      </h2>
                      <div style={{ display: "grid", gap: "20px" }}>
                        {section.body.map(paragraph => (
                          <p key={paragraph} style={{ fontSize: "1.04rem", color: "var(--ocean)", fontWeight: 500 }}>
                            {renderInlineLinks(paragraph)}
                          </p>
                        ))}
                        {section.items ? (
                          section.ordered ? (
                            <ol style={{ display: "grid", gap: "14px", paddingLeft: "24px" }}>
                              {section.items.map(item => (
                                <li key={item} style={{ color: "var(--ocean)", fontWeight: 500, paddingLeft: "6px" }}>{renderInlineLinks(item)}</li>
                              ))}
                            </ol>
                          ) : (
                            <ul style={{ display: "grid", gap: "14px", paddingLeft: "22px" }}>
                              {section.items.map(item => (
                                <li key={item} style={{ color: "var(--ocean)", fontWeight: 500, paddingLeft: "6px" }}>{renderInlineLinks(item)}</li>
                              ))}
                            </ul>
                          )
                        ) : null}
                        {section.table ? (
                          <div className="resource-table-frame">
                            {!section.table.compact && <p className="resource-table-scroll-hint">Scroll sideways to see all columns.</p>}
                            <div
                              className="resource-table-scroll"
                              role="region"
                              tabIndex={section.table.compact ? undefined : 0}
                              aria-label={section.table.compact ? section.table.caption : `${section.heading} table, scroll horizontally to see all columns`}
                            >
                              <table style={{ width: "100%", minWidth: section.table.compact ? undefined : "720px", borderCollapse: "collapse", background: "var(--white)" }}>
                                {section.table.caption && (
                                  <caption className="resource-table-caption">{section.table.caption}</caption>
                                )}
                                <thead>
                                  <tr style={{ background: "var(--off-white)" }}>
                                    {section.table.columns.map(column => (
                                      <th
                                        key={column}
                                        scope="col"
                                        style={{ padding: "15px", textAlign: "left", color: "var(--ink)", fontSize: "0.78rem", letterSpacing: "0.05em", borderBottom: "1px solid var(--slate)" }}
                                      >
                                        {column}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {section.table.rows.map((row, rowIndex) => (
                                    <tr key={`${section.heading}-${row[0]}-${rowIndex}`}>
                                      {row.map((cell, cellIndex) => (
                                        <td
                                          key={`${cell}-${cellIndex}`}
                                          style={{ padding: "15px", verticalAlign: "top", color: "var(--ocean)", fontSize: "0.9rem", fontWeight: cellIndex === 0 ? 700 : 500, borderBottom: rowIndex === section.table!.rows.length - 1 ? undefined : "1px solid var(--slate)" }}
                                        >
                                          {renderInlineLinks(cell)}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ) : null}
                        {section.note ? (
                          <aside className="resource-article-note">
                            <strong>{section.noteLabel ?? "Avoid:"}</strong>{" "}{renderInlineLinks(section.note)}
                          </aside>
                        ) : null}
                        {section.afterTable ? (
                          <p style={{ color: "var(--ocean)", fontWeight: 500 }}>
                            {renderInlineLinks(section.afterTable)}
                          </p>
                        ) : null}
                        {section.heading.toLowerCase().includes("calculator") ? (
                          <div id="calculator" style={{ marginTop: "16px", scrollMarginTop: "100px" }}>
                            {article.slug === "vannamei-feeding-rate" ? (
                              <ShrimpFeedCalculator />
                            ) : (
                              <StockingDensityCalculator />
                            )}
                          </div>
                        ) : null}
                      </div>
                    </section>,
                  ])}
                </div>

                {article.example ? (
                  <aside aria-label={article.example.title} className="resource-article-note" style={{ marginTop: "56px" }}>
                    <strong>{article.example.title}</strong>
                    {article.example.paragraphs.map(paragraph => (
                      <p key={paragraph} style={{ marginTop: "12px", fontWeight: 500 }}>{paragraph}</p>
                    ))}
                  </aside>
                ) : article.checklist.length > 0 ? (
                  <section style={{ marginTop: "72px", background: "var(--off-white)", border: "1px solid var(--slate)", borderRadius: "18px", padding: "34px" }}>
                    <div className="eyebrow" style={{ marginBottom: "18px" }}>Farmer Checklist</div>
                    <h2 className="feature-title" style={{ fontSize: "1.7rem", marginBottom: "20px" }}>
                      What to apply on the farm
                    </h2>
                    <ul style={{ display: "grid", gap: "14px", paddingLeft: "20px" }}>
                      {article.checklist.map(item => (
                        <li key={item} style={{ color: "var(--ocean)", fontWeight: 500, paddingLeft: "6px" }}>{item}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {article.sections.some(section => section.keyTakeawaysBefore) ? null : (
                  <ResourceKeyTakeaways locale="en" items={article.keyTakeaways} />
                )}
                {article.recordWithShrimply ? <RecordResourceWithShrimply record={article.recordWithShrimply} /> : null}

                <section style={{ marginTop: "56px" }}>
                  <div className="eyebrow" style={{ marginBottom: "18px" }}>Common Questions</div>
                  <div style={{ display: "grid", gap: "18px" }}>
                    {faqs.map(faq => (
                      <div key={faq.question} style={{ borderTop: "1px solid var(--slate)", paddingTop: "18px" }}>
                        <h2 className="feature-title" style={{ fontSize: "1.25rem", marginBottom: "10px" }}>
                          {faq.question}
                        </h2>
                        <p style={{ color: "var(--ocean)", fontWeight: 500 }}>{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section style={{ marginTop: "56px" }}>
                  <div className="eyebrow" style={{ marginBottom: "18px" }}>Sources and Further Reading</div>
                  <div style={{ display: "grid", gap: "12px" }}>
                    {article.sources.map(source => (
                      <a
                        href={source.url}
                        key={source.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "block",
                          borderTop: "1px solid var(--slate)",
                          padding: "18px 0",
                        }}
                      >
                        <span style={{ display: "block", color: "var(--ink)", fontWeight: 700 }}>{source.title}</span>
                        <span className="eyebrow" style={{ display: "block", marginTop: "6px" }}>{source.publisher}</span>
                      </a>
                    ))}
                  </div>
                </section>

                <section style={{ marginTop: "64px", background: "var(--off-white)", border: "1px solid var(--slate)", borderRadius: "18px", padding: "32px" }}>
                  <div className="eyebrow" style={{ marginBottom: "20px" }}>{article.authorBlockLabel ?? (article.reviewer ? "Author & Editorial Review" : "Author")}</div>
                  <div style={{ display: "grid", gap: "24px" }}>
                    <div style={{ display: "flex", gap: "18px", alignItems: "flex-start" }}>
                      <div style={{ width: "50px", height: "50px", borderRadius: "50%", background: "var(--sky)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "var(--navy)", fontSize: "1.15rem", flexShrink: 0 }}>
                        {(article.author?.name || "S").charAt(0)}
                      </div>
                      <div>
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "8px", marginBottom: "6px" }}>
                          <span style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--navy)" }}>
                            {article.authorHref ? (
                              <Link href={article.authorHref} style={{ textDecoration: "underline" }}>
                                {authorByline}
                              </Link>
                            ) : authorByline}
                          </span>
                          <span style={{ fontSize: "0.85rem", color: "var(--ocean)", fontWeight: 600 }}>
                            • {article.author?.role ?? "Aquaculture Specialists"}
                          </span>
                        </div>
                        <p style={{ fontSize: "0.95rem", color: "var(--ocean)", lineHeight: 1.6, fontWeight: 500, margin: 0 }}>
                          {article.author?.bio ?? "Experienced vannamei shrimp farm practitioners and technical systems engineers dedicated to data-driven farm management, water quality precision, and biological yield optimization."}
                        </p>
                      </div>
                    </div>

                    {article.reviewer ? (
                      <div style={{ display: "flex", gap: "18px", alignItems: "flex-start", borderTop: "1px solid var(--slate)", paddingTop: "22px" }}>
                        <div style={{ width: "50px", height: "50px", borderRadius: "50%", background: "rgba(15, 76, 117, 0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "var(--primary)", fontSize: "1.15rem", flexShrink: 0 }}>
                          ✓
                        </div>
                        <div>
                          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "8px", marginBottom: "6px" }}>
                            <span style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--navy)" }}>
                              Technical Review: {article.reviewer.name}
                            </span>
                            <span style={{ fontSize: "0.85rem", color: "var(--ocean)", fontWeight: 600 }}>
                              • {article.reviewer.role}
                            </span>
                          </div>
                          <p style={{ fontSize: "0.95rem", color: "var(--ocean)", lineHeight: 1.6, fontWeight: 500, margin: 0 }}>
                            {article.reviewer.credentials}
                          </p>
                        </div>
                      </div>
                    ) : null}

                    {(article.publishedAt || article.updatedAt) ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", borderTop: "1px solid var(--slate)", paddingTop: "18px", fontSize: "0.84rem", color: "var(--ocean)", fontWeight: 600 }}>
                        {article.publishedAt ? <span>Published: {article.publishedAt}</span> : null}
                        {article.updatedAt ? <span>Last updated: {article.updatedAt}</span> : null}
                      </div>
                    ) : null}
                  </div>
                </section>

                {relatedInternalLinks.length > 0 && (
                  <section style={{ marginTop: "64px", borderTop: "1px solid var(--slate)", paddingTop: "34px" }}>
                    <div className="eyebrow" style={{ marginBottom: "20px" }}>Related Shrimply Pages</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px" }}>
                      {relatedInternalLinks.map(related => (
                        <Link
                          href={related.href}
                          key={related.href}
                          style={{ background: "var(--off-white)", border: "1px solid var(--slate)", borderRadius: "14px", padding: "22px" }}
                        >
                          <h3 className="feature-title" style={{ fontSize: "1.18rem", marginBottom: "10px" }}>{related.label}</h3>
                          <p style={{ fontWeight: 500 }}>{related.description}</p>
                        </Link>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        </section>
      </article>

      <Footer />
    </main>
  );
}
