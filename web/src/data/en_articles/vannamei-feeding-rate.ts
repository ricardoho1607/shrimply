import type { ResourceArticle } from "../resourceLibrary";
import { feedingRateImage, feedingRateRows, feedingRateSources } from "../vannameiFeedingRateReferences";

export const article: Omit<ResourceArticle, "author" | "reviewer"> = {
  slug: "vannamei-feeding-rate",
  section: "Feed and Inventory",
  label: "Feed Management",
  title: "Vannamei Shrimp Feeding Rate: Daily Feed Chart",
  seoTitle: "Vannamei Shrimp Feeding Rate: Daily Feed Chart",
  heading: "How much feed do vannamei shrimp need per day?",
  description: "At 14 grams, vannamei shrimp eat 3.3% of biomass daily, so 1,000 kg of biomass needs 33 kg of feed per day. Use the weight chart, calculator, and feed trays.",
  readTime: "9 min read",
  quickAnswerLabel: "Quick Answer",
  authorBlockLabel: "Author and Expert Reviewer",
  publishedAt: "2026-08-31",
  updatedAt: "2026-12-19",
  image: {
    ...feedingRateImage,
    alt: "Vannamei feeding rate card showing 14 g, 3.3% of biomass, and 33 kg of daily feed for 1,000 kg of biomass",
  },
  imageBeforeQuickAnswer: true,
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
  takeaways: [
    "Vannamei shrimp weighing 14 grams eat 3.3% of biomass per day, so 1,000 kg of biomass needs 33 kg of feed per day.",
  ],
  keyTakeaways: [
    "The daily vannamei shrimp feeding rate at 14 g starts at 3.3% of biomass, or 33 kg of feed for 1,000 kg of biomass.",
    "At around 3.5 g, start using feed tray results to adjust feed once the trays give consistent readings.",
    "Split 1.2% of each meal across your trays and check after 1.5-2.0 hours in mid grow-out.",
    "Use the latest sampled weight and subtract shrimp already taken in partial harvests when estimating biomass.",
    "Check dissolved oxygen and weather before increasing feed.",
  ],
  keyTakeawaysAfterContent: true,
  relatedFeature: { label: "Feed Management Software", href: "/shrimp-feed-management-software" },
  sections: [
    {
      heading: "How much feed do vannamei shrimp need per day?",
      body: [
        "The feeding rate is a percentage of total shrimp biomass per day. It falls as shrimp grow, from 3.3% at 14 grams to 2.7% at 25 grams.",
        "A larger shrimp may eat more per animal, but it needs less feed per gram of body weight because its metabolism per gram slows. Use sampled weight alongside days of culture (DOC), since shrimp grow at different speeds across ponds. Compare your samples with the [vannamei growth chart](/resources/vannamei-growth-chart).",
        "The chart gives you a starting ration. Adjust it for the feed maker’s advice, pellet type, natural food, stocking density, water quality, and tray results.",
      ],
      table: {
        caption: "Vannamei shrimp feed chart by body weight",
        compact: true,
        columns: [
          "Average body weight",
          "Starting feed (% of biomass per day)",
        ],
        rows: feedingRateRows("en"),
      },
      note: "Below 1.65 g, follow the hatchery or feed maker’s schedule based on stocking count and DOC. Use the calculator when your shrimp weight falls between two rows.",
      noteLabel: "Starting point",
    },
    {
      heading: "What is blind feeding for vannamei shrimp?",
      body: [
        "Blind feeding means feeding on a schedule without checking trays until your shrimp reach about 3.5 grams.",
        "Early in the crop, your shrimp are small and few reach the trays. Leftovers in one spot tell you little about appetite across your pond. Follow the feed maker’s schedule based on stocking count and DOC.",
        "When sampling shows about 3.5 g and several trays give consistent readings, start using the trays to adjust feed. See how this fits into the crop in the [beginner’s vannamei farming guide](/resources/cara-budidaya-udang-vaname-pemula).",
      ],
    },
    {
      heading: "When should you increase or reduce shrimp feed?",
      body: [
        "Once your shrimp pass 3.5 grams, adjust feed from the trays. If several trays keep coming up empty and the water is stable, you can increase feed a little. If feed keeps showing up on the trays, reduce the next meal.",
        "Split 1.2% of each meal evenly across your trays. In mid grow-out, check after 1.5-2.0 hours. Keep tray locations and check times consistent. Avoid putting all trays in one aerator current or over sludge.",
        "If more than 10% remains on several trays, cut the next meal under your pond’s feeding procedure and check dissolved oxygen, temperature, pH, weather, and shrimp behaviour. If some trays are empty and others have leftovers, check feed spread, water flow, and timing. Bacteria breaking down leftovers use oxygen and release ammonia, which can lower DO and raise ammonia. For check times and adjustments, see [How do I read a vannamei shrimp feed tray?](/resources/feed-tray-observations)",
      ],
    },
    {
      heading: "How do you calculate shrimp pond biomass?",
      body: [
        "Biomass is the estimated number of live shrimp multiplied by their average body weight (ABW) from your latest sample.",
        "[How do you sample vannamei shrimp correctly?](/resources/cara-sampling-udang-vaname)",
        "Estimate live shrimp by multiplying the stocked count by the survival rate (SR) and dividing by 100, then subtract shrimp taken in partial harvests if they are still in the estimate. See [how to calculate shrimp survival rate after a partial harvest](/resources/vannamei-stocking-density#survival-rate). Multiply the remaining count by ABW in grams and divide by 1,000 to get biomass in kg.",
        "Daily feed (kg) = biomass (kg) × feeding rate ÷ 100. At 14 g, 1,000 kg × 3.3% = 33 kg of feed per day.",
        "At 12.0 g ABW the calculator interpolates 3.47% between two chart points. At 3,500 kg of biomass, 3,500 kg × 3.47% ≈ 121.5 kg per day, or about 30.4 kg per meal across 4 meals.",
        "Another example: 200,000 stocked shrimp at 80% SR with 20,000 taken in partial harvests leaves 140,000 shrimp. At 8.0 g ABW, biomass is 1,120 kg. At 4.10%, the starting ration is 45.9 kg per day.",
        "Enter your pond biomass, or estimate it using stocking count, survival, partial harvests, and your latest ABW.",
        "The calculator uses the same curve as Shrimply’s pond module and splits feed across the meals and trays you enter. Check the starting ration against water quality, tray results, and growth before changing feed.",
      ],
      calculator: true,
    },
    {
      heading: "What should you check in the water and weather before feeding?",
      body: [
        "Check dissolved oxygen (DO), temperature, pH, salinity, and changes in the weather before feeding.",
        "If your shrimp start eating less, check the water before you change the feed ration. [What DO, pH, temperature and salinity do vannamei need?](/resources/vannamei-water-quality-parameters)",
        "If DO is below 4 mg/L, below your pond’s safe target, or falling fast, increase aeration, delay or cut feed, and measure again before feeding. Check especially before dawn and after severe weather.",
        "Temperature changes and moulting affect appetite. After heavy rain or a plankton shift, compare pH, salinity, and tray readings with your normal results. Check pellet quality and storage if consumption drops suddenly.",
      ],
    },
    {
      heading: "What are the signs of overfeeding or underfeeding?",
      body: [
        "Repeated leftovers on several trays can point to overfeeding, while consistently empty trays and slow growth can point to underfeeding.",
        "Overfeeding can darken pond sludge, make it smell, lower pre-dawn DO, and worsen your feed conversion ratio (FCR). [How do I calculate vannamei shrimp FCR?](/resources/fcr-shrimp-farming) Use this guide to compare feed with biomass gain.",
        "If shrimp look for feed at the edges or sizes grow less even, also check pellet distribution, water flow, tray locations, and sampling method. If the feed or biomass figures jump, check for missing feed, mortality, partial harvest, and sampling records.",
      ],
    },
    {
      heading: "When should you get specialist help?",
      body: [
        "Hold off on raising feed and contact a shrimp health specialist if appetite stays low across meals, deaths continue, or water quality is hard to stabilise.",
        "Get help if shrimp swim abnormally, their appearance changes, or the pond does not improve after adjustments. Bring water, mortality, and tray records to help the specialist check the cause.",
      ],
    },
    {
      heading: "How does Shrimply estimate your pond biomass?",
      body: [
        "Shrimply automatically estimates biomass from stocking, mortality, partial harvests, and sampled ABW.",
        "Record feed, DO, and sampling in each pond. Orson can help you read feed and growth trends so you can check when the ration no longer fits. Missing or late records can throw off estimates, so verify them in the pond.",
        "Feeding logs deduct feed from inventory. Sampling records store weight and feeding context without deducting stock.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Record with Shrimply",
    body: "Record feed, dissolved oxygen, and shrimp growth for each pond in Shrimply, and Orson can help you read the trends. Try it free for up to 10 ponds.",
    app: {
      href: "/vannamei-shrimp-farming-app",
      label: "Shrimply shrimp farming app",
    },
    pricing: {
      href: "/pricing",
      label: "See plans",
    },
  },
  faqs: [
    {
      question: "What is the recommended feeding rate for Vannamei shrimp?",
      answer: "The curve drops from 6.5% at 1.65-3.0 g ABW to 2.1% above 33.0 g. It starts at 3.3% for 14 g and 2.7% for 25 g. Your final ration depends on biomass, feed, temperature, DO, and tray results.",
    },
    {
      question: "How do you calculate daily feed for shrimp?",
      answer: "Daily feed (kg) = biomass (kg) × feeding rate ÷ 100. At 14 g and 3.3%, 1,000 kg of biomass needs 33 kg per day, and 3,000 kg needs 99 kg per day before tray adjustments.",
    },
    {
      question: "How many times per day should Vannamei shrimp be fed?",
      answer: "Typically 3-5 meals per day. Adjust for shrimp size, how long pellets hold together in water, feeding method, staffing, and pond conditions.",
    },
    {
      question: "How much feed should be placed on shrimp feed trays (anco)?",
      answer: "Split 1.2% of each meal evenly across the trays as a starting point. Feed guides can use 0.8-2.0% depending on shrimp size, so check your pond procedure and keep the method consistent.",
    },
    {
      question: "How long should you wait before checking shrimp feed trays?",
      answer: "Check after 1.5-2.0 hours in mid grow-out. For smaller shrimp it can take about 2.5 hours. At 15 g and up, check after about 1.0-1.5 hours. Adjust for pellet stability and your pond procedure.",
    },
    {
      question: "How does water temperature and dissolved oxygen affect shrimp feeding rates?",
      answer: "Temperature affects metabolism, and low DO reduces appetite. If DO is below 4 mg/L, below your pond’s safe target, or falling fast, increase aeration, delay or cut feed, and measure again.",
    },
    {
      question: "Does Shrimply automatically calculate feed rates and biomass?",
      answer: "Yes. Shrimply estimates biomass from stocking, mortality, partial harvests, and ABW, then uses the same feeding curve as this calculator.",
    },
    {
      question: "Do shrimp need the same amount of feed every day?",
      answer: "The ration can change with ABW, tray results, weather, and moulting.",
    },
    {
      question: "What are the risks of overfeeding shrimp?",
      answer: "Leftover feed can raise ammonia and lower DO as it breaks down. Poor water quality adds stress and increases health risks. If you see white faeces, have a specialist check the cause.",
    },
    {
      question: "What are the risks of underfeeding shrimp?",
      answer: "Shrimp can grow more slowly and vary more in size at harvest.",
    },
  ],
  sources: feedingRateSources("en"),
};
