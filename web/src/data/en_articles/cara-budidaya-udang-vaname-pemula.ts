import type { ResourceArticle } from "../resourceLibrary";
import { vannameiBeginnerGuide, vannameiBeginnerImage } from "../vannameiBeginnerGuide";

const title = "Vannamei Shrimp Farming for Beginners";
const category = "Preparation, Harvest & Costs";
const quickAnswer = "A vannamei shrimp crop takes 100-110 days from pond preparation to harvest.";

export const article: ResourceArticle = {
  ...vannameiBeginnerGuide,
  section: category,
  label: category,
  title,
  seoTitle: title,
  heading: "How do you farm vannamei shrimp as a beginner?",
  description: "A vannamei shrimp crop takes 100-110 days from pond preparation to harvest. Use this DOC checklist to plan stocking, feed, water checks, and harvest day.",
  intro: "At Ricardo's farm, a 2,000 m² pond with 16 HP of paddlewheel aeration yielded 2 tonnes. Divide 2,000 kg by 16 HP to get 1 HP per 125 kg harvested.",
  readTime: "5 min read",
  quickAnswerLabel: "Quick Answer",
  takeaways: [quickAnswer],
  tags: ["how to farm vannamei shrimp", "vannamei shrimp farming for beginners"],
  authorBlockLabel: "Author and Expert Review",
  image: { ...vannameiBeginnerImage, alt: "Vannamei shrimp farming timeline from pond preparation and stocking through early feeding, growth, and harvest" },
  relatedFeature: { label: "Vannamei Shrimp Farming App", href: "/vannamei-shrimp-farming-app" },
  sections: [
    {
      heading: "How long does one vannamei shrimp crop take?",
      body: [
        "A typical crop takes 100-110 days from stocking to harvest.",
        "This guide starts with pond preparation. On your farm calendar, count 100-110 days of grow-out from stocking and set aside preparation time before DOC 1. The harvest window is 90-120 days of age. The date can move earlier or later based on your shrimp's size and shell condition.",
        "Work out your sampling schedule from these numbers. For a 100-110 day crop, 100 ÷ 10 = 10 and 110 ÷ 7 ≈ 16. Sampling every 7-10 days gives an estimate of about 10-16 sessions per crop. The actual count depends on when you can safely handle your shrimp.",
      ],
      table: {
        compact: true,
        caption: "Stages of a shrimp crop (100-110 days)",
        columns: ["Stage", "Focus"],
        rows: [
          ["Pond preparation", "Dry, lime and disinfect as conditions require, then fill the pond"],
          ["Stocking", "SPF PL10-PL12 and acclimation"],
          ["Early phase", "Blind feeding and plankton checks"],
          ["Growth", "Check feed trays and water daily, sample every 7-10 days"],
          ["Harvest", "90-120 day window, check shells first"],
        ],
      },
    },
    {
      heading: "What are the steps from pond preparation to harvest?",
      body: [
        "Prepare your pond, choose postlarvae, stock them, manage feed, check water quality, prevent disease, and then harvest.",
        "For your pond plan, use 1 HP per 125-250 kg of peak biomass, the total weight of shrimp when the pond is carrying the most. The old rule of 1 HP per 400-500 kg allows too little aeration for this plan because shrimp and the breakdown of leftover feed both use oxygen. Check your pond's DO readings, especially before dawn.",
      ],
      ordered: true,
      items: [
        "Get your pond ready before booking a stocking date. [Clean the bottom and prepare the water](/resources/persiapan-tambak-udang-vaname) so leftover sludge does not quickly use up oxygen after filling. Test paddlewheels and backup power before your seed arrives.",
        "[Choose SPF PL10-PL12 postlarvae](/resources/cara-memilih-benur-vaname) and ask the hatchery for test results. SPF means free of specified pathogens covered by screening. PL indicates postlarval age.",
        "Pick a [stocking density your pond can support](/resources/vannamei-stocking-density) because shrimp need more oxygen as they grow. Gradually match the transport water to your pond's temperature and salinity to limit stocking stress.",
        "Start with blind feeding, where you follow a starting schedule while postlarvae are hard to see in feed trays. Once you can monitor shrimp in trays, [adjust your ration](/resources/vannamei-feeding-rate) using leftovers and sample weights so the shrimp get enough feed and waste does not build up.",
        "[Check your pond's water quality](/resources/vannamei-water-quality-parameters) every day. Measure DO (dissolved oxygen) just before dawn because shrimp and plankton use oxygen overnight. In the dark, algae stop producing oxygen.",
        "Start disease prevention during preparation and keep it up until harvest. Use separate gear for each pond or clean it between ponds because water and dirt on tools can carry germs. If appetite keeps falling or deaths rise, check the water and call a technician.",
        "Sample for size and shell hardness before [choosing your harvest date](/resources/kapan-panen-udang-vaname). Soft shells get damaged easily during harvest. [Record the weight of each harvest](/resources/shrimp-harvest-tracking) so you can judge the crop.",
      ],
    },
    {
      heading: "What is the DOC checklist for beginners?",
      body: ["The DOC (day of culture) checklist sets tasks by shrimp age: blind feed early, sample every 7-10 days, and check trays at every feeding once you can monitor your shrimp there.", "Use the DOC ranges below to plan your schedule. Start tray checks and sampling once you can observe the size and feeding response of your shrimp."],
      table: {
        compact: true,
        caption: "Pond checklist by DOC",
        columns: ["DOC range", "Daily", "Weekly and by phase"],
        rows: [
          ["Before DOC 1", "Monitor water while preparing the pond", "Test paddlewheels and backup power, prepare meters"],
          ["DOC 1-30", "Blind feed, log feed and DO, watch plankton", "Test ammonia weekly and check when trays become useful"],
          ["DOC 31-89", "Log feed and DO, check trays at every feeding", "Test ammonia weekly and sample every 7-10 days once shrimp can be handled safely"],
          ["DOC 90-120, harvest window", "Keep checking feed, trays, and DO", "Check size and shell hardness before harvest, then log harvest weights"],
        ],
      },
      afterTable: "Log feed, DO, and any sample results by pond from DOC 1 in Shrimply. Orson helps you read trends such as steadily falling DO or slower growth so you can check your pond sooner.",
    },
    {
      heading: "Which beginner mistakes cost the most?",
      body: ["Overfeeding and spotting poor water quality too late are the costliest mistakes because either can kill your shrimp before you see clear signs."],
      items: [
        "Overfeeding. Bacteria use oxygen as leftover feed breaks down, and ammonia can rise. If leftovers increase, check DO and shrimp condition before setting the next feed amount.",
        "Checking water too late. Water can look normal while DO is already falling. Measure at the same time each day, especially just before dawn, so you can see declines.",
        "Gaps in your records. From DOC 1, log the time, feed, DO, tray observations once you use trays, and sampling results when available. If your shrimp eat less, you can see what changed first.",
      ],
    },
  ],
  keyTakeaways: [
    "Vannamei shrimp farming for beginners starts with preparing one pond you can watch every day.",
    "Plan for 100-110 days from stocking, and check size and shells in the 90-120 day harvest window.",
    "Start with blind feeding, then check trays at each feeding once your shrimp can be monitored in them.",
    "Log feed and DO by pond from DOC 1.",
    "Plan to sample every 7-10 days, or about 10-16 times using the full crop length.",
  ],
  recordWithShrimply: {
    heading: "Record with Shrimply",
    body: "Record feed, DO, and shrimp growth by pond in Shrimply, and Orson helps you read the trends. Try it free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Explore the Shrimply app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "What pond size suits a beginner?",
      answer: "Start with one small pond you can fully watch every day so you spot changes quickly before managing more ponds.",
    },
    {
      question: "Do beginners need water quality meters?",
      answer: "Yes, DO, pH, and temperature are the three minimum measurements you need to take from DOC 1.",
    },
    {
      question: "How do I know if my crop succeeded?",
      answer: "Your crop succeeds when the harvest meets your initial targets for SR (survival rate) and FCR (feed used per weight gained). Save your records for the next crop.",
    },
    {
      question: "When are vannamei shrimp ready to harvest?",
      answer: "Use 100-110 days from stocking as the typical crop length and 90-120 days as the harvest window. Check size and shell hardness before choosing a date.",
    },
    {
      question: "How many times should I sample my shrimp?",
      answer: "Sample every 7-10 days. A 100-110 day crop gives an estimate of about 10-16 sessions using the full crop length. Start when your shrimp can be handled safely.",
    },
  ],
};
