import type { ResourceArticle } from "../resourceLibrary";
import { planktonDropResource } from "../planktonDropResource";

export const article: ResourceArticle = {
  ...planktonDropResource,
  section: "Water, Health, and Risk",
  label: "Water Quality",
  authorBlockLabel: "Author",
  title: "How do you handle a plankton crash in a shrimp pond?",
  seoTitle: "Plankton Crash in Shrimp Ponds: Causes and First Steps",
  description: "After a shrimp pond plankton crash, cut feed by about 10-20%, run all paddlewheels and exchange 10-20% of the water in stages if safe. Check pre-dawn DO and pH.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["To limit oxygen loss and shrimp stress during a plankton crash, cut feed by about 10-20%, run all paddlewheels and gradually exchange about 10-20% of the water if the supply is safe."],
  readTime: "5 min read",
  tags: ["plankton crash", "water quality", "Secchi", "DO"],
  image: { ...planktonDropResource.image, alt: "Plankton crash in a vannamei shrimp pond, 10-20% feed reduction, 10-20% gradual water exchange, Secchi depth of 30-40 cm and pre-dawn DO above 5 mg/L" },
  relatedFeature: { label: "Water Quality Software", href: "/shrimp-water-quality-monitoring-software" },
  keyTakeaways: [
    "During a plankton crash in a shrimp pond, run all paddlewheels and cut feed by about 10-20%, adjusting for leftovers on the trays.",
    "If the supply is safe, exchange about 10-20% of the water in stages. Avoid draining the whole pond.",
    "A Secchi depth below 30 cm in dark green water can warn of a dense bloom before a crash. Aim for 30-40 cm.",
    "Recovery may take around 7-10 days. Wait for steady water colour and pre-dawn DO above 5 mg/L before increasing feed.",
  ],
  sections: [
    {
      heading: "What is a plankton crash in a shrimp pond?",
      body: [
        "A plankton crash is a sudden mass die-off of phytoplankton, the tiny algae that give your pond its colour.",
        "In daylight, phytoplankton produce oxygen through photosynthesis. After dark, production stops. Plankton, shrimp and bacteria in the water and bottom sludge still use oxygen. That is why dissolved oxygen (DO) is usually lowest just before dawn.",
        "A crash cuts off much of that oxygen supply. Bacteria use oxygen as they break down dead algae, releasing ammonia and carbon dioxide. Dissolved carbon dioxide makes the water more acidic, so DO and pH can fall together. Uneaten feed adds to the material decaying on the bottom and uses up more oxygen.",
      ],
    },
    {
      heading: "How can you tell if plankton is dying in your shrimp pond?",
      body: [
        "Over roughly 1-3 days, the water may turn cloudy, yellow, brown or black, or it may suddenly clear.",
        "A strong smell, very low morning DO, falling pH or shrimp at the surface call for immediate DO and pH checks. Test ammonia and nitrite too. Colour alone cannot confirm a crash.",
        "If your shrimp still swim slowly along the bank in the morning, check other possible causes in this guide. [Why do vannamei shrimp rise to the surface and swim along pond edges in the morning?](/resources/udang-vaname-naik-ke-permukaan)",
        "If the Secchi disc disappears at a depth below 30 cm in dark green water, you may have a dense bloom before a crash. This reading alone does not mean the plankton has died. Check [water colour and clarity](/resources/shrimp-pond-water-colour-algae) because suspended mud can also hide the disc.",
      ],
    },
    {
      heading: "Why can plankton die suddenly in a shrimp pond?",
      body: [
        "Heavy rain or a sudden weather change can cause a dense bloom to collapse.",
        "Excess feed and fertiliser supply nitrogen (N) and phosphorus (P). Algae multiply until the water turns dark green. Cloud cover reduces light and slows photosynthesis. Rain can also change temperature and salinity quickly.",
        "Compare the timing of the rain with the colour change. If the water was already dark green before the rain, check feed trays for leftovers and look back at when you last fertilised.",
      ],
    },
    {
      heading: "How do you respond quickly to a plankton crash?",
      body: [
        "Start all paddlewheels immediately and measure DO at several points, especially near the bottom where shrimp live.",
        "Use these percentages as starting points. Adjust them to appetite, water readings and the safety of your water supply.",
      ],
      ordered: true,
      items: [
        "Cut the [daily feed ration](/resources/vannamei-feeding-rate) by about 10-20% until the plankton recovers. Check trays before feeding again so uneaten pellets do not decay.",
        "Check that [all paddlewheels](/resources/kincir-air-aerasi-tambak-udang-vaname) are working. Recheck DO after increasing aeration. Watch closely at 4-5 mg/L. Below 4 mg/L is dangerous.",
        "Measure pH and alkalinity, the water’s ability to resist pH changes. Consider dolomite to raise pH only if both readings are low and a technician recommends it.",
        "If your system allows it, drain surface water rich in dead plankton to your treatment area.",
        "If safe, screened water with similar temperature, pH and salinity is available, exchange about 10-20% in stages. Count the surface water already removed in that total. Avoid a full exchange.",
        "Siphon settled waste gently to avoid stirring up sludge.",
        "Check pre-dawn DO and pH daily during recovery. Use the [water quality targets](/resources/vannamei-water-quality-parameters) of pre-dawn DO above 5 mg/L and pH 7.5-8.5. Get immediate technical help if DO stays low, shrimp remain at the surface or [mortality rises](/resources/shrimp-mortality-tracking).",
      ],
      table: {
        compact: true,
        caption: "Emergency actions for a plankton crash",
        columns: ["Action or sign", "Pond guide"],
        rows: [
          ["Feed", "Cut by about 10-20% until recovery and check trays"],
          ["Water exchange", "About 10-20% in stages if the supply is safe"],
          ["Dolomite", "Check pH and alkalinity first and use only if needed"],
          ["Aeration", "Run all paddlewheels"],
          ["Bloom warning", "Dark green water and Secchi depth below 30 cm before a crash"],
          ["Target Secchi depth", "30-40 cm when plankton gives the water its colour"],
          ["Pre-dawn DO", "Above 5 mg/L"],
          ["Recovery", "Once stable, consider molasses and probiotics as labelled, then light fertilisation in stages if needed"],
          ["Recovery time", "Around 7-10 days, depending on the pond"],
        ],
      },
      noteLabel: "Worked example for water exchange.",
      note: "Area of 1,000 m² × average depth of 1.2 m = 1,200 m³. At 10%, 1,200 × 10% = 120 m³. At 20%, 1,200 × 20% = 240 m³. Exchange 120-240 m³ in stages and leave the rest of the 1,200 m³ in place.",
      afterTable: "Worked example for feed. On a daily ration of 100 kg, 100 × 10% = 10 kg and 100 × 20% = 20 kg. The new ration ranges from 100 - 20 = 80 kg to 100 - 10 = 90 kg. Feeding 80-90 kg per day keeps 10-20 kg of feed each day from potentially rotting on the bottom during recovery.",
    },
    {
      heading: "How do you help plankton recover after a crash?",
      body: [
        "Stabilise DO and pH first, then let the plankton population rebuild gradually.",
        "If your technician recommends molasses and [probiotics](/resources/probiotik-udang-vaname), follow product labels and local rules. Bacteria may help break down organic waste but also use oxygen. Keep molasses out while DO is low. Apply light fertiliser in stages only if the water is stable and plankton is still sparse. Never fertilise a dense bloom.",
        "Recovery may take around 7-10 days. Before increasing feed, look for a steady light greenish-brown colour, a Secchi depth of 30-40 cm and pre-dawn DO back above 5 mg/L.",
      ],
    },
    {
      heading: "How can you prevent another plankton crash?",
      body: [
        "Watch the weather and check feed trays before increasing the ration to avoid a build-up of nutrients.",
        "Siphon the bottom regularly and have backup aeration ready before rain. Record water colour, Secchi depth, pH and pre-dawn DO at the same locations each day. If the green deepens and Secchi depth falls, review your [water quality trends](/resources/water-quality-trends) and check DO again before dawn.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record water colour, Secchi depth, pre-dawn DO, pH and feed for each pond in Shrimply every day. Add notes on lime and the volume of water exchanged. Compare readings with the 3-5 days before the crash. Orson helps you read the trends so you can spot a thickening bloom before it collapses. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "Does dead plankton lower DO?", answer: "Yes. Photosynthesis supplies less oxygen while bacteria use oxygen to break down dead plankton." },
    { question: "Should I replace all the pond water?", answer: "No. If the supply is safe, start with about 10-20% in stages and recheck DO and pH." },
    { question: "How long does plankton take to recover?", answer: "Allow around 7-10 days, depending on the pond. Look for stable colour, a Secchi depth of 30-40 cm and pre-dawn DO above 5 mg/L." },
    { question: "Can rain cause a plankton crash?", answer: "Yes. Heavy rain can change temperature and salinity, while clouds reduce the light available for photosynthesis." },
    { question: "How much should I cut feed?", answer: "Start with about 10-20% until recovery. Check trays for leftovers and wait until water colour and DO stabilise before increasing feed." },
    { question: "Does a Secchi depth below 30 cm mean the plankton has died?", answer: "No. In dark green water it warns of a dense bloom before a crash. Check DO and pH immediately if the colour changes rapidly over roughly 1-3 days." },
  ],
};
