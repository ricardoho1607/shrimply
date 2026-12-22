import type { ResourceArticle } from "../resourceLibrary";
import { shrimpSurfacingResource } from "../shrimpSurfacingResource";

export const article: ResourceArticle = {
  ...shrimpSurfacingResource,
  section: "Water, Health, and Risk",
  label: "Water Quality",
  authorBlockLabel: "Author",
  title: "Why do vannamei shrimp rise to the surface and swim along pond edges in the morning?",
  seoTitle: "Why Vannamei Shrimp Surface in the Morning",
  description: "Vannamei shrimp often surface when DO falls below 3 mg/L. Aim for pre-dawn DO above 5 mg/L. Run all paddlewheels, hold feed and check ammonia and feed trays.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["Your vannamei shrimp most often rise to the surface in the morning because pre-dawn DO falls below 3 mg/L, while the pre-dawn target is above 5 mg/L, so run all paddlewheels and hold feed for now."],
  readTime: "5 min read",
  tags: ["vannamei shrimp surfacing", "pre-dawn DO", "ammonia", "aeration"],
  image: { ...shrimpSurfacingResource.image, alt: "Vannamei shrimp surfacing (udang vaname naik ke permukaan) below 3 mg/L DO, pre-dawn target above 5 mg/L, run all paddlewheels and hold feed" },
  relatedFeature: { label: "Water Quality Software", href: "/shrimp-water-quality-monitoring-software" },
  keyTakeaways: [
    "Vannamei shrimp rising to the surface in the morning often coincides with DO below 3 mg/L. Aim for pre-dawn DO above 5 mg/L, watch 4-5 mg/L closely and treat below 4 mg/L as dangerous.",
    "Run all paddlewheels, hold feed increases and check DO and ammonia. Keep NH3-N below 0.05 mg/L and TAN below 0.5 mg/L.",
    "If low DO is the cause, shrimp may improve 1-2 hours after sunrise. Watch for 10 or more deaths per day for 3 consecutive days as an example warning guide, adjusted for pond size.",
    "Siphon dirty bottoms, exchange about 10-20% of the water gradually if necessary and safe, and aim for Secchi depth of 30-40 cm.",
  ],
  sections: [
    {
      heading: "Why do vannamei shrimp rise to the surface in the morning?",
      body: [
        "Your vannamei shrimp may be rising to the surface in the morning to find water richer in oxygen.",
        "In daylight, plankton produce oxygen through photosynthesis. At night that process stops, but shrimp, plankton and bacteria in the water and bottom sludge keep using oxygen for respiration. Dissolved oxygen (DO) therefore reaches its lowest point just before dawn. Water near the surface and paddlewheels can contain more oxygen than the bottom.",
        "Vannamei shrimp normally stay active near the pond bottom. When many swim slowly along the bank in the morning, treat it as a sign of stress and measure DO immediately.",
      ],
      noteLabel: "Worked example of oxygen reserves.",
      note: "Imagine a pond containing 1,000 m³ of water. At 5 mg/L DO, it holds 1,000 m³ × 5 g/m³ = 5,000 g = 5 kg of dissolved oxygen. At 3 mg/L DO, 1,000 m³ × 3 g/m³ = 3,000 g = 3 kg. The difference is 5 - 3 = 2 kg. This illustrates overnight oxygen depletion due to respiration by shrimp, plankton and bacteria in the water and sludge. Such a small reserve explains why DO can fall sharply before dawn.",
    },
    {
      heading: "What causes shrimp to swim along the pond edges?",
      body: [
        "The most common morning cause is DO below 3 mg/L, but ammonia, toxic gases from the bottom, plankton crashes and gill problems or infection can also drive shrimp to the bank.",
      ],
      items: [
        "Low DO. When oxygen supply cannot meet the needs of shrimp biomass and the pond bottom, the shrimp move towards the surface and paddlewheels.",
        "Ammonia and hydrogen sulphide (H2S). Feed waste and black sludge can release H2S as they decay without oxygen, while waste decomposition produces ammonia. Keep free ammonia, expressed as NH3-N, below 0.05 mg/L and total ammonia nitrogen (TAN) below 0.5 mg/L. Watch for readings at or above these limits.",
        "[Plankton crash](/resources/plankton-drop-tambak-udang-vaname). When algae die suddenly, oxygen production falls and bacteria use oxygen to break them down.",
        "Infection or gill problems. Damaged gills can make oxygen uptake difficult. Investigate further if DO improves but shrimp remain restless, change colour or die.",
      ],
    },
    {
      heading: "How can you tell the causes apart?",
      body: [
        "Check pre-dawn DO and ammonia first, then watch when the shrimp return to the bottom, how they feed, water odour and their physical condition.",
        "If low DO is the main cause, shrimp may become active again within 1-2 hours after sunrise as DO rises, and appetite may return. Use this timing as a field clue and recheck DO. High ammonia or a dirty bottom may leave shrimp restless into midday, with smelly water and uneaten feed on trays. Spots, discolouration or increasing deaths can indicate a health problem requiring technical or laboratory examination.",
        "Check the [water quality targets](/resources/vannamei-water-quality-parameters) for your pond. Record TAN, pH, temperature and salinity in the same sample at the same time to calculate NH3-N in the correct units. Keep a record of [daily mortality](/resources/shrimp-mortality-tracking).",
      ],
      table: {
        compact: true,
        caption: "Warning signs when shrimp rise to the surface",
        columns: ["Sign or parameter", "Target or normal condition", "Warning and action"],
        rows: [
          ["Pre-dawn DO", "Above 5 mg/L", "Watch 4-5 mg/L, below 4 mg/L is dangerous, surfacing most often below 3 mg/L"],
          ["Ammonia", "NH3-N below 0.05 mg/L, TAN below 0.5 mg/L", "Watch readings at or above these limits"],
          ["Morning behaviour", "Active on the bottom", "Slow swimming near the bank or surface"],
          ["Improvement after sunrise", "May improve within 1-2 hours if low DO is the cause", "Still restless at midday, check ammonia, bottom and health"],
          ["Daily mortality", "Follow the pond's usual pattern", "Watch for 10 or more deaths per day for 3 consecutive days, an example guide depending on pond size"],
          ["Action", "Adequate aeration and tray checks", "Maximise aeration, hold feed, check DO and ammonia"],
        ],
      },
    },
    {
      heading: "What should you do when shrimp rise to the surface?",
      body: ["Immediately run all paddlewheels that are safe to operate, hold feed and measure DO and ammonia in your pond."],
      ordered: true,
      items: [
        "Check that [all paddlewheels](/resources/kincir-air-aerasi-tambak-udang-vaname) are working. Recheck DO at several points and depths, including near the bottom.",
        "Hold increases to the [feed ration](/resources/vannamei-feeding-rate). Reduce or skip the morning session until DO recovers, shrimp behave normally and [feed trays](/resources/feed-tray-observations) are empty. Decomposing pellets increase oxygen demand.",
        "Check pre-dawn DO and ammonia. If the bottom is dirty, gently siphon the sludge to avoid stirring up sediment.",
        "If needed and safe, screened replacement water with similar temperature, pH and salinity is available, exchange about 10-20% of the water in stages according to readings. Avoid a full exchange. Isolate the pond if you suspect infection and get technical advice before discharging water.",
        "Contact a technician immediately if DO remains low, shrimp keep surfacing, physical signs appear or mortality rises. Do not wait for the example mortality guide to be reached.",
      ],
    },
    {
      heading: "How can you prevent shrimp from surfacing every morning?",
      body: [
        "Increase night-time aeration when plankton is dense or the weather is cloudy or rainy, match stocking density to aeration capacity, and record pre-dawn DO daily.",
        "Check [water colour and clarity](/resources/shrimp-pond-water-colour-algae). Aim for Secchi depth of 30-40 cm in plankton-coloured water; dark water with Secchi depth below 30 cm may signal a dense bloom. Cloud cover reduces photosynthesis, leaving less oxygen stored for the night.",
        "Use 1 HP of aeration per 125-250 kg of peak biomass as an operating guide, adjusting for aerator efficiency and measured DO. Prepare backup aeration, siphon regularly, check trays to avoid overfeeding and compare [water quality trends](/resources/water-quality-trends) each morning to spot declining DO early.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record pre-dawn DO, ammonia, feed tray observations and daily mortality for each pond in Shrimply, along with pH, water colour and Secchi depth. Compare them with the previous 3-5 days. Orson helps you read the trends so a gradual fall in pre-dawn DO is visible before your shrimp start surfacing. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "Do shrimp always surface because of low DO?", answer: "Not always. Ammonia, H2S, a plankton crash and gill problems or infection may also drive shrimp to the bank. Check DO and ammonia, then watch the shrimp's response." },
    { question: "When should paddlewheels be started earlier?", answer: "Before dawn, especially on cloudy or rainy nights or when plankton is dense. Monitor DO and increase aeration as needed." },
    { question: "Can you keep feeding as usual?", answer: "Hold feed increases, reduce or skip the morning session until DO recovers, shrimp behave normally and feed trays are empty." },
    { question: "What readings are warning signs?", answer: "DO below 4 mg/L is dangerous, and shrimp most often surface below 3 mg/L. Watch for NH3-N at or above 0.05 mg/L and TAN at or above 0.5 mg/L. 10 or more deaths per day for 3 consecutive days is an example warning guide, depending on pond size." },
    { question: "What is the target pre-dawn DO?", answer: "Aim for pre-dawn DO above 5 mg/L. Watch 4-5 mg/L, below 4 mg/L is dangerous and below 3 mg/L often coincides with surfacing." },
  ],
};
