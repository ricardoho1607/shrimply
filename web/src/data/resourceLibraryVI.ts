import { article as vannameiBeginnerGuide } from "./vi_articles/cara-budidaya-udang-vaname-pemula";
import { article as vannameiCycleBudget } from "./vi_articles/modal-budidaya-udang-vaname";
import { article as emsAhpnd } from "./vi_articles/ems-ahpnd-vibrio-udang-vaname";
import { article as tdsd } from "./vi_articles/penyakit-tdsd-udang-vaname";
import { article as myo } from "./vi_articles/penyakit-myo-imnv-udang-vaname";
import { article as aeration } from "./vi_articles/kincir-air-aerasi-tambak-udang-vaname";
import { article as planktonDrop } from "./vi_articles/plankton-drop-tambak-udang-vaname";
import { article as runningMortality } from "./vi_articles/udang-vaname-mati-lambat";
import { article as blackGill } from "./vi_articles/penyakit-insang-hitam-udang-vaname";
import { article as shrimpSurfacing } from "./vi_articles/udang-vaname-naik-ke-permukaan";
import { article as partialHarvest } from "./vi_articles/panen-parsial-udang-vaname";
import { article as shrimpGrading } from "./vi_articles/sortir-grading-udang-vaname";
import { article as shrimpCannibalism } from "./vi_articles/udang-vaname-kanibal";
import { article as vibrioHarveyi } from "./vi_articles/vibrio-harveyi-udang-bercahaya";
import { article as powerOutage } from "./vi_articles/listrik-padam-tambak-udang-vaname";
import { article as blackSludge } from "./vi_articles/lumpur-hitam-h2s-tambak-udang-vaname";
import { article as ihhnvDisease } from "./vi_articles/penyakit-ihhnv-udang-vaname-kerdil";
import { article as vannameiBrackishWater } from "./vi_articles/udang-vaname-air-payau-salinitas-rendah";
import { article as bioflocRoundTank } from "./vi_articles/bioflok-udang-vaname-tambak-bundar";
import { article as vannameiProbiotics } from "./vi_articles/probiotik-udang-vaname";
import { article as vannameiSeedSelection } from "./vi_articles/cara-memilih-benur-vaname";
import { article as vannameiPondPreparation } from "./vi_articles/persiapan-tambak-udang-vaname";
import { article as shrimpPondAmmonia } from "./vi_articles/cara-menurunkan-amonia-tambak-udang";
import { article as vannameiHarvest } from "./vi_articles/kapan-panen-udang-vaname";
import type { ResourceArticle, GlossarySection } from "./resourceLibrary";
import {
  defaultResourceAuthorVI,
  defaultTechnicalReviewerVI,
  defaultNutritionReviewerVI,
  defaultOperationsReviewerVI,
} from "./vi_articles/metadata";

import { article as vannameiWaterQualityParameters } from "./vi_articles/vannamei-water-quality-parameters";
import { article as shrimpPondWaterColourAlgae } from "./vi_articles/shrimp-pond-water-colour-algae";
import { article as pondPerformance } from "./vi_articles/pond-performance";
import { article as vannameiStockingDensity } from "./vi_articles/vannamei-stocking-density";
import { article as shrimpCyclePlanning } from "./vi_articles/shrimp-cycle-planning";
import { article as shrimpFarmRecordKeeping } from "./vi_articles/shrimp-farm-record-keeping";
import { article as vannameiGrowthChart } from "./vi_articles/vannamei-growth-chart";
import { article as shrimpSurvival } from "./vi_articles/survival-rate-sr-udang-vaname";
import { article as vannameiSampling } from "./vi_articles/cara-sampling-udang-vaname";
import { article as vannameiMolting } from "./vi_articles/udang-vaname-moulting";
import { article as slowShrimpGrowthAdgTroubleshooting } from "./vi_articles/slow-shrimp-growth-adg-troubleshooting";
import { article as fcrShrimpFarming } from "./vi_articles/fcr-shrimp-farming";
import { article as shrimpFeedIndexCalculation } from "./vi_articles/shrimp-feed-index-calculation";
import { article as vannameiFeedingRate } from "./vi_articles/vannamei-feeding-rate";
import { article as udangVanameTidakMauMakan } from "./vi_articles/udang-vaname-tidak-mau-makan";
import { article as feedInventoryControl } from "./vi_articles/feed-inventory-control";
import { article as feedTrayObservations } from "./vi_articles/feed-tray-observations";
import { article as waterQualityTrends } from "./vi_articles/water-quality-trends";
import { article as shrimpDiseaseAlerts } from "./vi_articles/shrimp-disease-alerts";
import { article as shrimpMortalityTracking } from "./vi_articles/shrimp-mortality-tracking";
import { article as whiteFecesDiseaseShrimp } from "./vi_articles/white-feces-disease-shrimp";
import { article as ehpShrimpDisease } from "./vi_articles/ehp-shrimp-disease";
import { article as whiteSpotSyndromeVirusShrimp } from "./vi_articles/white-spot-syndrome-virus-shrimp";
import { article as shrimpHarvestTracking } from "./vi_articles/shrimp-harvest-tracking";
import { article as shrimpFarmCogs } from "./vi_articles/shrimp-farm-cogs";
import { article as shrimpFarmCashFlow } from "./vi_articles/shrimp-farm-cash-flow";

export {
  defaultResourceAuthorVI,
  defaultTechnicalReviewerVI,
  defaultNutritionReviewerVI,
  defaultOperationsReviewerVI,
};

export const resourceArticlesVI: ResourceArticle[] = [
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

export const getResourceArticleVI = (slug: string): ResourceArticle | undefined =>
  resourceArticlesVI.find(article => article.slug === slug);

export const glossarySectionsVI: GlossarySection[] = [
  {
    title: "Chất lượng nước, Sức khỏe & Rủi ro",
    description: "Cẩm nang tra cứu chỉ số hóa lý nước, quản lý màu nước - tảo độc, nhận diện và phòng ngừa các bệnh nguy hiểm (phân trắng WFD, vi bào tử trùng EHP, đốm trắng WSSV).",
    terms: resourceArticlesVI.filter(article => article.section === "Chất lượng nước, Sức khỏe & Rủi ro"),
  },
  {
    title: "Quản lý trang trại & Vụ nuôi",
    description: "Tiêu chuẩn mật độ thả giống, lập kế hoạch lịch mùa vụ, thẻ điểm đánh giá hiệu suất ao và số hóa nhật ký ghi chép trang trại.",
    terms: resourceArticlesVI.filter(article => article.section === "Quản lý trang trại"),
  },
  {
    title: "Tăng trưởng & Thu mẫu",
    description: "Biểu đồ tăng trưởng tôm thẻ chân trắng, kỹ thuật chài mẫu xác định trọng lượng bình quân (MBW) và xử lý sự cố tôm chậm lớn, ADG sụt giảm.",
    terms: resourceArticlesVI.filter(article => article.section === "Tăng trưởng & Thu mẫu"),
  },
  {
    title: "Thức ăn & Kho bãi",
    description: "Bảng định mức cho ăn, tính chỉ số thức ăn ao tôm, tối ưu hóa hệ số FCR, kỹ thuật canh vó và kiểm soát hao hụt kho bãi.",
    terms: resourceArticlesVI.filter(article => article.section === "Thức ăn & Kho bãi"),
  },
  {
    title: "Thu hoạch & Tài chính",
    description: "Theo dõi sản lượng thu tỉa và thu dứt điểm, hạch toán giá thành sản xuất trên mỗi kg (COGS) và quản trị dòng tiền lưu động cho trang trại.",
    terms: resourceArticlesVI.filter(article => article.section === "Thu hoạch & Tài chính"),
  },
];
