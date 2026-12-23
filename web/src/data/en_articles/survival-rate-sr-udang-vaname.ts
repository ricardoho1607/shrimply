import type { ResourceArticle } from "../resourceLibrary";
import { shrimpSurvivalResource } from "../shrimpSurvivalResource";

export const article: ResourceArticle = {
  ...shrimpSurvivalResource,
  section: "Growth and Sampling",
  label: "Growth and Sampling",
  authorHref: "/about",
  authorBlockLabel: "Author and expert reviewer",
  title: "How do you calculate survival rate (SR) in vannamei shrimp?",
  seoTitle: "Vannamei Shrimp Survival Rate (SR): Formula and Targets",
  description: "Divide shrimp harvested by shrimp stocked and multiply by 100% to get vannamei survival rate. See why 70-85% is a useful harvest benchmark for intensive ponds.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["In intensive ponds, a final SR of 70-85% is a practical benchmark for a successful crop, calculated as shrimp harvested ÷ shrimp stocked × 100%."],
  readTime: "4 min read",
  tags: ["survival rate", "SR", "ABW", "What is vannamei shrimp survival rate (SR)"],
  image: { ...shrimpSurvivalResource.image, alt: "Vannamei shrimp survival rate (SR udang vaname) with 20,000 stocked and 16,500 harvested for 82.5% survival." },
  relatedFeature: { label: "Growth & Sampling Software", href: "/shrimp-growth-sampling-software" },
  keyTakeaways: [
    "Vannamei shrimp survival rate (SR) equals live count ÷ initial count × 100%.",
    "Harvesting 16,500 of 20,000 stocked shrimp gives 82.5% SR.",
    "Use 70-85% as a field benchmark at harvest in intensive ponds.",
    "Review mortality, trays and ABW weekly before changing feed.",
  ],
  sections: [
    {
      heading: "What is vannamei shrimp survival rate (SR)?",
      body: [
        "SR is the percentage of the shrimp you stocked that are still alive when you count them.",
        "To project harvest weight, multiply the surviving population by [average body weight (ABW)](/resources/vannamei-growth-chart). That gives you biomass. If you overestimate SR, you may set the [daily feed ration](/resources/vannamei-feeding-rate) too high. Bacteria consume oxygen as they break down leftover feed, so dissolved oxygen (DO) can fall and ammonia can rise.",
      ],
    },
    {
      heading: "How do you calculate SR in vannamei shrimp?",
      body: [
        "Divide the number alive by the number stocked and multiply by 100%.",
        "Start with [stocking density](/resources/vannamei-stocking-density) × pond area. In JALA’s example, 100 postlarvae/m² × (2 × 100 m²) = 20,000 stocked. The combined harvest was 16,500 shrimp. SR = 16,500 ÷ 20,000 × 100% = 82.5%.",
        "For a biomass calculation, use the 10 g ABW from the sampling example. If 16,500 shrimp average 10 g each, biomass is 16,500 × 10 g = 165 kg. After a partial harvest, base feed on the shrimp still in the pond.",
      ],
    },
    {
      heading: "What SR should you aim for at each stage?",
      body: [
        "Use 70-85% at harvest as a field benchmark for intensive ponds and check your estimates from the first week.",
        "DOC means days of culture. Each percentage uses the original stocking count. PakanPabrik’s DOC 30 range is for 100-150 postlarvae/m². Compare cycles at similar densities in your pond.",
      ],
      table: {
        compact: true,
        caption: "Cumulative SR benchmarks for intensive ponds",
        columns: ["Stage or calculation", "SR"],
        rows: [
          ["First 7 days", "85-95%"],
          ["DOC 30", "80-90%"],
          ["DOC 31-60", "75-85%"],
          ["DOC 61 → harvest (DOC 90-110)", "70-85%"],
          ["Formula", "Live count ÷ initial count × 100%"],
          ["Example", "16,500 ÷ 20,000 × 100% = 82.5%"],
          ["Jurnal TILAPIA classes", "Good >70%, medium 50-60%, low <50%"],
        ],
      },
      afterTable: "This classification leaves values above 60% through 70% unclassified. Compare the actual percentages in that interval.",
    },
    {
      heading: "How can you monitor SR without draining the pond?",
      body: [
        "Each week, compare [mortality records](/resources/shrimp-mortality-tracking) with feed left on trays and [cast net samples](/resources/cara-sampling-udang-vaname).",
        "Subtract estimated cumulative deaths from the initial count to estimate survivors. Keep confirmed deaths separate because you may miss some carcasses. Sample 100-200 shrimp in total from the same 3-4 spots every 7-10 days to check ABW. Shrimp gather near feed, so a tray or net count alone cannot represent the pond.",
        "Exact final SR requires counts at stocking and at every harvest. Add partial harvests to the final haul. Counts derived from weight still give an estimate.",
      ],
    },
    {
      heading: "Why does SR fall and how can you protect it?",
      body: [
        "Weak postlarvae, sudden changes in temperature or salinity, disease, poor water quality and overfeeding can reduce survival.",
        "PL8 is common in Indonesia. When [choosing postlarvae](/resources/cara-memilih-benur-vaname), check specific pathogen free (SPF) documentation, batch PCR results, size uniformity and stress test results. Allow 2-3 hours for gradual temperature and salinity adjustment to reduce stocking stress.",
        "If deaths rise, check DO, ammonia and leftover feed immediately. Adjust feed to biomass and tray response. If deaths persist, ask a technician or lab to investigate.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record the stocking count for each pond in Shrimply to track estimated SR. Log daily deaths and feed, ABW at sampling and shrimp counts at each harvest. Each week, ask Orson to help compare the SR trend with feed left on trays. Free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "Can you calculate SR only at harvest?", answer: "No. Estimate it weekly using mortality records, trays and cast net samples. Exact final SR requires counts at stocking and every harvest." },
    { question: "Does SR below 50% mean the crop failed?", answer: "Not necessarily. Below 50% is low. Check postlarval quality, disease and water conditions before deciding what went wrong." },
    { question: "Does SR affect the feed ration?", answer: "Yes, indirectly. SR helps estimate population. Multiply population by ABW to get the biomass used to set daily feed." },
    { question: "What matters most for keeping SR high?", answer: "Choose SPF postlarvae, acclimate gradually, keep water stable and match feed to biomass and tray response." },
    { question: "What is a successful harvest SR in intensive ponds?", answer: "The field benchmark is 70-85%. In the example, 16,500 ÷ 20,000 × 100% = 82.5%." },
  ],
};
