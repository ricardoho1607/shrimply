import type { ResourceArticle } from "./resourceLibrary";

export const vannameiBeginnerGuide = {
  slug: "cara-budidaya-udang-vaname-pemula",
  publishedAt: "2026-12-07",
  updatedAt: "2026-12-07",
  imageBeforeQuickAnswer: true,
  keyTakeawaysAfterContent: true,
  relatedLinks: [],
  checklist: [],
  sources: [
    {
      title: "Training Manual on Disease Management of Brackishwater Aquaculture Farming",
      publisher: "ICAR Central Institute of Brackishwater Aquaculture",
      url: "https://ciba.res.in/wp-content/uploads/2022/07/Final_manual.pdf#page=156",
    },
    {
      title: "Penaeus vannamei: Cultured Aquatic Species Fact Sheet",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices",
      publisher: "MPEDA",
      url: "https://mpeda.gov.in/?page_id=728",
    },
    {
      title: "Pedoman Umum Pengembangan Budidaya Udang Vaname Berbasis Kawasan",
      publisher: "KKP, Keputusan Menteri Nomor 15 Tahun 2022",
      url: "https://ppid.kkp.go.id/media/uploads/document_regulation/pedum_vaname_kawasan.pdf",
    },
  ],
} satisfies Partial<ResourceArticle>;

export const vannameiBeginnerImage = {
  src: "/resources/images/cara-budidaya-udang-vaname-pemula.webp",
  width: 1200,
  height: 630,
};
