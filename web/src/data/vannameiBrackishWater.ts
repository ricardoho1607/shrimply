import type { ResourceArticle } from "./resourceLibrary";

export const brackishWaterResource = {
  slug: "udang-vaname-air-payau-salinitas-rendah",
  publishedAt: "2026-12-04",
  image: {
    src: "/resources/images/udang-vaname-air-payau-salinitas-rendah.webp",
    alt: "Diagram udang vaname air payau salinitas rendah dengan lapisan air hujan di permukaan tambak",
    width: 1200,
    height: 640,
  },
  imageBeforeQuickAnswer: true,
  keyTakeawaysAfterContent: true,
  relatedArticleSlugs: [],
  checklist: [],
  sources: [
    {
      title: "Penaeus vannamei species fact sheet",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Vannamei grow-out water quality and pond management",
      publisher: "MPEDA",
      url: "https://mpeda.gov.in/farmers/?page_id=1693",
    },
    {
      title: "Ionic balance in low-salinity shrimp ponds",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2022/12/Final-Training-Manual-shrimp-culture-and-disease-managment_c.pdf#page=112",
    },
    {
      title: "Shrimp culture in inland saline water",
      publisher: "ICAR-CIFE",
      url: "https://cife.edu.in/culture-pacific-white-shrimp-letopenaeus-vannamei-inland-saline-water",
    },
    {
      title: "Shrimp pond management during and after rainfall",
      publisher: "NACA",
      url: "https://library.enaca.org/Shrimp/Case/Publications/manual/ForExtensionWorkers.pdf#page=39",
    },
    {
      title: "Effects of low salinity on vannamei in biofloc systems",
      publisher: "Journal of Marine Science and Engineering",
      url: "https://mdpi-res.com/d_attachment/jmse/jmse-11-02076/article_deploy/jmse-11-02076.pdf",
    },
    {
      title: "Water quality measured in a semi-intensive vannamei grow-out trial",
      publisher: "Jurnal Riset Akuakultur, KKP",
      url: "https://jurnal.kkp.go.id/jra/article/download/2182/1760#page=6",
    },
    {
      title: "Gill responses in vannamei under carbonate alkalinity stress",
      publisher: "Fishes",
      url: "https://mdpi-res.com/d_attachment/fishes/fishes-09-00463/article_deploy/fishes-09-00463.pdf",
    },
  ],
} satisfies Partial<ResourceArticle>;
