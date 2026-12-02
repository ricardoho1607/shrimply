import type { ResourceArticle, ResourceSource } from "./resourceLibrary";

export const bioflocRoundTankSlug = "bioflok-udang-vaname-tambak-bundar";
export const bioflocStockingRange = "100-200";

export const bioflocRoundTankImage: NonNullable<ResourceArticle["image"]> = {
  src: `/resources/images/${bioflocRoundTankSlug}.webp`,
  alt: "Ilustrasi bioflok udang vaname tambak bundar HDPE dengan aerasi merata dan drainase tengah",
  width: 1200,
  height: 630,
};

export const bioflocRoundTankSources: ResourceSource[] = [
  {
    title: "Penaeus vannamei species fact sheet",
    publisher: "FAO",
    url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
  },
  {
    title: "Practical Guide for Rearing Pacific White Shrimp in Biofloc Systems",
    publisher: "Virginia Cooperative Extension",
    url: "https://www.pubs.ext.vt.edu/content/dam/pubs_ext_vt_edu/AREC/arec-314/AREC-314.pdf",
  },
  {
    title: "Effects of Stocking Density on Shrimp Performance in Biofloc and Mixotrophic Systems",
    publisher: "USDA Agricultural Research Service",
    url: "https://www.ars.usda.gov/research/publications/publication/?seqNo115=414605",
  },
  {
    title: "Solids flushing, mixing, and water velocity profiles within circular tanks",
    publisher: "Aquacultural Engineering",
    url: "https://agris.fao.org/search/en/providers/122535/records/65de42de7c7033e84bea5ea8",
  },
];
