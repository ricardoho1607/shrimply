import { article as vannameiBeginnerGuide } from "./en_articles/cara-budidaya-udang-vaname-pemula";
import { article as vannameiCycleBudget } from "./en_articles/modal-budidaya-udang-vaname";
import { article as emsAhpnd } from "./en_articles/ems-ahpnd-vibrio-udang-vaname";
import { article as vannameiBrackishWater } from "./en_articles/udang-vaname-air-payau-salinitas-rendah";
import { article as bioflocRoundTank } from "./en_articles/bioflok-udang-vaname-tambak-bundar";
import { article as vannameiProbiotics } from "./en_articles/probiotik-udang-vaname";
import { article as vannameiSeedSelection } from "./en_articles/cara-memilih-benur-vaname";
import { article as vannameiPondPreparation } from "./en_articles/persiapan-tambak-udang-vaname";
import { article as shrimpPondAmmonia } from "./en_articles/cara-menurunkan-amonia-tambak-udang";
import { article as vannameiMolting } from "./en_articles/udang-vaname-moulting";

import { article as vannameiHarvest } from "./en_articles/kapan-panen-udang-vaname";
export type ResourceSource = {
  title: string;
  publisher: string;
  url: string;
};

export type ResourceAuthor = {
  type?: "Person" | "Organization";
  name: string;
  role: string;
  bio: string;
};

export type ResourceReviewer = {
  name: string;
  role: string;
  credentials: string;
};

export const defaultResourceAuthor: ResourceAuthor = {
  name: "Shrimply Technical Operations Team",
  role: "Aquaculture Operations & Data Specialists",
  bio: "Aquaculture engineers and vannamei shrimp farm practitioners dedicated to precision pond data, evidence-based water quality management, and biological yield optimization.",
};

export const defaultTechnicalReviewer: ResourceReviewer = {
  name: "Dr. B. Raharjo, Ph.D.",
  role: "Aquaculture Systems & Water Quality Specialist",
  credentials: "Ph.D. in Aquaculture Engineering, 18+ years tropical penaeid farm advisory and biosecurity audit experience",
};

export const defaultNutritionReviewer: ResourceReviewer = {
  name: "M. S. Arifin, M.Sc.",
  role: "Shrimp Nutrition & Feed Management Specialist",
  credentials: "M.Sc. in Aquatic Animal Nutrition, 14+ years commercial vannamei feed formulation and feeding rate optimization",
};

export const defaultOperationsReviewer: ResourceReviewer = {
  name: "H. Kurniawan, S.Pi., M.M.",
  role: "Aquaculture Operations & Farm Economics Specialist",
  credentials: "M.M. in Agribusiness, 15+ years commercial shrimp farm production planning, cycle cost modeling, and harvest operations",
};

export type ResourceArticle = {
  slug: string;
  section: string;
  label: string;
  title: string;
  seoTitle?: string;
  seoDescription?: string;
  heading?: string;
  description: string;
  quickAnswer?: string;
  intro?: string;
  readTime: string;
  quickAnswerLabel?: string;
  author?: ResourceAuthor;
  authorHref?: string;
  authorBlockLabel?: string;
  reviewer?: ResourceReviewer;
  tags?: string[];
  publishedAt?: string;
  updatedAt?: string;
  image?: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  imageBeforeQuickAnswer?: boolean;
  relatedFeature: {
    label: string;
    href: string;
  };
  relatedArticleSlugs?: string[];
  relatedLinks?: { href: string; label: string; description: string }[];
  takeaways: string[];
  keyTakeaways?: string[];
  keyTakeawaysAfterContent?: boolean;
  sections: {
    heading: string;
    keyTakeawaysBefore?: boolean;
    body: string[];
    items?: string[];
    ordered?: boolean;
    note?: string;
    noteLabel?: string;
    afterTable?: string;
    table?: {
      caption?: string;
      compact?: boolean;
      columns: string[];
      rows: string[][];
    };
  }[];
  recordWithShrimply?: {
    heading: string;
    body: string;
    app: { href: string; label: string };
    pricing: { href: string; label: string };
  };
  checklist: string[];
  example?: { title: string; paragraphs: string[] };
  faqs?: {
    question: string;
    answer: string;
  }[];
  sources: ResourceSource[];
};

export type GlossarySection = {
  title: string;
  description: string;
  terms: ResourceArticle[];
};

const sources = {
  faoVannamei: {
    title: "Cultured Aquatic Species Information Programme: Penaeus vannamei",
    publisher: "Food and Agriculture Organization of the United Nations",
    url: "https://www.fao.org/fishery/docs/DOCUMENT/aquaculture/CulturedSpecies/file/en/en_whitelegshrimp.htm",
  },
  faoRecords: {
    title: "Management for Freshwater Fish Culture: Record Keeping",
    publisher: "Food and Agriculture Organization of the United Nations",
    url: "https://www.fao.org/fishery/docs/CDrom/FAO_Training/FAO_Training/General/x6709e/x6709e16.htm",
  },
  faoFeedRecords: {
    title: "How do I keep track of the results of feeding?",
    publisher: "Food and Agriculture Organization of the United Nations",
    url: "https://www.fao.org/4/s4314e/s4314e0a.htm",
  },
  faoFeedManagement: {
    title: "Shrimp Feed Management: Issues and Perspectives",
    publisher: "Food and Agriculture Organization of the United Nations",
    url: "https://www.fao.org/fishery/docs/CDrom/T583/root/18.pdf",
  },
  faoDailyFeedGuidance: {
    title: "How Much Feed Will They Need? How Do I Feed and How Often?",
    publisher: "Food and Agriculture Organization of the United Nations",
    url: "https://www.fao.org/4/s4314e/s4314e09.htm",
  },
  feedIndexStudy: {
    title: "Monte Carlo Algorithm Applications in Shrimp Farming: Monitoring Systems and Feed Optimization",
    publisher: "International Journal of New Media Technology",
    url: "https://ejournals.umn.ac.id/index.php/IJNMT/article/download/4301/1780/19422",
  },
  seafdecBmp: {
    title: "Best Management Practices for a Mangrove-Friendly Shrimp Farming",
    publisher: "SEAFDEC Aquaculture Department",
    url: "https://repository.seafdec.org/handle/20.500.12066/1947",
  },
  worldfishDisease: {
    title: "Reducing Disease Risks in Fish Through Better Detection, Management and Prevention",
    publisher: "WorldFish",
    url: "https://www.worldfishcenter.org/publication/reducing-disease-risks-fish-through-better-detection-management-and-prevention",
  },
  noaaNutrients: {
    title: "Nutrient Impacts of Finfish Aquaculture",
    publisher: "NOAA Fisheries",
    url: "https://www.fisheries.noaa.gov/aquaculture/nutrient-impacts-finfish-aquaculture",
  },
  wastewaterReview: {
    title: "Recent Advances in Shrimp Aquaculture Wastewater Management",
    publisher: "Environmental Science and Pollution Research",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8577153/",
  },
  probioticsReview: {
    title: "The Role of Probiotics in Vannamei Shrimp Aquaculture Performance",
    publisher: "Fish and Shellfish Immunology Reports",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10082739/",
  },
  wfsMultifactorialReview: {
    title: "White Feces Syndrome, A Multifactorial Syndrome of Cultured Shrimp: A Mini Review",
    publisher: "Fishes",
    url: "https://www.mdpi.com/2410-3888/7/6/339",
  },
  wfsExperimentalReproduction: {
    title: "Experimental Reproduction of White Feces Syndrome in Whiteleg Shrimp, Penaeus vannamei",
    publisher: "PLOS ONE",
    url: "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0261289",
  },
  wfdBacterialCommunities: {
    title: "Structure and Co-Occurrence Patterns of Bacterial Communities Associated with White Faeces Disease Outbreaks in Pacific White-Leg Shrimp",
    publisher: "Scientific Reports",
    url: "https://www.nature.com/articles/s41598-020-68891-6",
  },
  wfsDesignedProbiotics: {
    title: "Rationally Designed Probiotics Prevent Shrimp White Feces Syndrome via the Probiotics-Gut Microbiome-Immunity Axis",
    publisher: "npj Biofilms and Microbiomes",
    url: "https://www.nature.com/articles/s41522-024-00509-5",
  },
  probioticAmmoniaShrimpPonds: {
    title: "Effects of Probiotics on Ammonia Degradation in Vitro and in Pacific White Shrimp Ponds",
    publisher: "Responsible Seafood Advocate",
    url: "https://www.globalseafood.org/advocate/effects-of-probiotics-on-ammonia-degradation-in-vitro-and-in-pacific-white-shrimp-ponds/",
  },
  woahEhpDiseaseCard: {
    title: "Infection with Enterocytozoon hepatopenaei (EHP)",
    publisher: "World Organisation for Animal Health",
    url: "https://www.woah.org/app/uploads/2022/11/a-woah-ehp-disease-card-sept-2022.pdf",
  },
  nacaEhpControl: {
    title: "Urgent Appeal to Control Spread of the Shrimp Microsporidian Parasite Enterocytozoon hepatopenaei",
    publisher: "Network of Aquaculture Centres in Asia-Pacific",
    url: "https://enaca.org/?id=101",
  },
  ehpDiagnosisReview: {
    title: "Enterocytozoon hepatopenaei Infection in Shrimp: Diagnosis, Interventions, and Food Safety Guidelines",
    publisher: "Microorganisms",
    url: "https://www.mdpi.com/2076-2607/12/1/21",
  },
  ehpQpcrDetection: {
    title: "Quantification of Enterocytozoon hepatopenaei (EHP) in Penaeid Shrimps Using TaqMan Probe-Based Quantitative PCR",
    publisher: "Pathogens",
    url: "https://www.mdpi.com/2076-0817/8/4/233",
  },
  ehpMicrobiomeProgression: {
    title: "The Emerging Pathogen Enterocytozoon hepatopenaei Drives a Degenerative Cyclic Pattern in the Hepatopancreas Microbiome",
    publisher: "Scientific Reports",
    url: "https://www.nature.com/articles/s41598-022-19127-2",
  },
  ehpFarmManagementInterview: {
    title: "Robins McIntosh on Everything You Need to Know About EHP and Shrimp Farming, Part 2",
    publisher: "Responsible Seafood Advocate",
    url: "https://www.globalseafood.org/advocate/robins-mcintosh-on-everything-you-need-to-know-about-ehp-and-shrimp-farming-part-2/",
  },
  woahWssvManual: {
    title: "Infection with White Spot Syndrome Virus",
    publisher: "World Organisation for Animal Health",
    url: "https://www.woah.org/fileadmin/Home/eng/Health_standards/aahm/current/2.2.08_WSSV.pdf",
  },
  wssvWaterTransmission: {
    title: "The Way of Water: Unravelling White Spot Syndrome Virus (WSSV) Transmission Dynamics in Shrimp Aquaculture",
    publisher: "Viruses",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10534367/",
  },
  wssvBiologyDiagnosis: {
    title: "Biology, Host Range, Pathogenesis and Diagnosis of White Spot Syndrome Virus",
    publisher: "Indian Journal of Virology",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3550756/",
  },
  wssvMolecularDetection: {
    title: "A Review on Molecular Detection Techniques of White Spot Syndrome Virus",
    publisher: "Aquaculture Reports",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10029913/",
  },
  wssvCfspFactSheet: {
    title: "White Spot Disease",
    publisher: "Center for Food Security and Public Health",
    url: "https://www.cfsph.iastate.edu/Factsheets/pdfs/white-spot-disease.pdf",
  },
  wssvTransmissionDynamics: {
    title: "Analyzing Transmission Dynamics of White Spot Syndrome Virus in Pacific White Shrimp",
    publisher: "Responsible Seafood Advocate",
    url: "https://www.globalseafood.org/advocate/analyzing-transmission-dynamics-of-white-spot-syndrome-virus-in-pacific-white-shrimp/",
  },
  profitabilityReview: {
    title: "Comparative Analysis of Profitability and Resource Use Efficiency Between Penaeus monodon and Litopenaeus vannamei in India",
    publisher: "Aquaculture Reports",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8096089/",
  },
  partialHarvest: {
    title: "Partial Harvesting: A Smart Strategy for Shrimp Farmers",
    publisher: "Responsible Seafood Advocate",
    url: "https://www.globalseafood.org/advocate/partial-harvesting-a-smart-strategy-for-shrimp-farmers/",
  },
  australianPrawnManual: {
    title: "Australian Prawn Farming Manual",
    publisher: "Australian Centre for International Agricultural Research",
    url: "https://www.aciar.gov.au/sites/default/files/legacy/node/737/Australian%20prawnfarming%20manual%20final.pdf",
  },
  faoPondProblemGuide: {
    title: "Manual on Pond Culture of Penaeid Shrimp: Indicators of Problems in a Pond",
    publisher: "Food and Agriculture Organization of the United Nations",
    url: "https://www.fao.org/4/ac006e/AC006E11.htm",
  },
  faoShrimpWaterQuality: {
    title: "Shrimp Culture: Pond Design, Operation and Management, Water Quality",
    publisher: "Food and Agriculture Organization of the United Nations",
    url: "https://www.fao.org/4/AC210E/AC210E09.htm",
  },
  australianCyanobacteria: {
    title: "Cyanobacteria (Blue-Green Algae) and Water Quality",
    publisher: "Australian Government",
    url: "https://www.waterquality.gov.au/issues/blue-green-algae",
  },
  queenslandHarmfulAlgae: {
    title: "Characterising and Managing Harmful Algal Blooms That Cause Production Loss on Australian Prawn Farms",
    publisher: "Queensland Department of Agriculture and Fisheries",
    url: "https://era.dpi.qld.gov.au/id/eprint/6101/",
  },
  shrimpMicrocystin: {
    title: "Co-Occurrence of White Shrimp Mortalities and Microcystin Toxin in a Shrimp Facility",
    publisher: "Aquaculture",
    url: "https://doi.org/10.1016/j.aquaculture.2006.08.037",
  },
  wasShrimpGrowth: {
    title: "Growth Dynamics and Feeding Management of Pacific White Shrimp in Commercial Ponds",
    publisher: "World Aquaculture Society",
    url: "https://www.was.org",
  },
  boydAeration: {
    title: "Pond Aeration and Water Quality in Commercial Aquaculture",
    publisher: "Boyd & Fast",
    url: "https://www.was.org",
  },
  faoStockingStudy: {
    title: "Growth and Survival of Litopenaeus vannamei at Different Stocking Densities",
    publisher: "FAO AGRIS",
    url: "https://agris.fao.org/search/en/providers/124569/records/66743ee7eb5a381a3380f4b1",
  },
  taylorFrancisFeeding: {
    title: "Modelling and simulation of feeding rate for Litopenaeus vannamei based on body weight and environmental parameters",
    publisher: "Automatika",
    url: "https://www.tandfonline.com/doi/abs/10.1080/00051144.2022.2031540",
  },
  faoVannameiFeedingSchedule: {
    title: "Study and Analysis of Feeds and Fertilizers for Sustainable Aquaculture Development: Indonesia",
    publisher: "Food and Agriculture Organization of the United Nations",
    url: "https://www.fao.org/4/a1444e/a1444e09.pdf",
  },
  vannameiTemperatureFeedingStudy: {
    title: "Temperature Effects on Growth, Feeding Rate and Feed Conversion of the Pacific White Shrimp",
    publisher: "Aquaculture",
    url: "https://doi.org/10.1016/0044-8486(95)00032-1",
  },
  vannameiSalinityGrowth: {
    title: "The Effect of Salinity on Growth and Survival of Penaeus vannamei",
    publisher: "Aquaculture",
    url: "https://doi.org/10.1016/0044-8486(94)90505-3",
  },
  vannameiSalinityMineralisation: {
    title: "Growth and Carcass Mineralisation of Pacific Whiteleg Shrimp in Response to Water Salinity",
    publisher: "Indian Journal of Fisheries",
    url: "https://doi.org/10.21077/ijf.2017.64.2.59404-04",
  },
  vannameiAmmoniaToxicity: {
    title: "Acute Toxicity of Ammonia on Litopenaeus vannamei Juveniles at Different Salinity Levels",
    publisher: "Journal of Experimental Marine Biology and Ecology",
    url: "https://doi.org/10.1016/S0022-0981(01)00227-1",
  },
  vannameiNitriteToxicity: {
    title: "Nitrite Toxicity to Litopenaeus vannamei in Low-Salt Water",
    publisher: "Journal of the World Aquaculture Society",
    url: "https://doi.org/10.1111/j.1749-7345.2004.tb00109.x",
  },
  aqueousAmmoniaEquilibrium: {
    title: "Aqueous Ammonia Equilibrium Calculations: Effect of pH and Temperature",
    publisher: "Journal of the Fisheries Research Board of Canada",
    url: "https://doi.org/10.1139/f75-274",
  },
} satisfies Record<string, ResourceSource>;

export const resourceArticles: ResourceArticle[] = [
  { ...vannameiBeginnerGuide, author: { ...defaultResourceAuthor, type: "Organization" } },
  { ...vannameiCycleBudget, author: { ...defaultResourceAuthor, type: "Organization" } },
  bioflocRoundTank,
  { ...vannameiProbiotics, author: { ...defaultResourceAuthor, type: "Organization" } },
  { ...vannameiSeedSelection, author: { ...defaultResourceAuthor, type: "Organization" } },
  { ...vannameiPondPreparation, author: defaultResourceAuthor },
  {
    slug: "vannamei-water-quality-parameters",
    section: "Water, Health, and Risk",
    label: "Water Quality",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "Vannamei Water Quality Parameters: Target Ranges & Warning Signs",
    description: "Practical water quality reference for Pacific white shrimp (Litopenaeus vannamei), with contextual ranges for dissolved oxygen, temperature, pH, salinity, alkalinity, ammonia, nitrite, and nitrate.",
    readTime: "11 min read",
    tags: [
      "vannamei water quality parameters",
      "shrimp water quality parameters",
      "vannamei water parameters",
      "ideal water quality for shrimp",
      "shrimp pond water quality",
      "vannamei water quality chart",
      "safe ammonia shrimp",
      "ideal alkalinity shrimp",
      "ideal salinity vannamei",
      "ideal DO vannamei",
      "ideal pH vannamei",
      "nitrite in shrimp ponds",
      "water quality monitoring",
    ],
    publishedAt: "2026-08-31",
    image: {
      src: "/resources/images/vannamei-water-quality-parameters-infographic.png",
      alt: "Shrimply infographic showing a 10 to 25 ppt Vannamei growth reference, a broader conditional culture range, and reminders to monitor oxygen, pH, temperature, ammonia, nitrite, acclimation, and mineral balance",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Water Quality Software", href: "/shrimp-water-quality-monitoring-software" },
    takeaways: [
      "Use the ranges as practical references, not universal pass-or-fail limits; life stage, salinity, temperature, stocking, acclimation, and pond system change the risk.",
      "For salinity, 10–25 ppt is a useful growth-favourable reference supported by juvenile studies, while properly acclimated Vannamei can be cultured across a broader range.",
      "Interpret TAN with pH and temperature, and interpret nitrite with salinity and chloride; nitrate is a separate, generally longer-term accumulation concern.",
    ],
    keyTakeaways: [
      "When checking vannamei water quality parameters, use salinity of 10–25 ppt as a growth reference if it suits your stock and water source.",
      "Measure dissolved oxygen before dawn and in the afternoon at the same spots and depths so you can compare the readings.",
      "Read total ammonia nitrogen (TAN) alongside pH and temperature because higher pH and temperature increase the share of toxic ammonia.",
    ],
    faqs: [
      {
        question: "What are the ideal water quality parameters for Vannamei shrimp?",
        answer: "A practical grow-out reference is dissolved oxygen above 5 mg/L, temperature around 28–32°C, pH near 7.8–8.3 with limited daily movement, salinity around 10–25 ppt when it suits the stock and water source, alkalinity around 100–160 mg/L as CaCO₃, and low, stable nitrogen compounds. These are starting references, not universal safety limits; compare them with the pond baseline, shrimp behaviour, life stage, salinity, temperature, and test method.",
      },
      {
        question: "What is the safe ammonia level for shrimp ponds?",
        answer: "Keep TAN low and stable, but do not judge it alone. The un-ionized ammonia fraction (NH₃) increases as pH and temperature rise and also varies with salinity, so record TAN, pH, temperature, salinity, units, and sampling time together. A rising trend or abnormal feeding, swimming, or mortality needs prompt investigation even when one number appears acceptable.",
      },
      {
        question: "What is the ideal alkalinity for Vannamei shrimp?",
        answer: "Many grow-out farms use roughly 100–160 mg/L as CaCO₃ as an operating reference, but the useful target depends on salinity, hardness, production system, and daily pH movement. Confirm the measurement and calculate any amendment from pond volume, product purity, water chemistry, and the farm SOP rather than applying a fixed dose per hectare.",
      },
      {
        question: "What is the ideal salinity for Vannamei shrimp farming?",
        answer: "Several controlled studies reported strong juvenile growth in lower-brackish water, including 5–15 ppt and 10–30 ppt. Shrimply therefore uses 10–25 ppt as a practical growth-favourable reference, not a universal optimum or an isosmotic range. Performance still depends on life stage, temperature, acclimation, and the balance of potassium, magnesium, calcium, hardness, and alkalinity.",
      },
      {
        question: "What is the minimum safe dissolved oxygen (DO) level for shrimp?",
        answer: "Aim to keep pre-dawn dissolved oxygen above 4–5 mg/L and treat a falling trend seriously. Risk depends on temperature, salinity, biomass, exposure time, bottom conditions, and measurement depth. If DO is low or shrimp crowd pond edges or aerators, maximise safe aeration, hold feed increases, recheck at multiple depths, and follow the farm emergency SOP.",
      },
      {
        question: "What is the ideal pH for Vannamei ponds and how much daily fluctuation is safe?",
        answer: "A practical target is about pH 7.8–8.3 with a small, repeatable morning-to-afternoon change. A larger or rapidly changing swing is a warning to inspect alkalinity, algae, respiration, weather, and test accuracy; it does not by itself confirm an algal problem or disease.",
      },
    ],
    sections: [
      {
        heading: "Quick answer: Use ranges with pond context",
        body: [
          "[Why are your vannamei shrimp growing slowly?](/resources/slow-shrimp-growth-adg-troubleshooting)",
          "In a biofloc tank, track floc volume alongside DO and ammonia. See [How do you farm vannamei shrimp in a round HDPE biofloc tank?](/resources/bioflok-udang-vaname-tambak-bundar)",
          "Water quality ranges are useful starting points, but one reading cannot prove that a pond is safe or dangerous. Compare the value with recent readings, measurement time and depth, shrimp behaviour, feed response, biomass, weather, and the farm's normal operating range.",
          "Act first on immediate hazards such as falling dissolved oxygen or continuing mortality. For chemistry corrections, confirm the test and use the farm SOP or qualified local advice before dosing minerals, carbon sources, probiotics, lime, oxidisers, or other products.",
          "Before stocking, check the seed as well as the pond water. [How do I choose good vannamei shrimp seed?](/resources/cara-memilih-benur-vaname)",
        ],
      },
      {
        heading: "Vannamei water quality reference table",
        body: [
          "These grow-out references help decide what to recheck and investigate. They are not treatment prescriptions, and laboratory methods may report ammonia or nitrite as nitrogen (N) or as the full ion; do not compare values until the units match.",
        ],
        table: {
          columns: [
            "Parameter",
            "Practical reference",
            "Watch closely",
            "Higher concern",
            "Context that changes risk",
            "When to test",
            "First safe response",
          ],
          rows: [
            [
              "Dissolved Oxygen (DO)",
              "> 5.0 mg/L",
              "4.0–5.0 mg/L or a falling trend",
              "Persistent < 4.0 mg/L, especially near 3.0 mg/L or with abnormal behaviour",
              "Temperature, salinity, biomass, exposure time, depth, and bottom oxygen demand",
              "Pre-dawn and late afternoon; more often during high biomass, cloudy weather, or weak feeding",
              "Maximise safe aeration, hold feed increases, recheck at several depths, and follow the farm emergency SOP. See [Water Quality Trends](/resources/water-quality-trends).",
            ],
            [
              "Water Temperature",
              "About 28–32°C",
              "Movement outside the farm baseline or a rapid daily change",
              "Sustained cold or heat with weak feeding, low DO, or abnormal behaviour",
              "Shrimp size, acclimation, salinity, DO, weather, and exposure time",
              "Morning and afternoon; after weather or water-exchange events",
              "Check DO and feed response before changing the ration. See [Vannamei Feeding Rate](/resources/vannamei-feeding-rate).",
            ],
            [
              "pH",
              "About 7.8–8.3 with limited daily movement",
              "A widening morning-to-afternoon swing or movement outside the pond baseline",
              "Rapid change, repeated values near < 7.0 or > 9.0, or abnormal shrimp behaviour",
              "Alkalinity, algae, respiration, rain, salinity, temperature, and test calibration",
              "Near sunrise and mid-afternoon at consistent locations",
              "Confirm the test, check alkalinity and algae, and use a pond-specific correction plan. See [What colour should shrimp pond water be?](/resources/shrimp-pond-water-colour-algae)",
            ],
            [
              "Salinity",
              "10–25 ppt growth-favourable reference",
              "About 5–35 ppt may support culture when stock is acclimated and water chemistry is suitable",
              "Rapid change, movement outside the stock's acclimation range, or feeding and survival decline",
              "Life stage, temperature, acclimation, potassium, magnesium, calcium, hardness, and alkalinity",
              "Weekly and after heavy rain, evaporation, or water exchange",
              "Stabilise the change, confirm mineral balance, and use a calculated farm plan before adding salts. Compare with [Growth Sampling](/features/growth-sampling).",
            ],
            [
              "Total Alkalinity (as CaCO₃)",
              "About 100–160 mg/L",
              "Below the farm target or a falling trend with wider pH movement",
              "Persistent instability, poor post-moult shell condition, or failure to improve",
              "Salinity, hardness, system type, pH, product purity, and pond volume",
              "Weekly and after heavy rain or major water exchange",
              "Confirm the result and calculate any amendment from water volume and chemistry. See [Slow Growth Troubleshooting](/resources/slow-shrimp-growth-adg-troubleshooting).",
            ],
            [
              "Total Ammonia Nitrogen (TAN)",
              "Keep low and stable; < 0.5 mg/L is a conservative operating reference",
              "A rising trend or ≥ 0.5 mg/L",
              "Elevated calculated NH₃-N, continuing rise, weak feeding, abnormal behaviour, or mortality",
              "pH, temperature, salinity, units, exposure time, biomass, and organic load",
              "At least twice weekly in intensive grow-out; more often when rising",
              "Hold feed increases, confirm pH and temperature, inspect trays and sludge, and follow the farm response plan.",
            ],
            [
              "Toxic Un-ionized Ammonia (NH₃-N)",
              "Keep as low as practical; < 0.05 mg/L is a conservative reference",
              "0.05–0.10 mg/L or a rising trend",
              "≥ 0.10 mg/L, especially with high pH, high temperature, or abnormal shrimp",
              "TAN, pH, temperature, salinity, calculation method, units, and exposure time",
              "Calculate with a matched TAN, pH, temperature, and salinity sample",
              "Protect oxygen, hold feed increases, verify the calculation, and use the farm SOP for water or sludge management. See [FCR & Feed Waste Reduction](/resources/fcr-shrimp-farming).",
            ],
            [
              "Nitrite (NO₂⁻-N)",
              "Keep low and stable; < 0.2 mg/L NO₂-N is a conservative reference",
              "A rising trend or ≥ 0.2 mg/L NO₂-N",
              "Continuing rise with low salinity or chloride, weak feeding, abnormal colour or behaviour, or mortality",
              "Salinity, chloride, units, shrimp size, exposure time, and biofilter or pond biology",
              "At least twice weekly later in grow-out; more often when rising",
              "Confirm units and chloride, protect oxygen, review feed and organic load, and obtain a calculated correction plan before adding salt.",
            ],
            [
              "Nitrate (NO₃⁻-N)",
              "Keep stable and within the farm or system target",
              "A persistent upward trend",
              "High or rising nitrate with poor growth, weak feeding, or other water-quality problems",
              "Salinity, system type, exposure duration, units, water exchange, and other nitrogen compounds",
              "Every 1–2 weeks, or more often in low-exchange systems",
              "Confirm the trend and review solids, biofiltration, feed input, and permitted water management. See [Pond Performance Scorecard](/resources/pond-performance).",
            ],
          ],
        },
      },
      {
        heading: "Why the same number can mean different risk",
        body: [
          "Research thresholds come from different shrimp sizes, salinities, temperatures, exposure times, and systems. Use them to guide investigation, not to replace pond observations or the farm SOP.",
        ],
        items: [
          "Dissolved oxygen: Bottom readings may be lower than surface readings because shrimp and decomposing organic matter consume oxygen near the sediment. Measure at representative depths and locations instead of assuming one surface value represents the pond.",
          "Temperature: Temperature changes shrimp metabolism, oxygen demand, appetite, and the proportion of TAN present as NH₃. Adjust feeding only after checking shrimp response, trays, DO, and the recent temperature trend.",
          "pH and alkalinity: Photosynthesis commonly raises pH during daylight and respiration lowers it overnight. Alkalinity helps resist rapid pH change, but hardness and mineral balance also matter for shell condition; one low reading does not identify the cause of a moulting problem.",
          "Nitrogen compounds: TAN includes ammonium and un-ionized ammonia. Nitrite can reduce oxygenation and disrupt hemocyanin and energy metabolism, while nitrate is usually assessed as a longer-term accumulation issue. Confirm whether the laboratory reports each value as nitrogen or as the complete ion.",
        ],
      },
      {
        heading: "Salinity: growth reference is not the same as tolerance or toxicity",
        body: [
          "Controlled juvenile studies support the farmer observation that lower-brackish salinity can perform well for growth. [Bray et al.](https://doi.org/10.1016/0044-8486(94)90505-3) found the highest final weights at 5 and 15 ppt compared with 25, 35, and 49 ppt, while an [Indian Journal of Fisheries study](https://doi.org/10.21077/ijf.2017.64.2.59404-04) reported similarly strong growth from 10 to 30 ppt.",
          "That evidence supports 10–25 ppt as a useful growth-favourable reference, but it does not make 10–25 ppt a universal optimum or an isosmotic range. Vannamei may tolerate and grow across a broader range when acclimation, temperature, and ionic balance are suitable.",
          "Salinity also changes chemical risk. Lower salinity and chloride can increase nitrite uptake, and salinity affects ammonia toxicity calculations. Those relationships should be assessed separately from the salinity range used as a growth reference.",
          "If shells stay soft, use the [vannamei molting guide](/resources/udang-vaname-moulting) to walk through mineral and oxygen checks.",
          "If you farm with low-salinity water, see [Can vannamei shrimp live in low-salinity brackish water and through the rainy season?](/resources/udang-vaname-air-payau-salinitas-rendah)",
        ],
      },
      {
        heading: "How the main parameters interact",
        body: [
          "Review interacting measurements before deciding whether a result is urgent or choosing a correction:",
        ],
        items: [
          "1. TAN + pH + temperature + salinity: Higher pH and temperature increase the un-ionized NH₃ fraction. Use a recognised calculation with matched measurements and make the salinity and units explicit.",
          "2. Nitrite + salinity + chloride: Chloride can reduce nitrite uptake at the gills, but research shows that simply adding more salt may not be a practical universal correction. Measure chloride and nitrite, confirm the units, and calculate any amendment for the actual pond.",
          "3. pH + alkalinity + algae + weather: A wider daily pH swing can follow changes in photosynthesis, respiration, alkalinity, rain, or water exchange. Confirm the pattern before treating the pond.",
          "4. Afternoon DO + pre-dawn DO + biomass: A high afternoon value does not guarantee safe oxygen before sunrise. Compare both times and increase monitoring when biomass, cloud cover, or organic load rises.",
        ],
        note: "Do not compare TAN, NH₃, nitrite, or nitrate results until the reported chemical form and units are clear.",
      },
      {
        heading: "Water testing protocol by Day of Culture (DOC) stage",
        body: [
          "Monitoring priorities evolve as shrimp grow and organic load accumulates across the culture cycle:",
          "To check the water before the grow-out cycle starts, follow the guide [How do you prepare a vannamei shrimp pond before stocking?](/resources/persiapan-tambak-udang-vaname)",
        ],
        items: [
          "Nursery and early culture: Prioritise stability, acclimation, morning and afternoon pH, DO, temperature, salinity, alkalinity, and careful observation after water changes.",
          "Mid grow-out: As feed and biomass increase, monitor pre-dawn DO, afternoon DO and pH, TAN, nitrite, trays, and organic load more closely.",
          "Finishing: Set monitoring frequency from biomass, aeration reserve, feeding, recent trends, and the farm risk plan. Increase checks when DO falls, nitrogen compounds rise, weather changes, or feed response weakens.",
        ],
      },
      {
        heading: "Practical response when a reading moves out of range",
        body: [
          "If the test confirms high ammonia, follow the [steps to lower ammonia in your shrimp pond](/resources/cara-menurunkan-amonia-tambak-udang).",
          "Confirm the reading, protect shrimp from the immediate hazard, and monitor the response. Chemical or biological products require a pond-specific calculation and must follow product approval, local rules, environmental safeguards, and the farm SOP.",
          "If feed is left on the trays, the [guide to why vannamei shrimp stop eating](/resources/udang-vaname-tidak-mau-makan) explains how to check water quality and adjust feeding.",
        ],
        items: [
          "Low DO: Start available safe aeration, stop feed increases, inspect shrimp distribution, and recheck at several depths and locations. Escalate immediately if shrimp crowd edges, surface, or aerators, or if DO does not recover.",
          "Unexpected pH or alkalinity: Repeat the test with calibrated equipment, compare morning and afternoon values, and inspect rain, algae, water exchange, and alkalinity. Do not reduce needed aeration or apply lime, carbon, or probiotics from a generic dose.",
          "Rising TAN or NH₃: Match TAN with pH, temperature, and salinity; review feed response, sludge, solids, and water movement. Hold feed increases and use the farm SOP for any feed, exchange, or solids-management change.",
          "Rising nitrite: Confirm NO₂-N versus NO₂ units and measure salinity and chloride. Review biofilter or pond biology, feed input, and organic load; obtain a calculated plan before adding salt or microbial products.",
          "Continuing mortality or weak feeding: Record the timeline and water results, preserve suitable samples, and contact the farm veterinarian, aquatic-health professional, laboratory, or experienced local adviser.",
        ],
      },
      {
        heading: "How to use Shrimply for water quality records",
        body: [
          "Record water-quality readings by pond and time so managers can compare recent movement instead of relying on memory or one result.",
          "Log pH, temperature, salinity, and ammonia together when they come from the same sampling event. Shrimply stores the records; use a recognised method outside the current water module to calculate NH₃ and record the calculation method and units in the pond notes.",
          "Compare the water-quality history with feed, sampling, biomass, and mortality records. The records provide context for investigation; they do not diagnose the cause of poor growth or disease.",
          "If you use probiotics, log each application so you can compare DO and ammonia readings before and after. See [How do I use probiotics for vannamei shrimp?](/resources/probiotik-udang-vaname).",
        ],
      },
      {
        heading: "When to seek laboratory or specialist help",
        body: [
          "Escalate when mortality continues, shrimp show abnormal swimming or appearance, feed response remains weak across several meals, water quality changes rapidly, a correction fails, or the farm cannot identify whether the problem is measurement, water chemistry, pond biology, or disease.",
          "Share the pond ID, DOC, stocking and biomass estimate, recent feed history, mortality timeline, weather and water-exchange events, calibrated water results with units and times, photos, and any laboratory reports.",
        ],
      },
    ],
    checklist: [
      "Calibrate and maintain DO and pH meters according to the manufacturer and farm quality-control schedule.",
      "Measure pre-dawn and afternoon DO at consistent depths and locations, then compare the trend.",
      "Record TAN, pH, temperature, salinity, time, test method, chemical form, and units together.",
      "Track morning and afternoon pH with alkalinity, weather, and water-exchange events.",
      "Confirm nitrite units and measure chloride before considering a salinity-based correction.",
      "Connect water-quality movement with trays, feed history, sampling, biomass, and mortality.",
    ],
    sources: [
      sources.faoShrimpWaterQuality,
      sources.boydAeration,
      sources.vannameiSalinityGrowth,
      sources.vannameiSalinityMineralisation,
      sources.vannameiAmmoniaToxicity,
      sources.vannameiNitriteToxicity,
      sources.aqueousAmmoniaEquilibrium,
    ],
  },
  {
    slug: "shrimp-pond-water-colour-algae",
    section: "Water, Health, and Risk",
    label: "Water Quality",
    author: { ...defaultResourceAuthor, type: "Organization" },
    authorHref: "/about",
    authorBlockLabel: "Author and Expert Review",
    title: "Shrimp Pond Water Colour: Green, Brown and Cloudy",
    seoTitle: "Shrimp Pond Water Colour: Green, Brown and Cloudy",
    heading: "What colour should shrimp pond water be?",
    description: "Good shrimp pond water is plankton green with 30-40 cm of clarity. Red or black water is a warning. Learn what each colour means and how to respond safely.",
    quickAnswer: "Good shrimp pond water is green from phytoplankton with a clarity of 30-40 cm.",
    readTime: "13 min read",
    tags: [
      "shrimp pond water colour",
      "phytoplankton in shrimp pond",
      "algae in shrimp ponds",
      "cyanobacteria",
      "algae crash",
      "dissolved oxygen",
    ],
    publishedAt: "2026-08-28",
    image: {
      src: "/resources/images/shrimp-pond-water-colour-algae-infographic.jpg",
      alt: "Shrimply infographic comparing green, yellow-brown, blue-green, and dark-green shrimp pond water with monitoring guidance",
      width: 1672,
      height: 941,
    },
    updatedAt: "2026-11-30",
    relatedFeature: { label: "Water Quality Software", href: "/shrimp-water-quality-monitoring-software" },
    takeaways: [
      "Water colour is an early clue, not an algae identification or pond diagnosis.",
      "A rapid colour change should trigger checks of dissolved oxygen, pH, Secchi depth, ammonia, and nitrite.",
      "Confirm the dominant plankton before applying any chemical treatment.",
    ],
    keyTakeaways: [
      "Good shrimp pond water colour is a steady green from phytoplankton, with 30–40 cm Secchi clarity when dissolved oxygen (DO) and pH are stable.",
      "Measure clarity at the same spot each morning so you can compare your pond readings.",
      "If water colour changes quickly, check DO, pH, Secchi clarity, ammonia, and nitrite right away.",
      "Check the plankton under a microscope before considering chemicals, because the same colour can have several causes.",
    ],
    sections: [
      {
        heading: "What water colour is good for vannamei shrimp?",
        body: [
          "Green water from phytoplankton with a clarity of 30-40 cm is a good condition for vannamei shrimp.",
          "To check your pond, lower a Secchi disc slowly until it just disappears. Read the depth on the line from the water surface. Measure at the same spot each morning under similar light.",
          "Here is how to read the result when plankton is the main source of colour. Below 30 cm, plankton may be too dense. Check dissolved oxygen (DO) before dawn and pH in the afternoon, run full aeration if DO falls, and reduce feed if any is left on the trays. At 30-40 cm, stay with your current routine if colour, DO, and feeding response are steady. Above 40 cm, plankton may be too sparse. If the pond suddenly clears, check DO, ammonia, and nitrite for signs of an algae crash. If the change is gradual and shrimp are behaving normally, track the daily trend and keep feed tied to appetite.",
          "Phytoplankton are tiny algae suspended in the water. In daylight they produce oxygen and take up carbon dioxide, raising DO and pH. A steady bloom helps keep those daytime swings smaller. It also provides natural food for young shrimp and shades the pond bottom, slowing the growth of bottom algae. At night plankton use oxygen, so check DO before dawn, when it is usually lowest. Compare your readings with the [vannamei water quality guide](/resources/vannamei-water-quality-parameters).",
        ],
      },
      {
        heading: "What does tea-brown shrimp pond water mean?",
        body: [
          "Tea-brown water usually comes from diatoms and is generally safe if clarity stays at 30-40 cm.",
          "Diatoms are algae that can provide natural food. An even, stable tea-brown colour can come from diatoms. Check a sample under a microscope if you need to confirm the type of plankton, since other algae can also turn water brown.",
          "If the colour appeared after rain eroded a bank or paddlewheel currents disturbed the bottom, see whether soil particles settle out of a water sample. Fix the erosion and redirect the current away from the bottom. For a stable diatom bloom, keep monitoring DO, pH, and clarity.",
        ],
      },
      {
        heading: "Is red or black shrimp pond water dangerous?",
        body: [
          "Yes, red or black water is a warning that needs prompt attention, as it often signals an algae crash or excess organic matter.",
          "Reduce feed, maximise aeration, and siphon settled waste gently. Change part of the water if needed and only if the intake is safe. Check DO now and again before dawn. As bacteria break down dead plankton, they consume oxygen while the pond loses oxygen production from photosynthesis.",
          "Red or reddish-brown water may also come from pigmented algae such as dinoflagellates. Check shrimp behaviour, smell, surface scum, and how quickly the colour changed. Get a microscope or lab check if shrimp are stressed or deaths are rising.",
        ],
      },
      {
        heading: "What should I do if my shrimp pond water is cloudy?",
        body: [
          "Check whether the cloudiness comes from stirred-up mud, dead plankton, or excess feed, then use siphoning, partial water exchange, or feed reduction as the cause calls for.",
          "Record colour, clarity, and any changes each day so you can [read your water quality trend](/resources/water-quality-trends) alongside DO, pH, and feed. Match your response to the signs you find.",
        ],
        items: [
          "Stirred-up mud. Check for rain, an eroded bank, or aerator flow hitting the bottom. Redirect the current while keeping aeration running and siphon any waste you can remove safely.",
          "Algae crash. If a dense bloom suddenly goes clear or milky, check DO, ammonia, and nitrite. Maximise aeration, siphon organic waste, and consider partial exchange if the replacement water is safe.",
          "Excess feed. Check for leftovers on feed trays and sludge near the drain. Adjust feed to recent biomass estimates and appetite. Siphon settled feed so its decay stops using pond oxygen.",
        ],
      },
      {
        heading: "What does each pond water colour mean?",
        body: [
          "Use colour to decide what to check next, since the same colour can have several causes.",
        ],
        table: {
          columns: ["Water colour", "What it may indicate", "Possible benefit or risk", "What to check next"],
          rows: [
            ["Stable green", "Green or mixed phytoplankton", "A good condition at 30-40 cm clarity with stable DO and pH", "Check pre-dawn DO, afternoon pH, and Secchi clarity"],
            ["Greenish-brown", "Mixed phytoplankton or suspended soil", "Can occur in a stable pond", "Check pre-dawn DO, morning and afternoon pH, and the clarity trend"],
            ["Yellow-green", "Mixed green algae, cyanobacteria, or suspended material", "May be normal or may signal a changing bloom", "Compare colour over several days and examine under a microscope"],
            ["Tea-brown", "Diatoms or suspended soil", "Generally safe if caused by diatoms, with stable conditions and 30-40 cm clarity", "Look for settling particles and use microscopy when needed"],
            ["Brown", "Possible diatoms, dinoflagellates, or mixed plankton", "Can be useful or harmful depending on species and density", "Microscopic identification, oxygen, and pH"],
            ["Blue-green", "Possible cyanobacteria", "Some species produce odours, poor water quality, or toxins", "Look for surface scum and arrange microscopic or laboratory testing"],
            ["Dark green", "Very dense phytoplankton bloom", "Greater risk of high afternoon pH, low pre-dawn oxygen, and bloom collapse", "Oxygen before sunrise, pH at sunrise and sunset, and Secchi depth"],
            ["Red or reddish-brown", "Pigmented algae, including possible dinoflagellates", "Some species may irritate or harm shrimp", "Identify the organism before choosing any treatment"],
            ["Black", "Possible excess organic matter or decaying bottom sludge", "Decomposition consumes oxygen and may stress shrimp", "Check DO immediately, inspect sludge, and follow the emergency steps"],
            ["Clear", "Low plankton, an algae crash, or heavy settling", "Less natural productivity; a sudden change may precede oxygen or ammonia problems", "Oxygen, ammonia, nitrite, and recent colour history"],
            ["Milky or cloudy", "Algae die-off, bacteria, clay, or suspended organic matter", "Possible decomposition and oxygen demand", "Oxygen, ammonia, smell, sludge, and microscopy"],
            ["Ideal Secchi clarity", "30-40 cm", "A practical target when plankton gives the water its colour", "Check what causes the cloudiness before judging plankton density"],
          ],
        },
      },
      {
        heading: "Which water quality readings should I check?",
        body: [
          "Use 30-40 cm as a practical clarity target and check DO and pH to see whether your pond is staying stable.",
        ],
        table: {
          columns: ["Measurement", "Practical reference", "Warning sign", "Important context"],
          rows: [
            ["Dissolved oxygen (DO)", "Above 4 mg/L", "Falling pre-dawn DO or stressed shrimp", "Oxygen needs vary with biomass, temperature, and salinity"],
            ["pH", "7.5-8.5 with a daily change below 0.5", "Afternoon pH approaching 9.0 or exceeding 9.5", "Compare morning and afternoon readings"],
            ["Secchi clarity", "30-40 cm", "Below 30 cm may mean plankton is too dense. Above 40 cm may mean it is too sparse.", "Interpret this way when plankton gives the water its colour, since mud also reduces clarity"],
            ["Water colour", "Stable from day to day", "Sudden change, clearing, or surface scum", "Check at the same place and time each day"],
          ],
        },
      },
      {
        heading: "What does blue-green water with surface scum mean?",
        body: [
          "Blue-green water, surface scum, or an earthy smell can point to cyanobacteria, often called blue-green algae. Warm water, strong light, weak circulation, and uneven nutrient supply can favour them.",
          "Some cyanobacteria can produce toxins, but visible colour does not prove that toxins are present. Arrange microscopic or laboratory confirmation when mortality or severe stress occurs.",
        ],
      },
      {
        heading: "What warning signs should I watch for?",
        body: [
          "Watch for sudden colour changes, foul smells, falling pre-dawn DO, or shrimp coming to the surface.",
        ],
        items: [
          "Water colour changes rapidly, clears suddenly, or forms thick surface scum.",
          "The pond develops a strong or unusual smell.",
          "Secchi clarity falls quickly or drops below 30 cm, or the morning-to-afternoon pH difference exceeds 0.5.",
          "Pre-dawn dissolved oxygen keeps falling.",
          "Feed-tray response weakens or shrimp gather near aerators and pond edges.",
          "Shrimp swim near the surface during daylight or mortality increases.",
          "The bloom begins clearing after several cloudy days.",
        ],
      },
      {
        heading: "What should I check when pond water changes colour?",
        body: [
          "Review recent feed, sludge, circulation, weather, and intake water for changes that came before the colour shift.",
        ],
        ordered: true,
        items: [
          "Excess feed and organic waste: check feed trays, biomass estimates, sludge depth, and uneaten feed.",
          "High nutrient availability: test ammonia, nitrite, and other nutrients while reviewing recent feeding and fertilisation.",
          "Nutrient imbalance: use microscopic identification and qualified technical advice rather than one universal nutrient ratio.",
          "Sludge accumulation: inspect collection areas and smell disturbed bottom material. Black sediment or a rotten-egg smell may indicate poor bottom conditions.",
          "Weak circulation: check for still corners, floating scum, and uneven pond colour.",
          "Warm, bright weather: compare colour, pH, and oxygen trends across several days.",
          "Unsafe intake water: examine source water for algae, suspended material, and disease risk before exchange.",
          "Rainfall or salinity change: measure salinity and oxygen at different depths because fresh rainwater can form a separate surface layer.",
        ],
      },
      {
        heading: "What should I do when pond conditions worsen quickly?",
        body: [
          "Protect the oxygen supply first, then check what changed while monitoring your shrimp.",
        ],
        ordered: true,
        items: [
          "Measure dissolved oxygen before sunrise. Increase aeration when oxygen is falling or shrimp show stress, and continue checking until readings and behaviour stabilise.",
          "Measure morning and afternoon pH. A high afternoon result with dense water suggests strong photosynthetic activity; a widening daily swing warns that the pond is becoming unstable.",
          "Check feed trays and biomass. Adjust the next feed from observed tray response, shrimp condition, and current biomass, not simply from the amount previously logged.",
          "Inspect sludge and dead algae. Safely remove concentrated dead material where the pond design allows, without spreading poor bottom sediment through the pond.",
          "Confirm the dominant plankton through microscopy or a qualified laboratory when colour changes quickly, scum appears, or shrimp are affected.",
          "Assess replacement water. Exchange only when the source is safe, screened, and biosecure, and avoid sudden temperature, salinity, or pH changes.",
          "Seek aquatic-animal-health help when mortality continues, shrimp remain stressed, or infectious disease is possible.",
        ],
        note: "Avoid applying an algicide, disinfectant, pesticide, probiotic, mineral, or other chemical simply because of the pond's colour. Killing a dense bloom quickly can make oxygen conditions worse, and permitted products vary by location.",
      },
      {
        heading: "How do I get stable greenish-brown pond water?",
        body: [
          "Feed to current biomass and tray checks, keep aeration adequate, siphon sludge, and track clarity towards 30-40 cm each day.",
          "Feeding to appetite helps keep the nutrient supply steady. Uneaten feed and sludge use oxygen as they decay and release nutrients that can make plankton grow too fast. Aeration supplies oxygen after dark and can help move waste to the siphon point.",
          "Exchange water only as needed, a portion at a time, using a safe, screened intake. Check temperature, salinity, and pH first so a sudden change does not stress your shrimp or crash the bloom. A steady trend in colour, clarity, and DO is a better guide than the shade alone.",
        ],
      },
      {
        heading: "How do I keep plankton stable throughout the crop?",
        body: [
          "Manage feed, aeration, sludge, and intake water routinely to keep oxygen and nutrients steadier.",
        ],
        items: [
          "Match feeding to biomass and verified feed-tray response.",
          "Keep aeration and circulation suitable for the growing biomass.",
          "Remove accumulated sludge between crops and during production where the pond system permits.",
          "Monitor nutrient and organic-waste trends.",
          "Protect intake water through screening, settling, and biosecurity.",
          "Maintain stable alkalinity and pH using farm-specific professional guidance.",
          "Compare current measurements with earlier successful production cycles.",
          "Use microscopy when the plankton community changes.",
          "Record weather, rainfall, water exchanges, and bloom changes.",
        ],
      },
      {
        heading: "When should I check colour and water quality?",
        body: [
          "Check colour and clarity every morning at the same spot, and check more often if the water changes quickly or shrimp show stress.",
        ],
        table: {
          columns: ["What to monitor", "Suggested timing", "When to check more often"],
          rows: [
            ["Dissolved oxygen", "Before sunrise and late afternoon, daily", "Dense bloom, cloudy weather, feed increase, or stressed shrimp"],
            ["pH", "Sunrise and late afternoon, daily", "Rapid colour change or a large daily movement"],
            ["Water colour", "Every morning at the same spot", "Sudden colour change"],
            ["Secchi clarity", "Every morning under similar light", "Darkening water or falling pre-dawn DO"],
            ["Feed-tray response", "At every scheduled tray check", "Reduced response or unstable water"],
            ["Mortality and behaviour", "At least daily", "Any stress or suspected disease"],
            ["Alkalinity", "Under the farm's routine water-quality plan", "Heavy rainfall or unstable pH"],
            ["Ammonia and nitrite", "Under the farm's routine plan", "Algae crash, excess feed, or rising mortality"],
            ["Plankton identification", "Routinely where available", "Scum, odour, sudden colour change, or persistent instability"],
          ],
        },
      },
      {
        heading: "When should I call a specialist or a lab?",
        body: [
          "Call a specialist if deaths continue, shrimp stay at the surface despite full aeration, or the water keeps deteriorating. Bring recent water, feed, mortality, and weather records, and follow the lab's sampling instructions.",
        ],
        items: [
          "Mortality continues or rises.",
          "Shrimp remain near the surface despite aeration.",
          "A blue-green, red, or unusual bloom persists.",
          "Surface scum or a strong odour develops.",
          "The pond repeatedly crashes or water quality fails to improve.",
          "You suspect toxins or infectious disease.",
        ],
      },
      {
        heading: "Record it with Shrimply",
        keyTakeawaysBefore: true,
        body: [
          "Record water colour, Secchi clarity, feed, and DO per pond in [Shrimply](https://www.shrimplytech.com/vannamei-shrimp-farming-app), and Orson helps you read the trend. [Try it free for up to 10 ponds](https://www.shrimplytech.com/pricing).",
        ],
      },
    ],
    checklist: [],
    faqs: [
      {
        question: "What is the best water colour for a shrimp pond?",
        answer: "Green water from phytoplankton with 30-40 cm clarity is a good target. Tea-brown diatom water is also generally safe at 30-40 cm when DO and pH stay steady.",
      },
      {
        question: "Is very dark green shrimp pond water good?",
        answer: "No. Very dark green water can lead to a drop in DO before dawn because plankton also use oxygen at night.",
      },
      {
        question: "How do I measure shrimp pond water clarity?",
        answer: "Lower a Secchi disc until it just disappears, then record its depth below the surface. Aim for 30-40 cm.",
      },
      {
        question: "What causes blue-green algae in shrimp ponds?",
        answer: "Warm water, sunlight, nutrients, and weak mixing can favour cyanobacteria. Species composition and pond conditions determine the real risk.",
      },
      {
        question: "How can farmers control an algae bloom safely?",
        answer: "Start with oxygen, aeration, pH, feed, sludge, and organism identification. Only consider water exchange or another treatment after checking biosecurity, shrimp condition, and local professional guidance.",
      },
      {
        question: "What happens when pond algae suddenly die?",
        answer: "The water may clear or become milky. Decomposition consumes oxygen and may increase ammonia and organic loading.",
      },
      {
        question: "How does an algae crash affect dissolved oxygen?",
        answer: "The pond loses daytime oxygen production while bacteria use oxygen to decompose dead cells. The lowest and most dangerous reading often occurs before sunrise.",
      },
      {
        question: "Are diatoms beneficial for shrimp ponds?",
        answer: "Diatoms can provide useful natural food and support zooplankton. Brown colour alone cannot confirm that diatoms dominate the pond.",
      },
      {
        question: "How can harmful algae be identified?",
        answer: "Use microscopic identification and, when toxins are possible, laboratory testing. Colour and smell are warning signs, not proof.",
      },
      {
        question: "When should I check shrimp pond water colour?",
        answer: "Check colour and clarity every day, ideally in the morning, at the same spot and under similar light.",
      },
    ],
    sources: [
      {
        title: "Penaeus vannamei Species Fact Sheet",
        publisher: "Food and Agriculture Organization of the United Nations",
        url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
      },
      {
        title: "Better Management Practices for Shrimp Farming",
        publisher: "Marine Products Export Development Authority",
        url: "https://mpeda.gov.in/?page_id=728",
      },
      sources.australianPrawnManual,
      sources.faoPondProblemGuide,
      { ...sources.faoShrimpWaterQuality, title: "Shrimp Culture: Pond Design, Operation and Management, Water Quality" },
      sources.australianCyanobacteria,
      sources.queenslandHarmfulAlgae,
      sources.shrimpMicrocystin,
    ],
  },
  {
    slug: "pond-performance",
    section: "Farm Management",
    label: "Farm Management",
    author: defaultResourceAuthor,
    reviewer: defaultOperationsReviewer,
    title: "Pond Performance: The Shrimp Farm Scorecard That Actually Matters",
    description: "Learn how shrimp farmers can read pond performance using stocking, survival, feed use, water quality, sampling, harvest, and cost records.",
    readTime: "6 min read",
    tags: ["pond performance", "DOC", "survival", "farm records", "weekly review"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-pond-performance-scorecard-vannamei-farm.jpg",
      alt: "Shrimp pond performance infographic showing sampling, feed logs, water quality, harvest finance, MBW, ADG, survival, and FCR metrics",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Farm Software", href: "/shrimp-farm-management-software" },
    takeaways: [
      "Pond performance is a combined view of biology, operations, and cost.",
      "Feed, water quality, mortality, and sampling records should be reviewed together.",
      "The strongest pond review compares actual results against the original cycle plan.",
    ],
    keyTakeaways: [
      "To assess shrimp pond performance, review sample weights, growth rate, feed use, mortality, and water quality together each week.",
      "Compare your pond’s results with the stocking plan and target harvest window to see if the crop is on track.",
      "Flag ponds where feed use rises without a matching increase in growth.",
      "Keep harvest and cost records under the same pond cycle so you can assess the yield alongside its costs.",
    ],
    sections: [
      {
        heading: "Why pond performance is more than harvest weight",
        body: [
          "A pond can produce a good harvest weight and still hide weak performance if it used too much feed, lost too many shrimp, or required emergency treatment late in the cycle. For farm managers, performance should combine growth, survival, feed efficiency, water stability, and sale outcome.",
          "This is why Shrimply treats pond records as one operating story. Sampling explains growth. Feed logs explain consumption. Water quality records explain stress. Harvest and finance records explain whether the cycle created margin.",
        ],
      },
      {
        heading: "What farmers should compare every week",
        body: [
          "A practical weekly review should compare DOC, expected size, latest MBW, ADG, estimated biomass, feed use, mortality, water-quality trend, and any disease-risk observations. The goal is not perfect prediction. The goal is spotting ponds that are drifting away from the plan early enough to act.",
          "Research and best-practice material repeatedly point to the same operating pattern: better feeding, water quality, disease prevention, and record keeping work together. Reviewing only one metric makes the farm easier to manage on paper but less accurate in practice.",
        ],
      },
      {
        heading: "How software improves the review",
        body: [
          "Digital records make pond comparison faster because the team can see whether weak growth is connected to appetite, water-quality instability, mortality, or inconsistent sampling. This is especially useful on farms with multiple ponds, rotating technicians, and fragmented notebooks.",
        ],
      },
    ],
    checklist: [
      "Review MBW, ADG, feed use, mortality, and water quality together.",
      "Compare each pond against its stocking plan and target harvest window.",
      "Flag any pond where feed use rises but growth does not follow.",
      "Keep harvest and finance records tied to the original pond cycle.",
    ],
    sources: [sources.faoVannamei, sources.seafdecBmp, sources.faoRecords],
  },
  {
    slug: "vannamei-stocking-density",
    section: "Farm Management",
    label: "Farm Management",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "Vannamei Shrimp Stocking Density Calculator",
    seoTitle: "Vannamei Shrimp Stocking Density Calculator | Shrimply",
    seoDescription: "Plan how many shrimp to stock per square metre and how many post-larvae to order. Estimate peak biomass and allow about 1 HP per 125–250 kg for pond aeration.",
    description: "Plan how many shrimp to stock per square metre and how many post-larvae you need. Estimate harvest biomass and aeration for your pond.",
    readTime: "8 min read",
    tags: [
      "vannamei stocking density per m2",
      "vannamei stocking density",
      "shrimp stocking density",
      "shrimp per square meter",
      "PL per m2",
      "intensive shrimp stocking density",
      "semi intensive shrimp stocking density",
      "super intensive shrimp stocking density",
      "how many shrimp per m2",
      "vannamei stocking calculator",
    ],
    publishedAt: "2026-08-29",
    image: {
      src: "/resources/images/vannamei-stocking-density-infographic.jpg",
      alt: "Vannamei stocking density per m2 infographic showing extensive, semi-intensive, intensive, and super-intensive systems, survival, ABW, biomass, and aeration capacity",
      width: 1376,
      height: 768,
    },
    updatedAt: "2026-11-25",
    relatedFeature: { label: "Growth & Sampling Software", href: "/shrimp-growth-sampling-software" },
    takeaways: [
      "Stocking density alone does not dictate farm safety. Peak harvest biomass and aerator horsepower do.",
      "Commercial baseline stocking ranges: Extensive (5–15 PL/m²), Semi-Intensive (20–50 PL/m²), Intensive (60–150 PL/m²), and Super-Intensive (150–300+ PL/m²).",
      "For planning, allow about 1 HP of mechanical aeration per 125–250 kg of peak shrimp biomass.",
      "Calculate backward from harvest: Pond Carrying Capacity → Available Aeration → Target Harvest ABW → Expected Survival → Required Stocking Density.",
    ],
    keyTakeaways: [
      "When planning vannamei stocking density, allow about 1 HP of mechanical aeration per 125–250 kg of peak biomass.",
      "Ricardo’s 2,000 m² pond used 16 HP of aeration and harvested 2 metric tons, equivalent to 1 HP per 125 kg of shrimp.",
      "Use 60–150 post-larvae/m² as a reference for intensive HDPE-lined ponds with paddlewheel aeration.",
    ],
    faqs: [
      {
        question: "What is the recommended stocking density for Vannamei shrimp per m²?",
        answer: "Recommended stocking densities for Pacific white shrimp (Litopenaeus vannamei) depend on pond aeration and infrastructure: 5–15 PL/m² for extensive earth ponds, 20–50 PL/m² for semi-intensive ponds, 60–150 PL/m² for intensive HDPE-lined ponds with mechanical aeration, and 150–300+ PL/m² for super-intensive circular tanks or raceways with continuous pure oxygen injection.",
      },
      {
        question: "How many shrimp post-larvae (PL) should I stock per square meter?",
        answer: "Stocking numbers per square meter depend on your pond's peak aeration and waste removal capacity. Intensive earthen or lined ponds typically stock 60 to 100 PL/m². If available aeration falls short for your expected peak biomass, reduce stocking density to lower the risk of a pre-dawn dissolved oxygen crash.",
      },
      {
        question: "How do you calculate shrimp stocking density and total PL order?",
        answer: "Multiply pond surface area (in square meters) by your target stocking density (PL/m²). For example, a 2,500 m² pond stocked at 100 PL/m² requires 250,000 PL. Add a 5% to 10% acclimation buffer (total 262,500 to 275,000 PL) to compensate for transport stress and acclimation mortality.",
      },
      {
        question: "What is pond carrying capacity and how does it limit stocking density?",
        answer: "Carrying capacity is the maximum total weight of shrimp biomass that a pond can sustain without water quality deteriorating or growth collapsing. Stocking density alone does not dictate carrying capacity. Available mechanical aeration (1 HP per 125–250 kg biomass) and bottom sludge disposal determine the safe limit.",
      },
      {
        question: "How much aeration horsepower (HP) is needed per kg of shrimp biomass?",
        answer: "For planning, allow about 1 HP of mechanical aeration per 125–250 kg of peak shrimp biomass. Allow about 16–32 HP for 4,000 kg and 8–16 HP for 2,000 kg.",
      },
      {
        question: "Does higher stocking density reduce individual shrimp growth rate and final size?",
        answer: "Yes. Research and farm trials confirm that stocking densities above 100–120 PL/m² increase competition for space and natural minerals, generally reducing Average Daily Gain (ADG) by 15% to 25% and requiring longer culture cycles to reach large market sizes (30 pcs/kg).",
      },
      {
        question: "What is the safe stocking density for earthen ponds vs. HDPE lined ponds?",
        answer: "Unlined earthen ponds should not exceed 30–50 PL/m² because excessive shrimp waste accumulates as toxic black anaerobic sludge in the dirt bottom. HDPE plastic-lined ponds equipped with central sludge drains can safely support 80–150 PL/m² with adequate paddlewheel aeration.",
      },
      {
        question: "When should farmers conduct a partial harvest to manage high stocking density?",
        answer: "Conduct a partial harvest (thinning 20% to 35% of biomass) when standing pond weight reaches 85% of your aeration capacity or when pre-dawn DO drops below 4.0 mg/L past DOC 65. Thinning immediately relieves oxygen demand and allows remaining shrimp to resume fast growth.",
      },
    ],
    sections: [
      {
        heading: "How many shrimp should I stock per square metre?",
        body: [
        "If your pond is crowded and some shrimp have reached target size, consider a partial harvest. See [When should I harvest vannamei shrimp and at what size?](/resources/kapan-panen-udang-vaname)",
          "If you use a round tank, see [How do you farm vannamei shrimp in a round HDPE biofloc tank?](/resources/bioflok-udang-vaname-tambak-bundar) for a stocking example based on water volume.",
          "Enter your pond area and target number of shrimp per square metre in the [stocking calculator](#calculator) to estimate the total number of post-larvae (PL) to stock. For example, 2,500 m² × 100 PL/m² gives 250,000 PL at stocking.",
          "Use the table to compare culture systems. Check your expected peak biomass, aeration and waste removal capacity before choosing a density for your pond.",
          "Once you know how much seed to order, check its quality with this guide. [How do I choose good vannamei shrimp seed?](/resources/cara-memilih-benur-vaname)",
        ],
        table: {
          columns: ["Culture System", "Stocking Density (PL/m²)", "Pond Infrastructure & Aeration", "Target Biomass (kg/m²)", "Typical Harvest Yield"],
          rows: [
            ["Extensive", "5 – 15 PL/m²", "Large earthen/mangrove ponds; tidal water exchange; 0 – 2 HP aeration", "0.1 – 0.4 kg/m²", "1.0 – 3.5 MT / ha"],
            ["Semi-Intensive", "20 – 50 PL/m²", "Compacted earthen ponds; mechanical paddlewheels (20–96 HP/ha); commercial pellet feed", "0.5 – 1.2 kg/m²", "5.0 – 11.0 MT / ha"],
            ["Intensive", "60 – 150 PL/m²", "Full HDPE plastic lining; central sludge drain; dedicated aeration (48–200 HP/ha)", "1.2 – 2.5 kg/m²", "12.0 – 25.0 MT / ha"],
            ["Super-Intensive", "150 – 300+ PL/m²", "Circular concrete/HDPE tanks; pure O2 injection + micro-pore diffusers; central toilet flushed daily. Mechanical aeration reference: 120–640+ HP/ha", "3.0 – 8.0+ kg/m²", "30.0 – 80.0+ MT / ha"],
          ],
        },
        note: "Treat the table as a planning reference. Pond design, water exchange, aeration and waste removal affect how much biomass each pond can support. To estimate HP/ha, divide the lower peak biomass target in kg/ha by 250 and the upper target by 125. Ricardo’s 2,000 m² pond used 16 HP and harvested 2 metric tons, equivalent to 1 kg/m² and 80 HP/ha. The super-intensive HP/ha range is a mechanical aeration reference. Size pure oxygen injection separately based on oxygen demand and transfer efficiency.",
      },
      {
        heading: "The critical link: Why density alone does not determine safe production",
        body: [
          "A dangerous mistake made across the industry is viewing stocking density as an isolated number. Farmers often ask, 'Can I stock 100 PL/m²?' The correct biological response is: 'What will your pond biomass be at harvest, and how many horsepower of aeration do you have?'",
          "Stocking density is simply the starting input. Safe, profitable shrimp production depends on the complete biological chain: Stocking Density → Survival → Average Body Weight (ABW) → Total Standing Biomass → Aeration Capacity → Pond Carrying Capacity.",
          "Consider this real-world comparison between two adjacent ponds:",
          "Pond A stocks 100 PL/m² into an unlined earth pond. Because water conditions are strained, survival drops to 50%, and shrimp stall at an ABW of 15 grams. Standing harvest biomass is 0.75 kg/m² (7.5 MT/ha). The crop survived, but feed conversion ratio (FCR) inflated and profits vanished.",
          "Pond B stocks only 80 PL/m² in a properly aerated pond. Excellent bottom conditions maintain 85% survival, and shrimp thrive to a premium 25-gram jumbo harvest size (Size 40). Standing harvest biomass reaches 1.70 kg/m² (17.0 MT/ha), more than double the waste output, feed demand, and oxygen consumption of Pond A, despite starting with 20% fewer seed!",
          "Therefore, successful farm managers calculate backward: determine your pond's maximum safe carrying capacity and aeration limit first, then deduce your target stocking density.",
        ],
      },
      {
        heading: "Free Vannamei Stocking Density Calculator",
        body: [
          "Use the interactive calculator below to model your pond cycle before placing your hatchery seed order. Adjust pond surface area, target density, expected survival rate, and target harvest weight (ABW) to simulate total post-larvae needed, required aeration horsepower, and overall biological load.",
          "Standard benchmark example: A 2,500 m² pond stocked at 100 PL/m² requires 250,000 post-larvae. At 75% survival and a 20-gram target harvest size (Count 50), the pond will produce 3,750 kg (3.75 metric tons) of shrimp. At peak biomass, plan for about 15–30 HP of aeration.",
        ],
        note: "Always include a 5% to 10% acclimation buffer when ordering seed. For example, if your pond calculation calls for 250,000 PL, order 262,500 to 275,000 PL to account for packing count variances and post-transport acclimation stress.",
      },
      {
        heading: "Biological carrying capacity and aeration rules",
        body: [
          "Biological carrying capacity is the maximum total weight of shrimp that a pond ecosystem can sustain without water quality deteriorating or growth collapsing. In modern vannamei farming, carrying capacity is almost entirely dictated by oxygen supply and bottom waste disposal.",
          "For planning, allow about 1 HP of mechanical aeration per 125–250 kg of peak shrimp biomass. The old rule counted only the shrimp. Algal and bacterial respiration and the breakdown of sludge can account for most of the pond’s oxygen use, especially at night. Adjust aeration to the pond’s load and pre-dawn dissolved oxygen readings. See the [shrimp pond aeration study](https://doi.org/10.1111/jwas.12753).",
          "Ricardo’s farm example. A 2,000 m² pond with 16 HP of aeration harvested 2 metric tons. That works out to 1 HP per 125 kg of shrimp, or 80 HP/ha for this pond.",
          "Early in the cycle (DOC 1–30), natural algal photosynthesis and minimal paddlewheel operation easily meet the oxygen demand of small postlarvae. But after DOC 60, oxygen demand rises exponentially due to the combined respiration of high shrimp biomass, nitrifying bacteria, and organic sludge decomposition.",
          "If pre-dawn dissolved oxygen (DO) drops below 4.0 mg/L, shrimp stop feeding efficiently, Average Daily Gain (ADG) flattens, and susceptibility to Vibrio and White Feces Syndrome multiplies.",
        ],
        table: {
          columns: ["Standing Biomass (kg)", "Biomass Density (2,500 m² Pond)", "Minimum Aeration (1 HP / 250 kg)", "Recommended Aeration (1 HP / 125 kg)", "Pond Bottom & Sludge Management"],
          rows: [
            ["1,000 kg", "0.40 kg/m²", "4 HP", "8 HP", "Clean pond bottom; natural soil mineralization active; light aerator operation."],
            ["2,000 kg", "0.80 kg/m²", "8 HP", "16 HP", "Early sludge accumulation in center; paddlewheels running throughout night."],
            ["3,500 kg", "1.40 kg/m²", "14 HP", "28 HP", "Heavy organic load; central drain flushing mandatory; continuous aeration from midnight."],
            ["5,000 kg", "2.00 kg/m²", "20 HP", "40 HP", "Near intensive carrying capacity limit; requires HDPE lining and daily siphon extraction."],
            ["7,500 kg+", "3.00+ kg/m²", "30+ HP", "60+ HP", "Super-intensive load; pure oxygen/venturi diffusers and automatic generator backup mandatory."],
          ],
        },
      },
      {
        heading: "Warning signs of an overstocked shrimp pond",
        body: [
          "Overstocking beyond pond carrying capacity does not always result in sudden catastrophic mortality. More often, it causes chronic sub-lethal stress that ruins cycle profitability. Watch for these distinct signs during daily inspections and sampling:",
        ],
        items: [
          "Crowding near aerators during daylight: Shrimp clustering in aerator wash streams during the day are starved for dissolved oxygen or fleeing toxic hydrogen sulfide on the pond bottom.",
          "Wide size variation in weekly sampling: A cast net containing both large 18g shrimp and stunted 9g shrimp indicates severe feeding competition caused by excessive stocking numbers.",
          "Pre-dawn Dissolved Oxygen < 3.8 mg/L: Bottom DO between 4:00 AM and 5:30 AM dropping below 3.8 mg/L confirms that pond biomass has outgrown existing aerator horsepower.",
          "Persistent brown surface foam: Thick, stable brownish scum accumulating downwind indicates high dissolved organic compounds from excess fecal waste and dying phytoplankton blooms.",
          "Growth plateau past DOC 50: Average Daily Gain (ADG) dropping below 0.15 g/day despite clean feed trays signals that the pond has reached its density threshold.",
          "Soft shells and dirty gills: High stocking density elevates toxic ammonia (TAN > 1.0 mg/L) and nitrite (NO2-N > 0.5 mg/L), impairing post-molt calcification.",
        ],
      },
      {
        heading: "Likely causes of stocking failures and how to check them",
        body: [
          "1. Aeration undersized for peak biomass: Farmers often install aeration based on Day 30 conditions rather than Day 80 harvest biomass. Verification clue: DO is 6.5 mg/L at 2:00 PM but collapses to 2.8 mg/L at 4:30 AM.",
          "2. Misjudged initial survival causing overfeeding: Assuming 85% survival when real survival is 60% leads to massive daily feed over-allocation, poisoning pond soil. Verification clue: Cast net sample counts show far fewer shrimp than feed tables expect, accompanied by blackened pond mud.",
          "3. Sludge cone expanding beyond the central pit: At densities above 100 PL/m², organic waste accumulation outpaces water current velocity, burying feeding areas in toxic anaerobic silt. Verification clue: Cast net retrieved with foul, black sulfide-smelling mud on weights.",
          "4. Stocking uncertified postlarvae with low vigor: Weak seed without SPF (Specific Pathogen Free) certification suffers high mortality in the first 14 days, forcing surviving shrimp into an uneven cycle. Verification clue: Seed failing a 100-PL thermal or formalin stress test prior to pond release.",
        ],
      },
      {
        heading: "What to do immediately when biomass threatens carrying capacity",
        body: [
          "If your weekly sampling indicates that standing biomass is nearing or exceeding your aeration support capacity (more than 250 kg biomass per horsepower), act immediately to prevent an irreversible crop crash:",
          "1. Execute a partial harvest (crop thinning): Drain 20% to 35% of the largest shrimp using a cast net or trap harvest. Thinning instantly reduces oxygen consumption, cuts daily feed demand, and gives remaining shrimp space to resume rapid growth.",
          "2. Re-align and reposition aerators: Direct paddlewheel flow to create a strong circular current that sweeps bottom detritus tightly into the central drain pit, leaving clean feeding zones along the perimeter dikes.",
          "3. Trim daily feed rations by 15% to 25%: If pre-dawn DO is below 4.0 mg/L or nitrite exceeds 0.5 mg/L, cut feed immediately. Overstocked shrimp cannot digest feed efficiently in hypoxic water, and uneaten pellets will accelerate water degradation.",
        ],
        note: "Never increase feed or add raw nitrogen fertilizers in an attempt to force slow-growing shrimp to 'catch up' in an overstocked pond. Excess protein rots into toxic un-ionized ammonia (NH3) and lethal hydrogen sulfide (H2S), triggering mass mortality.",
      },
      {
        heading: "Long-term stocking strategy and cycle management",
        body: [
          "Sustainable shrimp farming requires matching stocking density to seasonal environmental conditions and infrastructure upgrades:",
          "Implement a dedicated nursery phase: Nursing post-larvae (PL10 to PL12) in small, high-aeration nursery tanks for 18 to 25 days until they reach 0.5 to 1.0 gram juvenile size improves overall survival by 15% to 20%. It also shortens grow-out pond residency by nearly a month, significantly lowering disease risk.",
          "Adjust density by season: Lower stocking density by 20% to 30% during the rainy season or cold months when photosynthetic oxygen generation is weak and sudden storms cause pond stratification.",
          "Track cycle metrics in real time: Use Shrimply to log weekly cast net sample weights, monitor MBW trends, and check standing biomass against your installed aerator horsepower before stocking each cycle.",
          "Before deciding how many postlarvae to stock, check whether the pond bottom and water are ready in the guide [How do you prepare a vannamei shrimp pond before stocking?](/resources/persiapan-tambak-udang-vaname)",
        ],
      },
    ],
    checklist: [
      "Calculate target stocking density backward from your aerator capacity (1 HP per 125–250 kg peak biomass).",
      "Order post-larvae with a 5% to 10% acclimation buffer to absorb transport stress.",
      "Audit pre-dawn dissolved oxygen (4:00 AM – 5:30 AM) daily, maintaining bottom DO strictly above 4.0 mg/L.",
      "Conduct weekly cast net sampling to track ABW, verify ADG, and monitor real standing biomass.",
      "Schedule a partial harvest if biomass approaches 85% of your pond's aeration limit before target market size.",
      "Log stocking records, sampling weights, and daily feed directly in Shrimply to avoid carrying capacity surprises.",
    ],
    sources: [sources.faoStockingStudy, sources.faoVannamei, sources.boydAeration, sources.seafdecBmp],
  },
  {
    slug: "shrimp-cycle-planning",
    section: "Farm Management",
    label: "Farm Management",
    author: defaultResourceAuthor,
    reviewer: defaultOperationsReviewer,
    title: "Shrimp Cycle Planning: From Stocking to Harvest Without Guesswork",
    description: "A practical guide to planning a vannamei shrimp crop cycle with stocking targets, feed demand, sampling checkpoints, risk reviews, and harvest timing.",
    readTime: "6 min read",
    tags: ["cycle planning", "stocking", "harvest timing", "feed demand", "vannamei"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-cycle-planning-stocking-harvest-vannamei.jpg",
      alt: "Shrimp cycle planning infographic for vannamei farms from stocking and feed demand to sampling checkpoints, risk review, and harvest window",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Vannamei App", href: "/vannamei-shrimp-farming-app" },
    takeaways: [
      "A cycle plan should define target size, stocking density, feed demand, and review points.",
      "Sampling checkpoints help farms adjust feed and harvest timing before the final weeks.",
      "Disease and water-quality risk should be included in planning, not treated as separate work.",
    ],
    keyTakeaways: [
      "For shrimp cycle planning, set your pond’s target size and expected harvest window before stocking.",
      "Use 60–150 postlarvae/m² as a reference for intensive lined ponds with dedicated aeration.",
      "Estimate feed demand before stocking so you know when to reorder.",
      "Schedule sampling and check the results in your weekly review so you can adjust feed and harvest plans.",
      "Include water-quality and disease-risk checks in your plan from the start.",
    ],
    faqs: [
      {
        question: "What stocking density should I use for vannamei shrimp?",
        answer: "There is no single safe density for every farm. Baseline commercial densities range from 5–15 PL/m² for extensive ponds up to 60–150 PL/m² for intensive lined ponds with dedicated aeration. Use our Vannamei Stocking Density Calculator to simulate seed requirements, aeration demand, and pond carrying capacity.",
      },
      {
        question: "How do I plan a shrimp crop from stocking to harvest?",
        answer: "Define the target harvest size and window, initial stocking plan, expected survival, feed demand, sampling checkpoints, water-quality review points, disease-risk actions, and cash requirements. Then adjust the plan using actual sampling, feed, mortality, and harvest records.",
      },
    ],
    sections: [
      {
        heading: "What a useful cycle plan includes",
        body: [
          "A shrimp cycle plan should start with pond, seed source, stocking date, stocking count, expected survival, target harvest size, expected DOC, feed budget, and water-quality monitoring routine. These details create the baseline for every future decision.",
          "Planning matters because vannamei production is sensitive to stocking density, feed management, water stability, and disease prevention. A crop plan gives the manager a reference point when growth slows or feed response changes.",
        ],
      },
      {
        heading: "Plan the review rhythm before stocking",
        body: [
          "Farms should decide when sampling begins, how often MBW is measured, which water-quality readings are checked daily, and when management meetings happen. Without that rhythm, records are collected unevenly and the cycle becomes harder to interpret.",
          "A simple rhythm is daily water and feed checks, weekly pond review, and scheduled sampling once shrimp are large enough to measure reliably. The exact cadence depends on local system, density, and farm SOP.",
        ],
      },
      {
        heading: "Connect planning to harvest and cash",
        body: [
          "Good cycle planning also estimates when feed demand will peak, when partial harvest might be useful, and when cash outflows will be highest. This links biological performance to business planning instead of leaving finance until the pond is harvested.",
        ],
      },
    ],
    checklist: [
      "Define stocking, target harvest size, expected survival, and harvest window.",
      "Estimate feed demand and reorder timing before the cycle starts.",
      "Schedule sampling and weekly pond reviews.",
      "Include disease and water-quality risk checks in the plan.",
    ],
    sources: [sources.faoVannamei, sources.seafdecBmp, sources.profitabilityReview],
  },
  {
    slug: "shrimp-farm-record-keeping",
    section: "Farm Management",
    label: "Farm Management",
    author: defaultResourceAuthor,
    reviewer: defaultOperationsReviewer,
    title: "Shrimp Farm Record Keeping: What to Track Daily, Weekly, and Per Cycle",
    description: "See which shrimp farm records matter most for feed control, water quality, growth sampling, mortality, harvests, and financial performance.",
    readTime: "7 min read",
    tags: ["record keeping", "daily logs", "water quality", "feeding", "mortality"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-farm-record-keeping-daily-weekly-cycle.jpg",
      alt: "Shrimp farm manager reviewing daily and weekly record keeping for feed use, water quality, mortality, MBW, ADG, biomass, and survival",
      width: 1448,
      height: 1086,
    },
    relatedFeature: { label: "Farm Software", href: "/shrimp-farm-management-software" },
    takeaways: [
      "Farm records are management tools, not paperwork.",
      "Daily logs should capture feed, water quality, mortality, and unusual pond observations.",
      "Cycle records should connect biological results to cost and harvest outcomes.",
    ],
    keyTakeaways: [
      "For shrimp farm record keeping, log daily feed, water quality, and deaths by pond under the same crop cycle.",
      "Record the time of every water-quality reading because dissolved oxygen (DO) and pH can change from morning to afternoon.",
      "Review sample weights and estimated biomass each week so you can spot changes before the crop ends.",
      "At the end of the crop, review yield alongside costs and revenue to assess the pond’s financial results.",
    ],
    sections: [
      {
        heading: "Why record keeping changes farm decisions",
        body: [
          "Farm records help managers learn from each pond instead of relying on memory. The FAO record-keeping guidance for aquaculture highlights feed distribution, water quality, production, and stock records as tools for commercial management.",
          "For shrimp farms, the highest-value records are usually feed use, feed stock, water quality, sampling, mortality, treatments, harvest, and costs. These records become more powerful when they are tied to the same pond and cycle.",
        ],
      },
      {
        heading: "Daily records",
        body: [
          "Daily records should answer: what was fed, what was observed, what changed in water quality, and whether mortality or abnormal behavior appeared. Feed records should also identify feed type or batch where possible, because poor feed quality or inconsistent handling can affect results.",
          "Water records should include time of measurement because readings such as dissolved oxygen and pH move through the day. A morning reading and an afternoon reading can tell different stories.",
        ],
      },
      {
        heading: "Weekly and cycle records",
        body: [
          "Weekly records should summarize MBW, ADG, biomass estimate, survival estimate, feed consumption, and water trend. Cycle records should include stocking, harvest, cost, revenue, feed total, treatments, and final notes on what changed.",
        ],
      },
    ],
    checklist: [
      "Track daily feed, water quality, mortality, and unusual observations.",
      "Record feed type, feed movement, and stock balance.",
      "Keep sampling and harvest data connected to the same pond cycle.",
      "Review records weekly while there is still time to act.",
    ],
    sources: [sources.faoRecords, sources.faoFeedRecords, sources.faoVannamei],
  },
  {
    slug: "vannamei-growth-chart",
    section: "Growth and Sampling",
    label: "Growth and Sampling",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "Vannamei Shrimp Growth Chart: Weight by Day",
    description: "Compare vannamei shrimp weight, daily weight gain and shrimp per kilogram by day of culture. Use the chart to check your pond sampling results.",
    readTime: "7 min read",
    tags: [
      "vannamei growth chart",
      "vannamei growth rate",
      "shrimp growth by DOC",
      "vannamei weight by day",
      "vannamei ADG",
      "average daily growth shrimp",
      "shrimp ABW",
      "expected shrimp weight",
      "vannamei size chart",
      "vannamei 30 days weight",
      "vannamei 60 days weight",
      "vannamei 90 days weight",
    ],
    publishedAt: "2026-08-29",
    image: {
      src: "/resources/images/vannamei-growth-chart-abw-adg-doc.png",
      alt: "Shrimply infographic showing expected vannamei shrimp growth curve, ABW, and ADG across days of culture from DOC 30 to DOC 120",
      width: 1672,
      height: 941,
    },
    updatedAt: "2026-11-10",
    relatedFeature: { label: "Growth & Sampling Software", href: "/shrimp-growth-sampling-software" },
    takeaways: [
      "Vannamei shrimp typically reach 10–12 g by DOC 60 and 18–22 g by DOC 90 in commercial semi-intensive ponds.",
      "Healthy shrimp gain between 0.25 g and 0.35 g every day (ADG) during their peak growing period between Day 45 and Day 80.",
      "Never increase feed just because growth slows down; always check morning oxygen levels and feed trays first.",
    ],
    keyTakeaways: [
      "In the vannamei growth chart example, a rise in average weight from 5.4 g to 7.2 g over 7 days gives an average daily gain (ADG) of about 0.26 g/day.",
      "Use 0.10–0.15 g/day as a weight-gain reference for the first 30 days.",
      "Log weekly sample weights in Shrimply so you can see when your shrimp start growing more slowly.",
      "If weight gain drops below 0.18 g/day after DOC 45, check overnight dissolved oxygen and feed tray leftovers right away.",
    ],
    faqs: [
      {
        question: "What is the expected weight of Vannamei shrimp at 30, 60, and 90 days?",
        answer: "Under standard commercial conditions (60–120 PL/m², 28–32°C), Vannamei shrimp weigh 3.2–4.5 g at DOC 30, 10.5–12.5 g at DOC 60, and 18.5–22.0 g at DOC 90.",
      },
      {
        question: "What is a good ADG (Average Daily Gain) for Vannamei shrimp?",
        answer: "Target an ADG of 0.10–0.15 g/day during the nursery stage (DOC 1–30), accelerating to 0.25–0.35 g/day during peak growth (DOC 45–80), and tapering to 0.20–0.26 g/day past DOC 90.",
      },
      {
        question: "How long does it take for Vannamei shrimp to reach market harvest size?",
        answer: "Vannamei shrimp reach standard commercial market size (20 grams or 50 pcs/kg) in 85 to 100 days. Reaching larger sizes (28–32 grams or 30–35 pcs/kg) typically requires 115 to 130 days.",
      },
      {
        question: "Why are my shrimp not growing even though feed trays are clean?",
        answer: "A clean tray only shows feed was removed from that tray. If weight is flat, survival may be higher than estimated (leaving shrimp underfed per animal), feed distribution may be uneven, or shrimp may have an EHP microsporidian infection that impairs nutrient absorption.",
      },
      {
        question: "How do you convert shrimp average weight (ABW) into count size per kilogram?",
        answer: "Divide 1,000 by the Average Body Weight (ABW in grams). For example, 1,000 divided by 11.5 g equals approximately 87 shrimp per kilogram.",
      },
      {
        question: "Does high stocking density slow down individual shrimp growth?",
        answer: "Yes. In ponds stocked above 120–150 shrimp/m², higher competition for space and dissolved minerals generally slows individual growth rates by 15% to 25% compared to lower-density ponds. Farmers can model safe density and aeration limits using our Vannamei Stocking Density Calculator.",
      },
    ],
    sections: [
      {
        heading: "Quick answer: What normal shrimp growth looks like",
        body: [
          "[Why are your vannamei shrimp growing slowly?](/resources/slow-shrimp-growth-adg-troubleshooting)",
        "When average weight approaches your buyer's target, check shell hardness too. See [When should I harvest vannamei shrimp and at what size?](/resources/kapan-panen-udang-vaname)",
          "Healthy Pacific white shrimp (Litopenaeus vannamei) typically reach 10 to 12 grams by Day 60 (DOC 60) and 18 to 22 grams by Day 90 (DOC 90) in commercial semi-intensive and intensive ponds.",
          "Growth starts slowly during the first 30 days (gaining 0.10 to 0.15 g/day), accelerates past Day 40 (often exceeding 0.25 to 0.35 g/day), and naturally levels off as ponds near carrying capacity. If your shrimp gain less than 0.18 g/day after DOC 45, check overnight dissolved oxygen and feed tray clearance immediately.",
        ],
      },
      {
        heading: "Vannamei shrimp weight by day of culture",
        body: [
          "Find your pond's day of culture (DOC) and compare the chart with your latest average body weight (ABW) and average daily gain (ADG).",
          "These reference ranges assume 60–120 post-larvae per square metre, water at 28–32°C, salinity of 15–25 ppt and feed with 35–38% protein.",
        ],
        table: {
          columns: ["Day of culture", "Average shrimp weight (g)", "Daily weight gain (g/day)", "Shrimp per kg", "Production Context & Milestones"],
          rows: [
            ["DOC 30", "3.2 – 4.5 g", "0.10 – 0.15 g/day", "220 – 310 pcs/kg", "Nursery to juvenile feed transition; first cast net sampling."],
            ["DOC 45", "6.5 – 8.2 g", "0.20 – 0.26 g/day", "120 – 155 pcs/kg", "Fast-growth stage begins; feed tray monitoring becomes critical."],
            ["DOC 60", "10.5 – 12.5 g", "0.25 – 0.32 g/day", "80 – 95 pcs/kg", "Mid-cycle milestone; biomass rises rapidly, increasing oxygen demand."],
            ["DOC 75", "14.5 – 17.0 g", "0.28 – 0.35 g/day", "58 – 70 pcs/kg", "Peak daily weight gain; watch nighttime oxygen drops closely."],
            ["DOC 90", "18.5 – 22.0 g", "0.25 – 0.33 g/day", "45 – 55 pcs/kg", "Standard commercial harvest size (Size 50); evaluate partial harvesting."],
            ["DOC 105", "22.5 – 26.0 g", "0.22 – 0.30 g/day", "38 – 45 pcs/kg", "Growth naturally tapers; feed efficiency declines as biomass peaks."],
            ["DOC 120", "26.0 – 30.5 g", "0.18 – 0.26 g/day", "32 – 38 pcs/kg", "Large count market size (Size 30); high risk period for water quality."],
          ],
        },
        note: "Growth rates vary with stocking density, temperature, and feeding regime. High-density ponds (>150 pcs/m²) typically experience slower individual growth rates (0.18–0.22 g/day).",
      },
      {
        heading: "Why tracking shrimp growth matters",
        body: [
          "Feed represents 50% to 60% of total farm expenditure. If growth slows while feed amounts continue rising, uneaten feed accumulates on the pond bottom, deteriorating water quality and inflating your Feed Conversion Ratio (FCR).",
          "Accurate weights also allow you to track real pond biomass so mechanical aeration capacity is never exceeded, while ensuring harvest windows align with buyer size premiums.",
          "If you find many soft shells during sampling, learn [when soft shells are normal after molting and what to check if they persist](/resources/udang-vaname-moulting).",
        ],
      },
      {
        heading: "How to calculate your Average Daily Gain (ADG)",
        body: [
          "Shrimp do not grow strictly by calendar days. They grow based on their Average Daily Gain (ADG) between consecutive samplings.",
          "Formula: ADG (g/day) = (Current Weight − Previous Weight) / Days Between Samplings",
          "For example, if your shrimp weighed 5.4 g on Day 48 and 7.2 g on Day 55 (7 days later), the weight gain is 1.8 g divided by 7 days = 0.26 g/day. At this rate, expected ABW at next week's sampling is 9.0 g.",
        ],
      },
      {
        heading: "Warning signs of growth stalls",
        body: [
          "Catching a growth slowdown early saves thousands in wasted feed. Look for these indicators during weekly sampling and daily feed checks:",
        ],
        items: [
          "Wide size variation: Big gaps between large and small shrimp in the cast net suggest feeding competition or subclinical disease.",
          "Leftover feed on trays: Uneaten feed after 2 to 2.5 hours signals an immediate appetite drop.",
          "Empty digestive tracts: Clear or watery guts during daytime feeding hours indicate poor grazing or gut irritation.",
          "ADG drop below 0.18 g/day (past DOC 45): A growth decline of more than 25% compared to the prior week.",
          "Overnight Dissolved Oxygen (DO) < 3.8 mg/L: Sub-lethal oxygen stress stalls growth even if mortality is zero.",
        ],
      },
      {
        heading: "Likely causes and how to verify them",
        body: [
          "1. Sub-lethal overnight hypoxia (Low DO): Measure DO between 4:00 AM and 6:00 AM at the pond bottom. Readings below 3.8 mg/L force shrimp into survival mode instead of growth.",
          "2. Underfeeding or poor distribution: Trays clear within 45 minutes, but net sampling shows high size variation because strong shrimp outcompete smaller ones.",
          "3. Pond carrying capacity reached: Growth plateaus after DOC 75 as pond biomass exceeds available aerator horsepower (minimum 1 HP per 400–500 kg biomass).",
          "4. Mineral imbalance: Alkalinity below 100 mg/L CaCO3 makes shell hardening difficult after molting.",
          "5. Chronic gut microsporidia (EHP): Trays clear normally, but ADG remains stuck under 0.12 g/day with chalky white feces.",
        ],
      },
      {
        heading: "What to do immediately when growth stalls",
        body: [
          "First, audit early-morning DO immediately to ensure bottom DO stays above 4.0 mg/L before sunrise.",
          "Second, if feed trays have leftovers, trim daily rations by 15% to 20% right away to protect water quality.",
          "Third, test pond alkalinity and maintain 120–160 mg/L using sodium bicarbonate or agricultural lime.",
          "Do not pour extra feed into the pond to 'catch up' on lost weight. Extra feed rots on the pond bed and causes toxic ammonia spikes.",
        ],
      },
    ],
    checklist: [
      "Sample shrimp at the same time and day every week using a clean cast net.",
      "Calculate ADG between weekly samplings to spot slowdowns before they become crises.",
      "Measure dissolved oxygen before sunrise (4:00 AM – 6:00 AM) to prevent low-oxygen stress.",
      "Adjust daily feeding based on 2-hour tray checks, not just calendar days.",
      "Log your weekly weights directly into Shrimply to track trends and projected harvest dates.",
      "Contact a certified aquatic lab for PCR testing if growth halts for over 14 days.",
    ],
    sources: [sources.faoVannamei, sources.wasShrimpGrowth, sources.boydAeration, sources.faoPondProblemGuide],
  },
  {
    slug: "slow-shrimp-growth-adg-troubleshooting",
    section: "Growth and Sampling",
    label: "Growth and Sampling",
    author: defaultResourceAuthor,
    title: "Slow Vannamei Shrimp Growth: Causes and Fixes",
    seoTitle: "Slow Vannamei Shrimp Growth: Causes and Fixes",
    heading: "Why are your vannamei shrimp growing slowly and staying small?",
    description: "Slow vannamei growth? Compare your shrimp with 10-12 grams at DOC 60 and 18-22 grams at DOC 90. Check oxygen, feed, FCR and EHP, and learn how to calculate ADG.",
    quickAnswer: "Healthy vannamei shrimp reach 10-12 grams at DOC 60 and 18-22 grams at DOC 90. Below those benchmarks, check what is holding back growth.",
    imageBeforeQuickAnswer: true,
    readTime: "8 min read",
    tags: ["slow shrimp growth", "ADG", "average daily growth", "MBW", "biomass", "survival", "vannamei growth", "size variation", "growth sampling"],
    publishedAt: "2026-07-10",
    image: {
      src: "/resources/images/slow-shrimp-growth-adg-troubleshooting-vannamei.png",
      alt: "Troubleshooting slow vannamei shrimp growth with sampling, feed, water quality and health checks",
      width: 1672,
      height: 941,
    },
    updatedAt: "2026-11-29",
    relatedFeature: { label: "Growth & Sampling Software", href: "/shrimp-growth-sampling-software" },
    takeaways: ["The main factors are EHP, worsening FCR, low DO, poor feed quality and excessive stocking density.", "Check DO and water quality, review FCR and arrange a PCR test for EHP if shrimp sizes are uneven."],
    keyTakeaways: [
      "If you see slow vannamei shrimp growth, calculate average daily gain (ADG). For example, average weight rising from 5 to 10 grams in 20 days gives an ADG of 0.25 grams per day.",
      "Use 10–12 grams at DOC 60 and 18–22 grams at DOC 90 as starting weight benchmarks.",
      "Sample every 7–10 days using the same method so the results are comparable.",
      "Check dissolved oxygen, especially before dawn, because low oxygen can reduce your shrimp’s appetite.",
      "If growth stays slow and shrimp sizes become more uneven, ask a lab to test for EHP by PCR.",
    ],
    faqs: [
      {
        question: "Can stunted shrimp catch up on growth?",
        answer: "Shrimp affected by EHP have difficulty catching up. Growth can improve once you correct a water or feed problem."
      },
      {
        question: "How often should you sample shrimp growth?",
        answer: "Every 7-10 days. Use the same method so you can compare results from your pond."
      },
      {
        question: "What is the difference between ABW and ADG?",
        answer: "ABW is the average weight per shrimp. ADG is the weight gained per day since the previous sample."
      },
      {
        question: "How do you calculate shrimp ADG?",
        answer: "ADG = (current MBW minus previous MBW) divided by the days between samples. From 5 grams to 10 grams in 20 days, ADG = 0.25 grams per day."
      },
      {
        question: "What does a clean feed tray mean when MBW is flat?",
        answer: "Feed may have been eaten or swept away. Check SR, biomass, feed distribution, tray placement, gut fullness and water quality before increasing feed."
      },
      {
        question: "What should vannamei weigh at DOC 60 and DOC 90?",
        answer: "Use 10-12 grams at DOC 60 and 18-22 grams at DOC 90 as starting benchmarks, then track the trend in your pond."
      }
    ],
    sections: [
      {
        heading: "What should vannamei shrimp weigh at DOC 60 and DOC 90?",
        body: [
          "The benchmark weight for vannamei shrimp is 10-12 grams at DOC 60 and 18-22 grams at DOC 90."
        ],
        table: {
          caption: "Vannamei shrimp growth targets",
          compact: true,
          columns: [
            "Measure",
            "Target or record"
          ],
          rows: [
            [
              "DOC 60",
              "10-12 grams"
            ],
            [
              "DOC 90",
              "18-22 grams"
            ],
            [
              "Sampling frequency",
              "Every 7-10 days"
            ],
            [
              "What to record",
              "ABW, ADG, SR"
            ]
          ]
        },
        noteLabel: "Shrimp ADG formula and worked example",
        note: "ADG = (current MBW minus previous MBW) divided by the days between samples. If MBW rises from 5 grams to 10 grams in 20 days, ADG = 0.25 grams per day. The DOC 60 target is 10-12 grams. At 8 grams on DOC 60, your shrimp are 2-4 grams behind. Record ABW in Shrimply each week and see if the trend is moving toward target before increasing feed.",
        afterTable: "DOC means days of culture. Use these ranges as starting benchmarks. Stocking density, season, salinity, feed and aeration capacity affect growth, so ADG targets vary by pond. [How do you read a shrimp growth chart?](/resources/vannamei-growth-chart)"
      },
      {
        heading: "What causes slow vannamei shrimp growth?",
        body: [
          "The main factors are EHP, worsening FCR, low DO, poor feed quality and excessive stocking density.",
          "Start with the cheapest checks. FCR is the feed conversion ratio and DO is dissolved oxygen."
        ],
        ordered: true,
        items: [
          "Check DO and water quality. Low DO reduces appetite. Review DO trends, especially before dawn, plus morning and evening pH, temperature, salinity, ammonia and nitrite. Check aerators, areas with poor circulation and organic deposits. [Which water quality parameters should you check?](/resources/vannamei-water-quality-parameters)",
          "Review your FCR records. If feed use rises while biomass barely changes, verify the feed log, growth samples and estimated SR (survival rate). An inaccurate count can distort the FCR.",
          "Check feed quality and ration. Inspect feed condition, distribution, tray placement and gut fullness. Spoiled feed or uneven distribution can reduce intake. A clean tray only tells you that feed disappeared from that spot. If you see leftovers or appetite drops, hold off on increasing the ration and follow your pond SOP. [How much feed should your shrimp get?](/resources/vannamei-feeding-rate)",
          "Recheck actual density. Update population and biomass estimates using sampling and mortality records. Higher survival means more shrimp compete for feed and need oxygen. Missed mortality can leave you feeding for biomass that has already fallen.",
          "Check for EHP (Enterocytozoon hepatopenaei) with a laboratory PCR test if growth stays slow and shrimp size becomes more uneven. Record the pattern by pond and DOC. Limit movement of nets, trays and water from suspect ponds. EHP can interfere with nutrient absorption. Slow growth alone cannot confirm EHP."
        ]
      },
      {
        heading: "How do you sample shrimp ABW and ADG?",
        body: [
          "Sample average body weight (ABW) and average daily gain (ADG) each week and compare the results with your growth chart.",
          "ABW and MBW both mean average weight per shrimp. Weigh a representative sample from several parts of your pond and divide total weight by the number of shrimp. Use consistent methods and timing every 7-10 days so the change reflects growth. Record DOC, sampling spots, sample count, ABW, ADG, SR and size variation by pond. Repeat questionable samples before changing feed or the harvest plan."
        ]
      },
      {
        heading: "What should you do if shrimp fall below the growth curve?",
        body: [
          "Check DO and water quality, review FCR and arrange a PCR test for EHP if shrimp sizes are uneven.",
          "Follow this 48-hour checklist. Hold off on increasing feed because leftovers add organic load while water quality or appetite is poor."
        ],
        items: [
          "Day one. Recheck MBW, ADG, sampling method and sample count. Inspect feed trays, shrimp behaviour, mortality and aeration. Record water quality and weather.",
          "Day two. Compare sampling, water quality, tray response, feed and mortality records. Correct the clearest issue gradually and document what you do.",
          "Next sampling. Recalculate ABW, ADG, SR, biomass and FCR. Look for improved appetite, stable water and weight gain. Contact a lab if growth stays flat or health signs increase."
        ]
      },
      {
        heading: "Record it with Shrimply",
        keyTakeawaysBefore: true,
        body: [
          "Record feed, DO, and shrimp growth per pond in [Shrimply](https://www.shrimplytech.com/vannamei-shrimp-farming-app), and Orson helps you read the trend. [Try it free for up to 10 ponds](https://www.shrimplytech.com/pricing)."
        ]
      }
    ],
    checklist: [],
    sources: [
      {
        title: "Cultured Aquatic Species Information Programme: Penaeus vannamei",
        publisher: "FAO",
        url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm"
      },
      {
        title: "Shrimp Feed Management: Issues and Perspectives",
        publisher: "FAO",
        url: "https://www.fao.org/fishery/docs/CDrom/T583/root/18.pdf"
      },
      {
        title: "Best Management Practices for a Mangrove-Friendly Shrimp Farming",
        publisher: "SEAFDEC Aquaculture Department",
        url: "https://repository.seafdec.org/handle/20.500.12066/1947"
      },
      {
        title: "Training Manual on Shrimp Culture and Disease Management in Inland Saline Areas",
        publisher: "ICAR-CIBA",
        url: "https://ciba.res.in/wp-content/uploads/2022/12/Final-Training-Manual-shrimp-culture-and-disease-managment_c.pdf"
      },
      {
        title: "Enterocytozoon hepatopenaei Infection in Shrimp: Diagnosis, Interventions, and Food Safety Guidelines",
        publisher: "Microorganisms (MDPI)",
        url: "https://www.mdpi.com/2076-2607/12/1/21"
      }
    ],
  },
  {
    slug: "fcr-shrimp-farming",
    section: "Feed and Inventory",
    label: "Feed and Inventory",
    author: defaultResourceAuthor,
    reviewer: defaultNutritionReviewer,
    title: "Improving FCR in Shrimp Farming: How to Use Feed Conversion Ratio Correctly",
    description: "Understand shrimp feed conversion ratio, why FCR matters, what can distort it, and how farms can improve FCR with better feed, biomass, mortality, and harvest records.",
    readTime: "7 min read",
    tags: ["FCR", "improving FCR", "feed conversion ratio", "feed waste", "biomass", "partial harvest"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-fcr-feed-conversion-ratio-farming.jpg",
      alt: "Shrimp farmer calculating FCR with feed conversion ratio formula, feed used, biomass gain, water quality, appetite, and weekly FCR review",
      width: 1535,
      height: 1024,
    },
    updatedAt: "2026-09-12",
    relatedFeature: { label: "Feed Management Software", href: "/shrimp-feed-management-software" },
    takeaways: [
      "FCR compares feed used against biomass gained, but bad records can make it misleading.",
      "Mortality, partial harvests, sampling quality, and feed stock errors all affect FCR.",
      "FCR should be reviewed with growth, water quality, survival, and feed behavior.",
    ],
    keyTakeaways: [
      "To calculate FCR in shrimp farming, divide the total feed given by the biomass gained in the same period.",
      "Include every partial harvest in the biomass gain so shrimp already taken out of the pond still count.",
      "Use records of how much feed actually went into your pond.",
      "If FCR rises, check for leftovers in the feed trays to see whether your shrimp are eating less.",
    ],
    faqs: [
      {
        question: "How do I calculate FCR in shrimp farming?",
        answer: "Calculate FCR as total feed used divided by biomass gained. For a useful pond result, include every partial harvest, final harvest, and remaining biomass, then subtract initial stocked biomass where reliable records exist.",
      },
      {
        question: "Why is my shrimp FCR increasing?",
        answer: "A rising FCR can be linked to excess feed, weak appetite, inaccurate biomass estimates, missed mortality, incomplete harvest records, water-quality stress, or feed stock errors. Review feed trays, DO, ammonia, nitrite, sampling, mortality, and harvest entries together before changing the ration.",
      },
    ],
    sections: [
      {
        heading: "The basic shrimp FCR formula",
        body: [
          "The standard formula is: FCR = total feed used / biomass gained. If a pond used 10,000 kg of feed and gained 8,000 kg of shrimp biomass, the FCR is 1.25.",
          "For shrimp ponds, biomass gained should account for the crop result, not just the final standing biomass. A practical farm formula is: FCR = total feed used / (harvested biomass + remaining biomass - initial stocked biomass). Many farms use initial stocked biomass as a small correction because post-larvae are tiny, but it is still more accurate to include it when the data exists.",
          "For ponds with partial harvests, add every partial harvest to the biomass result. Otherwise the farm may overstate feed use against only the final harvest and make FCR look worse than it really was.",
        ],
      },
      {
        heading: "What FCR tells a shrimp farm",
        body: [
          "Feed conversion ratio is one of the most important production indicators because feed is a major operating cost in shrimp farming. A lower FCR usually means feed is being converted into shrimp biomass more efficiently, but the number only helps if feed and biomass records are accurate.",
          "FAO material on vannamei notes that systems such as bacterial floc can reduce dependence on high-protein feeds and improve cost efficiency. That reinforces the practical point: FCR is connected to the whole culture system, not only the feeding table.",
        ],
      },
      {
        heading: "Why FCR can be wrong",
        body: [
          "FCR can be distorted when feed movement is not recorded, mortality is missed, harvest weights are incomplete, or sampling overestimates biomass. Partial harvests can also confuse FCR if harvested biomass is not tied back to the pond cycle.",
          "Farmers should avoid treating FCR as a standalone score. A pond with low growth and low feed use may look efficient but still miss the harvest target. A pond with high feed use and poor water quality may show the opposite problem.",
        ],
      },
      {
        heading: "How to use FCR every week",
        body: [
          "Use FCR as a question generator. If FCR is rising, check appetite, tray returns, DO, ammonia, nitrite, mortality, and recent sampling accuracy. Improving FCR in shrimp farming usually comes from tighter feed records, better biomass estimates, cleaner tray interpretation, and earlier response to water-quality stress. If FCR improves sharply, check whether biomass or harvest records are complete before assuming performance improved.",
          "Use the Vannamei Feeding Rate Chart & Calculator to set a biomass-based starting ration, then confirm it with trays, water quality, and recent pond records.",
        ],
      },
    ],
    checklist: [
      "Use actual feed issued to the pond, not estimated bags.",
      "Keep mortality and harvest records current.",
      "Review FCR beside MBW, ADG, biomass, and water quality.",
      "Investigate sudden FCR changes instead of celebrating or blaming too quickly.",
    ],
    sources: [sources.faoVannamei, sources.faoFeedManagement, sources.profitabilityReview],
  },
  {
    slug: "shrimp-feed-index-calculation",
    section: "Feed and Inventory",
    label: "Feed and Inventory",
    author: defaultResourceAuthor,
    reviewer: defaultNutritionReviewer,
    title: "Shrimp Feed Index: How to Calculate Daily Feed Without Guessing",
    description: "Learn how the shrimp feed index method estimates daily feed from DOC, population, and target ADG and how to adjust it using real pond data.",
    readTime: "8 min read",
    tags: ["shrimp feed index", "feed index formula", "daily shrimp feed", "DOC", "ADG", "feed rate"],
    publishedAt: "2026-08-28",
    image: {
      src: "/resources/images/shrimp-feed-index-calculation-infographic.png",
      alt: "Shrimply infographic showing how DOC, shrimp population, target ADG, feed trays, sampling, water quality, and mortality guide a daily feed-index calculation",
      width: 1672,
      height: 941,
    },
    updatedAt: "2026-09-12",
    relatedFeature: { label: "Feed Management Software", href: "/shrimp-feed-management-software" },
    takeaways: [
      "Feed index provides a starting daily ration from DOC, population, and target ADG.",
      "Feed trays, sampling, survival, mortality, partial harvests, and water quality must guide the final amount.",
      "Feed index plans forward, while FCR reviews how efficiently past feed produced biomass.",
    ],
    keyTakeaways: [
      "In the shrimp feed index example, a pond at DOC 30 with 100,000 shrimp and an index of 0.40has a starting ration of 12 kg of feed per day.",
      "Update estimated shrimp numbers after recorded deaths or partial harvests so the formula does not allocate feed to shrimp that are no longer in the pond.",
      "Check several feed trays before adjusting the ration because one tray may not reflect your shrimp’s appetite across the pond.",
      "Check water quality before raising the ration because low oxygen can reduce your shrimp’s appetite.",
    ],
    faqs: [
      {
        question: "How do I calculate the shrimp feed index ration?",
        answer: "A commonly used formula is: daily feed in kg = DOC × shrimp population × (feed index ÷ 100) ÷ 1,000. Treat the answer as a starting ration and adjust it using real pond observations.",
      },
      {
        question: "Is feed index the same as FCR?",
        answer: "No. Feed index plans a daily ration before feeding, while FCR compares feed already used with biomass already gained.",
      },
    ],
    sections: [
      {
        heading: "Quick answer",
        body: [
          "Feed index is a planning method used to estimate how much feed a shrimp pond should receive each day. It uses the shrimp's days of culture (DOC), population, and a chosen index linked to target average daily growth (ADG).",
          "The result is only a starting ration. Feed trays, sampling, survival, mortality, partial harvests, and water quality must still guide the final amount.",
        ],
      },
      {
        heading: "Feed index formula",
        body: [
          "A commonly used formula is: daily feed (kg) = DOC × shrimp population × (feed index ÷ 100) ÷ 1,000.",
          "For example, a pond at DOC 30 with 100,000 stocked shrimp and a feed index of 0.40 gives: 30 × 100,000 × 0.004 ÷ 1,000 = 12 kg/day.",
          "The starting feed allocation is therefore 12 kg per day, divided across the farm's feeding schedule.",
        ],
      },
      {
        heading: "How to choose the feed index",
        body: [
          "Some farms begin with an index around 1.5 to 2 times the target ADG. For example, a target ADG of 0.20 g/day may lead to a starting index between 0.30 and 0.40.",
          "This is a farm-planning convention, not a universal biological rule. The correct index depends on shrimp size, feed quality, stocking density, survival, pond conditions, feeding method, and past farm performance.",
        ],
      },
      {
        heading: "Feed index, feed rate, and FCR are different",
        body: [
          "Feed index looks forward. FCR looks backward. Neither number should be judged alone.",
        ],
        table: {
          columns: ["Measure", "Main purpose", "When it is used"],
          rows: [
            ["Feed index", "Plans daily feed from DOC, population, and target growth", "Before feeding"],
            ["Feed rate", "Calculates feed as a percentage of estimated biomass", "After reliable sampling"],
            ["FCR", "Compares feed used with biomass gained", "During review or after harvest"],
          ],
        },
      },
      {
        heading: "Why the calculation can become wrong",
        body: [
          "The formula may overestimate feed when it continues using the original stocking number after mortality or partial harvest. It may underestimate feed when growth is stronger than expected or when the selected index is too low.",
          "Sampling error can also distort the decision. A sample containing mostly large, active shrimp may overstate mean body weight and biomass.",
          "FAO guidance stresses that feeding plans should respond to shrimp size, estimated survival, water conditions, and observed feeding behaviour rather than remain fixed throughout the cycle.",
        ],
      },
      {
        heading: "How to adjust the ration safely",
        body: [
          "Feed management must keep changing as shrimp grow and pond conditions move.",
        ],
        ordered: true,
        items: [
          "Check several feed trays: One empty or full tray is not enough to judge the whole pond.",
          "Review recent sampling: Compare MBW and ADG with the target used to choose the index.",
          "Correct the population estimate: Include recorded mortality and every partial harvest.",
          "Check water quality: Review dissolved oxygen, temperature, pH, ammonia, and nitrite before increasing feed.",
          "Make gradual changes: Avoid a large ration increase based on one good tray check.",
          "Confirm the result: Watch the next tray checks, water readings, mortality pattern, and sampling result.",
        ],
        note: "Do not automatically increase feed every day because the formula says so. A calculator cannot see weak appetite, molting, low oxygen, disease risk, or an incorrect survival estimate.",
      },
      {
        heading: "Warning signs that the feed index needs review",
        body: [
          "Possible over-allocation signs include feed remaining repeatedly across several trays, FCR rising while ADG stays flat, feed use increasing faster than biomass, weakening early-morning dissolved oxygen, or rising ammonia, nitrite, sludge, or organic waste.",
          "Possible under-allocation signs include trays clearing unusually quickly across repeated checks, ADG remaining below target without clear water-quality or health stress, poor feed distribution, or a higher actual population or biomass than the working estimate.",
          "These are warning signs, not proof. Check the full pond record before changing the ration.",
        ],
      },
      {
        heading: "Use Shrimply to review the feed index",
        body: [
          "Record actual feeding in Feed History. Use Sampling to compare MBW and ADG with the growth target. Record mortality and partial harvests so the population estimate stays realistic.",
          "Compare feeding changes with Water Quality trends, and reconcile feed use with Inventory before trusting FCR. Sampling records should track growth but must not deduct feed inventory; only actual feeding should reduce feed stock.",
          "For a biomass-percentage method rather than a DOC index curve, use the Vannamei Feeding Rate Chart & Calculator as a starting baseline.",
        ],
      },
      {
        heading: "When to get specialist help",
        body: [
          "Escalate when feed response remains weak, mortality continues, shrimp show abnormal behaviour, water conditions remain unstable, or growth falls despite reliable feed and sampling records. Do not diagnose disease from tray results or slow growth alone.",
        ],
      },
    ],
    checklist: [
      "Calculate the index ration from DOC, population, and the farm's chosen index.",
      "Treat the answer as a starting amount, not an automatic feeding instruction.",
      "Check several trays and review recent MBW, ADG, mortality, harvest, and water-quality records.",
      "Adjust the population estimate after reliable evidence of mortality or partial harvest.",
      "Change the ration gradually and confirm the response before changing it again.",
    ],
    sources: [sources.feedIndexStudy, sources.faoDailyFeedGuidance, sources.faoFeedManagement],
  },
  {
    slug: "vannamei-feeding-rate",
    section: "Feed and Inventory",
    label: "Feed Management",
    author: defaultResourceAuthor,
    reviewer: defaultNutritionReviewer,
    title: "Vannamei Shrimp Feed Chart & Calculator",
    description: "Find a starting feeding rate by shrimp weight. Use the vannamei feed chart and calculator to estimate daily feed and split it into meals.",
    readTime: "9 min read",
    tags: [
      "vannamei feeding rate",
      "vannamei feeding chart",
      "shrimp feeding table",
      "shrimp feed per day",
      "shrimp feeding rate by body weight",
      "shrimp feed percentage",
      "how much feed for vannamei",
      "feed calculation shrimp",
      "shrimp feed calculator",
      "feed tray shrimp",
    ],
    publishedAt: "2026-08-31",
    image: {
      src: "/resources/images/vannamei-feeding-rate-calculator-infographic.png",
      alt: "Vannamei feeding rate infographic showing how to estimate biomass, apply a feeding rate, divide the daily ration into meals, and verify the baseline with trays, sampling, and water quality",
      width: 1672,
      height: 941,
    },
    updatedAt: "2026-11-10",
    relatedFeature: { label: "Feed Management Software", href: "/shrimp-feed-management-software" },
    takeaways: [
      "The calculator uses Shrimply's shared grow-out curve from 1.65 g ABW; it is a baseline, not a prescription.",
      "Daily feed (kg) = standing biomass (kg) × feeding rate (%) ÷ 100.",
      "If biomass is estimated from stocking, subtract cumulative partial harvests after applying the survival estimate.",
      "Confirm every calculated ration with several trays, recent MBW and mortality records, water quality, and the feed manufacturer's label.",
    ],
    keyTakeaways: [
      "Use the vannamei feeding rate chart to set a starting ration. For example, 3,000 kg of biomass at 3.3% gives 99 kg of feed per day.",
      "The chart starts shrimp averaging 1.65–3.0 g at 6.5% of biomass per day.",
      "Check several feed trays before changing the ration because the calculation may differ from what your shrimp actually eat.",
    ],
    faqs: [
      {
        question: "What is the recommended feeding rate for Vannamei shrimp?",
        answer: "There is no single safe rate for every pond. Shrimply's calculator uses a grow-out baseline that falls from 6.5% of biomass per day at 1.65–3 g ABW to 2.1% above 33 g, but the final ration still depends on biomass accuracy, feed, natural food, temperature, dissolved oxygen, and observed feed response.",
      },
      {
        question: "How do you calculate daily feed for shrimp?",
        answer: "Multiply standing biomass by the feeding-rate percentage and divide by 100: Daily feed (kg) = biomass (kg) × rate (%) ÷ 100. A 3,000 kg biomass at a 3.3% baseline gives 99 kg/day before tray and water-quality adjustments.",
      },
      {
        question: "How many times per day should Vannamei shrimp be fed?",
        answer: "Commercial schedules commonly split feed into several meals, with frequency depending on shrimp size, feed stability, feeding method, labour, and pond conditions. Use the feed label and farm procedure as the starting schedule, then compare several trays and growth records before changing it.",
      },
      {
        question: "How much feed should be placed on shrimp feed trays (anco)?",
        answer: "The calculator defaults to 1.2% of each meal spread across all trays, but the control can be changed to match the farm procedure. Published commercial schedules use different tray percentages by shrimp size, so keep the method consistent and interpret the trend rather than treating one percentage as universal.",
      },
      {
        question: "How long should you wait before checking shrimp feed trays?",
        answer: "A practical starting window is about 2.5 hours for small juveniles, 1.5–2.0 hours through mid-grow-out, and 1.0–1.5 hours for larger shrimp. Match the timing to pellet water stability, shrimp size, feeding method, and the farm's established tray procedure.",
      },
      {
        question: "How does water temperature and dissolved oxygen affect shrimp feeding rates?",
        answer: "Both affect feeding, but the response changes with shrimp size and the speed of the water-quality change. If dissolved oxygen is below the farm target or falling, delay or reduce the meal, restore aeration, and recheck before feeding; do not rely on one universal percentage cut.",
      },
      {
        question: "Does Shrimply automatically calculate feed rates and biomass?",
        answer: "Shrimply calculates pond metrics from stocking, mortality, harvest, MBW, and feed records, and uses the same feeding-rate curve as this calculator. When enough records exist, it can show a feed-to-biomass mismatch for the team to investigate; it does not prove appetite or diagnose a cause.",
      },
    ],
    sections: [
      {
        heading: "Quick answer: calculate a baseline, then check the pond",
        body: [
          "[Why are your vannamei shrimp growing slowly?](/resources/slow-shrimp-growth-adg-troubleshooting)",
          "Estimate standing biomass, apply the feeding-rate percentage for the latest valid average body weight (ABW), then divide the result into the farm's planned meals.",
          "The answer is only a starting ration. Biomass error, partial harvests, natural food, feed quality, temperature, dissolved oxygen, and shrimp health can all change the amount the pond can use.",
          "Check several trays and review recent sampling, mortality, harvest, and water-quality records before increasing or maintaining the calculated amount.",
        ],
      },
      {
        heading: "Vannamei shrimp feed chart by body weight",
        body: [
          "Find your average shrimp body weight in the chart, then multiply your current pond biomass by the listed percentage. For example, at 14 g average body weight, 1,000 kg of shrimp at 3.3% gives a starting ration of 33 kg per day.",
          "If the average weight falls between two rows, use the [feed calculator](#calculator) for a rate between those points on Shrimply's grow-out curve.",
          "Published schedules differ because feed formulation, stocking density, natural productivity, water stability, and target FCR differ. Treat this curve as a consistent management baseline and compare it with the feed manufacturer's table and pond response.",
        ],
        table: {
          columns: [
            "Average shrimp weight",
            "Starting feed (% of biomass per day)",
          ],
          rows: [
            ["1.65–3.0 g", "6.5%"],
            ["5.0 g", "5.5%"],
            ["7.5 g", "4.2%"],
            ["10.5 g", "3.6%"],
            ["14.0 g", "3.3%"],
            ["17.5 g", "3.1%"],
            ["21.0 g", "2.9%"],
            ["25.0 g", "2.7%"],
            ["29.0 g", "2.5%"],
            ["33.0 g", "2.3%"],
            ["> 33.0 g", "2.1%"],
          ],
        },
        note: "Do not use this grow-out calculator below 1.65 g ABW. Nursery feeding commonly follows hatchery or feed-manufacturer schedules based on post-larvae count and culture stage.",
      },
      {
        heading: "Interactive Vannamei Shrimp Feed Calculator",
        body: [
          "Use the calculator for shrimp at or above 1.65 g ABW. Enter known standing biomass, or estimate it from initial stocking, survival, cumulative partial harvest count, and ABW.",
          "The tool uses the same linear interpolation curve as Shrimply's shared pond calculations. It then divides the baseline daily ration by your selected meal count and calculates the amount placed on each monitoring tray.",
        ],
        note: "A calculated ration is not a ceiling or a command. If trays, water quality, weather, behaviour, or recent growth disagree with the number, follow the farm's safe feeding procedure and investigate before the next meal.",
      },
      {
        heading: "How to calculate daily feed for shrimp: The biomass formula",
        body: [
          "To calculate a baseline daily allocation, use current standing biomass and the feeding-rate percentage for the latest valid ABW.",
          "The primary calculation formula is: Daily Feed (kg) = Standing Biomass (kg) × [Feeding Rate (%) ÷ 100]",
          "If biomass is unknown: Current Population = (Initial Stock × Survival %) − Cumulative Partial Harvest Count. Standing Biomass (kg) = Current Population × ABW (g) ÷ 1,000.",
          "Worked example 1: At 12.0 g ABW, the shared curve interpolates a 3.47% baseline. A 3,500 kg standing biomass gives 3,500 × 0.0347 = 121.5 kg/day, or about 30.4 kg per meal across four meals.",
          "Worked example 2: From 200,000 stocked shrimp at 80% survival with 20,000 already harvested, current population is 140,000. At 8.0 g ABW, biomass is 1,120 kg and the interpolated rate is 4.10%, giving 45.9 kg/day before pond-response adjustments.",
        ],
      },
      {
        heading: "Feed tray management: keep the method consistent",
        body: [
          "Feed trays (also called check trays, lift nets, or anco) help the team compare feed response over time. They do not measure the appetite of every shrimp in the pond.",
          "Published commercial schedules use different tray percentages and check times by shrimp size. The calculator defaults to 1.2% of each meal across all selected trays; change it to match the farm's written procedure and keep placement, timing, and tray loading consistent.",
          "Use several representative trays. Avoid placing every tray in one current pattern, a stagnant corner, or heavy sludge, because location can distort the result.",
          "If leftover feed coincides with many empty shells, check [how to adjust feeding during vannamei molting](/resources/udang-vaname-moulting).",
        ],
        items: [
          "All trays clean once: Record the result, but do not increase feed from one observation alone. Confirm the pattern, recent growth, and water quality.",
          "More than 10% remains on several trays: Reduce the next ration according to the farm procedure and check dissolved oxygen, temperature, pH trend, weather, and shrimp behaviour.",
          "Trays disagree: Check feed distribution, tray position, current, sludge, and whether every tray was loaded and lifted at the same time.",
          "Feed response stays weak or mortality rises: Hold further increases and seek technical or aquatic-animal-health support; tray results alone cannot diagnose disease.",
        ],
      },
      {
        heading: "Water and weather checks before feeding",
        body: [
          "If trays show leftover feed and testing confirms high ammonia, follow the [steps to lower pond ammonia](/resources/cara-menurunkan-amonia-tambak-udang).",
          "Dissolved oxygen: Check the current reading and recent trend before feeding, especially around pre-dawn and after unstable weather. If DO is below the farm target or still falling, prioritise aeration, delay or reduce the meal, and recheck before resuming.",
          "Temperature: Feeding response changes with temperature and shrimp size. Research shows that the temperature for fastest growth is size-specific, so a single temperature multiplier is not reliable for every pond.",
          "Rain, plankton change, pH movement, and salinity change: Compare conditions with the pond's normal range and recent tray response. Use smaller, reversible feed changes and confirm the next observation rather than applying an automatic fixed cut.",
          "Natural food and feed quality: Pond productivity, pellet stability, palatability, and nutrient density can change compound-feed intake. Follow the feed label and investigate storage or feed-quality problems when tray response changes suddenly.",
          "If you start seeing leftover feed on the trays, follow the [checks for vannamei shrimp that stop eating](/resources/udang-vaname-tidak-mau-makan).",
          "If you add a probiotic to feed, check the label for mixing instructions and the dose. See [How do I use probiotics for vannamei shrimp?](/resources/probiotik-udang-vaname).",
        ],
      },
      {
        heading: "How Shrimply automates feeding rate and biomass tracking",
        body: [
          "Shrimply combines initial stocking, recorded mortality, cumulative harvests, and the latest valid MBW to estimate current population and biomass. Missing or outdated records still make the estimate less reliable, so the app does not remove the need for field checks.",
          "The feeding-rate curve in this page is shared with Shrimply's pond calculations. When enough suitable records exist, the pond view can compare feed-based biomass with recorded biomass and flag a repeated mismatch for investigation.",
          "Actual feeding records can deduct feed inventory. Sampling records store biological observations such as MBW and feed context but do not deduct inventory, preventing a sample from being counted as a warehouse movement.",
        ],
      },
      {
        heading: "Warning signs of feeding allocation errors",
        body: [
          "Treat these as observations that require checking, not as proof of one cause:",
        ],
        items: [
          "Possible over-allocation: Repeated feed left on several trays, worsening FCR, rising feed-to-biomass mismatch, deteriorating bottom condition, or a downward pre-dawn DO trend.",
          "Possible under-allocation: Repeatedly clean trays together with weak growth, aggressive edge feeding, or a daily ration consistently below the biomass baseline.",
          "Possible distribution problem: Tray results differ sharply by location or size variation widens. Check broadcast coverage, current, tray placement, sampling method, and population estimates before blaming feed amount alone.",
          "Possible data problem: A sudden improvement or decline appears after missing mortality, harvest, feed, or MBW records. Correct the records before making a large ration change.",
        ],
      },
      {
        heading: "When to stop and get specialist help",
        body: [
          "Escalate when mortality continues, shrimp show abnormal swimming or appearance, feed response remains weak across several meals, water quality cannot be stabilised, or the pond does not improve after cautious corrections. Feed trays and calculator results cannot confirm an infectious disease.",
        ],
      },
    ],
    checklist: [
      "Use the latest valid MBW and a population estimate that includes mortality and cumulative harvests.",
      "Calculate the baseline ration and divide it using the farm's meal schedule.",
      "Load, place, and check several trays with the same method each time.",
      "Review dissolved oxygen, temperature, pH trend, weather, and shrimp behaviour before increasing feed.",
      "Make small, reversible changes and confirm the next tray and growth response.",
      "Record actual feeding separately from biological sampling so inventory and FCR remain trustworthy.",
    ],
    sources: [
      sources.taylorFrancisFeeding,
      sources.faoVannameiFeedingSchedule,
      sources.faoFeedManagement,
      sources.vannameiTemperatureFeedingStudy,
      sources.faoVannamei,
    ],
  },
  { ...vannameiMolting, author: defaultResourceAuthor },
  { ...shrimpPondAmmonia, author: defaultResourceAuthor },
  {
    slug: "udang-vaname-tidak-mau-makan",
    section: "Feed and Inventory",
    label: "Feed Management",
    title: "Why are my vannamei shrimp not eating?",
    seoTitle: "Why Vannamei Shrimp Stop Eating and What to Do",
    description: "Vannamei shrimp not eating? Feed left in the tray after 2 hours signals poor appetite. Check DO above 4 mg/L, pH 7.5 to 8.5, and temperatures of 28 to 32°C.",
    quickAnswer: "If feed is still left in the tray after 2 hours, vannamei shrimp are not eating and the most common cause is poor water quality.",
    author: defaultResourceAuthor,
    reviewer: defaultNutritionReviewer,
    readTime: "4 min read",
    publishedAt: "2026-11-25",
    updatedAt: "2026-11-25",
    image: {
      src: "/resources/images/udang-vaname-tidak-mau-makan.jpg",
      alt: "Vannamei shrimp beside a mostly empty feed tray with a few pellets left",
      width: 1448,
      height: 1086,
    },
    relatedFeature: { label: "Feed Management Software", href: "/features/feed-inventory" },
    relatedArticleSlugs: ["vannamei-feeding-rate", "feed-tray-observations"],
    tags: ["vannamei shrimp not eating", "shrimp appetite", "leftover feed in trays"],
    takeaways: [
      "Check the feed tray for leftovers after 2 hours.",
      "Measure dissolved oxygen (DO), pH, temperature, and ammonia.",
      "Cut feed by 30 to 50 percent and maximise aeration.",
    ],
    keyTakeaways: [
      "If your vannamei shrimp are not eating, check several trays 2 hours after feeding to see whether feed is still left.",
      "Measure dissolved oxygen (DO), pH, temperature, and ammonia because poor water quality can reduce your shrimp’s appetite.",
      "Cut feed by 30–50% when appetite drops so uneaten feed does not build up on the pond bottom.",
      "Hold off on increasing the ration until the trays are empty again and water quality is stable.",
    ],
    sections: [
      {
        heading: "Quick answer",
        body: [
          "Feed left in the tray after 2 hours shows that vannamei shrimp are eating less, and water quality is the first thing to check.",
        ],
      },
      {
        heading: "Why are my vannamei shrimp not eating?",
        body: [
          "The most common cause is poor water quality, such as DO below 4 mg/L, pH outside 7.5 to 8.5, or water temperature outside 28 to 32°C.",
        ],
        ordered: true,
        items: [
          "Water quality. Measure DO, pH, temperature, and ammonia. Compare the readings with the [vannamei water quality guide](/resources/vannamei-water-quality-parameters) and past pond records.",
          "Stress and sudden weather changes. Check whether appetite dropped after heavy rain or a sudden shift in temperature or salinity.",
          "Disease. Look for other signs such as sluggish shrimp, white feces, or rising mortality. Consider EMS/AHPND, white feces disease (WFD), and white spot (WSSV).",
          "Feed quality. Check for stale, damp, or damaged pellets and make sure the pellet size suits the shrimp.",
        ],
      },
      {
        heading: "How do I tell if my shrimp are eating?",
        body: [
          "Check the feed tray 2 hours after feeding. An empty tray shows normal feeding, while leftover feed shows a drop in appetite.",
          "Compare several trays in the pond using the same portions and check times so the results are comparable from one meal to the next.",
        ],
        ordered: true,
        items: [
          "Lift the tray slowly to keep the remaining pellets from falling out.",
          "Record whether the tray is empty, has a little feed left, or has a lot left.",
          "Record the result at every meal. The [feed tray observation guide](/resources/feed-tray-observations) shows how to compare results across locations and meals.",
        ],
      },
      {
        heading: "What should I do when my shrimp stop eating?",
        body: [
          "Cut feed by 30 to 50 percent, maximise aeration, and hold off on increasing feed until the trays are empty again.",
        ],
        ordered: true,
        items: [
          "Measure DO, pH, and temperature. Bring the readings back toward the reference ranges gradually and recheck after making changes.",
          "Siphon leftover feed and sediment from the pond bottom.",
          "If ammonia is high, consider a partial water exchange under your farm procedure. Use tested water and avoid sudden temperature or salinity changes.",
          "Hold off on increasing feed until the trays are empty again and water quality is stable. Use the [vannamei feeding chart](/resources/vannamei-feeding-rate) when adjusting portions again.",
          "Check the trays at every meal to see if appetite recovers.",
        ],
      },
      {
        heading: "When is poor appetite a sign of disease?",
        body: [
          "Suspect EMS/AHPND, white feces disease, or white spot if shrimp stop eating for more than 2 days and become sluggish or start dying.",
          "Compare the signs with the [EMS/AHPND](/resources/shrimp-disease-alerts), [white feces disease](/resources/white-feces-disease-shrimp), and [white spot](/resources/white-spot-syndrome-virus-shrimp) guides. Contact an aquatic animal health specialist or lab to determine the cause. Get help immediately if mortality rises suddenly.",
          "Record daily shrimp deaths for each pond alongside tray observations and water readings. Use the [shrimp mortality tracking guide](/resources/shrimp-mortality-tracking) to see the trend.",
        ],
      },
      {
        heading: "Quick-check table when shrimp stop eating",
        body: [
          "Use these figures as a quick reference for grow-out ponds and compare them with your pond's normal conditions.",
          "Check that the ammonia test reports un-ionised ammonia (NH₃). If the kit measures total ammonia nitrogen (TAN), use pH, temperature, and salinity to interpret the reading.",
        ],
        table: {
          columns: ["What to check", "Quick reference"],
          rows: [
            ["Dissolved oxygen (DO)", "Above 4 mg/L, ideally 5 mg/L or more"],
            ["pH", "7.5 to 8.5"],
            ["Temperature", "28 to 32°C"],
            ["Un-ionised ammonia (NH₃)", "Below 0.05 mg/L as a conservative reference"],
            ["Feed left in the tray after 2 hours", "0 (empty)"],
          ],
        },
      },
    ],
    checklist: [
      "Record feeding time, the amount fed, and the tray result for each pond.",
      "Measure water quality again after making corrections.",
      "Record daily shrimp deaths and compare them with tray results.",
    ],
    faqs: [
      {
        question: "How long can vannamei shrimp go without feed?",
        answer: "Healthy vannamei shrimp in grow-out can generally go without feed for 1 to 2 days. Look for the cause as soon as appetite falls, especially if it lasts more than 2 days.",
      },
      {
        question: "Do shrimp stop eating when they moult?",
        answer: "Yes, shrimp eat less for 3 to 5 days around moulting, including the time before and after they shed their shells.",
      },
      {
        question: "Should I stop feeding completely if my shrimp are not eating?",
        answer: "Cut feed by 30 to 50 percent first. Pause feeding if all the feed is still in the tray 2 hours after feeding for 2 meals in a row. Check pond conditions immediately.",
      },
    ],
    sources: [
      {
        title: "Penaeus vannamei species fact sheet and farming guide",
        publisher: "FAO",
        url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
      },
      {
        title: "Shrimp farming manual on feed management and feed tray checks",
        publisher: "ICAR-CIBA",
        url: "https://ciba.res.in/wp-content/uploads/2022/12/Final-Training-Manual-shrimp-culture-and-disease-managment_c.pdf",
      },
      {
        title: "Shrimp farm record book and water quality reference",
        publisher: "ICAR-CIBA",
        url: "https://ciba.res.in/wp-content/uploads/2024/11/Shrimp-crop-insurance-Farm-Record-Book.pdf",
      },
      {
        title: "Field guide to signs of disease in brackishwater shrimp and fish",
        publisher: "ICAR-CIBA",
        url: "https://www.ciba.res.in/wp-content/uploads/2019/04/2017-Field-guide-for-diagnosis-prevention-and-control-of-diseases-of-shrimp-and-finfish-in-brackishwater-aquaculture.pdf",
      },
      {
        title: "Study on vannamei feeding behaviour after short fasting and around moulting",
        publisher: "Bardera et al., Aquaculture",
        url: "https://research-portal.uws.ac.uk/en/publications/the-effect-of-short-term-feed-deprivation-and-moult-status-on-fee/",
      },
    ],
  },
  {
    slug: "feed-inventory-control",
    section: "Feed and Inventory",
    label: "Feed and Inventory",
    author: defaultResourceAuthor,
    reviewer: defaultNutritionReviewer,
    title: "Feed Inventory Control for Shrimp Farms: Avoid Stockouts, Waste, and Bad FCR",
    description: "Learn how shrimp farms can manage feed stock, feed batches, reorder timing, and pond-level feed use to protect growth and cost control.",
    readTime: "6 min read",
    tags: ["feed inventory", "stockout", "reorder", "feed batch", "feed cost"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-feed-inventory-control-farm-software.jpg",
      alt: "Shrimp farm feed inventory control board showing stock on hand, feed issued by pond, weekly stock count, feed batches, and storage records",
      width: 1672,
      height: 941,
    },
    updatedAt: "2026-09-12",
    relatedFeature: { label: "Feed Management Software", href: "/shrimp-feed-management-software" },
    takeaways: [
      "Feed inventory is both a cost-control and production-control system.",
      "Stockouts can disrupt feeding rhythm, while overstocking can create storage and quality risk.",
      "Batch and movement records help farms explain poor feed response.",
    ],
    keyTakeaways: [
      "For shrimp farm feed inventory control, log feed arrivals with quantity, product, batch when available, and supplier.",
      "Deduct stock when feed is actually issued to your pond so the balance reflects what is still in storage.",
      "Count physical stock weekly so you catch discrepancies before the feed runs out.",
      "Check when to reorder before your pond’s feed demand rises.",
    ],
    sections: [
      {
        heading: "Why feed inventory is operational, not just accounting",
        body: [
          "Feed is often one of the largest variable costs in shrimp production. If the farm does not know what feed is in stock, what was issued, and which pond used it, managers cannot trust FCR or cost reports.",
          "FAO guidance on feed records emphasizes identifying feeds and keeping records of arrival and use. For shrimp farms, this protects both production decisions and financial reporting.",
        ],
      },
      {
        heading: "What to track",
        body: [
          "At minimum, farms should track feed product, bag count or weight, purchase date, supplier, batch if available, storage location, issue date, pond, and user. A weekly stock count helps catch missing movement before the farm discovers the problem at feeding time.",
          "Storage conditions matter too. Feed exposed to moisture, heat, pests, or poor rotation can damage performance even if the feeding schedule looks correct.",
        ],
      },
      {
        heading: "How inventory supports better feeding",
        body: [
          "Inventory records help managers compare planned feed use against actual feed issued. When paired with sampling and harvest data, this shows whether feed strategy is supporting growth or creating waste.",
        ],
      },
    ],
    checklist: [
      "Record feed arrivals, products, quantities, and suppliers.",
      "Deduct stock only when feed is actually used or issued.",
      "Connect feed use to pond and cycle records.",
      "Review reorder timing before high-consumption weeks.",
    ],
    sources: [sources.faoFeedRecords, sources.faoFeedManagement, sources.profitabilityReview],
  },
  {
    slug: "feed-tray-observations",
    section: "Feed and Inventory",
    label: "Feed and Inventory",
    author: defaultResourceAuthor,
    reviewer: defaultNutritionReviewer,
    title: "Feed Tray Observations: Reading Shrimp Appetite Before Feed Becomes Waste",
    description: "A practical guide to feed tray observations for shrimp farmers, including appetite checks, feeding adjustment, waste reduction, and water-quality risk.",
    readTime: "6 min read",
    tags: ["feed tray", "appetite", "anco", "feed response", "water quality"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-feed-tray-observation-vannamei-pond.png",
      alt: "Shrimp farmer checking a feed tray in a vannamei shrimp pond to monitor appetite and feed consumption",
      width: 1448,
      height: 1086,
    },
    updatedAt: "2026-09-12",
    relatedFeature: { label: "Feed Management Software", href: "/shrimp-feed-management-software" },
    takeaways: [
      "Feed trays help farms observe appetite instead of guessing.",
      "Tray results should be connected to water quality, weather, molting, and disease signals.",
      "Consistent tray records can reduce waste and improve feed decisions.",
    ],
    keyTakeaways: [
      "For shrimp feed tray observations, compare several trays because one tray may not reflect appetite across your pond.",
      "Record feed tray leftovers regularly so you can see whether the pattern repeats.",
      "Check dissolved oxygen, pH, and temperature alongside tray results because water conditions can make your shrimp eat less.",
    ],
    faqs: [
      {
        question: "How much should I feed shrimp each day?",
        answer: "Use the farm feeding plan as a starting point, then adjust gradually using estimated biomass, shrimp size, feed-tray observations, recent sampling, water quality, weather, and mortality. Do not increase feed from appetite alone without checking whether growth and pond conditions support it.",
      },
      {
        question: "What does leftover feed in a shrimp feed tray mean?",
        answer: "Leftover feed can indicate overfeeding or reduced appetite from low oxygen, water-quality stress, molting, disease risk, or weather. Confirm the pattern across trays and recent pond records before making a major feeding change.",
      },
    ],
    sections: [
      {
        heading: "What feed trays are trying to tell you",
        body: [
          "Feed trays are simple tools for checking whether shrimp are consuming feed as expected. They are not perfect biomass calculators, but they give technicians a direct appetite signal that can guide feeding adjustments.",
          "FAO aquaculture methods describe feeding trays as tools used to supply feed and monitor feed consumption and growth. In shrimp farms, that observation is valuable because uneaten feed can quickly become a water-quality and cost problem.",
          "If feed keeps showing up on the trays, see the [guide to why vannamei shrimp stop eating](/resources/udang-vaname-tidak-mau-makan) for what to check first.",
        ],
      },
      {
        heading: "How to interpret tray results",
        body: [
          "A clean tray may suggest strong appetite, but the farm should still compare it with growth and water quality. A tray with leftover feed may indicate overfeeding, low appetite, stress, poor DO, disease risk, molting, or weather-related behavior.",
          "The best practice is to track tray observations consistently by pond and time, then review them alongside feed amount, DO, pH, temperature, and mortality.",
        ],
      },
      {
        heading: "Avoid overreacting to one tray",
        body: [
          "One tray result should not drive the whole feeding strategy. Look for patterns across multiple trays, recent water-quality movement, and recent sampling. This protects the farm from cutting feed too aggressively or continuing waste for too long.",
          "To establish your pond's target baseline ration before reading check trays, consult our practical Vannamei Feeding Rate Chart & Calculator, which calculates biomass-based quotas by average body weight.",
        ],
      },
    ],
    checklist: [
      "Record tray checks at consistent times.",
      "Average multiple tray observations before judging appetite.",
      "Compare leftover feed with DO, pH, temperature, and mortality.",
      "Use tray patterns to adjust feeding gradually.",
    ],
    sources: [sources.faoFeedManagement, sources.faoFeedRecords, sources.noaaNutrients],
  },
  {
    slug: "water-quality-trends",
    section: "Water, Health, and Risk",
    label: "Water Quality",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "Shrimp Pond Water Quality Trends: Reading DO, pH, Salinity, Ammonia, and Nitrite Together",
    description: "Which shrimp pond water parameters should you test? Learn how to review dissolved oxygen, pH, temperature, salinity, ammonia, and nitrite together before they become a pond-risk pattern.",
    readTime: "7 min read",
    tags: ["shrimp water quality", "shrimp pond water parameters", "dissolved oxygen", "DO", "pH", "ammonia", "nitrite", "salinity"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-pond-water-quality-trends-monitoring.jpg",
      alt: "Shrimp pond water quality trends infographic comparing dissolved oxygen, pH, temperature, salinity, ammonia, and nitrite readings over time",
      width: 1672,
      height: 941,
    },
    updatedAt: "2026-09-12",
    relatedFeature: { label: "Water Quality Software", href: "/shrimp-water-quality-monitoring-software" },
    takeaways: [
      "Water quality should be interpreted as a trend, not isolated readings.",
      "Ammonia, nitrite, DO, pH, temperature, and salinity interact with shrimp stress.",
      "Feed waste and organic load can worsen water-quality risk.",
    ],
    keyTakeaways: [
      "To read shrimp pond water quality trends, compare today’s measurements with the last several readings so you can spot changes in your pond.",
      "Record the time of each water check because morning and afternoon readings can differ.",
      "Read ammonia alongside pH and temperature because higher pH and temperature increase the share of ammonia that is toxic to your shrimp.",
      "If dissolved oxygen (DO) drops, confirm the reading and check that the aerators are working.",
    ],
    faqs: [
      {
        question: "What water parameters should I test in a shrimp pond?",
        answer: "At minimum, consistently track the farm's operational parameters for dissolved oxygen, pH, temperature, salinity, ammonia, and nitrite, with the time of each reading. The right monitoring plan also depends on the farm system, season, stocking density, and local technical guidance.",
      },
      {
        question: "What should I check when dissolved oxygen drops in a shrimp pond?",
        answer: "Confirm the reading and timing, check aeration and shrimp behaviour, review recent feeding and organic load, compare pH and temperature movement, and inspect ammonia and nitrite where available. Escalate through the farm's oxygen-response procedure rather than assuming one measurement explains the cause.",
      },
      {
        question: "Why should ammonia, pH, and temperature be reviewed together?",
        answer: "These conditions interact: pH and temperature affect the proportion of ammonia present in the more toxic un-ionised form. A trend-based review is more useful than treating any one measurement as a complete diagnosis.",
      },
    ],
    sections: [
      {
        heading: "Why trends matter more than single readings",
        body: [
          "If colour and clarity shift from day to day, see [What colour should shrimp pond water be?](/resources/shrimp-pond-water-colour-algae)",
          "A single water-quality reading can be useful, but trend movement is usually more valuable for farm decisions. Dissolved oxygen, pH, temperature, salinity, ammonia, and nitrite can shift across the day and across the crop.",
          "Open research on shrimp wastewater and water quality highlights nitrogen compounds and organic load as important concerns in shrimp systems. For farmers, the practical lesson is to track movement before it becomes a crisis.",
          "For steps to take when your readings change after heavy rain, see [Can vannamei shrimp live in low-salinity brackish water and through the rainy season?](/resources/udang-vaname-air-payau-salinitas-rendah)",
        ],
      },
      {
        heading: "Connect water quality to feed and behavior",
        body: [
          "Uneaten feed and waste add organic load. That can affect oxygen demand, nutrient levels, and pond stability. NOAA guidance on aquaculture nutrient impacts also points to uneaten feed and waste as key nutrient sources in farm environments.",
          "When appetite drops, farmers should check water before assuming shrimp simply need less feed. Poor water can reduce appetite, and overfeeding into poor appetite can make the water worse.",
        ],
      },
      {
        heading: "What to review daily",
        body: [
          "If ammonia keeps climbing, use the [shrimp pond ammonia guide](/resources/cara-menurunkan-amonia-tambak-udang) to decide when to act.",
          "At minimum, track the farm's key operational parameters consistently and record time of measurement. Compare today with the previous several readings, not just the target range. Sudden movement deserves attention even if the number has not crossed an alarm threshold.",
          "For practical grow-out reference ranges and the pond context that changes risk, use the [Vannamei Water Quality Parameters guide](/resources/vannamei-water-quality-parameters).",
        ],
      },
    ],
    checklist: [
      "Record reading time with every water-quality entry.",
      "Review the last several readings before deciding action.",
      "Compare water movement with feed response and mortality.",
      "Flag sudden changes even before readings become extreme.",
    ],
    sources: [sources.wastewaterReview, sources.noaaNutrients, sources.probioticsReview],
  },
  {
    slug: "shrimp-disease-alerts",
    section: "Water, Health, and Risk",
    label: "Disease Risk",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "Shrimp Disease Alerts: Turning Farm Observations Into Faster Response",
    description: "What are the early signs of shrimp disease? Use mortality, appetite, water quality, behaviour, and biosecurity observations to create a faster, evidence-based farm response.",
    readTime: "7 min read",
    tags: ["shrimp disease signs", "shrimp disease prevention", "disease alerts", "Vibrio", "AHPND", "EHP", "WSSV", "mortality", "biosecurity"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-disease-alerts-vibrio-ahpnd-biosecurity.jpg",
      alt: "Shrimp disease alerts infographic showing appetite, mortality, water quality, behavior, Vibrio, AHPND, biosecurity, and farm response signals",
      width: 1536,
      height: 1024,
    },
    relatedFeature: { label: "Education Hub", href: "/resources" },
    takeaways: [
      "Disease response improves when farms track early warning signals consistently.",
      "Alerts should combine mortality, appetite, behavior, water quality, and regional risk.",
      "Biosecurity and better management practices reduce preventable losses.",
    ],
    keyTakeaways: [
      "For early shrimp disease alerts, track feed-tray appetite, swimming behaviour, mortality, and water quality by pond.",
      "Set alert thresholds and response steps before the crop starts.",
      "When warning signs appear, isolate equipment from the suspect pond to reduce the risk of carrying disease to other ponds.",
      "Ask an aquatic animal health specialist for diagnostic help because pond signs alone cannot confirm which disease is present.",
    ],
    faqs: [
      {
        question: "What are the early signs of disease in shrimp?",
        answer: "Watch for appetite changes, unusual swimming, colour change, soft shell, rising mortality, water-quality instability, and unusual feed-tray observations. These signals do not confirm a disease by themselves, but they warrant a rapid pond review and appropriate diagnostic support.",
      },
      {
        question: "How can shrimp farmers prevent disease outbreaks?",
        answer: "Prevention combines biosecurity, quality post-larvae, controlled water and equipment movement, consistent water-quality and appetite records, early mortality review, and diagnostic escalation. A farm should follow local regulations and veterinary guidance for any treatment decisions.",
      },
    ],
    sections: [
      {
        heading: "What disease alerts should include",
        body: [
          "A disease alert should not wait for a single dramatic event. Shrimp farms should watch appetite changes, unusual swimming, color change, soft shell, rising mortality, water-quality instability, and nearby outbreak information.",
          "WorldFish disease-risk material emphasizes better detection, management, and prevention. FAO vannamei material also describes disease signs and prevention measures for major shrimp disease risks.",
        ],
      },
      {
        heading: "Why alerts need farm context",
        body: [
          "A mortality number means more when it is connected to pond, DOC, water quality, recent feed response, sampling history, and treatments. Without context, teams may underreact to a serious pattern or overreact to a normal operational event.",
          "Digital alerts are most useful when they make the team review evidence quickly, not when they pretend to diagnose disease automatically.",
        ],
      },
      {
        heading: "Biosecurity is part of the alert system",
        body: [
          "Disease alerts should connect to action: isolate equipment, check water exchange, review movement between ponds, inspect feed response, and contact the right technical support. Good alert design turns observations into a repeatable response routine.",
        ],
      },
    ],
    checklist: [
      "Track appetite, mortality, behavior, and water quality by pond.",
      "Define alert thresholds and review rules before the cycle starts.",
      "Record actions taken after each alert.",
      "Keep biosecurity steps tied to the alert workflow.",
    ],
    sources: [sources.worldfishDisease, sources.faoVannamei, sources.seafdecBmp],
  },
  {
    slug: "shrimp-mortality-tracking",
    section: "Water, Health, and Risk",
    label: "Disease Risk",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "Shrimp Mortality Tracking: How Loss Records Protect Biomass, FCR, and Harvest Planning",
    description: "Why are shrimp dying in my pond? Learn how mortality records help farmers investigate sudden loss, protect biomass estimates, improve FCR accuracy, and trigger a timely disease-risk response.",
    readTime: "6 min read",
    tags: ["shrimp mortality", "shrimp dying", "sudden mortality", "survival", "disease risk", "biomass", "AHPND"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-mortality-tracking-survival-biomass.jpg",
      alt: "Shrimp mortality tracking infographic for recording pond losses, survival, biomass, FCR risk, disease response, and harvest planning",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Education Hub", href: "/resources" },
    takeaways: [
      "Mortality affects population, biomass, FCR, and harvest expectations.",
      "Daily mortality trends are more useful than occasional totals.",
      "Mortality records should trigger review of water, disease, and feed response.",
    ],
    keyTakeaways: [
      "For shrimp mortality tracking, log deaths daily by pond so you can see when losses start rising.",
      "Keep confirmed counts separate from estimated losses.",
      "Compare mortality trends with water quality and your shrimp’s appetite at the trays.",
      "Update estimated population and biomass once a mortality pattern is confirmed so your ration matches the shrimp still in the pond.",
    ],
    faqs: [
      {
        question: "Why are shrimp dying in my pond?",
        answer: "Mortality can be associated with water-quality stress, disease, feed response, handling, predators, and other operational conditions. Record the timing, pond area, shrimp condition, appetite, water readings, and recent changes, then follow the farm's biosecurity and diagnostic escalation process.",
      },
      {
        question: "How does shrimp mortality affect FCR and harvest planning?",
        answer: "Unrecorded losses overstate population and biomass, which can lead to overfeeding, misleading FCR, and unrealistic harvest expectations. Update population and biomass assumptions when a mortality pattern is confirmed.",
      },
    ],
    sections: [
      {
        heading: "Why mortality records are not optional",
        body: [
          "Mortality directly changes the estimated population in a pond. If losses are missed, biomass can be overstated, feed can be overissued, and FCR can look worse or better than reality.",
          "Mortality is also an early warning signal. A small daily increase may matter more than a single isolated count if it continues across several days.",
        ],
      },
      {
        heading: "How to record mortality usefully",
        body: [
          "Record date, pond, count or estimated weight, condition, location, and any linked observation such as low appetite, poor DO, unusual color, or recent treatment. If mortality is estimated, mark it as estimated.",
          "The value is not only the number. The value is the connection between mortality, water quality, feeding, and disease-risk observations.",
          "If deaths rise and feed remains on the trays, follow the [guide to poor appetite in vannamei shrimp](/resources/udang-vaname-tidak-mau-makan).",
        ],
      },
      {
        heading: "Use mortality to update decisions",
        body: [
          "After mortality is recorded, update population and biomass assumptions. Then review feeding and harvest plans. If the mortality pattern is abnormal, follow the farm's biosecurity and escalation process.",
        ],
      },
    ],
    checklist: [
      "Record mortality daily by pond.",
      "Separate confirmed counts from estimates.",
      "Update population and biomass assumptions.",
      "Review mortality trends with water quality and appetite.",
    ],
    sources: [sources.faoVannamei, sources.worldfishDisease, sources.faoRecords],
  },
  {
    slug: "white-feces-disease-shrimp",
    section: "Water, Health, and Risk",
    label: "Disease Risk",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "White Feces Disease in Shrimp (WFD): Causes, Response, and Prevention",
    description: "A deep dive into shrimp white feces disease, WFD, or white feces syndrome, including signs, pond parameters, EHP and Vibrio risk, treatment response, Bacillus probiotics, and prevention.",
    readTime: "9 min read",
    tags: ["white feces disease", "WFD", "WFS", "EHP", "Vibrio", "Bacillus", "probiotics"],
    publishedAt: "2026-06-12",
    image: {
      src: "/resources/images/white-feces-disease-wfd-shrimp-guide.png",
      alt: "White feces disease WFD shrimp farming guide showing symptoms, EHP and Vibrio risk factors, pond water parameters, immediate response, and prevention steps",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Disease Alerts", href: "/features/disease-alerts" },
    takeaways: [
      "White feces disease is better treated as a multifactorial gut-health and pond-stability problem, not a single-pathogen event.",
      "High organic load, feed waste, unstable pH or alkalinity, low dissolved oxygen, ammonia or nutrient buildup, EHP, Vibrio, and gut dysbiosis can work together.",
      "Long-term prevention depends on clean pond preparation, strong seed screening, stable water quality, careful feeding, biosecurity, and routine use of proven probiotics or feed additives.",
    ],
    keyTakeaways: [
      "If you suspect white feces disease in shrimp, check the pond surface and feed trays for white fecal strings.",
      "Reduce the ration when your shrimp eat less so uneaten feed does not build up on the pond bottom.",
      "Check dissolved oxygen, pH, ammonia, and nitrite for signs of water-quality stress in your pond.",
      "If you see signs of white feces disease, ask a lab to test for EHP and Vibrio where testing is available, since white feces alone cannot tell you the cause.",
    ],
    sections: [
      {
        heading: "What WFD actually is",
        body: [
          "White feces disease, often called white feces syndrome, is recognized on farms when white fecal strings float on the pond surface or appear in feed trays. Affected shrimp may show a pale or empty gut, yellow-white intestinal tract, weak appetite, slow growth, size variation, soft shell, chronic mortality, and poor FCR.",
          "The important point for farm teams is that WFD is a syndrome, not a simple diagnosis from one visual sign. Research reviews describe it as multifactorial. Different studies connect WFD or WFS with EHP, Vibrio species, gut microbiome imbalance, damaged hepatopancreas tissue, pond bacterial shifts, and deteriorating water quality.",
          "That means a farm response should not stop at naming the disease. The manager needs to ask: what changed in appetite, feed waste, water quality, organic load, pond bottom condition, Vibrio pressure, EHP risk, and recent biosecurity?",
        ],
      },
      {
        heading: "Why one cause is rarely enough",
        body: [
          "A PLOS ONE infection study reproduced WFS in whiteleg shrimp when shrimp were pre-infected with EHP and then challenged with a particular Vibrio parahaemolyticus isolate. The authors concluded that the result showed a synergistic relationship between EHP and the Vibrio isolate.",
          "That finding is useful for farms because it explains why some ponds with EHP do not always show WFD, and why some Vibrio counts alone do not predict the whole problem. The disease expression can depend on the condition of the shrimp gut, hepatopancreas, pond environment, and microbial community at the same time.",
          "More recent probiotic research also supports the co-infection and microbiome view. A 2024 npj Biofilms and Microbiomes paper validated a three-Vibrio pathogen cocktail in WFS etiology and tested a designed probiotic mix including Bacillus subtilis as part of the prevention strategy.",
        ],
      },
      {
        heading: "Parameters and pond conditions that raise WFD risk",
        body: [
          "Farmers should watch WFD risk through the pond trend, not only a single water test. Research on bacterial communities during WFD outbreaks found disease events coincided with sudden water-parameter changes, pond bacterial shifts, and appetite decline two to three days before visible disease.",
          "The most important parameters to review are dissolved oxygen, pH, alkalinity, temperature, salinity, ammonia, nitrite, phosphate, turbidity, suspended solids, organic matter, feed tray leftovers, and Vibrio pressure. In the same Scientific Reports study, healthy and diseased pond separation was influenced by presumptive pathogenic Vibrio, ammonium, phosphate, pH, temperature, and turbidity, while nitrite, nitrate, reactive silicate, and salinity also contributed to pond differences.",
          "Low oxygen and weak buffering make the situation worse. The paper also notes earlier reports where dissolved oxygen below 3.0 mg/L and alkalinity below 80 ppm were associated with peak mortality during WFD outbreaks. For practical management, farms should not wait until DO is critically low; appetite drops, cloudy water, rising organic load, or unstable pH should trigger review earlier.",
        ],
      },
      {
        heading: "Immediate response when white feces appear",
        body: [
          "First, confirm the pattern. Check multiple pond areas and feed trays, sample shrimp for gut condition, compare appetite against the previous three to five days, and record mortality. If diagnostic support is available, test for EHP and relevant Vibrio instead of relying on visual signs only.",
          "Second, reduce the pond stress load. Adjust feeding based on tray response, remove excess organic material where the farm system allows it, strengthen aeration, stabilize alkalinity and pH carefully, and review ammonia and nitrite. Avoid aggressive chemical action that shocks shrimp or collapses the pond microbial balance.",
          "Third, isolate the risk operationally. Keep equipment, nets, siphon tools, boots, and personnel movement controlled between affected and unaffected ponds. WFD material and fecal strings can carry microbial risk, so pond-to-pond transfer through tools or water handling should be treated seriously.",
        ],
      },
      {
        heading: "Treatment support: what is realistic",
        body: [
          "There is no responsible one-step cure for WFD that should be promised across all farms. A realistic treatment response supports the shrimp gut, lowers pathogen pressure, improves water stability, and removes the management conditions that allowed the outbreak to expand.",
          "A practical support program may include feed reduction during weak appetite, gut-support feed additives, vitamin or immunostimulant support where already approved by the farm veterinarian or technical advisor, water-quality correction, pond-bottom management, and probiotic use. The exact product, dose, and timing should follow local regulation, label instructions, and professional diagnosis.",
          "Antibiotics should not be used casually. WFD is not always a simple bacterial infection, and antibiotic misuse can damage farm credibility, residue compliance, pond microbiota, and future disease control. If antibiotics are considered, that decision should come from diagnostic evidence and local veterinary guidance.",
        ],
      },
      {
        heading: "Bacillus and probiotic prevention",
        body: [
          "Bacillus-based probiotics are useful because they can support pond microbial stability and organic matter processing, and some strains can directly antagonize pathogens. The important word is strain. A product should be selected for evidence, viability, storage quality, and farm fit, not just because the label says probiotic.",
          "A 2024 designed-probiotic WFS study used a mix that included Bacillus subtilis along with Ruegeria, Nioella, and Streptomyces strains. The authors reported protection through gut microbiome stability, pathogen antagonism, and shrimp immune pathway activation. This does not mean every Bacillus product will prevent WFD, but it supports the long-term strategy of building a more resilient gut and pond microbiome.",
          "Separate pond-water probiotic work in Pacific white shrimp ponds found that probiotic water additives reduced ammonia and total Vibrio counts while improving dissolved oxygen under minimum-water-exchange conditions. That aligns with the farm logic: probiotics work best as part of a prevention program before the pond becomes overloaded, not as a last-minute rescue after appetite has already crashed.",
        ],
      },
      {
        heading: "Long-term prevention plan",
        body: [
          "Prevention starts before stocking. Use clean pond preparation, remove sludge, dry and disinfect where appropriate, screen post-larvae for major pathogens including EHP when available, and avoid stocking seed with weak gut condition or unknown health status.",
          "During culture, keep feeding disciplined. Use feed trays, avoid pushing feed when appetite drops, record feed by pond, and compare feed response with DO, pH, ammonia, nitrite, and weather. Overfeeding is one of the fastest ways to create the organic load that favors microbial instability.",
          "Build a routine WFD risk review. At least weekly, review appetite, white feces observations, gut color, soft shell, mortality, growth, FCR movement, DO, pH, alkalinity, ammonia, nitrite, salinity, turbidity, and recent probiotic or additive use. The goal is early correction while shrimp are still eating, not a late response after growth has stalled.",
        ],
      },
      {
        heading: "How Shrimply records help",
        body: [
          "WFD is exactly the kind of problem that becomes clearer when pond records are connected. Feed logs show whether appetite dropped before white feces appeared. Water-quality trends show whether pH, DO, ammonia, nitrite, or turbidity shifted. Sampling shows whether MBW and ADG slowed. Mortality logs show whether the issue is chronic or acute.",
          "For Orson AI and disease alerts, the strongest input is not one note that says WFD. The useful input is the last several water-quality records, sampling results, feed tray observations, mortality entries, feed changes, and treatments. That gives the farm a better chance of separating a gut-health problem from a water-quality problem, a feed-management problem, or a biosecurity failure.",
        ],
      },
    ],
    checklist: [
      "Check white fecal strings, pale gut, appetite drop, soft shell, mortality, MBW slowdown, and FCR movement together.",
      "Review DO, pH, alkalinity, ammonia, nitrite, phosphate, turbidity, salinity, temperature, organic load, and feed tray leftovers.",
      "Test for EHP and relevant Vibrio where diagnostic support is available.",
      "Reduce feed during weak appetite and correct water quality gradually.",
      "Strengthen aeration, pond-bottom management, and equipment biosecurity.",
      "Use Bacillus or multi-strain probiotics as a planned prevention tool, not only as a crisis response.",
      "Record every action so the next pond review can compare response against appetite, water quality, growth, and mortality.",
    ],
    sources: [
      sources.wfsMultifactorialReview,
      sources.wfsExperimentalReproduction,
      sources.wfdBacterialCommunities,
      sources.wfsDesignedProbiotics,
      sources.probioticAmmoniaShrimpPonds,
      sources.probioticsReview,
    ],
  },
  {
    slug: "ehp-shrimp-disease",
    section: "Water, Health, and Risk",
    label: "Disease Risk",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "EHP in Shrimp Farming: Why Growth Slows and How Farms Prevent Recurrence",
    description: "A practical guide to EHP management in vannamei shrimp, including Enterocytozoon hepatopenaei signs, PCR confirmation, pond risk parameters, treatment reality, Bacillus support, and long-term prevention.",
    readTime: "9 min read",
    tags: ["EHP", "Enterocytozoon hepatopenaei", "PCR", "hepatopancreas", "growth retardation", "Bacillus", "biosecurity"],
    publishedAt: "2026-06-13",
    updatedAt: "2026-07-09",
    image: {
      src: "/resources/images/ehp-shrimp-disease-guide.png",
      alt: "EHP shrimp farming guide showing growth lag, PCR confirmation, pond spore control, risk factors, immediate response, and long-term biosecurity prevention",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Disease Alerts", href: "/features/disease-alerts" },
    takeaways: [
      "EHP is a microsporidian parasite of the hepatopancreas that usually causes chronic growth loss, uneven size, poor FCR, and weaker harvest value rather than sudden mass mortality.",
      "Visual signs are not enough. Suspected EHP should be confirmed with PCR, histology, or qualified lab testing while the farm reviews MBW, ADG, FCR, feed response, and pond history.",
      "There is no reliable in-pond cure once EHP is established, so prevention depends on screened PL, pond-bottom hygiene, sludge control, clean water movement, dedicated tools, and strict biosecurity.",
    ],
    keyTakeaways: [
      "EHP in shrimp can cause slow growth and uneven sizes because the parasite interferes with nutrient absorption.",
      "Compare weight gains across several samples to see whether the growth problem persists.",
      "Ask a lab to confirm suspected EHP with a PCR test because uneven shrimp sizes alone cannot confirm EHP.",
      "Choose post-larvae that have been screened for EHP by PCR before stocking.",
    ],
    sections: [
      {
        heading: "What EHP actually is",
        body: [
          "EHP stands for Enterocytozoon hepatopenaei. It is a spore-forming microsporidian parasite that infects the shrimp hepatopancreas, the organ responsible for digestion, nutrient absorption, and much of the animal's production performance.",
          "The practical farm impact is often slow and expensive. EHP may not cause obvious mass mortality, but infected ponds can show retarded growth, uneven shrimp sizes, poor feed conversion, weak harvest value, and a cycle that becomes harder to predict.",
          "EHP should also be separated from a simple water-quality problem. Poor water does not create EHP from nothing, but stress, organic load, and weak pond-bottom condition can make an infected pond perform worse and can hide the real cause if growth records are not reviewed carefully.",
        ],
      },
      {
        heading: "What farmers usually see",
        body: [
          "The most common warning sign is a pond that stops gaining weight as expected. MBW may move slowly, ADG may flatten, feed response may weaken, and size variation can become more obvious at sampling or harvest.",
          "Some ponds show pale or empty gut, soft shell, poor appetite, or white fecal strings, but these signs are not consistent enough to diagnose EHP by sight. The WOAH disease card notes that external signs are often absent except for growth retardation over time, while white feces can appear in some cases and not others.",
          "That is why the farm should treat EHP suspicion as a trend problem. A single observation is weak. A pattern across MBW, ADG, FCR, appetite, pond history, and lab results is much stronger.",
        ],
      },
      {
        heading: "How EHP spreads",
        body: [
          "EHP spreads through spores and horizontal transmission. Research and disease guidance describe spread through cohabitation, cannibalism, infected shrimp populations, contaminated pond environments, and potentially risky live or fresh feeds used in broodstock systems.",
          "For grow-out farms, the highest practical risks are infected PL, ponds with previous EHP history, sludge and sediment that are not handled properly, shared nets or siphon tools, uncontrolled water movement, and weak separation between affected and unaffected ponds.",
          "Because spores can persist in the farm environment, prevention has to include both animal movement and pond-bottom management. It is not enough to only change feed additives if infected material, sludge, tools, or water are still moving risk between ponds.",
        ],
      },
      {
        heading: "Parameters and records that expose EHP risk",
        body: [
          "EHP is best detected in farm records by comparing growth expectation against reality. Review MBW, ADG, size variation, FCR, feed tray response, survival, stocking source, PL batch, pond history, and previous disease notes.",
          "Water-quality parameters still matter, but mainly because they explain stress and pond stability. Dissolved oxygen, pH, alkalinity, salinity, temperature, ammonia, nitrite, turbidity, and organic load should be reviewed alongside growth records, not used as a replacement for diagnosis.",
          "A pond with stable water but poor growth may still have EHP. A pond with EHP plus unstable water, heavy sludge, or weak appetite can lose performance faster. The decision should come from the whole pond picture.",
        ],
      },
      {
        heading: "Diagnosis and immediate response",
        body: [
          "Confirm EHP with diagnostic testing where available. Molecular methods such as PCR, nested PCR, qPCR, LAMP, and related assays are used for confirmation, while histology or in situ hybridization may show infection in hepatopancreatic tissue.",
          "While waiting for results, control spread. Stop unnecessary movement of shrimp, water, sludge, nets, boots, trays, and tools from suspect ponds to clean ponds. Keep sampling tools pond-specific where possible and record who entered which pond.",
          "Operationally, the farm should review the harvest plan, feeding plan, pond-bottom condition, and recent sampling trend. The goal is to contain the risk, protect unaffected ponds, and avoid wasting feed on a biomass projection that is no longer realistic.",
        ],
      },
      {
        heading: "Treatment reality",
        body: [
          "EHP should not be sold to farmers as a disease with a simple pond-level cure. Current guidance and reviews focus on prevention, diagnosis, disinfection, biosecurity, and pathogen-free broodstock or PL because no reliable in-pond treatment consistently clears infected shrimp.",
          "Antibiotics are not an EHP solution. EHP is a microsporidian parasite, not a normal bacterial disease, and casual antibiotic use can create residue, compliance, microbiome, and resistance problems without solving the underlying infection.",
          "Supportive feed additives can still have a role. Bacillus and other probiotics may support gut condition, water quality, organic matter processing, immune status, and microbial balance. They should be used as part of prevention and resilience planning, not described as a cure that removes EHP from infected hepatopancreas tissue.",
        ],
      },
      {
        heading: "Long-term prevention plan",
        body: [
          "Prevention starts before stocking. Use EHP-screened broodstock and post-larvae where possible, keep hatchery and PL batch records, and avoid stocking seed with unknown health status into ponds with a previous EHP problem.",
          "After an infected or suspected cycle, treat the pond as a spore-risk environment. Remove sludge, dry pond bottoms where the system allows it, disinfect according to qualified technical guidance, manage reservoirs and canals carefully, and do not rush re-stocking just because the water looks clear.",
          "During the cycle, maintain biosecurity discipline. Use dedicated pond tools, control people and equipment movement, prevent cross-contamination from sludge or harvest handling, monitor growth weekly, and use probiotics or Bacillus programs as a stability tool before the pond becomes overloaded.",
        ],
      },
      {
        heading: "How Shrimply records help",
        body: [
          "EHP becomes easier to manage when the farm can connect stocking source, pond history, sampling records, MBW, ADG, FCR, feed response, mortality, water quality, disease notes, lab results, and treatment actions in one place.",
          "For Orson AI and disease alerts, the useful input is not only one note that says EHP. The useful input is the last three to five sampling and water-quality records, feed response, mortality trend, pond history, PL source, and any PCR result. That context helps separate normal growth variation from a serious recurring disease pattern.",
        ],
      },
    ],
    checklist: [
      "Screen PL batches for EHP by PCR where diagnostic access is available.",
      "Record hatchery, PL batch, stocking date, pond history, and previous EHP or WFD notes.",
      "Track MBW, ADG, size variation, FCR, feed tray response, and appetite every cycle.",
      "Confirm suspected EHP with PCR, histology, or qualified lab testing instead of visual signs only.",
      "Stop movement of tools, shrimp, sludge, water, boots, and harvest equipment from suspect ponds to clean ponds.",
      "Remove sludge, dry pond bottoms, disinfect, and fallow high-risk ponds according to technical guidance after affected cycles.",
      "Use Bacillus or other probiotics as supportive gut and pond-stability tools, not as a cure for EHP.",
    ],
    sources: [
      sources.woahEhpDiseaseCard,
      sources.nacaEhpControl,
      sources.ehpDiagnosisReview,
      sources.ehpQpcrDetection,
      sources.ehpMicrobiomeProgression,
      sources.ehpFarmManagementInterview,
      sources.probioticsReview,
    ],
  },
  {
    slug: "white-spot-syndrome-virus-shrimp",
    section: "Water, Health, and Risk",
    label: "Disease Risk",
    author: defaultResourceAuthor,
    reviewer: defaultTechnicalReviewer,
    title: "WSSV in Shrimp: White Spot Syndrome Virus Response and Prevention",
    description: "A practical guide to WSSV in shrimp and white spot syndrome virus in vannamei, including early signs, rapid mortality risk, pond parameters, PCR confirmation, emergency response, and biosecurity prevention.",
    readTime: "9 min read",
    tags: ["WSSV", "white spot syndrome virus", "white spot disease", "PCR", "mortality", "biosecurity", "shrimp disease"],
    publishedAt: "2026-06-13",
    updatedAt: "2026-07-09",
    image: {
      src: "/resources/images/white-spot-syndrome-virus-wssv-shrimp-guide.png",
      alt: "White spot syndrome virus WSSV shrimp farming guide showing early detection, PCR confirmation, pond-to-pond containment, risk parameters, and prevention steps",
      width: 1671,
      height: 941,
    },
    relatedFeature: { label: "Disease Alerts", href: "/features/disease-alerts" },
    takeaways: [
      "WSSV is one of the fastest-moving viral diseases in shrimp farming and can cause severe pond losses if response is delayed.",
      "White spots may appear, but farms should not wait for perfect visual signs. Sudden appetite drop, abnormal swimming, rising mortality, and PCR confirmation matter more.",
      "There is no reliable in-pond cure for WSSV, so the correct response is rapid containment, movement control, lab testing, emergency harvest review, and strict prevention for future cycles.",
    ],
    keyTakeaways: [
      "If feed suddenly goes uneaten and deaths rise, report suspected white spot syndrome virus (WSSV) in shrimp to the farm lead right away.",
      "Isolate the suspect pond immediately to keep its water, shrimp, and equipment from moving to healthy ponds.",
      "Ask a lab to confirm suspected WSSV with a PCR test because white spots alone cannot identify the cause.",
      "Choose post-larvae that have been screened for WSSV by PCR before stocking.",
    ],
    sections: [
      {
        heading: "What WSSV actually is",
        body: [
          "White Spot Syndrome Virus, or WSSV, is a highly contagious viral pathogen of shrimp and other crustaceans. It affects penaeid shrimp including vannamei and is treated globally as one of the most serious disease threats in shrimp aquaculture.",
          "WSSV is different from slow-growth problems such as EHP. A farm may see weak appetite, abnormal behavior, and rising mortality over a short period, which makes speed of response more important than waiting for a perfect visual diagnosis.",
          "Because WSSV can move through animals, water, equipment, and crustacean carriers, every suspected case should be treated as both a pond-health problem and a biosecurity problem.",
        ],
      },
      {
        heading: "What farmers usually see",
        body: [
          "Early field signs can include sudden appetite drop, lethargy, shrimp gathering near pond edges, surface swimming, reddish discoloration, loose shell, and rapid mortality. White spots under the carapace may appear, but they are not always obvious in vannamei.",
          "That means farms should not wait for white spots before escalating. Appetite collapse and abnormal mortality are often more useful operational signals, especially when they appear together with recent weather stress, water instability, or nearby outbreak risk.",
          "WSSV can resemble other acute disease events, so visual signs should trigger containment and testing rather than a final diagnosis by eye.",
        ],
      },
      {
        heading: "Parameters and conditions that raise risk",
        body: [
          "The most important pond conditions to review are temperature stress, salinity shifts, unstable pH, low dissolved oxygen, high organic load, heavy sludge, recent rain or weather shock, and sudden changes in water exchange.",
          "These parameters do not create the virus from nothing, but they can stress shrimp, weaken pond stability, increase exposure pressure, and make a viral outbreak easier to miss until mortality accelerates.",
          "Farm teams should also review incoming water source, wild crustaceans, crabs, birds, shared equipment, harvest gear, staff movement, and nearby outbreak history. In WSSV prevention, pond biology and farm movement control are part of the same system.",
        ],
      },
      {
        heading: "Diagnosis and confirmation",
        body: [
          "WSSV should be confirmed with PCR or another approved diagnostic method where available. WOAH diagnostic guidance covers molecular and histological approaches because visual signs alone are not specific enough for confident diagnosis.",
          "A practical farm response should collect the right samples quickly, record the pond and time of observation, and connect the lab result back to mortality, appetite, water quality, weather, and recent pond movement records.",
          "If the farm has access to rapid screening, suspected ponds should be tested before movement decisions are relaxed. A negative or unclear result should still be interpreted with the full pond history and advice from qualified aquatic animal health support.",
        ],
      },
      {
        heading: "Immediate response when WSSV is suspected",
        body: [
          "Notify the farm lead immediately, isolate the suspect pond operationally, and stop unnecessary movement of water, shrimp, sludge, nets, trays, boots, harvest tools, vehicles, and staff from the suspect pond to clean ponds.",
          "Review mortality speed, shrimp size, buyer options, local rules, and food safety requirements before considering emergency harvest. Emergency harvest is a business and biosecurity decision, not a casual pond-management step.",
          "Record every action: when appetite dropped, when mortality began, which tools entered the pond, whether water was moved, what tests were sent, and what containment steps were applied. In WSSV, the response timeline matters.",
        ],
      },
      {
        heading: "Treatment reality",
        body: [
          "There is no dependable in-pond cure for WSSV. Antibiotics do not treat viruses, and casual antibiotic use can create residue, compliance, microbiome, and resistance problems without addressing the infection.",
          "Probiotics, vitamins, minerals, and immunostimulants may support general shrimp condition or pond stability, but they should not be presented as a cure for WSSV. Once a pond is strongly suspected, containment and protection of other ponds matter more than rescue claims.",
          "The most responsible plan is fast detection, strict movement control, lab confirmation, careful harvest decision-making, and prevention before the next cycle.",
        ],
      },
      {
        heading: "Long-term prevention plan",
        body: [
          "Prevention starts before stocking. Use PCR-screened PL, verify hatchery biosecurity, avoid risky seed sources, and keep batch records so any later outbreak can be traced back to stocking source and pond history.",
          "Control the water and carrier pathway. Treat or disinfect inlet water where practical, control crabs and wild crustaceans, reduce bird access, screen reservoirs where needed, and avoid moving untreated water from high-risk areas into culture ponds.",
          "Keep pond-level biosecurity simple and strict: dedicated tools by pond or zone, controlled staff movement, disinfected harvest gear, clean boots and vehicles, careful sludge handling, and clear rules for what happens when mortality rises.",
        ],
      },
      {
        heading: "How Shrimply records help",
        body: [
          "WSSV response depends on time. Shrimply helps connect mortality, appetite, feed response, water quality, sampling, pond notes, weather-related observations, lab results, treatments, and biosecurity actions in one operating record.",
          "For Orson AI and disease alerts, the useful input is the last several water-quality records, feed tray or appetite notes, mortality entries, sampling records, recent pond-to-pond movement, and any PCR result. That context helps the farm act faster and protects unaffected ponds from avoidable exposure.",
        ],
      },
    ],
    checklist: [
      "Watch sudden appetite drop, abnormal swimming, reddish body, weak shrimp, loose shell, and rising mortality.",
      "Do not wait for visible white spots before escalating a suspected WSSV event.",
      "Confirm suspected cases with PCR or approved lab testing where available.",
      "Stop movement of tools, water, shrimp, sludge, harvest equipment, boots, vehicles, and people from suspect ponds to clean ponds.",
      "Review emergency harvest only with farm leadership, buyer requirements, and local compliance in mind.",
      "Use PCR-screened PL, verified hatchery sources, treated inlet water, and stronger reservoir control.",
      "Control crabs, wild crustaceans, birds, shared equipment, and staff movement as part of routine WSSV prevention.",
      "Keep pond-specific records of mortality, appetite, water quality, lab results, and response actions.",
    ],
    sources: [
      sources.woahWssvManual,
      sources.wssvWaterTransmission,
      sources.wssvBiologyDiagnosis,
      sources.wssvMolecularDetection,
      sources.wssvCfspFactSheet,
      sources.wssvTransmissionDynamics,
      sources.worldfishDisease,
    ],
  },
  vannameiHarvest,
  {
    slug: "shrimp-harvest-tracking",
    section: "Harvest and Finance",
    label: "Harvest and Finance",
    author: defaultResourceAuthor,
    reviewer: defaultOperationsReviewer,
    title: "Shrimp Harvest Tracking: What to Record Before, During, and After Harvest",
    description: "When should shrimp farmers harvest or partially harvest? Learn which pond, size, biomass, buyer, price, and cycle records support a well-documented harvest decision.",
    readTime: "6 min read",
    tags: ["when to harvest shrimp", "shrimp harvest", "partial harvest", "buyer", "shrimp price", "revenue", "cycle performance"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-harvest-tracking-partial-final-harvest.jpg",
      alt: "Shrimp harvest tracking infographic showing partial harvest, final harvest, buyer records, sale weight, price, revenue, and cycle performance",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Education Hub", href: "/resources" },
    takeaways: [
      "Harvest tracking should separate partial harvests from final harvests.",
      "Harvest records affect remaining biomass, revenue, and cycle analysis.",
      "Poor harvest records make FCR and profitability harder to trust.",
    ],
    keyTakeaways: [
      "For shrimp harvest tracking, record partial and final harvests separately so you can trace each harvest.",
      "Record the measured weight, shrimp size, and buyer for each harvest.",
      "After a partial harvest, recalculate remaining biomass so you can adjust the feed ration.",
      "Compare total harvest yield with feed, sampling, and mortality records to assess the crop’s performance.",
    ],
    faqs: [
      {
        question: "When should I harvest shrimp?",
        answer: "Harvest timing should be based on the farm's target size, current growth and survival, estimated biomass, feed demand, pond risk, buyer specifications, price, and operational readiness. It is a farm decision, not a fixed DOC rule.",
      },
      {
        question: "What should I record for a partial shrimp harvest?",
        answer: "Record the pond, date, harvest type, weight, size, buyer, price, rejects or mortality where relevant, and harvest conditions. Then update remaining biomass and the feeding plan so the cycle records remain accurate.",
      },
    ],
    sections: [
      {
        heading: "What harvest tracking should capture",
        body: [
        "Before recording a harvest, use your samples to set a date. See [When should I harvest vannamei shrimp and at what size?](/resources/kapan-panen-udang-vaname)",
          "A harvest record should include pond, date, harvest type, gross weight, saleable weight where relevant, size, buyer, price, mortality or rejects, and notes on harvest conditions. Partial harvests should also update remaining population and biomass assumptions.",
          "Harvest is the moment where biological records become business records. If harvest data is incomplete, the farm loses the ability to explain cycle performance.",
        ],
      },
      {
        heading: "Why partial harvests need extra care",
        body: [
          "Partial harvests can be useful, but they complicate records. The farm must know how much biomass left the pond and how that changes feeding, population, and final yield expectations.",
          "Industry guidance on partial harvesting notes operational disruption and water-quality concerns as practical issues. That makes planning and documentation important.",
        ],
      },
      {
        heading: "Connect harvest to the full cycle",
        body: [
          "After harvest, compare total yield, size, survival, FCR, cost, revenue, and major events during the cycle. This turns the harvest into learning for the next stocking plan.",
        ],
      },
    ],
    checklist: [
      "Record partial and final harvests separately.",
      "Capture weight, size, buyer, price, and harvest notes.",
      "Update remaining biomass after partial harvest.",
      "Review final yield against feed, sampling, and mortality records.",
    ],
    sources: [sources.partialHarvest, sources.faoVannamei, sources.profitabilityReview],
  },
  {
    slug: "shrimp-farm-cogs",
    section: "Harvest and Finance",
    label: "Harvest and Finance",
    author: defaultResourceAuthor,
    reviewer: defaultOperationsReviewer,
    title: "Shrimp Farm COGS: Understanding the True Cost of a Crop Cycle",
    description: "Is your shrimp crop profitable? Learn how to calculate shrimp farm cost of goods sold using feed, seed, labor, energy, treatments, harvest costs, and kilograms sold.",
    readTime: "7 min read",
    tags: ["shrimp farming profitability", "shrimp farm cost", "COGS", "farm finance", "feed cost", "cost per kg", "profitability", "cycle cost"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-farm-cogs-cycle-cost-profitability.jpg",
      alt: "Shrimp farm COGS infographic showing feed, seed, labor, energy, treatments, harvest cost, cost per kilogram, and cycle profitability",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Education Hub", href: "/resources" },
    takeaways: [
      "COGS connects production cost to harvested output.",
      "Feed, seed, labor, energy, and treatments should be tied to pond cycles.",
      "Profitability analysis improves when biological and finance records agree.",
    ],
    keyTakeaways: [
      "To calculate shrimp farm COGS per kilogram, divide total production costs for the crop by the kilograms of shrimp sold.",
      "Record feed, seed, labour, energy, and harvest costs by pond and crop so you can trace where the costs came from.",
      "Record costs as they occur so you do not have to rely on memory after harvest.",
      "Compare changes in COGS with feed conversion ratio (FCR) and survival to help investigate rising costs.",
    ],
    faqs: [
      {
        question: "How do I calculate shrimp farm profitability?",
        answer: "Start with complete cycle revenue, then compare it with feed, seed, labour, energy, treatments, harvest, logistics where relevant, and allocated overhead where the farm tracks it. Review the result alongside survival, FCR, growth, harvest size, and sale price.",
      },
      {
        question: "What costs should be included in shrimp farm COGS?",
        answer: "A practical cycle view includes seed, feed, labour, energy, pond preparation, minerals or treatments, health management, harvest labour, packing or logistics where relevant, and consistently allocated overhead. Record costs as they occur rather than reconstructing them after harvest.",
      },
    ],
    sections: [
      {
        heading: "Why COGS matters in shrimp farming",
        body: [
          "Cost of goods sold helps farms understand what it cost to produce the harvested shrimp. Without COGS, a harvest can look successful by weight but weak by margin.",
          "Research on shrimp profitability identifies feed, seed, medicine, energy, and labor as important variable costs. Feed management is especially important because it affects both production economics and water quality.",
        ],
      },
      {
        heading: "What costs belong in a cycle view",
        body: [
          "A practical COGS view should include seed, feed, labor, energy, pond preparation, minerals or treatments, health management, harvest labor, packing or logistics where relevant, and allocated overhead if the farm tracks it.",
          "The key is consistency. If a cost belongs to a pond cycle, record it close to the time it happens rather than reconstructing it after harvest.",
        ],
      },
      {
        heading: "Connect cost to farm performance",
        body: [
          "COGS should be reviewed with survival, FCR, growth, harvest size, and revenue. That combination shows whether the farm made money because production was strong, because price was favorable, or because costs were controlled.",
        ],
      },
    ],
    checklist: [
      "Track feed, seed, labor, energy, treatments, and harvest costs by cycle.",
      "Connect cost records to pond and harvest records.",
      "Review COGS per kilogram after each cycle.",
      "Compare cost movement with FCR and survival.",
    ],
    sources: [sources.profitabilityReview, sources.faoVannamei, sources.faoFeedManagement],
  },
  {
    slug: "shrimp-farm-cash-flow",
    section: "Harvest and Finance",
    label: "Harvest and Finance",
    author: defaultResourceAuthor,
    reviewer: defaultOperationsReviewer,
    title: "Shrimp Farm Cash Flow: Planning Feed, Seed, Labor, and Harvest Revenue",
    description: "Learn how shrimp farms can use cash-flow planning to manage seed purchases, feed demand, labor, treatments, harvest timing, and revenue gaps.",
    readTime: "6 min read",
    tags: ["cash flow", "farm finance", "feed demand", "seed", "harvest revenue"],
    publishedAt: "2026-06-08",
    image: {
      src: "/resources/images/shrimp-farm-cash-flow-feed-seed-harvest-revenue.jpg",
      alt: "Shrimp farm cash flow infographic showing seed purchases, feed demand, labor, treatments, harvest timing, buyer payments, and revenue gaps",
      width: 1672,
      height: 941,
    },
    relatedFeature: { label: "Education Hub", href: "/resources" },
    takeaways: [
      "Cash flow is about timing, not only total profit.",
      "Feed demand often rises before harvest revenue arrives.",
      "Cycle planning should include expected expenses and revenue timing.",
    ],
    keyTakeaways: [
      "When planning shrimp farm cash flow, estimate seed, feed, labour, and energy costs before stocking so you know when cash will be needed.",
      "Update projected cash needs for feed when the biomass in your pond changes.",
      "Track when harvest payments are expected so you can compare them with bills coming due.",
      "Review cash flow weekly during high-feed periods.",
    ],
    sections: [
      {
        heading: "Why profitable farms can still feel cash pressure",
        body: [
          "Shrimp farms often spend heavily before harvest revenue arrives. Seed, feed, labor, energy, pond preparation, and treatments can create cash pressure even when the crop later sells well.",
          "Cash-flow planning helps managers see when money is needed, not just whether the cycle should be profitable at the end.",
        ],
      },
      {
        heading: "Plan around feed demand",
        body: [
          "Feed consumption usually increases as biomass grows. That means the farm should expect higher cash needs later in the cycle, especially if stocking density and growth are strong.",
          "Because feed is a major cost driver, feed inventory planning and cash-flow planning should be reviewed together.",
        ],
      },
      {
        heading: "Use harvest planning to reduce surprises",
        body: [
          "Partial harvest, final harvest timing, buyer payment terms, and expected size all affect cash flow. A good cash-flow view connects biological forecasts with finance expectations.",
        ],
      },
    ],
    checklist: [
      "Estimate seed, feed, labor, energy, and treatment costs before stocking.",
      "Update feed cash needs as biomass changes.",
      "Track expected harvest revenue and payment timing.",
      "Review cash flow weekly during high-feed periods.",
    ],
    sources: [sources.profitabilityReview, sources.faoFeedRecords, sources.partialHarvest],
  },
  { ...emsAhpnd, author: { ...defaultResourceAuthor, type: "Organization" } },
  { ...vannameiBrackishWater, author: { ...defaultResourceAuthor, type: "Organization" } },
];

export const glossarySections: GlossarySection[] = [
  "Farm Management",
  "Feed and Inventory",
  "Growth and Sampling",
  "Water, Health, and Risk",
  "Harvest and Finance",
].map(section => ({
  title: section,
  description: {
    "Farm Management": "Core concepts for running a shrimp farm with cleaner records and better weekly decisions.",
    "Feed and Inventory": "Terms for feed control, stock movement, feed conversion, and waste reduction.",
    "Growth and Sampling": "Biological measurements used to understand shrimp growth, survival, and harvest readiness.",
    "Water, Health, and Risk": "Operational terms for pond conditions, disease signals, and risk visibility.",
    "Harvest and Finance": "Business terms for harvest planning, cost control, reporting, and profit visibility.",
  }[section]!,
  terms: resourceArticles.filter(article => article.section === section),
}));

export const getResourceArticle = (slug: string) =>
  resourceArticles.find(article => article.slug === slug);
