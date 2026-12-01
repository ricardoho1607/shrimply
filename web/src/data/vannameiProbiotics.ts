import type { ResourceArticle, ResourceSource } from "./resourceLibrary";

export const vannameiProbioticsSlug = "probiotik-udang-vaname";

const sources: ResourceSource[] = [
  {
    title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
    publisher: "FAO",
    url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
  },
  {
    title: "Investigating the Effect of Bacilli and Lactic Acid Bacteria on Cultured Litopenaeus vannamei",
    publisher: "Animals (MDPI)",
    url: "https://www.mdpi.com/2076-2615/14/18/2676",
  },
  {
    title: "Field-Scale Application of Multispecies Probiotics in Pacific White Shrimp",
    publisher: "Jurnal Perikanan Universitas Gadjah Mada",
    url: "https://journal.ugm.ac.id/jfs/article/view/111975",
  },
  {
    title: "Example of a Product Label Specifying Molasses and 24 Hours",
    publisher: "VietVet",
    url: "https://vietvetpharma.com/products/tpd-control",
  },
  {
    title: "Aquaculture Seafood Products and Unapproved Drugs",
    publisher: "U.S. FDA",
    url: "https://www.accessdata.fda.gov/cms_ia/importalert_27.html",
  },
];

export function vannameiProbioticsBase(localePrefix: string) {
  return {
    slug: vannameiProbioticsSlug,
    publishedAt: "2026-12-02",
    image: {
      src: "/resources/images/persiapan-tambak-udang-vaname.jpg",
      alt: "Kolam udang dengan kincir air untuk panduan probiotik udang vaname",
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
