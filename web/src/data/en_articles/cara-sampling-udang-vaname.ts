import type { ResourceArticle } from "../resourceLibrary";
import { vannameiSamplingResource } from "../vannameiSamplingResource";

export const article: ResourceArticle = {
  ...vannameiSamplingResource,
  section: "Growth and Sampling",
  label: "Growth and Sampling",
  authorBlockLabel: "Author",
  title: "How do you sample vannamei shrimp correctly?",
  seoTitle: "How to Sample Vannamei Shrimp for ABW, ADG and Biomass",
  description: "Sample 100-200 vannamei shrimp with a cast net at 3-4 spots in your pond every 7-10 days. Calculate ABW, size, ADG and biomass to set your daily feed ration.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["Every 7-10 days, you collect a total of 100-200 vannamei shrimp with a cast net at 3-4 spots in your pond and divide the total sample weight by the shrimp count to get ABW."],
  readTime: "4 min read",
  tags: ["vannamei shrimp sampling", "ABW", "ADG", "biomass"],
  image: { ...vannameiSamplingResource.image, alt: "Vannamei shrimp sampling guide (cara sampling udang vaname) showing 100-200 shrimp from 3-4 spots every 7-10 days, ABW and size" },
  relatedFeature: { label: "Growth & Sampling Software", href: "/shrimp-growth-sampling-software" },
  keyTakeaways: [
    "To sample vannamei shrimp, use a cast net to collect a total of 100-200 shrimp from the same 3-4 spots every 7-10 days.",
    "Divide total sample weight in grams by the shrimp count to get ABW. Size = 1,000 ÷ ABW.",
    "During rapid growth at DOC 45-80, use 0.25-0.35 g/day as an ADG guide.",
    "Multiply the estimated number of live shrimp by ABW to get biomass. Check the trays before increasing feed.",
  ],
  sections: [
    {
      heading: "What is vannamei shrimp sampling and why do you need it?",
      body: [
        "Sampling means weighing a small share of your shrimp every 7-10 days to track growth without draining the pond.",
        "One sample gives you average body weight (ABW). Compare it with the last sample to find average daily gain (ADG). If you have an estimate of how many shrimp are still alive, you can also calculate biomass, the total weight of live shrimp in the pond.",
      ],
    },
    {
      heading: "How do you sample vannamei shrimp correctly?",
      body: [
        "Use a cast net at 3-4 spots spread across your pond to collect a total of 100-200 shrimp.",
      ],
      ordered: true,
      items: [
        "Choose a consistent day and time. Note the date, time, days since stocking (DOC) and sampling spots. Return to the same spots each round.",
        "Prepare a clean fine-mesh cast net, a tub of pond water and a scale. Put the empty weighing container on the scale and press tare to set it to zero.",
        "Take shrimp from each spot without picking by size. Keep them in pond water until you weigh them.",
        "Drain briefly, weigh each batch quickly and count the shrimp. Keep them wet and gently return each batch to the pond right away.",
        "Add up the net weights and the counts from all batches. Use both totals to calculate pond ABW.",
      ],
      noteLabel: "Avoid",
      note: "taking shrimp only near paddlewheels or feed stations, letting them dry out on the bank or using the net count alone to estimate survival rate (SR). [How do you calculate survival rate (SR) in vannamei shrimp?](/resources/survival-rate-sr-udang-vaname)",
    },
    {
      heading: "How do you calculate ABW, ADG and biomass from a sample?",
      body: [
        "Divide total weight by the shrimp count for ABW, divide the change in ABW by the days between samples for ADG, and multiply the estimated live count by ABW for biomass.",
        "ABW and size example. If 120 shrimp weigh 600 g, ABW = 600 ÷ 120 = 5 g per shrimp. Size = 1,000 ÷ 5 = 200 shrimp/kg.",
        "ADG example. ABW rises from 8.0 g to 10.1 g in 7 days. The gain is 10.1 - 8.0 = 2.1 g. ADG = 2.1 ÷ 7 = 0.30 g/day. This falls within the rapid growth range of 0.25-0.35 g/day at DOC 45-80.",
        "Biomass example. With an estimated 75,000 live shrimp and an ABW of 10 g, biomass = 75,000 × 10 = 750,000 g = 750 kg.",
      ],
      table: {
        compact: true,
        caption: "Vannamei shrimp sampling formulas",
        columns: ["Measure", "Guide or formula"],
        rows: [
          ["Frequency", "Every 7-10 days"],
          ["Sampling locations", "3-4 spots"],
          ["Total sample", "100-200 shrimp"],
          ["ABW (g/shrimp)", "Total sample weight (g) ÷ shrimp count"],
          ["Size (shrimp/kg)", "1,000 ÷ ABW"],
          ["ADG (g/day)", "(Current ABW - previous ABW) ÷ days between samples"],
          ["ADG guide at DOC 45-80", "0.25-0.35 g/day"],
          ["Biomass (g)", "Estimated live count × ABW (g/shrimp)"],
        ],
      },
      afterTable: "Check the [growth chart by DOC](/resources/vannamei-growth-chart) for the range at your shrimp’s age. Water temperature and [stocking density](/resources/vannamei-stocking-density) also affect growth.",
    },
    {
      heading: "How many shrimp should you take in one round?",
      body: [
        "Take a total of 100-200 shrimp from 3-4 spots in the pond.",
        "Larger shrimp can reach feed first. A catch from just the feeding area or beside a paddlewheel may contain too many large shrimp. That can inflate ABW, so you overestimate biomass and give too much feed. Bacteria use up oxygen as they break down the leftovers.",
        "Sampling several spots brings smaller shrimp into the count that you might miss at the first spot.",
      ],
    },
    {
      heading: "Can you use sampling results to set daily feed?",
      body: [
        "Yes. Use ABW to calculate size and biomass, then use biomass to set the daily ration.",
        "Find the percentage for your ABW in the [feeding rate table](/resources/vannamei-feeding-rate). Multiply biomass in kg by that percentage for your starting daily ration. If ABW jumps while [feed is left on the trays](/resources/feed-tray-observations), recheck your sampling spots and scale before increasing feed.",
        "Compare total feed with biomass gain when you [calculate the feed conversion ratio (FCR)](/resources/fcr-shrimp-farming).",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record the sampling date, ABW and feed for each pond in Shrimply, then compare ADG and biomass between rounds. When you ask Orson, include the DOC, time, sampling spots, shrimp count and total weight from your field notes. Orson can help you read the growth trend and decide whether to adjust feed. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "How often should you sample vannamei shrimp?", answer: "Every 7-10 days. Use the same spots and time of day so you can compare results." },
    { question: "How many shrimp do you collect per sample?", answer: "Use a cast net to collect a total of 100-200 shrimp from 3-4 spots in your pond." },
    { question: "Can sampling guide the daily feed ration?", answer: "Yes. Use ABW and the estimated live count to calculate biomass, then check the trays before changing daily feed." },
    { question: "How do you calculate ABW and size?", answer: "ABW = total sample weight in grams ÷ shrimp count. Size = 1,000 ÷ ABW in grams per shrimp." },
    { question: "Is a cast net count enough to calculate SR?", answer: "No. Each throw covers a different area and some shrimp escape. SR = estimated live count ÷ number stocked × 100%." },
    { question: "What ADG can you use as a guide at DOC 45-80?", answer: "Use 0.25-0.35 g/day as a guide during rapid growth at DOC 45-80. Divide the change in ABW by the days between samples." },
  ],
};
