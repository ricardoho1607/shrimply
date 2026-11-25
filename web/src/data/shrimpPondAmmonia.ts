import type { ResourceArticle, ResourceSource } from "./resourceLibrary";

export const ammoniaSlug = "cara-menurunkan-amonia-tambak-udang";

const ammoniaSources: ResourceSource[] = [
  {
    title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
    publisher: "FAO",
    url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
  },
  {
    title: "Assessment of Soil and Water Quality Parameters of Shrimp Culture Ponds",
    publisher: "ICAR-CIBA",
    url: "https://ciba.res.in/wp-content/uploads/2022/07/Final_manual.pdf",
  },
  {
    title: "Better Management Practices for Vannamei and Tiger Shrimp",
    publisher: "MPEDA",
    url: "https://mpeda.gov.in/farmers/?page_id=1693",
  },
  {
    title: "Pedoman Umum Pengembangan Budi Daya Udang Vaname Berbasis Kawasan",
    publisher: "KKP",
    url: "https://ppid.kkp.go.id/media/uploads/document_regulation/pedum_vaname_kawasan.pdf",
  },
  {
    title: "Characteristics of Ammonia Removal in a Pilot-Scale Vannamei Biofloc System",
    publisher: "Water (MDPI)",
    url: "https://mdpi-res.com/d_attachment/water/water-12-03000/article_deploy/water-12-03000.pdf",
  },
  {
    title: "Acute Toxicity of Ammonia, Nitrite and Nitrate to Vannamei Postlarvae in Low-Salinity Water",
    publisher: "Bulletin of Environmental Contamination and Toxicology",
    url: "https://link.springer.com/article/10.1007/s00128-018-2355-z",
  },
];

export function ammoniaResourceBase(localePrefix: string, imageAlt: string) {
  return {
    slug: ammoniaSlug,
    updatedAt: "2026-11-26",
    image: {
      src: "/resources/images/cara-menurunkan-amonia-tambak-udang.jpg",
      alt: imageAlt,
      width: 1672,
      height: 941,
    },
    imageBeforeQuickAnswer: true,
    authorHref: `${localePrefix}/about`,
    relatedArticleSlugs: ["vannamei-water-quality-parameters", "water-quality-trends"],
    sources: ammoniaSources,
  } satisfies Partial<ResourceArticle>;
}
