import type { ResourceArticle } from "../resourceLibrary";
import { dryingDays, firstStockingDate, lastPlannedStockingDate, pondPreparation, preparationDays, waterDays } from "../pondPreparation";

export const article: ResourceArticle = {
  ...pondPreparation,
  section: "Preparation, Harvest & Costs",
  label: "Preparation, Harvest & Costs",
  title: "How do you prepare a vannamei shrimp pond before stocking?",
  seoTitle: "Vannamei Shrimp Pond Preparation Before Stocking",
  description: `Vannamei shrimp pond preparation: dry for ${dryingDays} days, apply dolomite, disinfect, and have water ready to stock ${waterDays} days after filling. See the full checklist.`,
  quickAnswer: `Vannamei shrimp ponds must be dried for ${dryingDays} days before stocking, then limed and disinfected, and the water is ready for stocking ${waterDays} days after filling.`,
  readTime: "4 min read",
  authorHref: "/about",
  relatedFeature: { label: "Water Quality Monitoring", href: "/features/water-quality-monitoring" },
  takeaways: [
    "Clear black sludge before drying, then spread dolomite evenly over the dry bottom.",
    "Test the water on stocking day and gradually acclimate the postlarvae.",
  ],
  keyTakeaways: [
    `For vannamei shrimp pond preparation, allow ${preparationDays} days for drying and waiting for the water to be ready, excluding liming, disinfection, and filling.`,
    `Dry your pond bottom for ${dryingDays} days until the soil cracks after removing excess black sludge.`,
    "Spread dolomite evenly over the dry bottom to help stabilize pH.",
    `Allow ${waterDays} days after filling as a guide, then stock once plankton has grown and salinity, pH, and dissolved oxygen checks pass.`,
  ],
  sections: [
    {
      heading: "How long should you dry the pond before stocking?",
      body: [
        `Dry the pond bottom for ${dryingDays} days until the soil cracks so toxic gases dissipate and pathogens in the sludge die.`,
        "Drain your pond and remove excess black sludge, especially in channels and around the outlet. Let wet spots dry in the sun. Turn the top layer if needed so damp soil gets more air and dries faster.",
      ],
    },
    {
      heading: "How do you lime a shrimp pond?",
      body: [
        "Spread dolomitic lime evenly over the dry pond bottom to stabilize soil and water pH.",
        "Dolomite helps neutralize acidic soil and increases the capacity to buffer pH changes. It also supplies calcium (Ca) and magnesium (Mg). Lime the pond after drying and before filling.",
      ],
    },
    {
      heading: "How do you disinfect a shrimp pond?",
      body: [
        "Disinfect after drying and liming to kill pathogens and pests before filling the pond.",
        "Disinfect the bottom and banks. Screen the incoming water through the reservoir and check the screens and crab barriers. Crabs and wild fish can carry disease or eat postlarvae.",
      ],
    },
    {
      heading: "When is pond water ready for stocking postlarvae?",
      body: [
        `The water is ready for stocking ${waterDays} days after filling, once fertilization has grown plankton and salinity, pH, and DO have been checked and found safe.`,
        "After filling the pond, fertilize to grow plankton. Light green or brown water can be a sign of plankton growth. Measure dissolved oxygen (DO) because color alone does not tell you the water is ready.",
        "Check the [water quality parameters](/resources/vannamei-water-quality-parameters) on stocking day. Compare pond salinity, pH, and temperature with the hatchery water and gradually acclimate the postlarvae to avoid stress from a sudden change. Delay stocking if the readings are unsafe. Once the pond is ready, use the [stocking density calculator](/resources/vannamei-stocking-density) to work out how many postlarvae to stock.",
      ],
      table: {
        caption: "Shrimp pond preparation steps",
        compact: true,
        columns: ["Step", "What to aim for"],
        rows: [
          ["Dry the pond bottom", `${dryingDays} days until the soil cracks.`],
          ["Liming", "Spread dolomite evenly over the dry bottom."],
          ["Disinfection", "After liming, before filling the pond."],
          ["Fertilization", "To grow plankton."],
          ["Water ready for stocking", `${waterDays} days after filling.`],
          ["Check before stocking", "Salinity, pH, DO."],
        ],
      },
    },
  ],
  checklist: [],
  example: {
    title: "Example from Shrimply",
    paragraphs: [
      `Drying for ${dryingDays} days plus ${waterDays} days after filling gives ${preparationDays} days of preparation, excluding time for liming, disinfection, and filling. If you start drying on the 1st, plan for the ${firstStockingDate}th to the ${lastPlannedStockingDate}th before adding that extra time. Delay stocking if the water is still unsuitable.`,
      "Record the dates for drying, liming, disinfection, filling, and fertilization in your Shrimply pond notes. Plan stocking from the actual filling date. On stocking day, log salinity, pH, and DO and compare the pond water with the water the postlarvae came from.",
    ],
  },
  faqs: [
    {
      question: "Do you prepare new and used ponds the same way?",
      answer: `Earthen ponds follow the same basic sequence: plan for ${dryingDays} days of drying, lime, and disinfect. If a used pond has thick black sludge, remove it before drying.`,
    },
    {
      question: "Can you stock postlarvae as soon as the pond is filled?",
      answer: `Allow ${waterDays} days as a planning window and stock once plankton has grown and water checks pass. Delay stocking if the water is still unsuitable.`,
    },
    {
      question: "What should you test before stocking postlarvae?",
      answer: "Measure pond salinity, pH, and DO before stocking. Compare salinity, pH, and temperature with the hatchery water and acclimate the postlarvae gradually.",
    },
  ],
};
