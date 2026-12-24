import type { ResourceArticle } from "../resourceLibrary";
import { ammoniaResourceBase } from "../shrimpPondAmmonia";

export const article: ResourceArticle = {
  ...ammoniaResourceBase("", "Illustration of water sampling and aeration in a shrimp pond for an ammonia control guide"),
  title: "How do I lower ammonia in my shrimp pond?",
  seoTitle: "How to Lower Ammonia in Vannamei Shrimp Ponds Fast",
  description: "Lower ammonia in your shrimp pond: aim for NH3 below 0.05 mg/L and nitrite below 1 mg/L, cut feed, maximise aeration, siphon sludge, and exchange 10–20% water.",
  quickAnswer: "Ammonia (NH3) in shrimp ponds must be below 0.05 mg/L and nitrite below 1 mg/L, and above those limits, cut feed and maximise aeration today.",
  section: "Water, Health, and Risk",
  label: "Water Quality",
  readTime: "4 min read",
  relatedFeature: { label: "Water Quality Monitoring", href: "/features/water-quality-monitoring" },
  tags: ["lower ammonia in shrimp ponds", "high ammonia", "high nitrite"],
  takeaways: [
    "Compare your test result with the target for the same chemical form.",
    "Cut feed and maximise aeration as soon as either reading reaches its limit.",
    "Measure ammonia, pH, and temperature together for comparable daily readings.",
  ],
  keyTakeaways: [
    "To lower ammonia in a shrimp pond, start by reducing or pausing feeding so less organic matter enters your pond.",
    "Use un-ionised ammonia (NH₃) below 0.05 mg/L as a reference for your pond.",
    "Use nitrite below 1 mg/L as a reference for your pond.",
    "When ammonia is high, increase aeration as much as you safely can to supply oxygen to your shrimp and help bacteria break down waste.",
    "Exchange 10–20% of the water in stages if the replacement water is suitable, so you dilute ammonia without a sudden change in water conditions.",
  ],
  sections: [
    {
      heading: "What ammonia and nitrite levels are safe for shrimp ponds?",
      body: [
        "Ammonia (NH3) is safe below 0.05 mg/L and nitrite is safe below 1 mg/L.",
        "High levels can stress your shrimp, stop them from feeding, or kill them suddenly.",
      ],
      table: {
        compact: true,
        caption: "Ammonia limits and response steps",
        columns: ["Parameter or action", "Value"],
        rows: [
          ["Un-ionised ammonia (NH₃) target", "<0.05 mg/L"],
          ["Nitrite (NO₂) target", "<1 mg/L"],
          ["Water exchange when ammonia is high", "10–20% in stages if replacement water is suitable"],
          ["First response", "Cut or pause feed and maximise aeration"],
          ["Supporting measures", "Siphon sludge, probiotics, molasses (C:N)"],
        ],
      },
    },
    {
      heading: "Why is ammonia high in my shrimp pond?",
      body: [
        "Ammonia rises because leftover feed, shrimp waste, and dirt on the pond bottom build up faster than bacteria can break them down.",
      ],
      ordered: true,
      items: [
        "Overfeeding. Leftover feed breaks down and releases ammonia. Check several feed trays and use the [vannamei feeding guide](/resources/vannamei-feeding-rate) to adjust the ration.",
        "Thick bottom sludge. Waste and uneaten feed settle and keep releasing ammonia as they break down.",
        "Plankton die-off. If the water changes colour suddenly, check ammonia and oxygen. Decomposing plankton adds organic matter and consumes oxygen.",
        "Insufficient aeration. Low oxygen stresses your shrimp and slows the bacteria that process ammonia and nitrite.",
      ],
    },
    {
      heading: "How do I lower shrimp pond ammonia fast?",
      body: [
        "Cut or pause feed, maximise aeration, siphon bottom sludge, and exchange 10–20% of the water.",
        "Retest ammonia and nitrite after acting.",
        "If you also see dark gills, check what could be causing them. [How do you treat black gill in vannamei shrimp?](/resources/penyakit-insang-hitam-udang-vaname)",
      ],
      ordered: true,
      items: [
        "Cut or pause feed. This reduces the organic matter entering the pond. Bring feed back gradually after water readings stabilise and tray response improves.",
        "Maximise safe aeration. Run the aerators that are ready for use and check dissolved oxygen (DO). Oxygen helps shrimp breathe and supports the bacteria that process waste.",
        "Siphon bottom sludge. Remove feed waste and solids from collection points without stirring them through the pond.",
        "Exchange 10–20% of the water in stages under your farm procedure. Test the replacement water for lower ammonia and nitrite, and for pH, temperature, and salinity close to the pond's. This water dilutes ammonia.",
        "Consider probiotics suited to the pond system. Follow the product directions and monitor how the water responds.",
        "Consider molasses to manage the carbon-to-nitrogen ratio (C:N) only if your system supports it and oxygen is adequate, since bacterial growth uses oxygen too.",
      ],
    },
    {
      heading: "Can probiotics and molasses lower ammonia?",
      body: [
        "Yes, probiotics and molasses (which adjusts the C:N ratio) help beneficial bacteria turn ammonia into biomass that is safe for shrimp.",
        "Molasses supplies carbon to heterotrophic bacteria. With enough carbon and oxygen, they use nitrogen from ammonia to grow. Probiotic performance depends on the bacteria and water conditions. Bacteria take time to grow, so keep feed down and siphon sludge while ammonia is high.",
      ],
    },
    {
      heading: "Why do pH and temperature change how dangerous ammonia is?",
      body: [
        "The higher the pH and water temperature, the greater the share of total ammonia that turns into toxic NH3.",
        "Measure ammonia, pH, and temperature together, record salinity, and compare [daily water quality trends](/resources/water-quality-trends) at the same time of day.",
        "Also compare your pond's oxygen and salinity with the [vannamei water quality guide](/resources/vannamei-water-quality-parameters) before changing feed or exchanging water.",
      ],
    },
  ],
  checklist: [],
  example: {
    title: "A worked example from Shrimply",
    paragraphs: [
      "In this calculation, 0.10 mg/L NH₃ is twice the 0.05 mg/L action limit. That day, cut or pause feed, maximise aeration, siphon sludge, and exchange 10–20% of the water if replacement water is suitable. Recheck ammonia with pH and temperature at the same time of day.",
      "Log ammonia, pH, and temperature in Shrimply at the same time every day. If ammonia rises for 3 days in a row, even below the limit, check for leftover feed and sludge buildup and address the cause before your shrimp stop eating.",
    ],
  },
  faqs: [
    {
      question: "Can high ammonia kill my shrimp?",
      answer: "Yes, high ammonia can stress shrimp, stop them from feeding, or kill them suddenly. For grow-out, use NH₃ below 0.05 mg/L and nitrite below 1 mg/L as action targets.",
    },
    {
      question: "Should I replace all the water when ammonia is high?",
      answer: "No, exchange 10–20% in stages if replacement water is suitable so pH, temperature, and salinity do not change suddenly.",
    },
    {
      question: "When should I test shrimp pond ammonia?",
      answer: "Test ammonia at least weekly when the pond is stable and immediately if shrimp stop eating or the water changes colour. Test daily at the same time while levels are rising or you are taking corrective action.",
    },
  ],
};
