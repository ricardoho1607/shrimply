import type { ResourceArticle } from "../resourceLibrary";
import { blackSludgeResource } from "../blackSludgeResource";

export const article: ResourceArticle = {
  ...blackSludgeResource,
  section: "Water, Health, and Risk",
  label: "Water Quality",
  authorBlockLabel: "Author and Expert Reviewer",
  authorHref: "/about",
  title: "Why does black sludge in my shrimp pond smell like rotten eggs (H2S)?",
  seoTitle: "Black Sludge in Shrimp Ponds: H2S Risks and Removal",
  description: "Black sludge can release H2S that smells like rotten eggs. FAO found 10 ppm in pore water 2 cm below a pond bottom. Learn how to siphon without stirring it up.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["Black sludge in your pond can release H2S that smells like rotten eggs, and FAO reports that Penaeus japonicus larvae lost balance at 0.1 to 2.0 ppm H2S and died instantly at 4 ppm, so maximise aeration and siphon gently without stirring up the bottom."],
  readTime: "4 min read",
  tags: ["black sludge in shrimp ponds", "hydrogen sulfide", "siphoning"],
  image: { ...blackSludgeResource.image, alt: "Black sludge and H2S in vannamei ponds (lumpur hitam H2S tambak udang vaname), aeration, gentle siphoning and drying the pond bed" },
  relatedFeature: { label: "Water Quality Monitoring", href: "/features/water-quality-monitoring" },
  keyTakeaways: [
    "Black sludge in a vannamei pond can release H2S where currents are weak. Smell cannot tell you the concentration.",
    "FAO reports loss of balance at 0.1 to 2.0 ppm and instant death at 4 ppm in Penaeus japonicus larvae. These observations cannot establish safe levels for vannamei.",
    "In one FAO report, pore water 2 cm below the bottom contained 10 ppm H2S while pond water held 0.037 to 0.093 ppm.",
    "Keep aeration high at night. Siphon gently when deposits first appear, perhaps around DOC 20, then repeat as needed.",
  ],
  sections: [
    {
      heading: "What is black sludge on a shrimp pond bottom?",
      body: [
        "Black sludge is a layer of uneaten feed, droppings and dead plankton breaking down where oxygen runs low.",
        "Look in the centre of your pond and behind paddlewheels. Waste settles where the current slows. As the layer thickens, oxygen has further to travel to reach the trapped water.",
      ],
    },
    {
      heading: "Why does black sludge smell like rotten eggs?",
      body: [
        "The smell comes from hydrogen sulfide (H2S), which bacteria produce when they break down sulphur compounds without oxygen.",
        "Decomposers use oxygen faster than the water can replace it. Once oxygen runs out, the sediment becomes anaerobic. Waste breakdown can also produce methane and [ammonia](/resources/cara-menurunkan-amonia-tambak-udang). Test for each separately.",
      ],
    },
    {
      heading: "How dangerous is H2S for vannamei shrimp?",
      body: [
        "A sudden release can kill shrimp, especially when oxygen is already low.",
        "Your shrimp feed near the bottom and can be exposed first. They may struggle to breathe through their gills, eat less and lose balance. If [shrimp die gradually](/resources/udang-vaname-mati-lambat), check other causes too.",
        "FAO cites Shigueno (1975) for the larval observations below. These figures do not set a safety threshold for vannamei grow-out ponds in Indonesia.",
      ],
    },
    {
      heading: "How do I check for black sludge in my pond?",
      body: [
        "Compare the colour and depth of deposits in the same spots each time you check the feed trays.",
        "From a safe bank, gently touch the bottom with a pole and look for black residue on the tip. Stop if foul-smelling bubbles rise. Avoid stirring the bed or leaning in to smell it. Use an H2S test to measure ppm.",
        "If feed remains or [shrimp come to the surface](/resources/udang-vaname-naik-ke-permukaan) or gather at the edges in the morning, check dissolved oxygen (DO) near the bottom and surface immediately.",
      ],
    },
    {
      heading: "How do I manage black sludge and H2S?",
      body: [
        "Maximise aeration first, then siphon small patches so trapped water cannot all escape at once.",
      ],
      ordered: true,
      items: [
        "Run [paddlewheel aerators](/resources/kincir-air-aerasi-tambak-udang-vaname) at full capacity, especially at night when plankton stop making oxygen. Keep the flow from scouring the bottom.",
        "Start when deposits appear. Around DOC 20, or day 20 after stocking, is a rough guide. Start earlier if needed and repeat regularly.",
        "Check trays before adding feed. Adjust the ration if leftovers keep building up.",
        "If needed, exchange 10 to 20 percent of the water gradually to avoid stress, only if the reservoir water is safe and matches pond conditions.",
        "During [pond preparation](/resources/persiapan-tambak-udang-vaname), remove excess sludge and dry the earthen bottom for 7 to 14 days until it cracks.",
      ],
      table: {
        caption: "Black sludge and H2S reference figures",
        columns: ["Observation", "Value or sign", "Context"],
        rows: [
          ["H2S at loss of balance", "0.1 to 2.0 ppm", "Penaeus japonicus larvae (FAO)"],
          ["H2S at instant death", "4 ppm", "Penaeus japonicus larvae (FAO)"],
          ["H2S in pore water", "10 ppm", "2 cm below the bottom during a die-off reported by FAO"],
          ["H2S in pond water", "0.037 to 0.093 ppm", "Same die-off (FAO)"],
          ["Anaerobic sludge", "Black bottom", "Foul-smelling bubbles when disturbed"],
          ["First siphoning", "Around DOC 20", "When deposits appear, then regularly"],
          ["Water exchange", "10 to 20 percent", "Gradually, with safe reservoir water"],
          ["Drying the pond bed", "7 to 14 days", "Until the soil cracks before restocking"],
        ],
      },
    },
  ],
  example: {
    title: "Worked example using FAO figures",
    paragraphs: [
      "10 ppm ÷ 4 ppm = 2.5 times the concentration that killed Penaeus japonicus larvae instantly.",
      "10 ppm ÷ 0.1 ppm = 100 times the lower end of the range where larvae lost balance.",
      "Water trapped in sludge can hold far more H2S than the water above it. Stirring the whole bed can release H2S where your shrimp live. These ratios cannot predict the concentration after mixing in your pond.",
    ],
  },
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "In Shrimply, log siphoning dates, feed left on trays, dawn DO and the colour, smell and thickness of sludge for each pond. Ask Orson to review trends so you can spot thickening deposits before shrimp crowd the edges. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "Is black sludge always dangerous?",
      answer: "Colour alone cannot establish H2S exposure. Check DO and test H2S, especially if feeding slows.",
    },
    {
      question: "How can I check for black sludge?",
      answer: "Compare deposits in quiet spots with those near a paddlewheel. Check trays and dawn DO. Smell cannot tell you the ppm.",
    },
    {
      question: "Can lime solve an H2S problem?",
      answer: "Lime can help stabilise pH. It leaves the sludge in place, so siphon it out gently.",
    },
    {
      question: "When should I remove sludge?",
      answer: "Start as deposits appear, perhaps around DOC 20. Repeat according to how fast they build up.",
    },
    {
      question: "Why avoid stirring up all the sludge at once?",
      answer: "H2S can escape suddenly. FAO found 10 ppm in pore water 2 cm below the bottom while pond water contained just 0.037 to 0.093 ppm.",
    },
  ],
};
