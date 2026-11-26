import type { ResourceArticle } from "./resourceLibrary";

export const dryingDays = "7–14";
export const waterDays = "7–10";
export const preparationDays = "14–24";
export const firstStockingDate = 15;
export const lastPlannedStockingDate = 25;

export const pondPreparation = {
  slug: "persiapan-tambak-udang-vaname",
  updatedAt: "2026-11-27",
  imageBeforeQuickAnswer: true,
  image: {
    src: "/resources/images/persiapan-tambak-udang-vaname.jpg",
    alt: "Persiapan tambak udang vaname: contoh air hijau berplankton dan kincir sebelum tebar",
    width: 1038,
    height: 695,
  },
  sources: [
    {
      title: "Penaeus vannamei: Cultured Aquatic Species Fact Sheet",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Disease Prevention and Health Management in Coastal Shrimp Culture",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/a0845t/volume2/docrep/field/377193.htm",
    },
    {
      title: "Pond Preparation and Prestocking Management Measures in Grow Out Shrimp Production",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2021/11/ShrimpTraining%20mannual%20Oct.pdf",
    },
    {
      title: "Better Management Practices for Vannamei and Tiger Shrimp",
      publisher: "MPEDA",
      url: "https://mpeda.gov.in/farmers/?page_id=1693",
    },
    {
      title: "Pedoman Umum Pengembangan Budidaya Udang Vaname Berbasis Kawasan, Bab IV",
      publisher: "Kementerian Kelautan dan Perikanan RI",
      url: "https://kkp.go.id/storage/Materi/keputusan-menteri-kelautan-dan-perikanan-republ/materi-66c2be96a5639.pdf",
    },
    {
      title: "Water Quality Management in Intensive Aquaculture of Vannamei Shrimp",
      publisher: "Jurnal Aquaculture Development and Environment",
      url: "https://jurnal.untidar.ac.id/index.php/jade/article/download/3739/pdf",
    },
    {
      title: "Quality Management Practices of Intensive Whiteleg Shrimp Farming in the Mekong Delta",
      publisher: "Sustainability (MDPI)",
      url: "https://www.mdpi.com/2071-1050/12/11/4520",
    },
    {
      title: "Shrimp pond with aerator.jpg",
      publisher: "Herman Gunawan, Wikimedia Commons, CC BY-SA 3.0",
      url: "https://commons.wikimedia.org/wiki/File:Shrimp_pond_with_aerator.jpg",
    },
    {
      title: "CC BY-SA 3.0",
      publisher: "Creative Commons",
      url: "https://creativecommons.org/licenses/by-sa/3.0/deed.en",
    },
  ],
} satisfies Pick<ResourceArticle, "slug" | "updatedAt" | "imageBeforeQuickAnswer" | "image" | "sources">;
