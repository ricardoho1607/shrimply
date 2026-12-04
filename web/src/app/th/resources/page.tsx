import { resourceArticlePath } from "@/components/landing/publicRoutes";
import { toResourceCards } from "@/lib/resourceCards";
import Cursor from "@/components/Cursor";
import FooterTH from "@/components/FooterTH";
import NavbarTH from "@/components/NavbarTH";
import ResourcesHub from "@/components/ResourcesHub";
import { canonicalUrl, coreSeoPages_th, seoMetadataTH } from "@/config/seo";
import { SITE_CONFIG } from "@/config/site";
import { resourceArticlesTH } from "@/data/resourceLibraryTH";

const page = coreSeoPages_th.find(item => item.path === "/th/resources");

export const metadata = seoMetadataTH(page!, "/resources");

const collectionPageJsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "ศูนย์รวมคู่มือการเลี้ยงกุ้ง & แหล่งความรู้ Shrimply",
  description: page!.description,
  url: canonicalUrl("/th/resources"),
  dateModified: page!.lastModified,
  isPartOf: {
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
  },
  about: [
    "การเลี้ยงกุ้งขาวแวนนาไม",
    "การเพาะเลี้ยงสัตว์น้ำ",
    "การจัดการฟาร์มกุ้ง",
    "อัตราแลกเนื้อ FCR",
    "การตรวจวัดคุณภาพน้ำในบ่อกุ้ง",
    "การแจ้งเตือนและป้องกันโรคกุ้ง",
  ],
  mainEntity: {
    "@type": "ItemList",
    itemListElement: resourceArticlesTH.map((article, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: canonicalUrl(resourceArticlePath("th", article.slug)),
      name: article.title,
      description: article.description,
    })),
  },
};

export default function ThaiResourcesPage() {
  return (
    <main>
      <Cursor />
      <NavbarTH />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionPageJsonLd) }}
      />

      <ResourcesHub articles={toResourceCards(resourceArticlesTH)} locale="th" />

      <FooterTH />
    </main>
  );
}
