import type { ResourceArticle } from "../resourceLibrary";
import { blackGillResource } from "../blackGillResource";

export const article: ResourceArticle = {
  ...blackGillResource,
  section: "Water, Health, and Risk",
  label: "Water Quality",
  authorBlockLabel: "Author",
  title: "How do you treat black gill in vannamei shrimp?",
  seoTitle: "Black Gill in Vannamei Shrimp: Signs and Treatment",
  description: "Check black gill in vannamei shrimp, keep dawn DO above 5 mg/L and learn when to exchange 10-30% of pond water for 3 days or use 5-10 ppm of hydrated lime.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["To manage black gill in vannamei shrimp, keep dawn DO above 5 mg/L, exchange 10-30% of the water daily for 3 consecutive days if replacement water is safe, and use 5-10 ppm of hydrated lime at night only if pH tests, the label and your technician support it."],
  readTime: "5 min read",
  tags: ["black gill in vannamei shrimp", "dawn DO", "water quality", "Fusarium"],
  image: { ...blackGillResource.image, alt: "Healthy ivory gills compared with black gill in vannamei shrimp (insang hitam udang vaname), water exchange and dawn DO" },
  relatedFeature: { label: "Water Quality Software", href: "/shrimp-water-quality-monitoring-software" },
  keyTakeaways: [
    "Black gill in vannamei shrimp has several possible causes. Compare several shrimp before deciding what to do.",
    "Aim for dawn DO above 5 mg/L. Watch closely at 4-5 mg/L. Below 4 mg/L is dangerous.",
    "Exchange 10-30% of the water daily for 3 consecutive days if replacement water is safe.",
    "Use hydrated lime Ca(OH)₂ at 5-10 ppm at night only if pH tests, the product label and your technician support it.",
    "Use 2 ppm of fermented rice bran and molasses (1:2) for 3 days only with stable DO and technical advice. Use Rhodococcus and Rhodobacter at 0.5-1 ppm in the afternoon only if the product label and water tests support it.",
  ],
  sections: [
    {
      heading: "What causes black gill in vannamei shrimp?",
      body: [
        "Debris on the gills or an infection, including fungi such as Fusarium and Aspergillus flavus, can turn gills dark.",
        "Colour alone cannot tell you the cause. Uneaten feed and waste collect on the bottom. Bacteria use oxygen as they break down this material. Clogged or damaged gills struggle to take up oxygen even when [dissolved oxygen (DO)](/resources/vannamei-water-quality-parameters) looks adequate. Below 4 mg/L is dangerous and makes breathing even harder.",
      ],
    },
    {
      heading: "What are the signs of black gill in vannamei shrimp?",
      body: [
        "Normally clear or ivory gills turn dark brown to black.",
        "When you [sample shrimp](/resources/cara-sampling-udang-vaname) or lift a feed tray, compare several shrimp in the same light. Look through the shell just above the bases of the walking legs. Check for swelling too. Shrimp may become sluggish, eat less and grow more slowly.",
      ],
    },
    {
      heading: "How do you manage black gill in your pond?",
      body: [
        "Run all available aerators if [shrimp come to the surface](/resources/udang-vaname-naik-ke-permukaan), then measure DO and check ammonia.",
        "Cut feed if [trays have leftovers](/resources/feed-tray-observations). Siphon settled waste without stirring up sludge. If [ammonia is high](/resources/cara-menurunkan-amonia-tambak-udang), test the replacement water first. Use treated reservoir water close to your pond in temperature, pH and salinity. Exchange it gradually.",
        "JALA lists the following options. Avoid combining all treatments. Hydrated lime Ca(OH)₂ can raise pH sharply. Quicklime (CaO) is a different chemical. Delay fermented inputs if DO is low because decomposition uses oxygen. Check the [probiotic](/resources/probiotik-udang-vaname) label as concentrations vary.",
      ],
      table: {
        compact: true,
        caption: "Managing black gill in vannamei shrimp",
        columns: ["Action", "When and how much"],
        rows: [
          ["Water exchange", "10-30% daily for 3 consecutive days if replacement water is safe."],
          ["Hydrated lime Ca(OH)₂", "5-10 ppm at night only if pH tests, the product label and your technician support it."],
          ["Fermented rice bran and molasses", "Mix ratio 1:2, 2 ppm for 3 days only with stable DO and technical advice."],
          ["Rhodococcus and Rhodobacter", "0.5-1 ppm in the afternoon only if the product label and water tests support it."],
          ["Dawn DO", "Aim above 5 mg/L. Watch closely at 4-5 mg/L. Below 4 mg/L is dangerous."],
          ["Drying before stocking", "Allow 7-14 days until the soil cracks. After black gill, allow about 2 weeks."],
        ],
      },
      afterTable: "Worked example for a pond holding 1,000 m³ of water. Each day for 3 days, 1,000 m³ × 10-30% = 100-300 m³ of new water. For pure Ca(OH)₂, 5-10 ppm = 5-10 g/m³, so 1,000 m³ × 5-10 g/m³ = 5-10 kg. This gives the mass of active ingredient. Check suitability before dosing.",
    },
    {
      heading: "Can vannamei shrimp recover from black gill?",
      body: [
        "Gills can improve as debris clears and water quality improves, but moulting does not guarantee an infection has cleared.",
        "Keep dawn DO above 5 mg/L. After the next moult, check whether the gills look cleaner and less feed remains. Track [daily deaths](/resources/shrimp-mortality-tracking). If deaths rise or shrimp keep struggling to breathe, contact a technician or lab immediately without waiting for a moult.",
      ],
    },
    {
      heading: "How can you prevent black gill in vannamei shrimp?",
      body: [
        "Keep the bottom clean and adjust feed to what shrimp leave on the tray.",
        "During [pond preparation](/resources/persiapan-tambak-udang-vaname), remove sludge, dry the earthen bottom for 7-14 days until it cracks and lime according to soil tests. JALA suggests about 2 weeks after black gill. Choose specific pathogen free (SPF) postlarvae and check PCR results for that batch. Siphon regularly, exchange water gradually as tests indicate and keep dawn DO above 5 mg/L.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record pre-dawn DO, ammonia, tray leftovers, daily deaths and gill observations from sampling for each pond in Shrimply. Compare them with the previous 3-5 days. Orson helps you spot falling dawn DO and uneaten feed before gills turn dark. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "Can vannamei shrimp recover from black gill?", answer: "Gills can improve as debris clears and water quality improves, but moulting does not guarantee an infection has cleared." },
    { question: "Why do shrimp gills turn black?", answer: "Debris on the gills or an infection, including fungi such as Fusarium and Aspergillus flavus, can turn gills dark." },
    { question: "How much hydrated lime is used for black gill?", answer: "Use hydrated lime Ca(OH)₂ at 5-10 ppm at night only if pH tests, the product label and your technician support it." },
    { question: "How long should the pond bottom dry?", answer: "Allow 7-14 days until the soil cracks. After black gill, allow about 2 weeks." },
    { question: "What is the dawn DO target?", answer: "Aim above 5 mg/L. Watch closely at 4-5 mg/L. Below 4 mg/L is dangerous." },
    { question: "How much water should I exchange?", answer: "10-30% daily for 3 consecutive days if replacement water is safe." },
    { question: "How much fermented mix or probiotic should I use?", answer: "Use 2 ppm of fermented rice bran and molasses (1:2) for 3 days only with stable DO and technical advice. Use Rhodococcus and Rhodobacter at 0.5-1 ppm in the afternoon only if the product label and water tests support it." },
  ],
};
