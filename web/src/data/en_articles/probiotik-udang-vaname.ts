import type { ResourceArticle } from "../resourceLibrary";
import { vannameiProbioticsBase } from "../vannameiProbiotics";

export const article: ResourceArticle = {
  ...vannameiProbioticsBase("", "Farm worker pouring a brown probiotic mix from a bucket at a shrimp pond"),
  section: "Water, Health, and Risk",
  label: "Water Quality",
  title: "How do I use probiotics for vannamei shrimp?",
  seoTitle: "Vannamei Shrimp Probiotics: Types, Dose and Use",
  description: "Vannamei shrimp probiotics can be fermented with molasses for 24 hours when the label calls for it. Learn about Bacillus, Lactobacillus, and label dosing.",
  quickAnswer: "Bacillus and Lactobacillus probiotics for vannamei shrimp pond water are fermented with molasses for 24 hours before use when the product label calls for it.",
  intro: "Each time you use a probiotic, log the product, label dose, fermentation time, and application date in the operational notes of your pond’s Shrimply water quality log. Measure dissolved oxygen (DO) and ammonia before and after application at the same time of day. Compare the readings for each pond to see whether DO rose or ammonia fell. Log changes in feeding, aeration, or water exchange because they can also affect the readings.",
  readTime: "4 min read",
  authorBlockLabel: "Author and Expert Review",
  relatedFeature: { href: "/vannamei-shrimp-farming-app", label: "Vannamei shrimp farming app" },
  takeaways: [
    "Check the intended use, bacterial types, and concentration on the label.",
    "Compare DO and ammonia before and after application.",
  ],
  keyTakeaways: [
    "Bacillus and Lactobacillus are common probiotics for vannamei shrimp. For water products, ferment with molasses for 24 hours before applying if the label calls for it.",
    "Follow the dose on the product label, since bacterial concentrations differ by product.",
    "A suitable probiotic can help suppress Vibrio, break down leftover feed, and control ammonia to support your pond’s water quality.",
    "Culture Bacillus for a saline pond in clean seawater with no active chlorine, salinity close to the pond, molasses and strong aeration for about 24 hours as the label directs.",
    "Probiotics are used for prevention and do not replace antibiotics when they are needed for treatment.",
  ],
  sections: [
    {
      heading: "What do probiotics do for vannamei shrimp?",
      body: [
        "A suitable probiotic can help suppress harmful Vibrio, break down leftover feed, and support pond water quality.",
        "Water probiotics work in your pond. Beneficial bacteria compete with Vibrio for space and food. Some break down organic matter and some help control ammonia. As leftover feed breaks down, it can also release ammonia, so keep checking [water quality parameters](/resources/vannamei-water-quality-parameters), especially DO and ammonia.",
        "Feed probiotics are eaten with the feed and support your shrimp’s gut health. Both types are used for prevention and routine management.",
      ],
    },
    {
      heading: "What types of probiotics are used in shrimp ponds?",
      body: [
        "Bacillus and Lactobacillus are common bacteria used as probiotics for vannamei shrimp.",
        "Some Bacillus types produce enzymes that help break down organic waste. Lactobacillus produces lactic acid and is often used to support gut health. Check the label because different bacteria can do different jobs.",
        "Look for the bacterial names and the CFU (colony-forming units) per gram or millilitre. CFU estimates how many live bacteria can form colonies. This tells you the concentration in the product. Use the directions to find the dose.",
      ],
    },
    {
      heading: "How do I ferment shrimp pond probiotics correctly?",
      body: [
        "Ferment water probiotics with molasses for 24 hours before application when the product label calls for that method.",
        "The sugar in molasses supplies energy. The fermentation period gives the bacteria time to become active and multiply. Apply products labelled for direct use as directed.",
      ],
      ordered: true,
      items: [
        "Mix the probiotic, molasses, and clean water in the amounts listed on the label.",
        "Cover the container and follow the label for aeration.",
        "Leave the mix for 24 hours if the label specifies that time.",
        "Spread it evenly across your pond as directed.",
      ],
    },
    {
      heading: "How do I culture Bacillus in seawater correctly?",
      body: [
        "Bacillus can be cultured in seawater for your pond, as long as the commercial product is meant to be cultured and its label allows this method. Bacillus tolerates salinity from 0 to 35 ppt, so the key point is not seawater or freshwater alone, it is keeping the culture water salinity close to the pond it will go into.",
        "Bacteria cultured in freshwater and then applied straight into a high salinity pond can suffer osmotic shock, sudden stress from a large salinity difference. For a brackish or seawater pond, culture from the start in clean seawater with salinity close to your pond, rather than culturing in freshwater and moving them suddenly.",
        "The culture water must be clean and free of active chlorine, because chlorine can kill the bacteria you are culturing. Do not use chlorinated tap water. Molasses is the carbon source, or food, for the bacteria during culture, and strong aeration throughout the culture keeps oxygen available for the Bacillus.",
      ],
      ordered: true,
      items: [
        "Prepare a clean container and clean seawater with no active chlorine, at a salinity close to your pond.",
        "Add the commercial Bacillus probiotic at the label dose and molasses at the label amount. Do not guess the dose, because concentrations differ by product.",
        "Aerate strongly and continuously during the culture, with the container loosely covered and kept in shade.",
        "Culture for about 24 hours, or for the time stated on your product label.",
        "When the culture is ready, apply it evenly across your pond promptly as directed on the label. Do not store the cultured mix for a long time, because the active bacteria and mix quality can decline.",
        "Measure your pond DO before and after application at the same time of day, and record the result.",
      ],
    },
    {
      heading: "How much probiotic should I use in a shrimp pond?",
      body: [
        "Use the dose on the label because bacteria concentrations differ by product.",
        "If the label gives a dose per cubic metre of water, use your pond’s water volume. If it gives a dose per kilogram of feed, use the weight of the feed you will mix.",
        "Leftover feed and waste can build up as the crop ages, increasing the organic load. Check your [daily feeding rate](/resources/vannamei-feeding-rate) and water readings before reviewing the application schedule. Stay within the label dose.",
      ],
      table: {
        caption: "Vannamei shrimp probiotic guide",
        compact: true,
        columns: ["Item", "Guidance"],
        rows: [
          ["Bacteria", "Bacillus, Lactobacillus"],
          ["Fermentation", "With molasses, 24 hours before application if the label calls for it"],
          ["Dose", "Follow the label because concentrations differ by product"],
          ["Use", "Prevention and routine management"],
          ["Antibiotics", "Avoid prohibited products and follow destination-market residue limits"],
        ],
      },
    },
    {
      heading: "Can probiotics replace antibiotics?",
      body: [
        "Probiotics help with prevention, but they cannot replace treatment when shrimp are sick and need it.",
        "Export shipments can be refused if they contain prohibited drug residues or exceed the destination market’s residue limits. If your shrimp are sick or mortality rises, ask an aquatic animal health specialist to investigate and check the destination rules before using medicine.",
      ],
    },
    {
      heading: "Record it with Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Record each probiotic application, dose, and the DO and ammonia results per pond in [Shrimply](/vannamei-shrimp-farming-app), and Orson helps you read the trend. [Try it free for up to 10 ponds](/pricing).",
      ],
    },
  ],
  faqs: [
    {
      question: "How often should I apply probiotics to a shrimp pond?",
      answer: "Follow the label schedule throughout the crop. After water exchange or when leftover feed and waste build up, check water quality and the product directions before adding another application.",
    },
    {
      question: "Can I mix probiotics into shrimp feed?",
      answer: "Yes, if the label allows feed use. Apply to water or mix into feed as directed. For water products that require molasses fermentation, use 24 hours if that is the time on the label.",
    },
    {
      question: "Are probiotics safe for vannamei shrimp?",
      answer: "Bacillus or Lactobacillus products intended for vannamei can be used for prevention when you follow the label. Check DO and ammonia after applying them to see how your pond responds.",
    },
    {
      question: "Can Bacillus be cultured in seawater?",
      answer: "Yes, if the commercial product is meant to be cultured and the label allows it. Use clean seawater with no active chlorine at a salinity close to your pond, add molasses as the label directs, aerate strongly for about 24 hours, then apply evenly and promptly. Avoid culturing in freshwater and applying straight into a high salinity pond, because the bacteria can suffer osmotic shock.",
    },
  ],
};
