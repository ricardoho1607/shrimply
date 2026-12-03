import type { ResourceArticle } from "../resourceLibrary";
import { brackishWaterResource } from "../vannameiBrackishWater";

export const article: ResourceArticle = {
  ...brackishWaterResource,
  section: "Water, Health, and Risk",
  label: "Water Quality",
  title: "Can vannamei shrimp live in low-salinity brackish water and through the rainy season?",
  seoTitle: "Vannamei Shrimp in Brackish Water and Rain",
  description: "Vannamei shrimp grow best at 10-25 ppt and can be farmed at 5-25 ppt with mineral adjustments. Keep alkalinity at 100-160 mg/L to help steady pH during rain.",
  quickAnswer: "Vannamei shrimp grow best at 10-25 ppt and can be farmed in brackish water at 5-25 ppt with mineral adjustments.",
  readTime: "4 min read",
  authorBlockLabel: "Author and Expert Review",
  relatedFeature: { label: "Water quality monitoring", href: "/features/water-quality-monitoring" },
  takeaways: [],
  keyTakeaways: [
    "Vannamei shrimp in brackish water grow best at 10-25 ppt, and 5-25 ppt is workable with mineral adjustments.",
    "Below 15 ppt, test potassium (K), magnesium (Mg), and calcium (Ca), then correct any shortfalls to support molting.",
    "Keep alkalinity at 100-160 mg/L to steady pH, especially during the rainy season.",
    "After heavy rain, check pH, DO, and salinity, skim off any separate surface freshwater layer, and hold feed increases until the water stabilizes.",
    "Salinity, pH, and DO can drop suddenly during heavy rain, so keep aeration running.",
  ],
  sections: [
    {
      heading: "What is the optimal salinity for vannamei shrimp?",
      body: [
        "The optimal grow-out salinity for vannamei shrimp is 10-25 ppt, and brackish water at 5-25 ppt can be used with mineral adjustments.",
        "MPEDA uses 10-25 ppt as a grow-out guide. The condition of your postlarvae, your water source, and mineral balance also affect whether your pond is suitable. If the hatchery and pond water differ widely in salinity, measure both and adjust the postlarvae’s water gradually before stocking. This is called acclimation.",
        "Shrimp regulate the salts in their bodies through their gills. When salinity changes suddenly, they use more energy to keep their salt levels steady and become stressed. A gradual change gives them time to adjust. Compare your readings with the [vannamei pond water quality guide](/resources/vannamei-water-quality-parameters).",
      ],
      table: {
        compact: true,
        caption: "Salinity and rainy-season reference table",
        columns: ["Item", "Guide"],
        rows: [
          ["Optimal salinity", "10-25 ppt"],
          ["Brackish-water range for farming", "5-25 ppt with mineral adjustments"],
          ["Minerals to check below 15 ppt", "K, Mg, Ca. Supplement according to test results."],
          ["Alkalinity", "100-160 mg/L as CaCO₃"],
          ["Rainy-season risk", "Sudden drops in salinity, pH, and DO"],
        ],
      },
    },
    {
      heading: "Which minerals can run low at low salinity?",
      body: [
        "Below 15 ppt, test potassium (K), magnesium (Mg), and calcium (Ca), then correct any measured shortfalls to support molting.",
        "Potassium helps shrimp regulate salts. Calcium helps harden the new shell, and magnesium supports shell formation. A mineral imbalance can disrupt molting or leave the shell soft for longer. Soft-shell shrimp are more likely to die or be eaten by other shrimp.",
        "Test the source and pond water before stocking. Test again after heavy rain or a water exchange, and if many shrimp stay soft-shelled. Mineral levels depend on the water source. If a test shows a shortfall, choose an aquaculture mineral product based on the result and label directions, add it gradually, and retest before adding more.",
      ],
    },
    {
      heading: "What happens to a shrimp pond during the rainy season?",
      body: [
        "Heavy rain can cause sudden drops in salinity, pH, and dissolved oxygen (DO), stressing shrimp and making them more vulnerable to illness.",
        "Fresher rainwater is usually lighter and can form a surface layer. It dilutes salt and the pond’s pH buffer, while runoff from the banks can carry acids. Layering can limit oxygen supply to the bottom, and bacteria breaking down uneaten feed also use oxygen.",
      ],
      ordered: true,
      items: [
        "Keep aeration running so your shrimp get oxygen.",
        "Check pH, DO, and salinity near the surface and bottom after rain. If a freshwater layer is still separate, skim it through a suitable surface outlet without overdraining the pond, then recheck.",
        "Hold feed increases until water conditions stabilize and your shrimp feed normally again. Check the feeding tray for leftovers so decomposition does not add to oxygen demand.",
      ],
    },
    {
      heading: "What alkalinity should you maintain in a shrimp pond?",
      body: [
        "Keep alkalinity at 100-160 mg/L as CaCO₃ to steady pH, especially during the rainy season.",
        "Alkalinity is the water’s reserve for neutralizing acids. When the reserve is low, dilution and runoff can make pH drop more easily. With enough alkalinity, pH usually changes less.",
        "If the test is below the target, use agricultural lime (calcium carbonate) suited to your pond conditions and follow the product directions. Add it gradually, then retest alkalinity and pH before adding more.",
        "Open Water Quality in Shrimply and log salinity, pH, DO, and alkalinity for each pond every day. Compare readings before and after rain so you can [read your pond water quality trends](/resources/water-quality-trends) and spot a drop before shrimp show signs of stress.",
      ],
    },
  ],
  example: {
    title: "Worked salinity calculation",
    paragraphs: [
      "Ppt means parts per thousand. In brackish water, 5 ppt is about 5 grams of dissolved salt per liter, and 10-25 ppt is about 10-25 grams per liter. In 1 m³ of water (1,000 liters), 10 ppt is therefore about 10 kg of dissolved salt and 25 ppt about 25 kg.",
      "Rainwater at nearly 0 ppt adds water with almost no salt. If the freshwater layer stays in the pond, the surface can quickly become much less salty. Once it mixes, the average salinity falls. If about 10 kg of salt is now spread through more than 1,000 liters, the result is less than 10 grams per liter.",
    ],
  },
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record salinity, pH, DO, and alkalinity per pond in Shrimply, and Orson helps you read the trend. Try it free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "View Shrimply plans" },
  },
  faqs: [
    {
      question: "What should you do after heavy rain at a shrimp pond?",
      answer: "Check pH, DO, and salinity near the surface and bottom, skim off any separate freshwater layer, and hold feed increases until the water stabilizes. During the rainy season, keep alkalinity at 100-160 mg/L as CaCO₃.",
    },
    {
      question: "Why do shrimp often die after rain?",
      answer: "Low DO, falling pH, and sudden salinity changes can happen together, making it harder for shrimp to breathe and increasing stress. If deaths continue, recheck the water and contact an aquaculture technician to find the cause.",
    },
    {
      question: "Can vannamei shrimp be farmed far from the sea?",
      answer: "Yes, in brackish water at 5-25 ppt, with 10-25 ppt as the optimal range. Change salinity gradually and test K, Mg, and Ca, especially below 15 ppt, then correct any shortfalls.",
    },
  ],
};
