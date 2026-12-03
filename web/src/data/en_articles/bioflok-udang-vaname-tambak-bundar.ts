import type { ResourceArticle } from "../resourceLibrary";
import { bioflocRoundTankImage, bioflocRoundTankSlug, bioflocRoundTankSources, bioflocStockingRange } from "../bioflocRoundTank";

const density = `${bioflocStockingRange} shrimp/m³`;
const title = "Vannamei Biofloc Farming in Round HDPE Tanks";

export const article: ResourceArticle = {
  slug: bioflocRoundTankSlug,
  section: "Growth & Stocking Density",
  label: "Growth & Stocking Density",
  title,
  seoTitle: title,
  heading: "How do you farm vannamei shrimp in a round HDPE biofloc tank?",
  description: `Start vannamei biofloc farming in round HDPE tanks at ${density}, with 24-hour aeration and a center drain. Use molasses to help manage the C:N ratio.`,
  quickAnswer: `You can start a vannamei biofloc crop in a round HDPE tank at ${density} with strong 24-hour aeration, backup power, and a center drain.`,
  image: bioflocRoundTankImage,
  imageBeforeQuickAnswer: true,
  readTime: "4 min read",
  publishedAt: "2026-12-03",
  author: {
    type: "Organization",
    name: "Shrimply Technical Operations Team",
    role: "Aquaculture operations and data",
    bio: "The Shrimply team writes practical guides for shrimp farmers.",
  },
  authorBlockLabel: "Author and Technical Review",
  relatedFeature: { href: "/resources/vannamei-water-quality-parameters", label: "vannamei water quality parameters" },
  relatedLinks: [],
  takeaways: [],
  keyTakeaways: [
    "For beginners raising vannamei shrimp in biofloc, use 100 to 200 shrimp per m³ as a starting range. A round tank with 100 m³ of water holds 10,000 postlarvae at 100 shrimp per m³ and 20,000 at 200 shrimp per m³.",
    "Run aeration 24 hours a day and have backup power. Floc needs to stay suspended because when aeration stops, floc can settle, oxygen can fall fast, and ammonia can rise.",
    "Manage the carbon-to-nitrogen ratio (C:N) with molasses based on your readings. Floc helps process ammonia in your tank, reducing the need for water changes.",
    "Well-directed circular flow in a round HDPE tank carries waste to the middle so it is easier to remove through the center drain.",
  ],
  sections: [
    {
      heading: "What is vannamei shrimp biofloc?",
      body: [
        "Biofloc farming manages the carbon-to-nitrogen ratio (C:N) so bacteria can use ammonia to form microbial clumps called flocs, reducing the need to change water in your tank.",
        "Molasses feeds heterotrophic bacteria, which grow on organic matter. They use carbon for energy and nitrogen from ammonia to make cell protein. If carbon runs short, this process slows down and ammonia can build up and stress your shrimp.",
        "Your shrimp can eat some of the floc as extra feed. Use ammonia readings and floc condition to decide when to add molasses, because more bacterial growth also uses oxygen.",
      ],
    },
    {
      heading: "Why do round HDPE tanks work well for biofloc?",
      body: [
        "A center drain in a round HDPE tank helps you remove waste that collects on the bottom, and the lining is easy to clean between crops.",
        "Well-directed circular flow carries settled waste toward the center. A round wall removes corners where sludge tends to collect, though weak flow can still leave deposits. Slope the bottom toward the center, spread out the aeration points, and keep a backup generator ready.",
      ],
    },
    {
      heading: "What biofloc stocking density should a beginner use?",
      body: [
        `Use ${density} as a starting range, and pick the lower end for your first crop after testing your aeration and backup power.`,
        "For a working water volume of 100 m³: 100 m³ × 100 shrimp/m³ = 10,000 postlarvae, while 100 m³ × 200 shrimp/m³ = 20,000 postlarvae.",
        "If shrimp size, survival, and feed per shrimp stay the same, twice as many shrimp can mean nearly twice the oxygen use by the shrimp and nearly twice the ammonia load from the shrimp and their feed. Floc also affects total oxygen demand. Plan for the higher load with aeration and backup power before stocking more shrimp.",
        "At higher densities, oxygen can fall and ammonia can rise faster, giving you less time to act. Check dissolved oxygen (DO) before dawn along with the other [vannamei water quality parameters](/resources/vannamei-water-quality-parameters). The [vannamei stocking density guide](/resources/vannamei-stocking-density) explains how postlarvae count, biomass, and aeration capacity are linked.",
      ],
    },
    {
      heading: "What matters most for biofloc aeration?",
      body: [
        "Run aeration 24 hours a day to maintain oxygen and keep floc suspended, since floc can settle, DO can fall quickly, and ammonia can rise when aeration stops.",
        "Your shrimp keep breathing during a power cut. Microbes breaking down settled sludge also use oxygen, so oxygen is depleted faster.",
      ],
      items: [
        "Keep your blower or aerator running and check for areas with weak flow.",
        "Test your generator and make sure your main aeration equipment can restart after a power cut.",
        "Measure floc volume with an Imhoff cone and check pre-dawn DO and ammonia daily. If floc builds up or DO keeps falling, check circulation and remove excess solids through the center drain.",
      ],
      table: {
        caption: "Round tank biofloc guidelines",
        compact: true,
        columns: ["Item", "Starting point"],
        rows: [
          ["Tank shape", "Round HDPE with a center drain"],
          ["Starting density", density],
          ["C:N ratio", "Manage with molasses based on readings"],
          ["Aeration", "24 hours with backup power"],
          ["Water exchange", "Minimal, as floc helps process ammonia in the tank"],
        ],
      },
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record stocking density, floc volume, DO, and ammonia per pond in Shrimply, and Orson helps you read the trend. At stocking, save the postlarvae count and density per m³ in Operational Notes. Each day, enter pre-dawn DO and ammonia in Water Quality, then use those notes to log floc volume and whether it is still suspended. Try it free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "View Shrimply plans" },
  },
  checklist: [],
  faqs: [
    { question: "Does biofloc need water changes?", answer: "Biofloc is designed for minimal water exchange because floc helps process ammonia in the tank, but you still need to remove excess sludge and monitor water quality." },
    { question: "What does healthy floc look like?", answer: "Healthy floc is usually light brown and evenly suspended. If black sludge collects on the bottom, check circulation and DO, since color alone cannot tell you how well the floc is working." },
    { question: "Is biofloc suitable for beginners?", answer: `Biofloc can suit beginners at a starting range of ${density} with 24-hour aeration and backup power, because oxygen can fall quickly when aeration stops.` },
  ],
  sources: bioflocRoundTankSources,
};
