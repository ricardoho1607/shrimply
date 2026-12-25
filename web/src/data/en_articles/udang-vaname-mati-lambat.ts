import type { ResourceArticle } from "../resourceLibrary";
import { runningMortalityResource } from "../runningMortalityResource";

export const article: ResourceArticle = {
  ...runningMortalityResource,
  section: "Water, Health, and Risk",
  label: "Water Quality",
  authorBlockLabel: "Author",
  title: "Why do a few of my vannamei shrimp die every day, and what can I do?",
  seoTitle: "Running Mortality in Vannamei Shrimp: Causes and Care",
  description: "Losing 0.5-2% of your vannamei shrimp daily for weeks may signal running mortality syndrome. Start checks within 24 hours and keep dawn DO above 5 mg/L.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["If you lose 0.5-2% of your vannamei shrimp daily for weeks around DOC 35-70, the pattern may fit running mortality syndrome, so start checking possible causes within 24 hours."],
  readTime: "5 min read",
  tags: ["Running mortality in vannamei shrimp", "RMS", "EHP", "Vibrio"],
  image: { ...runningMortalityResource.image, alt: "Running mortality in vannamei shrimp (udang vaname mati lambat), tray checks and dawn oxygen" },
  relatedFeature: { label: "Water Quality Software", href: "/shrimp-water-quality-monitoring-software" },
  keyTakeaways: [
    "Running mortality in vannamei shrimp is a pattern. Track daily losses by pond to see whether they are rising.",
    "Check water and trays within 60 minutes. Start narrowing down causes within 24 hours.",
    "Keep dawn DO above 5 mg/L. Watch 4-5 mg/L closely. Below 4 mg/L is dangerous.",
    "For example, cut feed by 30% for 3 days if feed remains on trays and appetite drops.",
  ],
  sections: [
    {
      heading: "What is running mortality syndrome in vannamei shrimp?",
      body: [
        "With running mortality syndrome (RMS), a small share of your shrimp dies each day for weeks. The weakest may die first. Carcasses can sink or be eaten by other shrimp, so [survival rate](/resources/survival-rate-sr-udang-vaname) can fall steadily even when you find very few bodies.",
        "Track [daily losses](/resources/shrimp-mortality-tracking) by pond to see whether they are rising.",
        "Karuturi reports daily losses of 0.5-2%. Use days of culture (DOC) 35-70 as an example monitoring window. Check earlier losses immediately, since timing alone cannot identify the cause.",
        "Worked example with 100,000 shrimp. On day one, 0.5% means 500 deaths and 2% means 2,000. Apply the rate to the survivors each day. Over 14 days, deaths = 100,000 × (1 − (1 − daily rate)¹⁴), about 6,800 at 0.5% or 24,600 at 2%.",
      ],
    },
    {
      heading: "Why do a few shrimp die every day?",
      body: [
        "Low oxygen at night, high TAN and infection can weaken shrimp together. Higher [stocking density](/resources/vannamei-stocking-density) increases oxygen demand. Oxygen-starved sludge can release toxic hydrogen sulfide (H₂S).",
        "Chronic stress can leave shrimp vulnerable to Vibrio. [EHP](/resources/ehp-shrimp-disease) interferes with nutrient absorption. Compare [growth](/resources/vannamei-growth-chart) week by week and check for other infections if losses keep climbing.",
      ],
    },
    {
      heading: "How can I narrow down the cause within 24 hours?",
      body: [
        "Start with 5 [water checks](/resources/vannamei-water-quality-parameters) and 5 shrimp from a feed tray in the first 60 minutes. Measure DO now, review dawn DO and check pH, temperature, salinity and TAN. As pH or temperature rises, more of the total ammonia nitrogen is present as toxic un-ionized ammonia.",
        "When [sampling](/resources/cara-sampling-udang-vaname), look for white shell spots that may suggest [WSSV](/resources/white-spot-syndrome-virus-shrimp). Uneven sizes can suggest EHP. A pale, shrunken hepatopancreas can also occur with [EMS/AHPND](/resources/ems-ahpnd-vibrio-udang-vaname), especially with rapid early losses. Contact a lab that day for EHP or WSSV PCR and Vibrio testing. Results may take longer than 24 hours.",
      ],
    },
    {
      heading: "How do I manage running mortality?",
      body: [
        "In the first 24 hours, run all aerators if oxygen is low, remove carcasses and siphon deposits without stirring sludge. Below 4 mg/L, increase aeration and get technical help immediately.",
        "If [feed remains on the tray](/resources/feed-tray-observations) and appetite drops, one starting example is to cut feed by 30% for 3 days. Recheck at each meal and adjust. Avoid automatic cuts when trays clear. Rotting feed raises TAN and uses up oxygen.",
        "Track changes through 72 hours. Once water stabilizes, use probiotics as labeled if needed. Exchange water gradually only with safe water of similar temperature, pH and salinity. Isolate the pond if infection is suspected and avoid untreated discharge.",
      ],
      table: {
        compact: true,
        caption: "Running mortality checks for vannamei shrimp",
        columns: ["Check", "Guide"],
        rows: [
          ["Daily mortality", "0.5-2% per day"],
          ["Example monitoring window", "DOC 35-70"],
          ["Assess possible causes", "Start within 24 hours"],
          ["First checks", "60 minutes, 5 water parameters and 5 tray shrimp"],
          ["Dawn DO", "Aim above 5 mg/L. Watch 4-5 mg/L closely. Below 4 mg/L is dangerous."],
          ["pH", "7.5-8.5"],
          ["TAN", "< 0.5 mg/L"],
          ["NH3-N", "< 0.05 mg/L"],
          ["Salinity", "10-25 ppt"],
          ["Example feed adjustment", "Cut by 30% for 3 days if feed remains on trays and appetite drops."],
          ["Reassess", "72 hours"],
        ],
      },
    },
    {
      heading: "When should I consider an emergency or partial harvest?",
      body: [
        "If losses have not eased after 72 hours and dawn DO stays below 4 mg/L, discuss [partial harvest](/resources/panen-parsial-udang-vaname) or emergency harvest with your technician. Check market size, buyer availability and disease controls. Less biomass lowers oxygen demand but cannot guarantee the crop will survive.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record daily deaths, tray leftovers, dawn DO, TAN and sampling results for each pond in Shrimply. Divide today's deaths by the estimated number alive at the start of the day and multiply by 100. Keep observed counts separate from estimates. Ask Orson to review trends from the first week. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "Is running mortality the same as EMS?", answer: "No. EMS often causes a sharp rise in deaths early in the cycle. Running mortality continues in small numbers for weeks." },
    { question: "When should I consider emergency harvest?", answer: "If losses have not eased after 72 hours and dawn DO stays below 4 mg/L, discuss partial harvest or emergency harvest with your technician. Check market size, buyer availability and disease controls. Less biomass lowers oxygen demand but cannot guarantee the crop will survive." },
    { question: "What signs suggest EHP?", answer: "Widening size differences and slow growth are clues. A pale, shrunken hepatopancreas is non-specific. Confirm EHP by PCR." },
    { question: "How long do initial checks take?", answer: "Check water and trays within 60 minutes. Start narrowing down causes within 24 hours." },
    { question: "What is the dawn DO target?", answer: "Aim above 5 mg/L. Watch 4-5 mg/L closely. Below 4 mg/L is dangerous." },
  ],
};
