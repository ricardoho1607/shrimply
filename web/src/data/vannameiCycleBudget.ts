import type { ResourceArticle } from "./resourceLibrary";

export const vannameiCycleBudget = {
  slug: "modal-budidaya-udang-vaname",
  publishedAt: "2026-12-06",
  updatedAt: "2026-12-06",
  keyTakeawaysAfterContent: true,
  takeaways: [],
  checklist: [],
  sources: [
    {
      title: "Penaeus vannamei species fact sheet",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices",
      publisher: "MPEDA",
      url: "https://mpeda.gov.in/?page_id=728",
    },
  ],
} satisfies Pick<ResourceArticle, "slug" | "publishedAt" | "updatedAt" | "keyTakeawaysAfterContent" | "takeaways" | "checklist" | "sources">;

export const vannameiCycleBudgetImage = {
  src: "/resources/images/modal-budidaya-udang-vaname.jpg",
  width: 1280,
  height: 720,
};
