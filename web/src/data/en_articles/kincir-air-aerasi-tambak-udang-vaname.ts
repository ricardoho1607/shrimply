import type { ResourceArticle } from "../resourceLibrary";
import { aerationResource } from "../aerationResource";

export const article: ResourceArticle = {
  ...aerationResource,
  section: "Water, Health, and Risk",
  label: "Water Quality",
  authorBlockLabel: "Author",
  title: "How many paddlewheel aerators does a vannamei shrimp pond need?",
  seoTitle: "Vannamei Shrimp Pond Aeration: How Many HP Do You Need?",
  description: "Size paddlewheel aerators for vannamei shrimp at 1 HP per 125-250 kg of peak biomass. Allow 4-8 HP for 1,000 kg and keep pre-dawn DO above 5 mg/L each day.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["Allow about 1 HP of paddlewheel aeration per 125-250 kg of peak vannamei shrimp biomass and keep pre-dawn DO above 5 mg/L."],
  readTime: "5 min read",
  tags: ["paddlewheel aeration", "DO", "HP", "vannamei"],
  image: { ...aerationResource.image, alt: "Vannamei shrimp pond paddlewheel aeration, 1 HP per 125-250 kg of peak biomass and pre-dawn DO above 5 mg/L" },
  relatedFeature: { label: "Water Quality Software", href: "/shrimp-water-quality-monitoring-software" },
  keyTakeaways: [
    "Size vannamei shrimp pond paddlewheels at about 1 HP per 125-250 kg of peak biomass.",
    "For 1,000 kg, plan for 4-8 HP. Use the upper end if pre-dawn DO often falls.",
    "Keep pre-dawn DO above 5 mg/L. Watch 4-5 mg/L or a downward trend. Below 4 mg/L is dangerous.",
  ],
  sections: [
    {
      heading: "How much paddlewheel power does my pond need?",
      body: [
        "Divide peak biomass in kg by 250 for the low end of the horsepower (HP) range and by 125 for the high end. For identical units, divide your chosen total HP by the HP on one motor and round up to a whole unit.",
        "Peak biomass is the greatest total weight of live shrimp in the pond at any one time. Use your [stocking density](/resources/vannamei-stocking-density) to estimate how many shrimp will survive and multiply by their expected average weight near harvest. Update this estimate with samples and the [growth chart](/resources/vannamei-growth-chart).",
        "For 1,000 kg, the calculations are 1,000 ÷ 250 = 4 HP and 1,000 ÷ 125 = 8 HP. Plan for 4-8 HP. Choose closer to 8 HP if pre-dawn DO often falls.",
        "Ricardo’s 2,000 m² pond used 16 HP and yielded 2 tonnes. That works out to 1 kg/m², 80 HP/ha and 1 HP per 125 kg.",
        "Shrimply’s range accounts for the whole pond. Algae and bacteria in the water and sludge can consume most of the oxygen. As more uneaten feed breaks down, bacterial oxygen demand rises.",
        "For comparison, Boyd estimates an extra 1 HP for every 10 kg/ha increase in daily feed. That estimate uses a different oxygen target. Size for peak biomass and check pre-dawn DO in your pond.",
      ],
      table: {
        compact: true,
        caption: "Paddlewheel requirements for vannamei shrimp ponds",
        columns: ["Peak biomass or measure", "Power or reference level"],
        rows: [
          ["500 kg", "2-4 HP"],
          ["1,000 kg", "4-8 HP"],
          ["2,000 kg", "8-16 HP"],
          ["Shrimply guideline", "1 HP per 125-250 kg"],
          ["Pre-dawn DO", "Above 5 mg/L"],
          ["Dangerous DO", "Below 4 mg/L"],
        ],
      },
    },
    {
      heading: "What DO should I maintain in a shrimp pond?",
      body: [
        "Keep dissolved oxygen (DO) above 5 mg/L before dawn. Watch closely at 4-5 mg/L or if readings keep falling. Below 4 mg/L is dangerous. Run all aerators immediately and recheck DO.",
        "DO usually bottoms out just before sunrise. Photosynthesis stops at night while shrimp, algae and bacteria in the water and sludge keep breathing. A high afternoon reading can hide the overnight drop.",
        "Measure near the bottom at several points, including areas far from a paddlewheel. Compare [DO trends](/resources/water-quality-trends) at the same time each day alongside other [water quality readings](/resources/vannamei-water-quality-parameters).",
      ],
    },
    {
      heading: "When should I add aerators or run them all?",
      body: [
        "Increase aeration when pre-dawn DO approaches 5 mg/L or keeps falling. If shrimp crowd the banks or gather around paddlewheels, run all units immediately and recheck DO.",
        "Extend run time and check DO more often during rain, prolonged cloud cover, near peak biomass or after a plankton crash. Less light means less oxygen production. A sudden [change in water colour](/resources/shrimp-pond-water-colour-algae) can signal a crash.",
        "Measure DO before dawn daily, keep [backup aeration and a generator](/resources/listrik-padam-tambak-udang-vaname) ready, and direct the flow to collect sludge in the centre.",
        "Avoid sizing by area alone. Act before shrimp crowd the banks. At high biomass, keep aerators running overnight even if switching them off would save electricity.",
      ],
    },
    {
      heading: "Are paddlewheels or blowers better?",
      body: [
        "Choose paddlewheels for circular flow or a blower with diffusers to spread bubbles near the bottom. Consider pond shape, available power, maintenance and local equipment supply.",
        "In Kulon Progo, UGM observed growth of 0.10 g/day in paddlewheel ponds and 0.13 g/day in blower ponds. Pond size and stocking density differed, so the study cannot isolate the effect of the equipment.",
      ],
    },
    {
      heading: "Where should I position the paddlewheels in my pond?",
      body: [
        "Point paddlewheels in the same direction around the perimeter so the current moves sludge and leftover feed towards the centre or central drain. Avoid opposing jets.",
        "Check where sludge settles and look for [leftovers on feed trays](/resources/feed-tray-observations). If the flow keeps stirring the bottom or leaves still corners, adjust the angle and recheck bottom DO.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record pre-dawn DO, sampled biomass and paddlewheel run time for each pond in Shrimply. Add afternoon DO, feed amounts and tray observations. Ask Orson to check whether pre-dawn DO is falling as biomass rises. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "When is DO lowest?", answer: "Usually just before sunrise, after a night without photosynthesis." },
    { question: "Can I size aerators by pond area alone?", answer: "No. Allow 1 HP per 125-250 kg of peak biomass, then check each motor’s power rating." },
    { question: "What DO level is dangerous?", answer: "Below 4 mg/L is dangerous. Watch 4-5 mg/L or falling readings and keep pre-dawn DO above 5 mg/L." },
    { question: "How many paddlewheels do I need for 1,000 kg?", answer: "Allow 4-8 HP in total. The number of units depends on the HP per motor." },
    { question: "Can I turn paddlewheels off at night?", answer: "Keep them running at high biomass. Shrimp and microbes use oxygen all night." },
  ],
};
