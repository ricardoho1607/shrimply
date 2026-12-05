import type { ResourceArticle } from "../resourceLibrary";
import { vannameiCycleBudget, vannameiCycleBudgetImage } from "../vannameiCycleBudget";

export const article: ResourceArticle = {
  ...vannameiCycleBudget,
  section: "Preparation, Harvest and Budget",
  label: "Crop Budget",
  title: "How much does vannamei shrimp farming cost, and can you make a profit?",
  seoTitle: "Vannamei Shrimp Farming Costs and Crop Profit",
  description: "Feed makes up 55-60% of crop costs in this example. Estimate the budget and break-even price for a 500 m2 vannamei pond at 14/m2, with 75% SR and FCR 1.4.",
  quickAnswer: "Feed makes up 55-60% of vannamei shrimp farming costs in this example, so FCR has a big effect on how much you spend and earn per crop.",
  intro: "The 500 m2 pond example on this page gives you an estimated 84-105 kg harvest using 117.6-147 kg of feed.",
  readTime: "4 min read",
  authorBlockLabel: "Author and Expert Review",
  tags: ["vannamei shrimp feed price", "vannamei shrimp farming costs", "shrimp farm profit"],
  image: { ...vannameiCycleBudgetImage, alt: "Illustration of vannamei shrimp, feed pellets, a notebook and a calculator for crop costs" },
  relatedFeature: { label: "Track crop costs", href: "/features/shrimp-farm-finance" },
  sections: [
    {
      heading: "What share of my shrimp farming budget goes to feed?",
      body: [
        "Feed accounts for 55-60% of vannamei shrimp production costs in this example.",
        "FCR, or feed conversion ratio, tells you how many kg of feed you use to add 1 kg of shrimp weight. A higher FCR means you spend more on feed for the same output. Use the [vannamei feeding guide](/resources/vannamei-feeding-rate) to adjust rations to your shrimp's weight and feeding response.",
        "Include seed, electricity for aeration, any lime and probiotics you use, wages and harvest costs. If you're just starting out, record upfront costs such as building the pond and buying equipment. For a full breakdown of crop costs, see the [shrimp farm COGS guide](/resources/shrimp-farm-cogs).",
      ],
    },
    {
      heading: "How do I estimate costs for a 500 m2 shrimp pond?",
      body: [
        "This example uses a 500 m2 pond stocked at 14 shrimp/m2, with a survival rate (SR) of 75% and an FCR of 1.4. The table shows every assumption.",
        "SR is the share of stocked shrimp that survive to harvest. Check the [stocking density guide](/resources/vannamei-stocking-density) before using this density in your pond. This example assumes a harvest weight of 16-20 g per shrimp from the [harvest timing guide](/resources/kapan-panen-udang-vaname).",
      ],
      table: {
        compact: true,
        caption: "Assumptions for the 500 m2 pond example",
        columns: ["Assumption", "Value"],
        rows: [
          ["Pond area", "500 m2"],
          ["Stocking density", "14 shrimp/m2"],
          ["SR (survival rate)", "75%"],
          ["FCR", "1.4"],
          ["Harvest weight", "16-20 g per shrimp"],
          ["Feed share", "55-60% of total cost"],
          ["Break-even price", "Total cost divided by kg harvested"],
        ],
      },
      afterTable: "Stocking = 500 m2 × 14 shrimp/m2 = 7,000 shrimp seed. Harvest count = 7,000 × 75% = 5,250 shrimp. Harvest biomass = 5,250 × 16-20 g = 84-105 kg. Estimated feed = 84-105 kg × 1.4 = 117.6-147 kg.",
    },
    {
      heading: "How do I calculate my shrimp break-even price?",
      body: [
        "You break even when total harvest revenue equals total cost. Break-even price = total cost ÷ kg of shrimp harvested.",
        "Check the feed price per bag and the selling price per kg in your area because both can change daily. Feed price per kg = bag price ÷ bag weight in kg. Multiply by the estimated feed needed, then add your other costs to get total crop cost.",
        "At 84 kg harvested, break-even price = example total cost ÷ 84 kg. At 105 kg, divide the total cost for that scenario by 105 kg. Use your own costs and harvest weight. Revenue = kg sold × selling price per kg. Crop profit = total harvest revenue minus total crop cost.",
        "Include your partial and final harvests in the calculation. Use the [harvest tracking guide](/resources/shrimp-harvest-tracking) to record weight and revenue for each harvest.",
      ],
    },
    {
      heading: "What can make my shrimp crop lose money?",
      body: [
        "FCR above target, poor survival due to disease, and a drop in selling price can push a crop into a loss.",
        "A high FCR raises feed cost per kg of shrimp. If many shrimp die, for example during [EMS/AHPND](/resources/ems-ahpnd-vibrio-udang-vaname), you harvest less and still have to cover the seed and feed you already paid for. When the selling price falls below break-even, your harvest revenue falls short of costs.",
        "Record feed, costs and harvest by pond and crop. Use the [shrimp FCR guide](/resources/fcr-shrimp-farming) to check feed use and the [farm cash flow guide](/resources/shrimp-farm-cash-flow) to work out when you need cash to pay bills before harvest.",
      ],
    },
  ],
  keyTakeaways: [
    "In this vannamei shrimp farming cost example, feed accounts for 55-60% of total cost.",
    "The 500 m2 pond example yields 84-105 kg with 75% survival.",
    "At FCR 1.4, the example needs 117.6-147 kg of feed.",
    "Divide total cost by kg harvested to get your break-even selling price.",
  ],
  recordWithShrimply: {
    heading: "Record with Shrimply",
    body: "Record feed, dissolved oxygen (DO), and your shrimp's growth by pond in Shrimply, and Orson helps you read the trends. Try it free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "What FCR do I need to make a profit from shrimp?",
      answer: "FCR 1.4 is a reasonable planning target. Above 1.6, higher feed costs can wipe out a thin profit margin. In this example, feed accounts for 55-60% of total cost.",
    },
    {
      question: "Is 75% survival realistic for a traditional shrimp pond?",
      answer: "A 75% survival rate is a midpoint assumption for well-managed traditional to semi-intensive ponds. Use your own pond records if you have them.",
    },
    {
      question: "How much does vannamei shrimp farming cost per crop?",
      answer: "Costs depend on pond area, farming system and local feed prices. Use this table with the feed price in your area on the day you do the math.",
    },
  ],
};
