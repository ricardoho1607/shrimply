import { SITE_CONFIG } from "../config/site";
import type { ResourceArticle } from "./resourceLibrary";

type FeedingRateLocale = "id" | "en" | "vi" | "th";

export const feedingRateImage = {
  src: "/resources/images/vannamei-feeding-rate-table.webp",
  width: 1280,
  height: 720,
};

export function feedingRateRows(locale: FeedingRateLocale): string[][] {
  const decimal = locale === "id" || locale === "vi" ? "," : ".";
  const unit = locale === "th" ? "กรัม" : "g";
  const format = (value: number, digits = 1) => value.toFixed(digits).replace(".", decimal);

  return [
    [`${format(1.65, 2)}-${format(3)} ${unit}`, `${format(6.5)}%`],
    ...[
      [5, 5.5],
      [7.5, 4.2],
      [10.5, 3.6],
      [14, 3.3],
      [17.5, 3.1],
      [21, 2.9],
      [25, 2.7],
      [29, 2.5],
      [33, 2.3],
    ].map(([weight, rate]) => [`${format(weight)} ${unit}`, `${format(rate)}%`]),
    [`> ${format(33)} ${unit}`, `${format(2.1)}%`],
  ];
}

const externalFeedingRateSources: ResourceArticle["sources"] = [
  {
    title: "Cultured Aquatic Species Information Programme: Penaeus vannamei",
    publisher: "FAO",
    url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
  },
  {
    title: "Better Management Practices for L. vannamei and P. monodon",
    publisher: "MPEDA",
    url: "https://mpeda.gov.in/farmers/?page_id=1693",
  },
  {
    title: "Pedoman Umum Pembesaran Udang Windu dan Udang Vaname",
    publisher: "KKP, Permen No. 75/PERMEN-KP/2016",
    url: "https://jdih.kkp.go.id/Homedev/DetailPeraturan/650",
  },
];

const shrimplyGuidanceTitle: Record<FeedingRateLocale, string> = {
  id: "Panduan dosis pakan Shrimply yang digunakan di aplikasi Shrimply",
  en: "Shrimply feeding rate guidance as implemented in the Shrimply app",
  vi: "Hướng dẫn tỷ lệ cho ăn của Shrimply áp dụng trong ứng dụng Shrimply",
  th: "แนวทางอัตราการให้อาหารของ Shrimply ที่ใช้ในแอป Shrimply",
};

export function feedingRateSources(locale: FeedingRateLocale): ResourceArticle["sources"] {
  const prefix = locale === "en" ? "" : `/${locale}`;

  return [
    {
      title: shrimplyGuidanceTitle[locale],
      publisher: "Shrimply",
      url: new URL(`${prefix}/resources/vannamei-feeding-rate#calculator`, SITE_CONFIG.url).href,
    },
    ...externalFeedingRateSources,
  ];
}
