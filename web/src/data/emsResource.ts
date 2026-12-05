import type { ResourceArticle } from "./resourceLibrary";
import { emsResourceSlug } from "../components/landing/publicRoutes";

export const emsResource = {
  slug: emsResourceSlug,
  publishedAt: "2026-12-05",
  updatedAt: "2026-12-05",
  imageBeforeQuickAnswer: true,
  keyTakeawaysAfterContent: true,
  image: {
    src: "/resources/images/ems-ahpnd-vibrio-udang-vaname.jpg",
    alt: "Infografis EMS/AHPND pada udang vaname tentang kematian hingga 100 persen dalam 30 sampai 35 hari setelah tebar, tanda awal, toksin Vibrio, benur SPF teruji PCR, dan biosekuriti",
    width: 1536,
    height: 1024,
  },
  takeaways: [],
  checklist: [],
  sources: [
    { title: "Penaeus vannamei species fact sheet", publisher: "FAO", url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm" },
    { title: "AHPND strategy manual: timing and mortality", publisher: "FAO", url: "https://doi.org/10.4060/cb2119en" },
    { title: "Diseases of Farmed Shrimps in the Philippines, Manual No. 16, third edition", publisher: "SEAFDEC/AQD", url: "https://www.seafdec.org.ph/free-downloads/" },
    { title: "Study of Vibrio associated with EMS and AHPND", publisher: "Frontiers in Marine Science", url: "https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2020.00290/full" },
    { title: "Aquatic animal health publications, including vannamei diseases", publisher: "ICAR-CIBA", url: "https://ciba.res.in/page/publications-on-aquatic-animal-health-2/" },
  ],
} satisfies Pick<ResourceArticle, "slug" | "publishedAt" | "updatedAt" | "imageBeforeQuickAnswer" | "keyTakeawaysAfterContent" | "image" | "takeaways" | "checklist" | "sources">;
