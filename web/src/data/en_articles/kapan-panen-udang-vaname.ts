import type { ResourceArticle } from "../resourceLibrary";
import { harvestImage, harvestSources } from "../vannameiHarvestReferences";

const quickAnswer = "Harvest vannamei shrimp at 90-120 days, when they average 16-20 grams each, depending on your target size.";

export const article: ResourceArticle = {
  slug: "kapan-panen-udang-vaname",
  section: "Harvest and Finance",
  label: "Harvest and Finance",
  title: "When to Harvest Vannamei Shrimp: Size and Method",
  seoTitle: "When to Harvest Vannamei Shrimp: Size and Method",
  heading: "When should I harvest vannamei shrimp and at what size?",
  description: "When to harvest vannamei shrimp? Aim for 90-120 days and 16-20 grams each. Compare partial and final harvests, check shells, and avoid harvesting at moult.",
  readTime: "3 min read",
  quickAnswerLabel: "Quick Answer",
  tags: [
    "when to harvest vannamei shrimp",
    "shrimp harvest size",
    "how to harvest vannamei shrimp"
  ],
  relatedFeature: {
    label: "How do I record partial and final harvests?",
    href: "/resources/shrimp-harvest-tracking"
  },
  relatedLinks: [
    {
      href: "/resources/shrimp-harvest-tracking",
      label: "How do I record partial and final harvests?",
      description: "Record actual weights and sizes for each harvest."
    },
    {
      href: "/resources/vannamei-growth-chart",
      label: "How do I read my shrimp weight trend?",
      description: "Compare weekly samples before setting a harvest date."
    },
    {
      href: "/resources/vannamei-stocking-density",
      label: "What stocking density suits my pond?",
      description: "Check how stocking density, biomass, and oxygen affect your pond."
    }
  ],
  takeaways: [quickAnswer],
  keyTakeaways: [
    "To decide when to harvest vannamei shrimp, check size from your sample weights. For example, 20 g shrimp are size 50 because 1,000 g divided by 20 g gives 50 shrimp per kg.",
    "Use 90–120 days and an average weight of 16–20 g per shrimp as a guide before choosing a harvest date.",
    "Choose partial harvest if some shrimp have reached your target size and you need to reduce crowding.",
    "Delay harvest during mass moulting because the shells are still soft and easily damaged.",
  ],
  sections: [
    {
      heading: "When are vannamei shrimp ready to harvest?",
      body: [
        "Vannamei shrimp are ready at 90-120 days when they average 16-20 grams each or reach your target size.",
        "Before you set a date, sample shrimp from several spots in your pond. Divide the total sample weight by the number of shrimp to get average body weight (ABW). Count days from stocking. Two ponds of the same age can grow at different rates because feed and water conditions vary. Compare your ABW and the spread of sizes with what your buyer wants."
      ]
    },
    {
      heading: "What is the difference between partial and final harvest?",
      body: [
        "A partial harvest takes out some of the larger shrimp to ease crowding, and a final harvest empties the pond at the end of the crop.",
        "Go partial if some shrimp are already at target, especially if sizes vary or biomass is putting pressure on dissolved oxygen (DO). Lifting some biomass leaves fewer shrimp using oxygen. Check DO again and adjust feed to the remaining biomass. Go for a final harvest when samples across your pond match the target size."
      ]
    },
    {
      heading: "Can I harvest shrimp while they are moulting?",
      body: [
        "Avoid harvesting during mass moulting because freshly moulted shells are soft and easily damaged.",
        "The new shell needs time to harden after moulting. Sample for shell hardness before booking the harvest. If many shells are still soft, wait 1-2 days and check again before confirming the date."
      ]
    },
    {
      heading: "How do I harvest vannamei shrimp properly?",
      body: [
        "Drain gradually, catch the shrimp, then sort, wash, and pack them quickly.",
        "Get your nets, clean containers, and ice ready first. For final harvest, lower the water gradually so shrimp do not suddenly crowd into shallow water. For partial harvest, take the planned amount while keeping water and aeration for the shrimp left in your pond. Sort by size, rinse with clean water, and chill and pack promptly to keep the shrimp cold and slow loss of quality."
      ]
    },
    {
      heading: "Vannamei shrimp harvest benchmarks",
      body: [
        "Use 90-120 days and an average of 16-20 grams per shrimp as a guide when you sample your pond."
      ],
      table: {
        compact: true,
        caption: "Vannamei shrimp harvest benchmarks",
        columns: [
          "Check",
          "Benchmark"
        ],
        rows: [
          [
            "Harvest age",
            "90-120 days"
          ],
          [
            "Average weight",
            "16-20 grams each"
          ],
          [
            "Pre-harvest check",
            "Shell hardness in the sample"
          ],
          [
            "Avoid",
            "Mass moulting days"
          ],
          [
            "Draining",
            "Gradually"
          ]
        ]
      },
      noteLabel: "Worked example from Shrimply",
      note: "Size means shrimp per kilogram. Divide 1,000 grams by the weight of one shrimp. At 20 grams, that's size 50. At 16 grams, that's about size 62 (the calculation gives 62.5 shrimp/kg). So 16-20 grams is about size 50-62. Record sampled ABW in Shrimply each week and look for it to approach 16-20 grams before you set a harvest date."
    }
  ],
  checklist: [],
  faqs: [
    {
      question: "What age and weight should I aim for at harvest?",
      answer: quickAnswer
    },
    {
      question: "What should I check before harvesting shrimp?",
      answer: "Check shell hardness, make sure your shrimp are clear of mass moulting, and weigh a sample first."
    },
    {
      question: "When should I do a partial harvest?",
      answer: "When some shrimp have reached your target size and you need to reduce crowding."
    },
    {
      question: "Why should I avoid draining the pond suddenly?",
      answer: "Draining gradually reduces stress as shrimp collect in shallow water. Sort, wash, and chill promptly to preserve flesh quality."
    }
  ],
  image: {
    ...harvestImage,
    alt: "Illustration of vannamei shrimp being harvested with a net and basket at the pond edge",
  },
  sources: harvestSources,
};
