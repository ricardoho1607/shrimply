import type { ResourceArticle } from "../resourceLibrary";
import { emsResource } from "../emsResource";

export const article: ResourceArticle = {
  ...emsResource,
  image: {
    ...emsResource.image,
    alt: "EMS/AHPND infographic for vannamei shrimp showing up to 100 percent mortality within 30 to 35 days after stocking, early signs, Vibrio toxins, PCR-tested SPF postlarvae, and biosecurity",
  },
  section: "Water, Health, and Risk",
  label: "Disease Risk",
  title: "What is EMS/AHPND and why do shrimp die suddenly?",
  seoTitle: "EMS/AHPND in Vannamei Shrimp: Signs and Prevention",
  description: "EMS/AHPND can kill young vannamei shrimp when Vibrio toxins damage their digestive organ. Learn the early signs and how SPF stock and biosecurity help.",
  quickAnswer: "EMS/AHPND can kill up to 100 percent of young vannamei shrimp within 30 to 35 days after stocking because toxins from Vibrio damage the hepatopancreas, and SPF postlarvae and biosecurity help prevent it.",
  readTime: "4 min read",
  authorBlockLabel: "Author and Expert Review",
  tags: ["shrimp EMS", "AHPND", "Vibrio in shrimp", "sudden shrimp deaths"],
  relatedFeature: { label: "Shrimp disease alerts", href: "/features/disease-alerts" },
  keyTakeaways: [
    "EMS/AHPND mortality can reach 100 percent within 30 to 35 days after stocking.",
    "There is no proven cure for EMS/AHPND.",
    "Use PCR-tested SPF postlarvae and put biosecurity in place before stocking.",
    "Record daily deaths by pond so you can spot a surge.",
  ],
  sections: [
    {
      heading: "What is EMS / AHPND in vannamei shrimp?",
      body: [
        "EMS/AHPND (early mortality syndrome / acute hepatopancreatic necrosis disease) is a disease caused by certain Vibrio bacteria that damage the hepatopancreas and cause mass deaths early in the cycle.",
        "The bacterial toxins damage the cells of the hepatopancreas, the organ that helps shrimp digest feed and absorb nutrients. Once it is damaged, your shrimp stop eating, struggle to absorb nutrients, and can die quickly. Postlarvae can be exposed at stocking through contaminated water or pond bottoms, so deaths can start while they are still young.",
        "The figure above describes severe outbreaks early in the cycle. Deaths can start sooner, and the cause needs checking. EMS describes early deaths, while AHPND is a specific disease. There is no proven cure for AHPND.",
      ],
    },
    {
      heading: "What are the signs of Vibrio in vannamei shrimp?",
      body: [
        "Signs of AHPND-causing Vibrio include weak shrimp, loss of appetite, a pale and shrunken hepatopancreas, and sudden deaths early in the cycle.",
        "If [your shrimp glow at night](/resources/vibrio-harveyi-udang-bercahaya), consider luminous vibriosis as well.",
        "If deaths peak before dawn, check dissolved oxygen (DO) right away, especially near the bottom of your pond. Shrimp and microbes use oxygen all night, while algae stop making oxygen without light. Compare your readings with the [vannamei pond water quality guide](/resources/vannamei-water-quality-parameters).",
        "Early deaths with low appetite and a pale hepatopancreas give you reason to suspect AHPND. Timing alone cannot establish the cause. Ask a lab to examine shrimp samples.",
        "If feeding drops sharply and deaths rise, ask the lab to check for [white spot disease](/resources/white-spot-syndrome-virus-shrimp) too.",
        "[What is TDSD in vannamei shrimp and how can you prevent it?](/resources/penyakit-tdsd-udang-vaname)",
      ],
      items: [
        "Check several feed trays for more leftover feed than usual.",
        "Look at live, weak shrimp for empty guts and a pale or shrunken hepatopancreas.",
        "Record when deaths spike, the number of dead shrimp, and DO using the [shrimp mortality tracking guide](/resources/shrimp-mortality-tracking).",
      ],
    },
    {
      heading: "How can you prevent EMS in vannamei shrimp?",
      body: [
        "Preventing EMS starts with PCR-tested SPF postlarvae, proper pond preparation, strict biosecurity, and avoiding overfeeding.",
        "SPF means free of specific pathogens on the hatchery's screening list. Check that list and ask for the AHPND PCR result for the batch you plan to stock. Postlarvae can be exposed after stocking, so control the water and equipment entering your pond.",
      ],
      ordered: true,
      items: [
        "Dry and clean the pond before stocking. Lime according to the state of your pond bottom and disinfect under your farm procedures to reduce carryover from the last crop.",
        "Screen incoming water to keep out animals that can carry disease. Treat intake water separately before it enters grow-out ponds.",
        "Keep nets, buckets, and hoses separate for each pond so water and mud stay in their own pond.",
        "Check feed trays when [adjusting how much you feed](/resources/vannamei-feeding-rate). Leftover feed adds organic matter that can support bacterial growth.",
        "Remove dead shrimp promptly so other shrimp cannot eat them. Dispose of them away from water channels under your farm procedures and record deaths each day.",
      ],
      table: {
        compact: true,
        caption: "EMS / AHPND prevention table",
        columns: ["Item", "Action or risk"],
        rows: [
          ["Mortality", "Up to 100 percent within 30 to 35 days after stocking"],
          ["Postlarvae", "SPF and PCR testing"],
          ["Pond preparation", "Drying, liming, and full disinfection"],
          ["Biosecurity", "Screen incoming water and keep equipment separate by pond"],
          ["Feed", "Avoid overfeeding and follow feed tray results"],
          ["Dead shrimp", "Remove promptly and record daily deaths"],
        ],
      },
    },
    {
      heading: "Can EMS be treated?",
      body: [
        "There is no proven cure for EMS/AHPND, so stop its spread, remove dead shrimp, and strengthen biosecurity.",
        "If you suspect an outbreak, stop moving water, shrimp, or equipment between ponds. Keep suspect pond water out of shared drains because it can carry bacteria to other ponds.",
        "Ask a shrimp health specialist or lab to examine samples. Discuss an early harvest with the specialist after checking shrimp size and the risk of spreading disease. Once the cycle ends, clean and fully disinfect before stocking again.",
        "In Shrimply, log daily deaths by pond and compare the trend Orson helps you read with the time of death and DO readings. A spike in the first 30 days after stocking is a reason to check for AHPND. A spike before dawn with measured low DO points to an oxygen problem. Lab testing helps confirm suspected AHPND.",
      ],
    },
  ],
  example: {
    title: "Example calculation for 100,000 postlarvae",
    paragraphs: [
      "If you stock 100,000 postlarvae and EMS/AHPND mortality reaches 100 percent within 30 to 35 days after stocking, 100,000 × 100 percent = 100,000 shrimp lost. That batch leaves no shrimp to harvest to cover the cost of seed and early feed.",
      "Start checking feed trays and logging deaths in the first week. Changes in appetite and daily deaths can give you time to isolate the pond and get samples checked before losses rise.",
    ],
  },
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record daily mortality, DO, and shrimp growth per pond in Shrimply, and Orson helps you read the trend. Try it free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "View Shrimply plans" },
  },
  faqs: [
    {
      question: "What disease can cause sudden shrimp deaths early in the cycle?",
      answer: "Sudden deaths early in the cycle are a reason to check for EMS/AHPND. Check the hepatopancreas and DO, hold water and equipment transfers, and have samples examined.",
    },
    {
      question: "What percent of shrimp can die from EMS/AHPND?",
      answer: "EMS/AHPND can kill up to 100 percent within 30 to 35 days after stocking, so investigate sudden deaths early in the cycle promptly.",
    },
    {
      question: "Are all Vibrio dangerous to shrimp?",
      answer: "Some Vibrio are harmless. AHPND is caused by strains that make specific toxins. High overall Vibrio counts in water or pond sediment are a reason to check your pond, but they do not confirm AHPND or white feces disease.",
    },
    {
      question: "Can you stock the next pond during an EMS outbreak?",
      answer: "Hold new stocking until the source of infection is clear, the affected pond is managed, and pond preparation and full disinfection are complete.",
    },
  ],
};
