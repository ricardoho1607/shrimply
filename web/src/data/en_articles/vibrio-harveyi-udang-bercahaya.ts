import type { ResourceArticle } from "../resourceLibrary";
import { vibrioHarveyiResource } from "../vibrioHarveyiResource";

export const article: ResourceArticle = {
  ...vibrioHarveyiResource,
  section: "Water, Health, and Risk",
  label: "Disease Risk",
  authorBlockLabel: "Author and Expert Reviewer",
  authorHref: "/about",
  title: "Why do my vannamei shrimp glow at night and what should I do?",
  seoTitle: "Vibrio harveyi in Glowing Shrimp: Signs and First Steps",
  description: "Do your shrimp glow blue-green at night? Learn to tell a glowing shrimp from sparkling plankton, protect oxygen levels until dawn and know when to call a lab.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["A blue-green glow on vannamei shrimp can signal luminous vibriosis caused by Vibrio harveyi, so tonight run all paddlewheels, watch 3-5 weak shrimp in total darkness for 5 minutes, cut the next feed by 30-50% if feed remains on the tray and keep dawn DO above 5 mg/L."],
  readTime: "4 min read",
  tags: ["Vibrio harveyi", "glowing shrimp", "luminous vibriosis"],
  image: { ...vibrioHarveyiResource.image, src: "/resources/images/vibrio-harveyi-udang-bercahaya-pondlight-en.jpg", alt: "Glowing shrimp and sparkling water (Vibrio harveyi udang bercahaya), paddlewheels and leftover feed on the tray." },
  relatedFeature: { label: "Water Quality Monitoring", href: "/features/water-quality-monitoring" },
  keyTakeaways: [
    "If you suspect Vibrio harveyi in glowing shrimp, watch 3-5 weak shrimp in total darkness for 5 minutes to see if the glow follows their bodies.",
    "Run all paddlewheels. Keep dawn DO above 5 mg/L, monitor closely at 4-5 mg/L and increase aeration immediately below 4 mg/L.",
    "If feed remains, cut the next ration by 30-50%. Exchange 10-20% of the water only with safe, treated water that matches the pond.",
    "In a postlarval lab study, survival was 53% at the highest bacterial density and 100% in the control. These are not pond thresholds.",
  ],
  sections: [
    {
      heading: "Why do vannamei shrimp glow at night?",
      body: [
        "Some Vibrio bacteria, including Vibrio harveyi, produce light through a chemical reaction that is easier to see in the dark.",
        "Watch where the light comes from. Flashes only in ripples as water moves can come from plankton. A glow that stays with a shrimp when the water settles suggests luminous vibriosis. You cannot identify the species by sight.",
      ],
    },
    {
      heading: "What are the signs of Vibrio harveyi in vannamei shrimp?",
      body: [
        "Your shrimp may become sluggish, respond slowly, eat less or develop cloudy patches in the muscle.",
        "Check the feed tray for leftovers. If more feed remains than yesterday, growth slows or [a few shrimp keep dying each day](/resources/udang-vaname-mati-lambat), compare your records and call a lab before losses climb.",
      ],
    },
    {
      heading: "When is my pond most at risk from Vibrio harveyi?",
      body: [
        "Risk rises when shrimp are stressed and bacterial numbers increase, especially in postlarvae and young juveniles.",
        "Vibrio occur naturally in seawater and shrimp guts. As uneaten feed and [black sludge](/resources/lumpur-hitam-h2s-tambak-udang-vaname) accumulate, the bacteria breaking down waste use oxygen. Warm water, high salinity, crowding, low dissolved oxygen (DO) and sudden changes in temperature or salinity can add stress.",
        "Worked example from a laboratory study of vannamei postlarvae. The highest bacterial density was 10,000,000 CFU/mL ÷ 100,000 CFU/mL = 100 times the lower density. Survival was 53% at the highest density and 100% in the control with no added V. harveyi.",
        "CFU/mL means colony-forming units per millilitre. These results set no safe limit for pond water or TCBS counts. Focus on controlling leftover feed and sludge and keeping oxygen up. You cannot eliminate every Vibrio from a farm.",
      ],
    },
    {
      heading: "What should I do if my vannamei shrimp glow?",
      body: [
        "Run all paddlewheels now and recheck DO until it stabilises, including just before dawn.",
        "These are practical ways to reduce stress. Adjust them with your technician. The figures below do not predict an outbreak or guarantee recovery.",
      ],
      ordered: true,
      items: [
        "Watch 3-5 weak shrimp in total darkness for 5 minutes. Note whether the glow stays with the body or appears only in the water.",
        "Isolate the pond and its equipment. Remove dead shrimp. Contact an aquatic health lab about submitting weak shrimp and water for TCBS culture and bacterial identification. Colony colour alone cannot confirm the species.",
        "If feed remains on the tray, cut the next ration by 30-50% and check again before increasing it. Below 4 mg/L DO, increase aeration immediately and hold feed until oxygen recovers.",
        "Siphon sludge gently without stirring up the bottom. Exchange 10-20% of the water only if treated reservoir water is safe and matches pond temperature and salinity. If using a Bacillus probiotic, follow the label and your technician’s advice.",
        "Before restocking, prepare the pond bottom and filter and treat incoming water in a reservoir. Check specific pathogen free (SPF) documents and PCR test results for that batch of postlarvae. Keep separate gear for each pond.",
      ],
      table: {
        caption: "Glowing shrimp checklist",
        columns: ["Check", "Guide"],
        rows: [
          ["Typical sign", "Blue-green glow on the body in total darkness"],
          ["Quick check", "3-5 weak shrimp for 5 minutes"],
          ["Feed", "If feed remains on the tray, reduce the next ration by 30-50%"],
          ["Dawn DO", "Above 5 mg/L"],
          ["Watch closely", "4-5 mg/L"],
          ["Danger", "Below 4 mg/L"],
          ["Salinity", "10-25 ppt"],
          ["Temperature", "28-32 °C"],
          ["Water exchange", "10-20% only with safe, treated, compatible water"],
          ["Lab confirmation", "TCBS culture and bacterial identification"],
          ["Vibriosis mortality reported by DFO Canada", "Negligible to 100%, particularly in postlarvae and young juveniles. This range cannot predict losses in your grow-out pond."],
        ],
      },
    },
    {
      heading: "How can I tell Vibrio harveyi from EMS or AHPND?",
      body: [
        "A glow on weak shrimp suggests luminous vibriosis, while early deaths and a pale, shrunken hepatopancreas point towards [EMS or AHPND](/resources/ems-ahpnd-vibrio-udang-vaname).",
        "In AHPND, toxins from certain bacteria such as Vibrio parahaemolyticus damage the hepatopancreas, an organ that helps shrimp digest feed. Glowing is not typical of AHPND. Ask a lab to confirm the cause even if you see no glow.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Add the dark check and feed tray leftovers to each pond’s notes in Shrimply. Log daily deaths, dawn DO, temperature and salinity. Ask Orson to compare trends across days to spot a pond getting worse before deaths spike. Free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "Does glowing pond water always mean Vibrio harveyi?",
      answer: "No. Flashes when water moves can come from plankton. Have a lab check weak shrimp that glow.",
    },
    {
      question: "Is Vibrio harveyi the same as EMS?",
      answer: "No. Vibrio harveyi is a bacterium. EMS describes early mortality, while AHPND is a disease caused by toxins that damage the hepatopancreas.",
    },
    {
      question: "What should I do first if shrimp glow?",
      answer: "Run all paddlewheels and measure DO. Keep dawn DO above 5 mg/L. Observe 3-5 weak shrimp in total darkness for 5 minutes and contact a lab.",
    },
    {
      question: "Can I use antibiotics for Vibrio harveyi?",
      answer: "Do not treat on your own. Wait for lab identification and advice from an aquatic veterinarian or authorised specialist. Follow local rules and withdrawal periods to reduce residue and resistance risks.",
    },
  ],
};
