import type { ResourceArticle } from "../resourceLibrary";
import { moltingImage, moltingSources } from "../vannameiMolting";

export const article: ResourceArticle = {
  slug: "udang-vaname-moulting",
  section: "Growth and Sampling",
  label: "Growth & Stocking Density",
  title: "Why do vannamei shrimp die during molting and have soft shells?",
  seoTitle: "Vannamei Shrimp Molting: Signs and How to Prevent Losses",
  description:
    "Cut vannamei feed by 30–50% on molting day, aim for pH 8.0–8.3, and check potassium and magnesium if shells stay soft, especially at salinity below 15 ppt.",
  quickAnswer:
    "Cut vannamei feed by 30–50% on molting day because shrimp eat less for 3–5 days around the molt.",
  readTime: "4 min read",
  updatedAt: "2026-11-25",
  image: {
    ...moltingImage,
    alt: "Illustration of a newly molted vannamei shrimp beside its empty shell on a pond floor",
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Growth & Sampling Software", href: "/shrimp-growth-sampling-software" },
  relatedArticleSlugs: ["vannamei-water-quality-parameters", "vannamei-feeding-rate"],
  tags: ["vannamei shrimp molting", "soft shells", "shrimp deaths during molting"],
  takeaways: [
    "Cut feed by 30–50% on mass molting day and check for leftovers on feed trays.",
    "Check oxygen before dawn and aim to keep pH stable at 8.0–8.3.",
    "Test mineral levels if shells stay soft, especially below 15 ppt.",
  ],
  keyTakeaways: [
    "On vannamei shrimp mass molting day, cut feed by 30–50% because your shrimp eat less for 3–5 days around the molt.",
    "Measure dissolved oxygen before dawn on a mass molting night because it is often lowest then.",
    "Use pH 8.0–8.3 as a working target during molting.",
    "If shells stay soft past the hardening period, test potassium and magnesium, especially if your pond salinity is below 15 ppt.",
  ],
  sections: [
    {
      heading: "What is molting in vannamei shrimp?",
      body: [
        "Molting is the shedding of the outer shell (exoskeleton) so shrimp can grow, and shrimp are most vulnerable just after molting while the new shell is still soft.",
        "The shrimp slips out of its old shell. The new shell hardens over several hours to a few days. During this time, shrimp tend to hide and move less.",
        "Once shells harden, use the [vannamei growth chart](/resources/vannamei-growth-chart) to compare sample weights with the pond’s growth trend.",
      ],
    },
    {
      heading: "What are the signs that shrimp are about to molt?",
      body: [
        "Shrimp may start eating less before molting and become less active. Reduced feeding can last 3–5 days around the molt, and many empty shells appear after mass molting.",
        "On mass molting day, cut the daily ration by 30–50% and check feed trays at each feeding. Raise the ration gradually as intake recovers, using the [vannamei feeding table](/resources/vannamei-feeding-rate) as a guide.",
      ],
      items: [
        "Appetite falls and more feed remains on the trays.",
        "Empty shells appear on the surface or pond floor.",
        "Some shrimp move less or gather near the pond edge. If they gather, check oxygen promptly.",
      ],
    },
    {
      heading: "Why do shrimp die during molting?",
      body: [
        "Low potassium or magnesium and low dissolved oxygen (DO) can make shrimp more likely to die while their new shells are still soft.",
        "Check for mineral shortfalls in low-salinity ponds in particular. Other shrimp may also attack a freshly molted shrimp, which can trigger [vannamei shrimp cannibalism](/resources/udang-vaname-kanibal) in the pond.",
        "Maximize aeration at night during mass molting. Measure DO before dawn, when it is often lowest, and recheck after increasing aeration. Compare readings with the [pond water quality guide](/resources/vannamei-water-quality-parameters).",
      ],
    },
    {
      heading: "What pH is best for shrimp molting?",
      body: [
        "Use pH 8.0–8.3 as a working target during molting because pH above 8.5 can interfere with molting.",
        "Alkalinity helps buffer pH changes. Check pH in the morning and afternoon to see how much it shifts. Large swings can stress shrimp and disrupt synchronized molting. If pH swings widely, check alkalinity before making corrections.",
      ],
    },
    {
      heading: "How do you deal with soft shells in shrimp?",
      body: [
        "If shells stay soft beyond the hardening period, test mineral levels, especially below 15 ppt, and add potassium or magnesium if the results show a shortfall.",
        "A soft shell right after molting is normal. If deaths rise or shells stay soft, ask a farm technician or aquatic animal health specialist to investigate.",
      ],
      ordered: true,
      items: [
        "Measure salinity and test water potassium (K), magnesium (Mg), and calcium (Ca).",
        "Add minerals based on test results and pond needs, then test again.",
        "Keep pH at 8.0–8.3 and maintain adequate DO until shells harden.",
      ],
      table: {
        caption: "Vannamei shrimp molting reference table",
        columns: ["What to check", "Reference"],
        rows: [
          ["Feed cut on molting day", "30–50%"],
          ["Reduced feeding", "3–5 days around molting, before and after the molt"],
          ["Target pH during molting", "8.0–8.3"],
          ["pH that can interfere with molting", ">8.5"],
          ["Salinity at which to check K/Mg needs", "<15 ppt"],
        ],
      },
    },
  ],
  checklist: [
    "Record molt timing, shell condition, and feed leftovers at each feeding.",
    "Check pH morning and afternoon and DO before dawn during mass molting.",
    "Check salinity and test mineral levels before adding minerals.",
  ],
  faqs: [
    {
      question: "Do all shrimp molt at the same time?",
      answer: "Not always. When many shrimp molt together, cut feed by 30–50% that day and monitor feed trays for 3–5 days around the molt.",
    },
    {
      question: "Can you harvest shrimp during molting?",
      answer: "Delay harvest during mass molting because soft shells damage easily and the sale price can drop.",
    },
    {
      question: "What are the signs of a failed molt?",
      answer: "A dead shrimp with part of its old shell still attached may have failed to molt. Check mineral levels and DO to look for the cause.",
    },
  ],
  sources: moltingSources,
};
