import type { ResourceArticle } from "../resourceLibrary";
import { partialHarvestResource } from "../partialHarvestResource";

export const article: ResourceArticle = {
  ...partialHarvestResource,
  section: "Harvest and Finance",
  label: "Harvest and Finance",
  authorBlockLabel: "Author",
  title: "When should you partially harvest vannamei shrimp and how much should you take?",
  seoTitle: "Partial Vannamei Shrimp Harvest: When and How Much?",
  description: "Start a partial vannamei shrimp harvest at 10-13 g per shrimp. Take 20-30% of pond biomass each time, with 1-3 harvests per cycle spaced 7-14 days apart.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["You can start at 10-13 g per shrimp (size 100 at 10 g), taking 20-30% of pond biomass each time for a total of 1-3 partial harvests per cycle, 7-14 days apart."],
  readTime: "4 min read",
  tags: ["partial harvest", "vannamei shrimp", "biomass", "shrimp size"],
  image: { ...partialHarvestResource.image, alt: "Partial vannamei shrimp harvest (panen parsial udang vaname) at 10-13 g, taking 20-30% of biomass 1-3 times per cycle, 7-14 days apart" },
  relatedFeature: { label: "Shrimp Harvest Tracking Software", href: "/features/shrimp-harvest-tracking" },
  keyTakeaways: [
    "You can start a partial vannamei shrimp harvest at 10-13 g per shrimp. Size 100 means 10 g each.",
    "Take 20-30% of current biomass each time. Plan for 1-3 partial harvests per cycle, 7-14 days apart.",
    "Use a cast net and keep the water level steady. Wait if many shrimp are moulting.",
    "Recalculate the remaining biomass, cut daily feed by about 20-35% and check the feed trays.",
  ],
  sections: [
    {
      heading: "What is a partial vannamei shrimp harvest?",
      body: [
        "You take some shrimp out of the pond and let the rest grow larger.",
        "Even with the same initial [stocking density](/resources/vannamei-stocking-density), biomass, the total weight of live shrimp, rises as they grow. If oxygen is getting harder to maintain, removing some biomass helps keep the pond within its carrying capacity. The remaining shrimp have more room and less competition for oxygen and feed.",
      ],
    },
    {
      heading: "When can you make the first partial harvest?",
      body: [
        "You can start when samples average 10-13 g per shrimp and your buyer accepts that size.",
        "The [harvest tracking guide](/resources/shrimp-harvest-tracking) suggests DOC 60-80, or 60-80 days after stocking, at size 100-80. Size counts shrimp per kg. Size 100 means 10 g each and size 80 means 12.5 g. Both fall within JALA’s starting range. Check your [growth chart](/resources/vannamei-growth-chart) and pond conditions before setting a date.",
        "In the 2016 Undip study, researchers partially harvested pond 2B on day 65. On day 80 they harvested the remaining shrimp in 2B and all the shrimp in 2A. Those dates applied to the two study ponds.",
      ],
    },
    {
      heading: "How much should you take at each partial harvest?",
      body: [
        "Take 20-30% of the current estimated pond biomass. JALA suggests 1-3 partial harvests per cycle, 7-14 days apart. Update the estimate before each harvest as the remaining shrimp grow.",
        "For 1,000 kg of biomass, the target is 1,000 × 20-30% = 200-300 kg. Taking 200 kg leaves 1,000 - 200 = 800 kg. Taking 300 kg leaves 700 kg. That gives you 700-800 kg to grow on.",
        "For 2,000 kg, the target is 2,000 × 20-30% = 400-600 kg. The two ends of the range are 2,000 - 600 = 1,400 kg and 2,000 - 400 = 1,600 kg. You have 1,400-1,600 kg left.",
      ],
      table: {
        compact: true,
        caption: "Key figures for a partial vannamei shrimp harvest",
        columns: ["What to check", "Guideline or study result"],
        rows: [
          ["First partial harvest", "10-13 g per shrimp (size 100 at 10 g)"],
          ["Amount per harvest", "20-30% of biomass"],
          ["Frequency", "1-3 times per cycle"],
          ["Time between harvests", "7-14 days"],
          ["Final ammonia in the 2016 Undip study", "0.050 mg/L with a partial harvest versus 0.120 mg/L with a final harvest only"],
        ],
      },
    },
    {
      heading: "How do you protect the shrimp left in the pond?",
      body: [
        "Use a cast net and keep the water level steady to avoid stressing the remaining shrimp.",
      ],
      items: [
        "Estimate biomass and set a target in kg before harvesting. Take the largest shrimp first if your gear allows it. Weigh each catch so you leave enough shrimp to grow on.",
        "Keep the pond full. [Postpone harvest during mass moulting](/resources/kapan-panen-udang-vaname) because soft shells damage easily. If your shrimp are sick, pause routine partial harvesting and ask an aquatic animal health specialist for advice.",
        "Record the catch by pond. Subtract the actual weight harvested from the pre-harvest biomass before setting the [next feed ration](/resources/vannamei-feeding-rate). Start by cutting daily feed by 20-35%, then adjust for remaining biomass and feed left on the trays.",
      ],
    },
    {
      heading: "Is a partial harvest more profitable?",
      body: [
        "In the 2016 Undip study, the pond with a partial harvest earned Rp9,063,000 more profit per pond per cycle than the pond harvested only at the end. Your results can differ.",
        "The 2016 Undip analysis put net present value (NPV) at Rp426.6 million with a partial harvest versus Rp88.4 million with a final harvest only. Internal rates of return (IRR) were 69.02% and 27.09%, respectively. Final ammonia was 0.050 mg/L and 0.120 mg/L in the same order.",
        "Fewer shrimp need less feed. With less uneaten feed breaking down, the ammonia load can fall. Check [water quality](/resources/vannamei-water-quality-parameters) and include every harvest when you [calculate feed conversion ratio (FCR)](/resources/fcr-shrimp-farming) to assess feed use across the cycle.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record each partial harvest, estimated remaining biomass, feed and growth by pond in Shrimply. Log the date, kg and size harvested, then add feed tray observations and new sample weights. Ask Orson to compare daily weight gain before and after harvest to see if the remaining shrimp grew faster. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "Do I need to drain the pond for a partial harvest?", answer: "No. Keep the water level steady to avoid stressing the remaining shrimp." },
    { question: "What gear do I need for a partial harvest?", answer: "Use a cast net to catch some shrimp without lowering the water level." },
    { question: "Why can the remaining shrimp grow faster?", answer: "They have more room and less competition for oxygen and feed." },
    { question: "How much should I take at each partial harvest?", answer: "Take 20-30% of the latest estimated pond biomass." },
    { question: "When can I start partial harvesting?", answer: "You can start at 10-13 g per shrimp. Size 100 means 10 g each." },
    { question: "How many partial harvests can I plan per cycle?", answer: "Plan for 1-3 per cycle, 7-14 days apart." },
  ],
};
