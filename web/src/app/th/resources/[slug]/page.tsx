import { vannameiBeginnerGuide } from "@/data/vannameiBeginnerGuide";
import { vannameiCycleBudget } from "@/data/vannameiCycleBudget";
import { emsResourceSlug, resourceArticlePath } from "@/components/landing/publicRoutes";
import { ResourceEditorialLink, ResourceReviewStatus } from "@/components/ResourceEditorialDetails";
import RecordResourceWithShrimply from "@/components/RecordResourceWithShrimply";
import ResourceKeyTakeaways from "@/components/ResourceKeyTakeaways";
import { bioflocRoundTankSlug } from "@/data/bioflocRoundTank";
import "@/app/globals.css";
import type { Metadata } from "next";
import Image from "@/components/ResourceImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import Cursor from "@/components/Cursor";
import FooterTH from "@/components/FooterTH";
import NavbarTH from "@/components/NavbarTH";
import StockingDensityCalculator from "@/components/StockingDensityCalculator";
import ShrimpFeedCalculator from "@/components/ShrimpFeedCalculator";
import { resourceLanguagePaths, canonicalUrl, seoMetadataTH } from "@/config/seo";
import { SITE_CONFIG } from "@/config/site";
import { brackishWaterResource } from "@/data/vannameiBrackishWater";
import { ammoniaSlug } from "@/data/shrimpPondAmmonia";
import { vannameiSeedSelectionSlug } from "@/data/vannameiSeedSelection";
import { vannameiProbioticsSlug } from "@/data/vannameiProbiotics";
import { getResourceArticleTH, resourceArticlesTH } from "@/data/resourceLibraryTH";

type ResourcePageProps = {
  params: Promise<{
    slug: string;
  }>;
};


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

const relatedFeatureLabelsTH: Record<string, string> = {
  "/th/shrimp-farm-management-software": "ซอฟต์แวร์จัดการฟาร์มกุ้ง",
  "/th/vannamei-shrimp-farming-app": "แอปพลิเคชันเลี้ยงกุ้งขาวแวนนาไม",
  "/th/features/feed-inventory": "ระบบจัดการอาหารและคลังสินค้าฟาร์มกุ้ง",
  "/th/features/water-quality-monitoring": "ระบบตรวจวัดและติดตามคุณภาพน้ำในบ่อกุ้ง",
  "/th/features/growth-sampling": "การสุ่มตัวอย่างการเติบโตและน้ำหนักกุ้ง MBW",
  "/th/features/shrimp-harvest-tracking": "ซอฟต์แวร์ติดตามการจับกุ้งและผลผลิต",
  "/th/features/shrimp-farm-finance": "ระบบบันทึกและจัดการการเงินฟาร์มกุ้ง",
  "/th/features/disease-alerts": "ระบบแจ้งเตือนโรคกุ้งและความปลอดภัยทางชีวภาพ",
  "/th/resources": "ศูนย์รวมคู่มือการเลี้ยงกุ้ง Shrimply",
};


export function generateStaticParams() {
  return resourceArticlesTH.map(article => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({ params }: ResourcePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getResourceArticleTH(slug);

  if (!article) {
    return {};
  }

  const metadata = seoMetadataTH(
    {
      path: resourceArticlePath("th", article.slug),
      title: article.seoTitle ?? `${article.title} | คู่มือ Shrimply`,
      description: article.seoDescription ?? article.description,
    },
    `/resources/${article.slug}`
  );

  if (!article.image) {
    return metadata;
  }

  const imageUrl = `${SITE_CONFIG.url}${article.image.src}`;
  const includeImageAlt = article.slug === "vannamei-growth-chart" || article.slug === bioflocRoundTankSlug || article.slug === "vannamei-stocking-density" || article.slug === ammoniaSlug || article.slug === vannameiSeedSelectionSlug || article.slug === vannameiProbioticsSlug || article.slug === brackishWaterResource.slug || article.slug === emsResourceSlug || article.slug === "penyakit-tdsd-udang-vaname" || article.slug === "penyakit-myo-imnv-udang-vaname" || article.slug === "kincir-air-aerasi-tambak-udang-vaname" || article.slug === "panen-parsial-udang-vaname" || article.slug === "cara-sampling-udang-vaname" || article.slug === "plankton-drop-tambak-udang-vaname" || article.slug === "udang-vaname-naik-ke-permukaan" || article.slug === vannameiCycleBudget.slug || article.slug === vannameiBeginnerGuide.slug || article.slug === "vannamei-feeding-rate" || article.slug === "feed-tray-observations" || article.slug === "white-feces-disease-shrimp";

  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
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
      images: [includeImageAlt ? { url: imageUrl, alt: article.image.alt } : imageUrl],
    },
  };
}

export default async function ResourceArticlePageTH({ params }: ResourcePageProps) {
  const { slug } = await params;
  const article = getResourceArticleTH(slug);

  if (!article) {
    notFound();
  }

  const relatedArticles = resourceArticlesTH
    .filter(item => item.slug !== article.slug
      && (article.relatedArticleSlugs?.includes(item.slug) ?? item.section === article.section))
    .slice(0, 2);
  const primaryRelatedLabel = relatedFeatureLabelsTH[article.relatedFeature.href] ?? article.relatedFeature.label;
  const relatedInternalLinks = article.relatedLinks ?? [
    {
      href: article.relatedFeature.href,
      label: primaryRelatedLabel,
      description: article.relatedFeature.href === "/th/resources"
        ? "สำรวจคู่มือ Shrimply เพิ่มเติมสำหรับการจัดการอาหาร คุณภาพน้ำ การเติบโต โรคกุ้ง การเก็บเกี่ยว และการเงินฟาร์ม"
        : `เรียนรู้วิธีที่ ${primaryRelatedLabel} เชื่อมโยงกับคู่มือปฏิบัติการฟาร์มนี้บนแพลตฟอร์ม Shrimply`,
    },
    ...relatedArticles.map(related => ({
      href: resourceArticlePath("th", related.slug),
      label: related.title,
      description: related.description,
    })),
  ];
  if (!article.relatedLinks && !relatedInternalLinks.some(link => link.href === "/th/resources")) {
    relatedInternalLinks.push({
      href: "/th/resources",
      label: "ศูนย์รวมคู่มือการเลี้ยงกุ้ง Shrimply",
      description: "สำรวจคู่มือปฏิบัติการอื่นๆ ของ Shrimply สำหรับการดำเนินงานและการจัดการฟาร์มกุ้งขาวแวนนาไม",
    });
  }
  const lead = article.quickAnswerLabel ? article.takeaways[0] : article.quickAnswer ?? article.description;
  const intro = article.intro?.trim() === lead?.trim() ? undefined : article.intro;
  const faqs = article.faqs?.filter(faq => faq.answer.trim() !== lead?.trim()) ?? [];
  const authorByline = `เขียนโดย ${article.author?.name ?? "ทีมปฏิบัติการเทคนิค Shrimply"}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    url: canonicalUrl(resourceArticlePath("th", article.slug)),
    inLanguage: "th-TH",
    author: {
      "@type": article.author?.type ?? "Person",
      url: article.author?.type === "Organization" && article.authorHref ? canonicalUrl(article.authorHref) : undefined,
      name: article.author?.name ?? "ทีมปฏิบัติการเทคนิค Shrimply",
      jobTitle: article.author?.type === "Organization" ? undefined : article.author?.role ?? "ผู้เชี่ยวชาญด้านการปฏิบัติการและข้อมูลสัตว์น้ำ",
    },
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_CONFIG.url}/shrimplylogo_v2.png`,
      },
    },
    mainEntityOfPage: canonicalUrl(resourceArticlePath("th", article.slug)),
    about: [article.section, "การเลี้ยงกุ้งขาวแวนนาไม", "การเพาะเลี้ยงสัตว์น้ำ", "การจัดการฟาร์มกุ้ง"],
    keywords: article.tags,
    relatedLink: relatedInternalLinks.map(link => canonicalUrl(link.href)),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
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
        name: "หน้าแรก",
        item: canonicalUrl("/th"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "คู่มือ",
        item: canonicalUrl("/th/resources"),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: canonicalUrl(resourceArticlePath("th", article.slug)),
      },
    ],
  };

  const isStockingDensity = article.slug === "vannamei-stocking-density";
  const relatedPagesJsonLd = isStockingDensity || article.slug === ammoniaSlug ? {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "หน้า Shrimply ที่เกี่ยวข้อง",
    itemListElement: relatedInternalLinks.map((link, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: link.label,
      description: link.description,
      url: canonicalUrl(link.href),
    })),
  } : null;
  const stockingDensityJsonLd = isStockingDensity ? {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "เครื่องคำนวณความหนาแน่นการปล่อยและชีวมวลกุ้งแวนนาไม",
    applicationCategory: "BusinessApplication",
    operatingSystem: "All",
    browserRequirements: "ต้องใช้ JavaScript",
    url: canonicalUrl(`${resourceArticlePath("th", article.slug)}#calculator`),
    description: "เครื่องคำนวณฟรีสำหรับหาจำนวนลูกกุ้งที่ต้องปล่อย ประเมินชีวมวลก่อนจับ และกำลังตีน้ำที่ต้องใช้",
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
        aspectRatio: article.slug === emsResourceSlug ? undefined : "16 / 9",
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
      <NavbarTH articlePaths={resourceLanguagePaths(article.slug)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {faqs.length > 0 && <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {relatedPagesJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(relatedPagesJsonLd) }}
        />
      ) : null}
      {stockingDensityJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(stockingDensityJsonLd) }}
        />
      ) : null}

      <article>
        <header className="section" style={{ minHeight: "68vh", display: "flex", alignItems: "center", background: "var(--off-white)" }}>
          <div className="container" style={{ maxWidth: "1080px" }}>
            <nav aria-label="แถบเส้นทางนำทาง" style={{ marginBottom: "22px" }}>
              <ol
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "8px",
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  fontSize: "0.85rem",
                  color: "var(--ocean)",
                  fontWeight: 600,
                }}
              >
                <li>
                  <Link href="/th" style={{ color: "var(--ocean)", textDecoration: "none" }}>
                    หน้าแรก
                  </Link>
                </li>
                <li aria-hidden="true" style={{ color: "var(--fog)" }}>/</li>
                <li>
                  <Link href="/th/resources" style={{ color: "var(--ocean)", textDecoration: "none" }}>
                    คู่มือ
                  </Link>
                </li>
                <li aria-hidden="true" style={{ color: "var(--fog)" }}>/</li>
                <li aria-current="page" style={{ color: "var(--navy)", fontWeight: 700 }}>
                  {article.label}
                </li>
              </ol>
            </nav>

            <h1 className="animate-hero" style={{ animationDelay: "0.35s", fontSize: "clamp(2.4rem, 4.2vw, 4.4rem)", marginBottom: "28px" }}>
              {article.heading ?? article.title}
            </h1>
            {article.imageBeforeQuickAnswer && articleImage}
            {article.keyTakeawaysAfterContent && article.quickAnswerLabel && lead && (
              <ResourceKeyTakeaways
                locale="th"
                items={[]}
                quickAnswer={{ label: article.quickAnswerLabel, text: lead }}
                placement="inline"
              />
            )}
            {!article.quickAnswerLabel ? (
              <p style={{ maxWidth: "760px", fontSize: "1.12rem", fontWeight: 500, color: "var(--ocean)" }}>
                {lead}
              </p>
            ) : null}
            {intro && (
              <p style={{ maxWidth: "760px", marginTop: "16px", color: "var(--ocean)" }}>
                {intro}
              </p>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", marginTop: "34px", alignItems: "center" }}>
              <span className="eyebrow" style={{ color: "var(--blue)" }}>{article.readTime}</span>
              <ResourceEditorialLink locale="th" publishedAt={article.publishedAt} updatedAt={article.updatedAt} showUpdatedDate={article.slug === "vannamei-stocking-density" || article.slug === "vannamei-growth-chart" || article.slug === "ehp-shrimp-disease" || article.slug === "white-spot-syndrome-virus-shrimp" || article.slug === "vannamei-water-quality-parameters" || article.slug === vannameiCycleBudget.slug || article.slug === vannameiBeginnerGuide.slug || article.slug === "vannamei-feeding-rate" || article.slug === "fcr-shrimp-farming" || article.slug === "feed-tray-observations" || article.slug === "white-feces-disease-shrimp"} />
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
                  เปิดเครื่องคำนวณความหนาแน่นการปล่อยกุ้ง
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
                  เปิดเครื่องคำนวณอัตราการให้อาหารกุ้ง
                </a>
              </div>
            ) : null}
            {!article.imageBeforeQuickAnswer && articleImage}
          </div>
        </header>

        <section className="section" style={{ paddingTop: "72px", background: "var(--white)" }}>
          <div className="container" style={{ maxWidth: article.keyTakeawaysAfterContent ? "800px" : "1120px" }}>
            <div className="mobile-stack-grid resource-article-layout" style={{ display: "grid", gridTemplateColumns: article.keyTakeawaysAfterContent ? "minmax(0, 1fr)" : "0.34fr 0.66fr", gap: "72px", alignItems: "start" }}>
              {!article.keyTakeawaysAfterContent && (
                <ResourceKeyTakeaways
                  locale="th"
                  items={(article.keyTakeaways?.length ? article.keyTakeaways : article.takeaways)
                    .filter(takeaway => takeaway.trim() !== lead?.trim())}
                  quickAnswer={article.quickAnswerLabel && lead ? { label: article.quickAnswerLabel, text: lead } : undefined}
                />
              )}

              <div className="resource-article-content">
                <div style={{ display: "grid", gap: "54px" }}>
                  {article.sections.map(section => (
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
                            {!section.table.compact && <p className="resource-table-scroll-hint">เลื่อนในแนวนอนเพื่อดูคอลัมน์ทั้งหมด</p>}
                            <div
                              className="resource-table-scroll"
                              role="region"
                              tabIndex={section.table.compact ? undefined : 0}
                              aria-label={section.table.compact ? section.table.caption : `ตาราง ${section.heading}, เลื่อนในแนวนอนเพื่อดูคอลัมน์ทั้งหมด`}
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
                            <strong>{section.noteLabel ?? "ข้อควรระวัง:"}</strong>{" "}{renderInlineLinks(section.note)}
                          </aside>
                        ) : null}
                        {section.afterTable ? (
                          <p style={{ color: "var(--ocean)", fontWeight: 500 }}>
                            {renderInlineLinks(section.afterTable)}
                          </p>
                        ) : null}
                        {section.calculator || section.heading.toLowerCase().includes("เครื่องคำนวณ") || section.heading.toLowerCase().includes("calculator") ? (
                          <div id="calculator" style={{ marginTop: "16px", scrollMarginTop: "100px" }}>
                            {article.slug === "vannamei-feeding-rate" ? (
                              <ShrimpFeedCalculator locale="th" />
                            ) : (
                              <StockingDensityCalculator locale="th" />
                            )}
                          </div>
                        ) : null}
                      </div>
                    </section>
                  ))}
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
                    <div className="eyebrow" style={{ marginBottom: "18px" }}>เช็กลิสต์สำหรับฟาร์ม</div>
                    <h2 className="feature-title" style={{ fontSize: "1.7rem", marginBottom: "20px" }}>
                      การนำไปปฏิบัติหน้าบ่อ
                    </h2>
                    <ul style={{ display: "grid", gap: "14px", paddingLeft: "20px" }}>
                      {article.checklist.map(item => (
                        <li key={item} style={{ color: "var(--ocean)", fontWeight: 500, paddingLeft: "6px" }}>{item}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {article.keyTakeawaysAfterContent && article.keyTakeaways?.length ? (
                  <ResourceKeyTakeaways locale="th" items={article.keyTakeaways} placement="inline" />
                ) : null}

                {article.recordWithShrimply ? <RecordResourceWithShrimply record={article.recordWithShrimply} /> : null}

                {faqs.length > 0 && (
                  <section style={{ marginTop: "56px" }}>
                    <div className="eyebrow" style={{ marginBottom: "18px" }}>คำถามที่พบบ่อย</div>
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
                )}

                <section style={{ marginTop: "56px" }}>
                  <div className="eyebrow" style={{ marginBottom: "18px" }}>แหล่งข้อมูลอ้างอิงทางวิชาการ</div>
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

                <section id="article-editorial-details" style={{ marginTop: "64px", scrollMarginTop: "112px", background: "var(--off-white)", border: "1px solid var(--slate)", borderRadius: "18px", padding: "32px" }}>
                  <div className="eyebrow" style={{ marginBottom: "20px" }}>{article.authorBlockLabel ?? "ผู้เขียนและสถานะการทบทวน"}</div>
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
                            • {article.author?.role ?? "ผู้เชี่ยวชาญด้านการปฏิบัติการและข้อมูลสัตว์น้ำ"}
                          </span>
                        </div>
                        <p style={{ fontSize: "0.95rem", color: "var(--ocean)", lineHeight: 1.6, fontWeight: 500, margin: 0 }}>
                          {article.author?.bio ?? "ผู้เชี่ยวชาญด้านการเพาะเลี้ยงกุ้งขาวแวนนาไมและวิศวกรข้อมูลสัตว์น้ำ มุ่งมั่นพัฒนาการบันทึกข้อมูลฟาร์มที่แม่นยำ การจัดการคุณภาพน้ำตามหลักฐานทางวิทยาศาสตร์ และการเพิ่มผลผลิตชีวมวล"}
                        </p>
                      </div>
                    </div>

                    <ResourceReviewStatus locale="th" />
                  </div>
                </section>

                {relatedInternalLinks.length > 0 && (
                  <section style={{ marginTop: "64px", borderTop: "1px solid var(--slate)", paddingTop: "34px" }}>
                    <div className="eyebrow" style={{ marginBottom: "20px" }}>เนื้อหาที่เกี่ยวข้องใน Shrimply</div>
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

      <FooterTH />
    </main>
  );
}
