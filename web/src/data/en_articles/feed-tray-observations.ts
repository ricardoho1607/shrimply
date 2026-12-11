import type { ResourceArticle } from "../resourceLibrary";

export const article: ResourceArticle = {
  slug: "feed-tray-observations",
  section: "Feed and Inventory",
  label: "Feed and Inventory",
  authorBlockLabel: "Author and Expert Review",
  title: "How to Read Vannamei Shrimp Feed Trays and Adjust Feed",
  seoTitle: "How to Read Vannamei Shrimp Feed Trays and Adjust Feed",
  description: "Check trays 1.5 to 2 hours after feeding during grow-out. If empty, raise feed by 5 to 10 percent. If over 50 percent remains, stop feeding and check the water.",
  heading: "How do I read a vannamei shrimp feed tray?",
  quickAnswerLabel: "Quick Answer",
  readTime: "6 min read",
  tags: ["vannamei shrimp feed tray", "feed tray observations", "shrimp appetite"],
  publishedAt: "2026-06-08",
  updatedAt: "2026-12-10",
  image: {
    src: "/resources/images/vannamei-feed-tray-topic-18.webp",
    alt: "How to read a vannamei shrimp feed tray, from empty to over 50 percent feed remaining",
    width: 1440,
    height: 810,
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: {
    label: "Feed Management Software",
    href: "/shrimp-feed-management-software",
  },
  takeaways: [
    "During grow-out, feed trays are checked 1.5 to 2 hours after feeding, empty trays allow a 5 to 10 percent increase when water conditions are good, and over 50 percent left means feeding pauses while you check the water.",
  ],
  keyTakeawaysAfterContent: true,
  sections: [
    {
      heading: "When should I check feed trays after feeding?",
      body: [
        "Check feed trays 1 to 2.5 hours after feeding, depending on your shrimp’s stage.",
        "DOC means days of culture since stocking. Smaller shrimp move more slowly and need more time to find and eat pellets. Larger shrimp eat faster, so check them earlier, before the pellets soften and break apart. Broken-down feed can look like feed that was eaten.",
        "Lift the tray slowly and keep it level so pellets stay in it. Use the same wait time at each meal within the same stage.",
      ],
      table: {
        caption: "Feed tray check times by shrimp stage",
        compact: true,
        columns: ["Shrimp stage", "DOC or weight", "Time after feeding"],
        rows: [
          ["Early juveniles", "DOC 15 to 30", "2.0 to 2.5 hours"],
          ["Grow-out", "DOC 31 to 60", "1.5 to 2 hours"],
          ["Late stage", "DOC above 60 or weight above 15 g", "1.0 to 1.5 hours"],
        ],
      },
    },
    {
      heading: "What does an empty feed tray mean?",
      body: [
        "An empty tray means the feed was eaten and you can gradually raise the next meal by 5 to 10 percent.",
        "Raise feed only when dissolved oxygen (DO) and temperature are in a good range. Cap the total increase at 10% per 24 hours. If you increase too fast, leftover pellets can decay, use up oxygen, and release ammonia.",
        "Record every tray at each meal and average the results before changing feed. One empty tray can reflect conditions at that spot. Water flow, sludge, and pockets with little oxygen can affect individual trays. Compare the average with DO, temperature, pH, and weather. Cold water slows metabolism, while sharp pH changes and high ammonia or nitrite can stress your shrimp and reduce appetite.",
        "Start with a [daily feed ration](/resources/vannamei-feeding-rate) based on estimated biomass. Use the trays to adjust the next meal, and [calculate FCR](/resources/fcr-shrimp-farming) to see how much feed you use per kilogram of biomass gained. Keep these readings together in your [Shrimply farm records](/resources/shrimp-farm-record-keeping).",
      ],
    },
    {
      heading: "What does a half-full feed tray mean?",
      body: [
        "If 20 to 50 percent remains, cut the next meal by 20 to 30 percent.",
        "To keep checks consistent between people, start with the same measured portion and judge what fraction of it remains. Use the same markers. An empty tray means 0%, a few pellets means below 10%, moderate leftovers means 20 to 50%, and heavy leftovers means above 50%. If a reading falls between categories, recheck the portion and compare trays before changing feed.",
        "Moderate leftovers can mean the portion was a bit large or appetite fell as your shrimp started moulting or DO dropped. Measure DO and temperature now, then remove soft pellets so the next reading is clear.",
      ],
    },
    {
      heading: "What does a full feed tray mean?",
      body: [
        "A tray still full of feed means you should pause feeding or cut it by 50 to 100 percent and check the water and shrimp health right away.",
        "If over 50% remains, hold the next meal while you check the water. Hold feed increases until the checks improve.",
      ],
      items: [
        "Measure DO right away. Below 3.5 ppm is a danger level. Switch on all emergency aerators to raise oxygen.",
        "Test ammonia and nitrite. Check the pond bottom for dead shrimp and add your findings to the [mortality records](/resources/shrimp-mortality-tracking).",
        "Look for shells and signs of poor health. If deaths keep rising or shrimp keep refusing feed, get help from an aquatic animal health specialist.",
      ],
      table: {
        caption: "Feed tray results and next-meal adjustments",
        columns: ["Tray result", "What it can mean", "Next meal", "What to check"],
        rows: [
          ["Empty (0% left)", "Strong appetite, possibly too little feed", "Raise 5 to 10 percent gradually if DO and temperature are good", "Keep normal aeration and watch ammonia"],
          ["A little left (below 10%)", "The ration is likely about right", "Keep the same ration", "Continue routine aeration and water checks"],
          ["Moderate leftovers (20 to 50%)", "Lower appetite, early moulting, slight overfeeding, or falling DO", "Cut 20 to 30 percent", "Measure DO and temperature now, then clean the trays"],
          ["Heavy leftovers (over 50% to untouched)", "Possible severe stress, DO below 3.5 ppm, high ammonia or nitrite, or disease", "Pause or cut 50 to 100 percent", "Run all emergency aerators and check mortality and water quality"],
        ],
      },
    },
    {
      heading: "How do I read feed trays when shrimp are moulting or sick?",
      body: [
        "During moulting or when you see signs of illness, follow tray leftovers closely and wait until the trays clear before raising feed.",
        "During [mass moulting](/resources/udang-vaname-moulting), appetite can drop sharply for 24 to 48 hours. Cut feed by 30 to 50% on the day your shrimp moult and skip a meal if leftovers reach the heavy category. Shrimp hide and eat less while their new shells are soft. Leftover pellets decay, use oxygen, and release ammonia.",
        "If feed still remains after moulting eases or you see signs of illness, follow the checks for [shrimp that stop eating](/resources/udang-vaname-tidak-mau-makan).",
      ],
    },
    {
      heading: "How much feed should I put on the trays?",
      body: [
        "Put 1 to 2 percent of the feed for that meal on the trays, typically 1.2 to 1.5 percent, and split it evenly.",
        "Place 4 to 6 trays in a pond of 1,000 to 3,000 m², 2 to 4 metres from the bank. Choose a firm spot free of black sludge, along the shrimp’s feeding path and outside strong paddlewheel flow. A strong current can sweep pellets off the tray and make it look empty.",
        "Weigh the feed or use a measuring cup calibrated against a scale to keep each meal consistent.",
      ],
    },
    {
      heading: "What should I check on a feed tray besides leftovers?",
      body: [
        "Check the gut, hepatopancreas, droppings, and shed shells as well as leftover feed.",
        "Watch how the shrimp move and look at a few in good light. Use the tray as a daily health check to decide what to examine next.",
      ],
      items: [
        "A full, solid, dark brown gut shows the shrimp has eaten well. An empty, broken-looking, or pale gut can point to stress or digestive trouble, including infection.",
        "The hepatopancreas is the digestive organ in the head. It is usually firm and dark brown in healthy shrimp. Check further if it looks pale, swollen, or soft because it helps digest and store nutrients.",
        "Solid droppings that sink are usually normal. Soft, slimy, or white droppings can be an early sign of a problem such as white feces syndrome. Check whether several trays show it.",
        "If you see white droppings, start here. [How do you manage white feces in vannamei shrimp?](/resources/white-feces-disease-shrimp)",
        "Shed shells show that shrimp are moulting. If many shells appear together, check whether appetite also falls before changing feed.",
      ],
    },
  ],
  intro: "If you give 20 kg of feed per meal and use 4 trays, the tray allocation is 20 kg × 1.2% = 240 g. Split 240 g across 4 trays to get about 60 g per tray.",
  checklist: [
    "Place trays where they represent your pond, away from sludge and strong current.",
    "Weigh tray portions and lift at the right time for your shrimp’s stage.",
    "Check pellets, shrimp activity, guts, hepatopancreas, droppings, and shells.",
    "Average all trays and compare with DO, temperature, pH, and weather before changing the ration.",
    "Remove soft pellets and clean algae off the trays before the next meal.",
  ],
  keyTakeaways: [
    "To read feed trays, start by averaging the checks across your pond.",
    "At DOC 31 to 60, check trays 1.5 to 2 hours after feeding.",
    "If trays are empty and DO and temperature are good, raise feed gradually by 5 to 10 percent.",
    "If 20 to 50 percent remains, cut the next meal by 20 to 30 percent.",
    "If over 50 percent remains, pause feeding and check water quality.",
  ],
  recordWithShrimply: {
    heading: "Record with Shrimply",
    body: "Log feed tray results, DO, and shrimp growth for each pond in Shrimply, and let Orson help you read the trends. Record each meal and average all trays. Compare appetite trends with DO and moulting notes to help decide when to raise or cut feed. Try it free for up to 10 ponds.",
    app: {
      href: "/vannamei-shrimp-farming-app",
      label: "Shrimply shrimp farming app",
    },
    pricing: {
      href: "/pricing",
      label: "View Shrimply plans",
    },
  },
  faqs: [
    {
      question: "How much should I feed shrimp each day?",
      answer: "Use a biomass-based feeding rate as a starting point. Adjust gradually using estimated biomass, weight samples, tray results, water quality, weather, and mortality trends. Check that growth and water quality support a feed increase when the trays clear.",
    },
    {
      question: "What does leftover feed in a shrimp feed tray mean?",
      answer: "It can mean overfeeding or lower appetite from low DO, poor water quality, mass moulting, a change in weather, or early infection. Check several trays and review water records before making a big change.",
    },
    {
      question: "How much feed should I put on each tray?",
      answer: "Use 1 to 2 percent of the total meal, typically 1.2 to 1.5 percent, split evenly. For a 20 kg meal and 4 trays, 1.2 percent gives 240 g total, or about 60 g per tray.",
    },
    {
      question: "How long should I wait before checking the trays?",
      answer: "At DOC 15 to 30, wait 2.0 to 2.5 hours. At DOC 31 to 60, wait 1.5 to 2 hours. At DOC above 60 or shrimp weight above 15 g, wait 1.0 to 1.5 hours.",
    },
    {
      question: "What signs should I check when I lift the tray?",
      answer: "Check activity, gut fullness, hepatopancreas condition, droppings, and shed shells.",
    },
    {
      question: "How should I adjust the next meal based on the trays?",
      answer: "If trays are empty, raise feed gradually by 5 to 10 percent, up to 10 percent per 24 hours, if DO and temperature are good. Below 10 percent left, keep the ration. At 20 to 50 percent left, cut 20 to 30 percent. Above 50 percent left, pause or cut 50 to 100 percent, maximise aeration, and check the water and shrimp health.",
    },
  ],
  sources: [
    {
      title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
      publisher: "Food and Agriculture Organization of the United Nations (FAO)",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices for Shrimp Farming",
      publisher: "Marine Products Export Development Authority (MPEDA)",
      url: "https://mpeda.gov.in/?page_id=728",
    },
  ],
};
