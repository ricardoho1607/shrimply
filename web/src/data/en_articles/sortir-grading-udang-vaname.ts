import type { ResourceArticle } from "../resourceLibrary";
import { shrimpGradingResource } from "../shrimpGradingResource";

export const article: ResourceArticle = {
  ...shrimpGradingResource,
  section: "Harvest and Finance",
  label: "Harvest and Finance",
  authorBlockLabel: "Author and Expert Reviewer",
  title: "How do you sort and grade vannamei shrimp to get a better selling price?",
  seoTitle: "Vannamei Shrimp Grading: U20-U70 Sizes & Sorting Steps",
  description: "Vannamei shrimp grading counts pieces per kg. U30 is 21-30 shrimp/kg (33 g average). See U20-U70 sizes, sorting steps, cold-chain care, and buyer rules.",
  quickAnswerLabel: "Quick Answer",
  takeaways: [
    "Vannamei shrimp grading is based on count per kilogram, where U30 means 21-30 shrimp per kg at an average weight of 33 g per shrimp (at 30/kg), and clean sorting can lift your selling price by an example range of Rp5,000-Rp15,000 per kg depending on the buyer and day.",
  ],
  readTime: "5 min read",
  tags: ["vannamei shrimp grading", "shrimp size U20 U30 U40", "sortir grading udang vaname", "shrimp count per kg"],
  image: {
    ...shrimpGradingResource.image,
    alt: "Vannamei shrimp grading (sortir grading udang vaname) size chart from U20 to U70+ count per kg with 1 kg sample ABW formula",
  },
  relatedFeature: { label: "Shrimp Harvest Tracking Software", href: "/features/shrimp-harvest-tracking" },
  keyTakeaways: [
    "Vannamei shrimp sorting and grading (sortir grading udang vaname) groups harvest shrimp by count per kg, with U30 at 21-30 shrimp/kg and 33 g average weight at 30/kg.",
    "Example price ranges from Indonesian references show clean grading can add Rp5,000-Rp15,000/kg, while mixed lots risk losing Rp15,000-Rp20,000/kg and gaps between sizes can reach Rp20,000-Rp50,000/kg, varying by buyer and day.",
    "Pre-cool shrimp in 0-4°C ice water for 5-10 minutes, weigh a 1 kg sample on a 1 g accuracy digital scale, and finish each 50-100 kg bin in 15-20 minutes.",
    "Stay within the 2-3 shrimp per kg buyer tolerance and re-sort any lot where mixed sizes exceed 30%.",
  ],
  sections: [
    {
      heading: "What is vannamei shrimp grading?",
      body: [
        "Grading is sorting shrimp by count per kilogram, so fewer shrimp per kg means larger shrimp from your pond and a higher price.",
        "You will often see the letter U before a size number, such as U20 or U30. U stands for under, meaning under a set count limit. In Indonesia, farm-gate trading usually counts whole head-on shrimp per kilogram (kg), while some export buyers quote per pound (1 lb is about 0.45 kg), especially for headless shrimp. Always confirm the unit (per kg or per lb), product form (head-on or headless), and exact size brackets with your buyer before you sell.",
        "Why does grading matter to your payout? Buyers pay by size class. If large and small shrimp are mixed in one bin, buyers typically price the whole bin at the smallest size inside it. Checking your [vannamei growth chart](/resources/vannamei-growth-chart) before harvest helps you anticipate which size classes your pond is ready to hit.",
      ],
    },
    {
      heading: "What are the vannamei shrimp size standards in the Indonesian market?",
      body: [
        "Indonesian market grading commonly runs from U20 (20 shrimp or fewer per kg) down to U70+ (more than 60 shrimp per kg), with U30 covering 21-30 shrimp per kg at an average weight of 33 g per shrimp at 30/kg.",
        "To prevent any count from falling into a gap, exact 20 shrimp/kg belongs in U20 (20 or fewer per kg) before U30 starts at 21-30 shrimp/kg. Note that SNI 2728:2018 sets freshness, hygiene, and cold-chain quality standards for fresh shrimp rather than one fixed size table, and individual buyers can use their own count brackets, so always confirm their spec sheet before harvest.",
        "By market channel, exporters generally buy size 30-50 with primary demand in size 30 and 40 (plus U20 for premium export specs). Domestic restaurants, hotels, and supermarkets take most size 50 and 60, while size 70 and 80 usually go to local markets and processors.",
      ],
      table: {
        caption: "Vannamei shrimp size standards per kilogram",
        columns: ["Size class", "Count per kg", "Example average weight / range", "Typical market channel"],
        rows: [
          ["U20", "20 or fewer shrimp/kg", "50 g or more (at 20/kg)", "Premium export and specialty buyers"],
          ["U30", "21-30 shrimp/kg", "33 g per shrimp (at 30/kg)", "Primary export (within export size 30-50)"],
          ["U40", "31-40 shrimp/kg", "25 g per shrimp (at 40/kg)", "Primary export (within export size 30-50)"],
          ["U50", "41-50 shrimp/kg", "20 g per shrimp (at 50/kg)", "Export (size 30-50) and domestic (restaurants, hotels, supermarkets)"],
          ["U60", "51-60 shrimp/kg", "17 g per shrimp (at 60/kg)", "Domestic (restaurants, hotels, supermarkets)"],
          ["U70+", "More than 60 shrimp/kg", "14 g or less (at 70+/kg)", "Local markets and processors (size 70 and 80)"],
          ["Example price lift (not a guarantee)", "Clean sorting & grading", "Rp5,000-Rp15,000 per kg", "Example reference range, varies by buyer and day"],
          ["Example mixed-lot loss & size gap (not a guarantee)", "Unsorted / adjacent classes", "Loss Rp15,000-Rp20,000/kg; size gap Rp20,000-Rp50,000/kg", "Example reference range, varies by buyer and day"],
        ],
      },
      afterTable: "All Rp figures are example ranges from Indonesian industry references and vary by buyer, region, and harvest day, never a price guarantee.",
    },
    {
      heading: "How do you sort and grade vannamei shrimp step by step?",
      body: [
        "Pre-cool shrimp in 0-4°C ice water for 5-10 minutes, remove dead or damaged shrimp, spread a single layer on the grading table, count a 1 kg sample, and finish each 50-100 kg bin within 15-20 minutes.",
        "Speed and cold temperature matter just as much as size. Leaving shrimp at ambient temperature lets spoilage enzymes dull shell colour and soften meat, which can cut your grade even on large counts. Pair this workflow with accurate weighing and buyer slips from the [shrimp harvest tracking guide](/resources/shrimp-harvest-tracking).",
      ],
      ordered: true,
      items: [
        "Pre-cool harvested shrimp in flake ice or iced water at 0-4°C for 5-10 minutes. Rapid chilling slows enzymatic darkening and keeps meat firm.",
        "Remove dead and injured shrimp first. Soft flesh, loose heads, or cracked shells lower the quality score of the entire bin if left mixed in.",
        "Spread shrimp in one thin layer on a clean, well-drained grading table in the shade while wearing clean gloves. A single layer keeps size differences easy to spot and prevents dirty meltwater from pooling.",
        "Weigh a 1 kg sample on a digital scale with 1 g accuracy and count every shrimp to verify the exact size class before labelling.",
        "Sort into insulated bins by size class and physical condition. Keep sorting time to 15-20 minutes per 50-100 kg bin so shrimp temperature stays cold.",
        "Pack each grade with flake ice, label the bin with size class, net weight, harvest date, and pond ID, and move it straight into 0-4°C cold storage.",
      ],
      noteLabel: "Worked calculation",
      note: "Formula: ABW (g) = 1,000 divided by the shrimp count in a 1 kg sample. Examples: 30 shrimp in 1 kg = 1,000 / 30 = 33 g per shrimp (rounded), which fits U30 (21-30/kg). 40 shrimp = 1,000 / 40 = 25 g per shrimp, which fits U40 (31-40/kg). 50 shrimp = 1,000 / 50 = 20 g per shrimp, which fits U50 (41-50/kg). Use this 1 kg sample check before labelling a full 50-100 kg bin so buyer checks stay within the 2-3 shrimp per kg tolerance.",
    },
    {
      heading: "How much can you lose if you sell vannamei shrimp without grading?",
      body: [
        "Selling mixed shrimp without grading risks an example loss range of Rp15,000-Rp20,000 per kg, while the example price gap between size classes can reach Rp20,000-Rp50,000 per kg depending on the buyer and day.",
        "Why is the penalty so steep? Processors and buyers must pay for re-sorting and risk uneven finished packs. When they spot mixed sizes in a bin, they protect their margin by pricing the whole bin at the smallest grade inside. Every Rp range here is an example from Indonesian trade sources and changes by buyer, physical quality, and day, never a guarantee.",
        "Keep two practical rules in mind at handover. First, buyers usually allow a tolerance of 2-3 shrimp per kg from the labelled grade, so check a 1 kg sample before sealing each bin. Second, if more than 30% of a lot is a different size class, re-sort before selling so your larger shrimp earn their own class price. To tighten size uniformity earlier in the crop, you can also review [partial vannamei shrimp harvest](/resources/panen-parsial-udang-vaname).",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record your 1 kg sample count, harvest size class, net weight, physical grade, and buyer price by pond in Shrimply. Ask Orson to read the trend across cycles so you can see how sizing affects each harvest. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "How many shrimp per kg is size 30?",
      answer: "Size 30 or U30 means 21-30 shrimp per kg, with an average weight of 33 g per shrimp at 30/kg.",
    },
    {
      question: "What shrimp sizes do exporters accept?",
      answer: "Exporters generally accept size 30-50 with primary demand in size 30 and 40, while U20 (20 or fewer shrimp per kg) goes to premium export specs depending on the buyer.",
    },
    {
      question: "What is the usual buyer tolerance for shrimp size counts?",
      answer: "Buyers usually allow a tolerance of 2-3 shrimp per kg from the labelled grade. If mixed sizes exceed 30% of a lot, re-sort before selling.",
    },
    {
      question: "How long should sorting take per bin?",
      answer: "Aim for 15-20 minutes per 50-100 kg bin after pre-cooling at 0-4°C for 5-10 minutes, then return the packed shrimp to 0-4°C cold storage immediately.",
    },
  ],
};
