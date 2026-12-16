import type { ResourceArticle } from "../resourceLibrary";
import { vannameiSeedSelectionBase } from "../vannameiSeedSelection";

const quickAnswer = "Good vannamei seed consists of active, uniform SPF (specific pathogen free) postlarvae at PL10-PL12 that are at least 0.8 cm long.";

export const article: ResourceArticle = {
  ...vannameiSeedSelectionBase("", "Close-up of tiny vannamei postlarvae in a clear sample container"),
  section: "Farm Management",
  label: "Vannamei seed",
  title: "How do I choose good vannamei shrimp seed?",
  seoTitle: "How to Choose Vannamei Shrimp Seed: SPF and PL10",
  description: "Choose active, uniform SPF vannamei shrimp seed at PL10-PL12 and at least 0.8 cm long, then acclimatise the postlarvae gradually for 2-3 hours before stocking.",
  quickAnswer,
  intro: "In Shrimply, record the hatchery and PL stage when you start your pond cycle, then add seed length and acclimatisation time to the operational notes in your pond's water quality log. Follow estimated survival and growth from sampling so you can spot early when a batch falls behind.",
  readTime: "3 min read",
  authorBlockLabel: "Author and Expert Review",
  relatedFeature: { href: "/vannamei-shrimp-farming-app", label: "Vannamei shrimp farming app" },
  takeaways: [
    "Ask for the hatchery certificate and the PCR report for the batch you are buying.",
    "Measure the temperature and salinity of the shipping water and pond water before stocking.",
  ],
  keyTakeaways: [
    "When choosing vannamei shrimp seed, look for active, uniform SPF postlarvae at PL10–PL12 that are at least 0.8 cm long.",
    "Ask for the hatchery certificate and the PCR report for the batch you are buying, because healthy-looking seed can still carry pathogens.",
    "Match temperature and salinity gradually before stocking. Allow 2–3 hours as a guide if the shipping water and your pond water are close.",
    "Record seed source, PL stage, and acclimatisation time by pond in Shrimply.",
  ],
  sections: [
    {
      heading: "What is SPF shrimp seed?",
      body: [
        "SPF shrimp seed comes from broodstock tested free of specific pathogens, and the seed batch is checked by PCR.",
        "SPF status tells you which pathogens are monitored in the broodstock. Seed sold without documents may look the same because you cannot see pathogens in the colour or movement of the shrimp. Ask for the hatchery certificate and the PCR report for the batch you plan to buy. Check the date, batch code and list of pathogens tested. PCR looks for genetic material from the target pathogens, so the result applies to the samples and pathogens tested.",
        "Check that the batch PCR report covers [white spot syndrome virus (WSSV)](/resources/white-spot-syndrome-virus-shrimp).",
        "[What is EHP disease in vannamei shrimp?](/resources/ehp-shrimp-disease)",
        "[What is TDSD in vannamei shrimp and how can you prevent it?](/resources/penyakit-tdsd-udang-vaname)",
      ],
    },
    {
      heading: "What size shrimp seed is ready for stocking?",
      body: [
        "Stock PL10-PL12 postlarvae that are at least 0.8 cm long.",
        "PL means postlarva, the stage after the larval stage. The number counts the days since the shrimp reached that stage. Very young or small postlarvae are less able to control the salt balance in their bodies when they move to new water. They are more prone to stress in transit and on arrival in your pond, so fewer may survive. After checking the PL stage and length, calculate [stocking density](/resources/vannamei-stocking-density) based on your pond's capacity.",
      ],
    },
    {
      heading: "What does healthy vannamei shrimp seed look like?",
      body: [
        "Healthy postlarvae swim actively against a current, are similar in size and have clear bodies without deformities.",
        "Take a sample at the hatchery or from a bag on arrival. Check these signs in a clear container.",
      ],
      items: [
        "Create a gentle current. See whether the postlarvae swim actively against it.",
        "Compare their lengths. Most of the postlarvae should be similar in size.",
        "Look at body colour. Look for clear bodies without cloudy white areas.",
        "Check the gut. A visibly full gut shows that the postlarvae have recently eaten.",
        "Check their shape. Look for bent tails or other deformities.",
      ],
    },
    {
      heading: "How do I acclimatise shrimp seed before stocking?",
      body: [
        "Gradually match temperature and salinity over 2-3 hours before stocking the postlarvae.",
        "Sudden changes make it harder for postlarvae to balance water and salt in their bodies. Measure the [temperature and salinity](/resources/vannamei-water-quality-parameters) of the pond water and shipping water. Use 2-3 hours as a planning estimate when the difference is small. If the difference is large, agree on a longer adjustment with the hatchery before the batch ships.",
      ],
      ordered: true,
      items: [
        "Float the sealed bag in the shade until the shipping water is close to the pond temperature. Check with a thermometer.",
        "Move the postlarvae to an aerated acclimatisation container. Add pond water little by little while measuring salinity until it is close to the pond water.",
        "Once the temperature and salinity are close to the pond water and the postlarvae are still active, release them slowly.",
      ],
    },
    {
      heading: "Checks before buying and stocking",
      body: [],
      table: {
        caption: "Criteria for good vannamei shrimp seed",
        compact: true,
        columns: ["Criterion", "What to check"],
        rows: [
          ["Health status", "SPF + PCR test"],
          ["Stocking stage", "PL10-PL12"],
          ["Minimum length", "0.8 cm"],
          ["Appearance", "Active, uniform, clear, without deformities"],
          ["Acclimatisation", "2-3 hours (gradual temperature and salinity adjustment)"],
        ],
      },
    },
    {
      heading: "Record it with Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Record benur source, PL size, and acclimatisation time per pond in [Shrimply](/vannamei-shrimp-farming-app), and Orson helps you read the trend. [Try it free for up to 10 ponds](/pricing).",
      ],
    },
  ],
  faqs: [
    {
      question: "How much does vannamei shrimp seed cost?",
      answer: "Prices vary by season and hatchery. Ask the hatchery for its current price on the day you buy.",
    },
    {
      question: "Can I stock shrimp seed younger than PL10?",
      answer: "Postlarvae younger than PL10 are more prone to stress. PL10-PL12 is the recommended stocking stage.",
    },
    {
      question: "What should I check when shrimp seed arrives?",
      answer: "Check activity and size uniformity, then match temperature and salinity through 2-3 hours of acclimatisation before stocking.",
    },
  ],
};
