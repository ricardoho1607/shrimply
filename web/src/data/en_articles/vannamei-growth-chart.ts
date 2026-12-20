import type { ResourceArticle } from "../resourceLibrary";
import { growthChartImage, growthChartSources } from "../vannameiGrowthChartReferences";

export const article: ResourceArticle = {
  slug: "vannamei-growth-chart",
  section: "Growth and Sampling",
  label: "Growth and Sampling",
  title: "Vannamei Shrimp Growth Chart for DOC 60 and 90",
  seoTitle: "Vannamei Shrimp Growth Chart for DOC 60 and 90",
  heading: "How much do vannamei shrimp weigh at DOC 60 and DOC 90?",
  description: "Vannamei shrimp weigh 10.5 to 12.5 g at DOC 60 and 18.5 to 22.0 g at DOC 90. Check the growth chart, sample every 7 to 10 days, and calculate ABW, ADG and SR.",
  readTime: "7 min read",
  quickAnswerLabel: "Quick Answer",
  authorBlockLabel: "Author and Expert Review",
  publishedAt: "2026-08-29",
  updatedAt: "2026-12-15",
  image: { ...growthChartImage, alt: "Vannamei shrimp growth chart from DOC 30 to 120 with sampling interval and the ADG warning sign" },
  imageBeforeQuickAnswer: true,
  keyTakeawaysAfterContent: true,
  relatedFeature: { label: "Growth & Sampling Software", href: "/shrimp-growth-sampling-software" },
  relatedArticleSlugs: ["kapan-panen-udang-vaname"],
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
  takeaways: [
    "Your vannamei shrimp typically weigh 10.5 to 12.5 grams at DOC 60 and 18.5 to 22.0 grams at DOC 90, with sampling every 7 to 10 days to compare your pond's ABW and ADG with the growth chart.",
  ],
  keyTakeaways: [
    "Use the vannamei growth chart to compare your shrimp weights: 10.5 to 12.5 grams at DOC 60 and 18.5 to 22.0 grams at DOC 90.",
    "Sample every 7 to 10 days from several points in your pond and calculate ABW and ADG.",
    "If ADG is below 0.18 g/day after DOC 45 or drops by more than 25 percent, check pre-dawn DO and feed trays.",
    "Keep bottom DO above 4.0 mg/L before sunrise. Cut the daily ration by 15 to 20 percent if feed remains on the trays.",
    "Track your pond's trend to estimate harvest size and see if growth is on target.",
  ],
  sections: [
    {
      heading: "How much do vannamei shrimp weigh at DOC 60 and DOC 90?",
      body: [
        "Your vannamei shrimp typically weigh 10.5 to 12.5 grams at DOC 60 and 18.5 to 22.0 grams at DOC 90.",
        "DOC counts the days since stocking. This chart assumes 60 to 120 postlarvae (PL) per m², water at 28 to 32 °C, salinity of 15 to 25 ppt, and feed with 35 to 38 percent protein. The broader [vannamei water quality guide](/resources/vannamei-water-quality-parameters) uses 10 to 25 ppt for salinity.",
      ],
      afterTable: "The curve starts slowly because small shrimp eat little per animal. After DOC 40 they can eat more and gain weight faster. As total shrimp weight approaches what your pond can support, oxygen demand rises and weight gain slows.",
      table: {
        columns: ["Day of culture", "Average weight, ABW (g)", "ADG (g/day)", "Size (shrimp/kg)", "Pond stage"],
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
    },
    {
      heading: "How do you sample shrimp correctly?",
      body: [
        "Sample your shrimp every 7 to 10 days at consistent times and on a regular schedule, collect them from several points, then weigh them, calculate ABW and return them gently.",
      ],
      items: [
        "Pick a schedule you can repeat. Get a clean fine-mesh cast net, a container with pond water and a scale. Record DOC, date and time.",
        "Sample the same several points each round. A cast near a feeding spot can catch more of the large shrimp that get there first and bias your ABW upward.",
        "Count and weigh the shrimp from all points. Subtract the weight of the container and water, then calculate ABW from the total shrimp weight and count.",
        "Keep the shrimp wet, weigh them quickly and return them gently right away.",
      ],
      ordered: true,
      afterTable: "[How do you sample vannamei shrimp correctly?](/resources/cara-sampling-udang-vaname) Use the sample weight to adjust the [daily feeding rate](/resources/vannamei-feeding-rate) in your pond.",
    },
    {
      heading: "How do you calculate shrimp ABW, ADG and SR?",
      body: [
        "ABW is total sample weight divided by the number of shrimp, ADG is the gain in ABW divided by days between samples, and SR is the number alive divided by the number stocked, multiplied by 100 percent.",
        "ABW (g/shrimp) = total sample weight (g) ÷ number of shrimp in the sample.",
        "ADG (g/day) = (latest ABW − previous ABW) ÷ days between samples.",
        "SR (%) = (estimated shrimp alive ÷ postlarvae stocked) × 100. A single net count cannot tell you the pond's SR.",
        "ADG example. ABW rises from 5.4 grams at DOC 48 to 7.2 grams at DOC 55. Divide the 1.8-gram gain by 7 days to get about 0.26 g/day. At the same pace, ABW would be about 9.0 grams at DOC 62.",
        "Size (shrimp/kg) = 1,000 ÷ ABW in grams. With an ABW of 11.5 grams, you get about 87 shrimp per kg, or size 87.",
        "SR calculation example. If you stock 100,000 postlarvae and estimate that 75,000 shrimp are alive, SR is 75 percent.",
      ],
    },
    {
      heading: "Why have your shrimp stopped growing when the feed tray is empty?",
      body: [
        "An empty tray only tells you that the feed in it is gone. Higher-than-estimated survival, uneven feed distribution, low pre-dawn DO or EHP can still hold back growth.",
      ],
      items: [
        "If the tray clears in 45 minutes and sizes vary widely, check feed distribution and ration. If more shrimp survived than you estimated, each gets less feed. Larger shrimp can also get to it first.",
        "Feed left after 2 to 2.5 hours, or empty, clear or patchy guts during feeding, can signal reduced appetite. Compare [feed tray checks](/resources/feed-tray-observations) across the pond.",
        "ADG below 0.18 g/day after DOC 45 or a drop of more than 25 percent from the prior week is a warning. Check pre-dawn DO and trays. Nighttime DO below 3.8 mg/L can stall growth as shrimp use their energy to survive.",
        "Alkalinity below 100 mg/L as CaCO₃ makes it harder for shells to harden after molting. If many shells stay soft, check for [molting problems](/resources/udang-vaname-moulting).",
        "ADG stuck below 0.12 g/day despite empty trays needs a closer look, especially with uneven sizes or white feces. [EHP](/resources/ehp-shrimp-disease) can impair nutrient absorption. These signs alone cannot tell you the cause.",
      ],
      ordered: false,
      afterTable: "Ricardo's farm data. A 2,000 m² pond with 16 HP of aeration yielded 2 tonnes. That is 2,000 kg ÷ 16 HP = 125 kg per HP. Use 1 HP per 125 to 250 kg of peak biomass as a working range and check bottom DO in your pond. Algae respire at night, and bacteria keep breaking down leftover feed and sludge. These processes can consume most of the pond's oxygen, so shrimp weight alone cannot tell you how much aeration you need.",
    },
    {
      heading: "What should you do if shrimp weight is below the growth curve?",
      body: [
        "Check pre-dawn DO, feed trays, alkalinity and FCR first. Ask for a PCR test if ADG stalls for more than 14 consecutive days, and hold off on adding feed.",
      ],
      items: [
        "Measure DO (dissolved oxygen) near the bottom between 04:00 and 06:00. Keep bottom DO above 4.0 mg/L before sunrise.",
        "Check your trays. If feed remains, cut the daily ration by 15 to 20 percent and recheck. Feed accounts for 50 to 60 percent of operating costs. Excess feed rots, raises oxygen demand and can cause ammonia and nitrite spikes.",
        "Measure alkalinity and keep it at 120 to 160 mg/L as CaCO₃ to buffer pH and support molting.",
        "Check your [feed conversion ratio (FCR)](/resources/fcr-shrimp-farming). If it takes more feed for the same weight gain, compare feed records, tray leftovers and sampling results.",
        "If growth stalls for more than 14 consecutive days, contact an aquatic health lab for PCR. Follow the [checks for slow shrimp growth](/resources/slow-shrimp-growth-adg-troubleshooting) while you wait.",
      ],
      ordered: true,
    },
    {
      heading: "How long do vannamei shrimp take to reach harvest size?",
      body: [
        "Vannamei shrimp typically reach size 50 (20 grams) in 85 to 100 days and size 30 to 35 (28 to 32 grams) in 115 to 130 days.",
        "Above a stocking density of 120 to 150 shrimp per m², individual growth can fall by 15 to 25 percent as more shrimp compete for feed and oxygen. Use the [stocking density guide](/resources/vannamei-stocking-density) to assess your pond's load.",
        "When ABW nears your buyer's target, check shell hardness and [record partial harvests](/resources/shrimp-harvest-tracking) to keep your biomass estimate for feed and aeration up to date.",
        "[When should you partially harvest vannamei shrimp and how much should you take?](/resources/panen-parsial-udang-vaname)",
        "Record ABW, ADG, feed, tray checks, DO and mortality by pond every 7 to 10 days. Compare your pond's growth curve with the target for that DOC. Orson helps you read the trend and estimate harvest size.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record sampling, ABW, ADG, feed and DO for each pond in Shrimply, and Orson helps you read your shrimp growth trends. Start free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Vannamei shrimp farming app" },
    pricing: { href: "/pricing", label: "View pricing" },
  },
  faqs: [
    {
      question: "What is the expected average weight at DOC 30, 60 and 90?",
      answer: "The ABW reference is 3.2 to 4.5 g at DOC 30, 10.5 to 12.5 g at DOC 60 and 18.5 to 22.0 g at DOC 90.",
    },
    {
      question: "What is a good ADG for vannamei shrimp?",
      answer: "Use 0.10 to 0.15 g/day at DOC 1 to 30, 0.25 to 0.35 g/day at DOC 45 to 80 and a taper to 0.20 to 0.26 g/day after DOC 90 as broad references. Use the chart row for a specific DOC when comparing samples.",
    },
    {
      question: "How long do vannamei shrimp take to reach harvest size?",
      answer: "Size 50 (20 grams) usually takes 85 to 100 days, and size 30 to 35 (28 to 32 grams) takes 115 to 130 days.",
    },
    {
      question: "Why have your shrimp stopped growing when the feed tray is empty?",
      answer: "An empty tray only tells you that the feed in it is gone. Check for higher-than-estimated survival, uneven feed distribution, low pre-dawn DO or EHP.",
    },
    {
      question: "How do you convert ABW to shrimp per kg?",
      answer: "Divide 1,000 by ABW in grams. An ABW of 11.5 grams gives about 87 shrimp per kg, or size 87.",
    },
    {
      question: "Does high stocking density slow shrimp growth?",
      answer: "Yes. Above 120 to 150 shrimp per m², individual growth can fall by 15 to 25 percent as competition for feed and oxygen increases.",
    },
    {
      question: "How often should you sample your shrimp?",
      answer: "Sample every 7 to 10 days at consistent times and on a regular schedule so you can compare your pond's ABW and ADG.",
    },
    {
      question: "How do you reduce stress when sampling shrimp?",
      answer: "Use a clean fine-mesh net, keep shrimp wet, weigh them quickly and return them gently to the pond right away.",
    },
  ],
  checklist: [
    "Keep a regular sampling schedule and revisit the same spots.",
    "Compare your ABW and ADG records between samplings.",
    "Check pre-dawn bottom DO and feed tray leftovers.",
  ],
  sources: growthChartSources,
};
