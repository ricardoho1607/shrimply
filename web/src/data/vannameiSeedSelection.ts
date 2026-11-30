import type { ResourceArticle, ResourceSource } from "./resourceLibrary";

export const vannameiSeedSelectionSlug = "cara-memilih-benur-vaname";

const sources: ResourceSource[] = [
  {
    title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
    publisher: "FAO",
    url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
  },
  {
    title: "Better Management Practices for Vannamei and Tiger Shrimp",
    publisher: "MPEDA",
    url: "https://mpeda.gov.in/?page_id=728",
  },
  {
    title: "Guidelines for Shaphari Certification of Hatcheries",
    publisher: "MPEDA",
    url: "https://mpeda.gov.in/wp-content/uploads/2024/09/GUIDELINES_FOR_SHAPHARI_CERTIFICATION_OF_HATCHERIES.pdf#page=24",
  },
  {
    title: "Acclimating Pacific White Shrimp to Inland, Low-Salinity Waters",
    publisher: "Southern Regional Aquaculture Center",
    url: "https://srac.msstate.edu/pdfs/Fact%20Sheets/2601%20Acclimating%20Pacific%20White%20Shrimp%2C%20Litopenaeus%20vannamei%2C%20to%20Inland%2C%20Low-Salinity%20Waters.pdf#page=3",
  },
];

export function vannameiSeedSelectionBase(localePrefix: string, alt: string) {
  return {
    slug: vannameiSeedSelectionSlug,
    publishedAt: "2026-12-01",
    updatedAt: "2026-12-01",
    image: {
      src: "/resources/images/persiapan-tambak-udang-vaname.jpg",
      alt,
      width: 1038,
      height: 695,
    },
    imageBeforeQuickAnswer: true,
    authorHref: `${localePrefix}/about`,
    relatedLinks: [],
    checklist: [],
    sources,
  } satisfies Partial<ResourceArticle>;
}
