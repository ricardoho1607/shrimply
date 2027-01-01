import { article as vannameiBeginnerGuide } from "./th_articles/cara-budidaya-udang-vaname-pemula";
import { article as vannameiCycleBudget } from "./th_articles/modal-budidaya-udang-vaname";
import { article as emsAhpnd } from "./th_articles/ems-ahpnd-vibrio-udang-vaname";
import { article as tdsd } from "./th_articles/penyakit-tdsd-udang-vaname";
import { article as myo } from "./th_articles/penyakit-myo-imnv-udang-vaname";
import { article as aeration } from "./th_articles/kincir-air-aerasi-tambak-udang-vaname";
import { article as planktonDrop } from "./th_articles/plankton-drop-tambak-udang-vaname";
import { article as runningMortality } from "./th_articles/udang-vaname-mati-lambat";
import { article as blackGill } from "./th_articles/penyakit-insang-hitam-udang-vaname";
import { article as shrimpSurfacing } from "./th_articles/udang-vaname-naik-ke-permukaan";
import { article as partialHarvest } from "./th_articles/panen-parsial-udang-vaname";
import { article as shrimpGrading } from "./th_articles/sortir-grading-udang-vaname";
import { article as shrimpCannibalism } from "./th_articles/udang-vaname-kanibal";
import { article as vibrioHarveyi } from "./th_articles/vibrio-harveyi-udang-bercahaya";
import { article as powerOutage } from "./th_articles/listrik-padam-tambak-udang-vaname";
import { article as blackSludge } from "./th_articles/lumpur-hitam-h2s-tambak-udang-vaname";
import { article as ihhnvDisease } from "./th_articles/penyakit-ihhnv-udang-vaname-kerdil";
import { article as vannameiBrackishWater } from "./th_articles/udang-vaname-air-payau-salinitas-rendah";
import { article as bioflocRoundTank } from "./th_articles/bioflok-udang-vaname-tambak-bundar";
import { article as vannameiProbiotics } from "./th_articles/probiotik-udang-vaname";
import { article as vannameiSeedSelection } from "./th_articles/cara-memilih-benur-vaname";
import { article as vannameiPondPreparation } from "./th_articles/persiapan-tambak-udang-vaname";
import { article as shrimpPondAmmonia } from "./th_articles/cara-menurunkan-amonia-tambak-udang";
import { article as vannameiHarvest } from "./th_articles/kapan-panen-udang-vaname";
import type { ResourceArticle, GlossarySection } from "./resourceLibrary";
import {
  defaultResourceAuthorTH,
  defaultTechnicalReviewerTH,
  defaultNutritionReviewerTH,
  defaultOperationsReviewerTH,
} from "./th_articles/metadata";

import { article as vannameiWaterQualityParameters } from "./th_articles/vannamei-water-quality-parameters";
import { article as shrimpPondWaterColourAlgae } from "./th_articles/shrimp-pond-water-colour-algae";
import { article as pondPerformance } from "./th_articles/pond-performance";
import { article as vannameiStockingDensity } from "./th_articles/vannamei-stocking-density";
import { article as shrimpCyclePlanning } from "./th_articles/shrimp-cycle-planning";
import { article as shrimpFarmRecordKeeping } from "./th_articles/shrimp-farm-record-keeping";
import { article as vannameiGrowthChart } from "./th_articles/vannamei-growth-chart";
import { article as shrimpSurvival } from "./th_articles/survival-rate-sr-udang-vaname";
import { article as vannameiSampling } from "./th_articles/cara-sampling-udang-vaname";
import { article as vannameiMolting } from "./th_articles/udang-vaname-moulting";
import { article as slowShrimpGrowthAdgTroubleshooting } from "./th_articles/slow-shrimp-growth-adg-troubleshooting";
import { article as fcrShrimpFarming } from "./th_articles/fcr-shrimp-farming";
import { article as shrimpFeedIndexCalculation } from "./th_articles/shrimp-feed-index-calculation";
import { article as vannameiFeedingRate } from "./th_articles/vannamei-feeding-rate";
import { article as udangVanameTidakMauMakan } from "./th_articles/udang-vaname-tidak-mau-makan";
import { article as feedInventoryControl } from "./th_articles/feed-inventory-control";
import { article as feedTrayObservations } from "./th_articles/feed-tray-observations";
import { article as waterQualityTrends } from "./th_articles/water-quality-trends";
import { article as shrimpDiseaseAlerts } from "./th_articles/shrimp-disease-alerts";
import { article as shrimpMortalityTracking } from "./th_articles/shrimp-mortality-tracking";
import { article as whiteFecesDiseaseShrimp } from "./th_articles/white-feces-disease-shrimp";
import { article as ehpShrimpDisease } from "./th_articles/ehp-shrimp-disease";
import { article as whiteSpotSyndromeVirusShrimp } from "./th_articles/white-spot-syndrome-virus-shrimp";
import { article as shrimpHarvestTracking } from "./th_articles/shrimp-harvest-tracking";
import { article as shrimpFarmCogs } from "./th_articles/shrimp-farm-cogs";
import { article as shrimpFarmCashFlow } from "./th_articles/shrimp-farm-cash-flow";

export {
  defaultResourceAuthorTH,
  defaultTechnicalReviewerTH,
  defaultNutritionReviewerTH,
  defaultOperationsReviewerTH,
};

export const resourceArticlesTH: ResourceArticle[] = [
  vannameiBeginnerGuide,
  vannameiCycleBudget,
  bioflocRoundTank,
  vannameiProbiotics,
  vannameiSeedSelection,
  vannameiPondPreparation,
  vannameiWaterQualityParameters,
  shrimpPondAmmonia,
  shrimpPondWaterColourAlgae,
  pondPerformance,
  vannameiStockingDensity,
  shrimpCyclePlanning,
  shrimpFarmRecordKeeping,
  vannameiGrowthChart,
  shrimpSurvival,
  vannameiSampling,
  vannameiMolting,
  slowShrimpGrowthAdgTroubleshooting,
  fcrShrimpFarming,
  shrimpFeedIndexCalculation,
  vannameiFeedingRate,
  udangVanameTidakMauMakan,
  feedInventoryControl,
  feedTrayObservations,
  waterQualityTrends,
  shrimpDiseaseAlerts,
  emsAhpnd,
  tdsd,
  myo,
  aeration,
  planktonDrop,
  runningMortality,
  blackGill,
  shrimpSurfacing,
  partialHarvest,
  shrimpGrading,
  shrimpCannibalism,
  vibrioHarveyi,
  powerOutage,
  blackSludge,
  ihhnvDisease,
  shrimpMortalityTracking,
  whiteFecesDiseaseShrimp,
  ehpShrimpDisease,
  whiteSpotSyndromeVirusShrimp,
  vannameiHarvest,
  shrimpHarvestTracking,
  shrimpFarmCogs,
  shrimpFarmCashFlow,
  vannameiBrackishWater,
];

export const getResourceArticleTH = (slug: string): ResourceArticle | undefined =>
  resourceArticlesTH.find(article => article.slug === slug);

export const glossarySectionsTH: GlossarySection[] = [
  {
    title: "คุณภาพน้ำ สุขภาพ และความเสี่ยง",
    description: "คู่มือค่าพารามิเตอร์เคมีน้ำ การจัดการสีน้ำและสาหร่าย การป้องกันโรคกุ้ง และมาตรการความปลอดภัยทางชีวภาพฉุกเฉิน",
    terms: resourceArticlesTH.filter(article => article.section === "น้ำ สุขภาพ และความเสี่ยง"),
  },
  {
    title: "การจัดการฟาร์มและรอบการเลี้ยง",
    description: "มาตรฐานความหนาแน่นในการปล่อยลูกกุ้ง การวางแผนรอบการเลี้ยง สกอร์การ์ดประเมินประสิทธิภาพบ่อ และการบันทึกข้อมูลฟาร์ม",
    terms: resourceArticlesTH.filter(article => article.section === "การจัดการฟาร์ม"),
  },
  {
    title: "การเติบโตและการสุ่มตัวอย่าง",
    description: "กราฟการเติบโตของกุ้งขาวแวนนาไม การประเมินน้ำหนักเฉลี่ย (MBW/ABW) และการแก้ไขปัญหากุ้งโตช้า/ADG ต่ำ",
    terms: resourceArticlesTH.filter(article => article.section === "การเติบโตและการสุ่มตัวอย่าง"),
  },
  {
    title: "อาหารและคลังสินค้า",
    description: "ตารางอัตราการให้อาหาร การคำนวณดัชนีอาหารกุ้ง ประสิทธิภาพ FCR การเช็กยอ และการควบคุมสต็อกคลังสินค้า",
    terms: resourceArticlesTH.filter(article => article.section === "อาหารและคลังสินค้า"),
  },
  {
    title: "การจับกุ้งและการเงินฟาร์ม",
    description: "การบันทึกผลผลิตการจับกุ้ง โครงสร้างต้นทุนการผลิตต่อกิโลกรัม (COGS) และการวางแผนสภาพคล่องกระแสเงินสด",
    terms: resourceArticlesTH.filter(article => article.section === "การจับกุ้งและการเงิน"),
  },
];
