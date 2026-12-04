import { resourceArticlePath } from "@/components/landing/publicRoutes";
import { toResourceCards } from "@/lib/resourceCards";
import Cursor from "@/components/Cursor";
import FooterVI from "@/components/FooterVI";
import NavbarVI from "@/components/NavbarVI";
import ResourcesHub from "@/components/ResourcesHub";
import { canonicalUrl, coreSeoPages_vi, seoMetadataVI } from "@/config/seo";
import { SITE_CONFIG } from "@/config/site";
import { resourceArticlesVI } from "@/data/resourceLibraryVI";

const page = coreSeoPages_vi.find(item => item.path === "/vi/resources");

export const metadata = seoMetadataVI(page!, "/resources");

const collectionPageJsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Cẩm nang nuôi tôm & Trung tâm kiến thức Shrimply",
  description: page!.description,
  url: canonicalUrl("/vi/resources"),
  dateModified: page!.lastModified,
  isPartOf: {
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
  },
  about: [
    "Nuôi tôm thẻ chân trắng",
    "Nuôi trồng thủy sản",
    "Quản lý trang trại tôm",
    "Hệ số chuyển đổi thức ăn FCR",
    "Chỉ số chất lượng nước ao tôm",
    "Cảnh báo và phòng ngừa dịch bệnh tôm",
  ],
  mainEntity: {
    "@type": "ItemList",
    itemListElement: resourceArticlesVI.map((article, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: canonicalUrl(resourceArticlePath("vi", article.slug)),
      name: article.title,
      description: article.description,
    })),
  },
};

export default function VietnameseResourcesPage() {
  return (
    <main>
      <Cursor />
      <NavbarVI />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionPageJsonLd) }}
      />

      <ResourcesHub articles={toResourceCards(resourceArticlesVI)} locale="vi" />

      <FooterVI />
    </main>
  );
}
