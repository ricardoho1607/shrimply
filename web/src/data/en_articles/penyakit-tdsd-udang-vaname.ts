import type { ResourceArticle } from "../resourceLibrary";
import { tdsdResource } from "../tdsdResource";

export const article: ResourceArticle = {
  ...tdsdResource,
  section: "Water, Health, and Risk",
  label: "Disease Risk",
  authorBlockLabel: "Author",
  title: "What is TDSD in vannamei shrimp and how can you prevent it?",
  seoTitle: "TDSD in Vannamei Shrimp: Signs and Prevention",
  description: "TDSD affects vannamei postlarvae at PL2-PL7. Mortality can reach 60% by day 2 and exceed 90% by day 3. Learn which signs to check and what PCR test to request.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["TDSD (translucent post-larvae disease) affects vannamei shrimp at PL2-PL7 and can kill more than 90% of a batch within 3 days of the first signs."],
  readTime: "4 min read",
  tags: ["TDSD", "TPD", "Vibrio parahaemolyticus", "PL2-PL7"],
  image: { ...tdsdResource.image, alt: "TDSD in vannamei shrimp at PL2-PL7, glassy appearance, mortality by days 2 and 3 and PCR testing" },
  relatedFeature: { label: "Shrimp disease alerts", href: "/features/disease-alerts" },
  keyTakeaways: [
    "Vannamei shrimp face the greatest TDSD risk at PL2-PL7. PL age starts at the postlarval stage, regardless of the stocking date.",
    "From the first signs, mortality can reach 60% by day 2 and exceed 90% by day 3.",
    "Check each batch’s SPF and PCR records. Isolate suspected cases immediately and contact a lab.",
  ],
  sections: [
    {
      heading: "What are the first signs of TDSD in vannamei postlarvae?",
      body: [
        "Postlarvae look glassy, the digestive gland (hepatopancreas) turns pale and the gut looks empty. They swim weakly, may sink to the bottom and may stop feeding.",
        "If they gather at the edges, check dissolved oxygen (DO) too. Signs alone cannot confirm the cause. Ask the lab about TPD, the abbreviation NACA uses for this disease.",
      ],
    },
    {
      heading: "What causes TDSD?",
      body: [
        "One cause is a strain of Vibrio parahaemolyticus (VpTPD) carrying genes for VHVP-1 and VHVP-2. Damage to the digestive gland and gut makes the digestive tract look clear.",
        "Strains causing [EMS/AHPND](/resources/ems-ahpnd-vibrio-udang-vaname) carry the pirAB toxin genes. The signs can overlap, so request a TPD-specific PCR test from a laboratory. NACA reports hatchery outbreaks in China in 2020 and Vietnam in 2023.",
      ],
    },
    {
      heading: "How fast can TDSD kill postlarvae?",
      body: [
        "NACA reports that cumulative mortality can reach 60% by day 2 and exceed 90% by day 3. Count the first day you see signs as day 1.",
        "For a batch of 100,000 postlarvae, 100,000 × 60% = 60,000 deaths by day 2. By day 3, more than 90,000 have died and fewer than 10,000 remain. Both totals use the original batch size, so do not add them together.",
        "Waiting another day for confirmation could cost almost the whole batch. Isolate the batch while you wait for results and [track daily deaths](/resources/shrimp-mortality-tracking).",
      ],
      table: {
        compact: true,
        caption: "TDSD in vannamei shrimp, key facts",
        columns: ["What to check", "Key facts"],
        rows: [
          ["Typical signs", "Glassy body, pale digestive gland, apparently empty gut"],
          ["Main risk stage", "PL2-PL7"],
          ["Mortality by day 2", "60%"],
          ["Mortality by day 3", "More than 90%"],
          ["Cause", "VpTPD carrying genes for VHVP-1 and VHVP-2"],
          ["Confirmation", "Laboratory PCR test specific to TPD"],
        ],
      },
    },
    {
      heading: "How can farms and hatcheries prevent TDSD?",
      body: [
        "When [choosing postlarvae](/resources/cara-memilih-benur-vaname), ask the hatchery for specific pathogen free (SPF) documents and the batch PCR report. Match the batch code and date. Check that the lab tested for TPD because SPF covers only the pathogens listed.",
        "If you normally stock PL8, the main PL2-PL7 risk period usually falls in the hatchery. Those documents are your first line of defence. Watch feeding and deaths closely in the first days after stocking.",
        "Quarantine new batches. Keep batches separate and dedicate equipment to each pond because water on gear can carry bacteria. Clean and disinfect the equipment. Match [stocking density](/resources/vannamei-stocking-density) to aeration and monitor [water quality](/resources/vannamei-water-quality-parameters), especially DO and pH.",
        "Follow the label if using probiotics. Avoid relying on antibiotics or products promising a cure.",
      ],
    },
    {
      heading: "What should you do if TDSD is detected in your pond?",
      body: [
        "Stop production in the affected unit and isolate the pond completely. Stop moving shrimp, water and equipment. Keep untreated water out of shared drains.",
        "Contact your local aquatic animal health authority. Once confirmed, follow its instructions for destroying infected stock, treating water and disinfecting all facilities before restarting.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record each pond’s postlarval batch, daily deaths and DO in Shrimply from day one. Add PL age, stocking date, SPF document reference and PCR result to your pond notes. Track appetite and pH too. Ask Orson to compare spikes in deaths with PL age and stocking date. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "Is TDSD the same as AHPND or EMS?",
      answer: "No. VpTPD carries genes for VHVP-1 and VHVP-2. AHPND strains carry the pirAB toxin genes.",
    },
    {
      question: "Which age is most at risk?",
      answer: "PL2-PL7. PL age counts from the start of the postlarval stage, regardless of when you stock.",
    },
    {
      question: "Can TDSD be treated?",
      answer: "No specific medicine has been shown to stop TDSD once signs appear.",
    },
    {
      question: "What should I do if TDSD is detected?",
      answer: "Isolate the pond, stop production and contact the local authority. Mortality can reach 60% by day 2 and exceed 90% by day 3 from the first signs.",
    },
    {
      question: "Are PL8 postlarvae safe from TDSD?",
      answer: "PL8 does not guarantee immunity. Check the hatchery’s batch PCR report and monitor closely after stocking.",
    },
  ],
};
