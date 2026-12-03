import { toResourceCards } from "@/lib/resourceCards";
import Cursor from "@/components/Cursor";
import FooterID from "@/components/FooterID";
import NavbarID from "@/components/NavbarID";
import ResourcesHub from "@/components/ResourcesHub";
import { canonicalUrl, coreSeoPages_id, seoMetadataID } from "@/config/seo";
import { SITE_CONFIG } from "@/config/site";
import { resourceArticlesID } from "@/data/resourceLibraryID";

const page = coreSeoPages_id.find(item => item.path === "/id/resources");

export const metadata = seoMetadataID(page!, "/resources");

const collectionPageJsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Panduan Budidaya Udang & Pusat Edukasi Shrimply",
  description: page!.description,
  url: canonicalUrl("/id/resources"),
  dateModified: page!.lastModified,
  isPartOf: {
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
  },
  about: [
    "Budidaya udang",
    "Budidaya udang vannamei",
    "Manajemen akuakultur",
    "Feed conversion ratio",
    "Monitoring kualitas air",
    "Peringatan penyakit udang",
  ],
  mainEntity: {
    "@type": "ItemList",
    itemListElement: resourceArticlesID.map((article, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: canonicalUrl(`/id/resources/${article.slug}`),
      name: article.title,
      description: article.description,
    })),
  },
};

export default function IndonesianResourcesPage() {
  return (
    <main>
      <Cursor />
      <NavbarID />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionPageJsonLd) }}
      />

      <ResourcesHub articles={toResourceCards(resourceArticlesID)} locale="id" />

      <FooterID />
    </main>
  );
}
