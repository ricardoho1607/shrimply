import type { ResourceArticle } from "../resourceLibrary";
import { shrimpCannibalismResource } from "../shrimpCannibalismResource";

export const article: ResourceArticle = {
  ...shrimpCannibalismResource,
  section: "Water, Health, and Risk",
  label: "Disease Risk",
  authorBlockLabel: "Author and Expert Reviewer",
  title: "Why do vannamei shrimp eat each other (cannibalism) and how do you stop it?",
  seoTitle: "Vannamei Shrimp Cannibalism: Causes, Signs & Prevention",
  description: "Vannamei shrimp cannibalism spikes during molting and underfeeding. See the signs, causes, Undip 2021 tryptophan data (13.33%), and pond prevention steps.",
  quickAnswerLabel: "Quick Answer",
  takeaways: [
    "Your vannamei shrimp are most likely to become cannibalistic during molting and when feed runs short, and in a 2021 Undip study 2.25% tryptophan per kg of feed produced a 13.33% cannibalism rate, so fix feed distribution, size uniformity, and aeration first before considering any additive.",
  ],
  readTime: "6 min read",
  tags: ["vannamei shrimp cannibalism", "udang vaname kanibal", "shrimp eating each other", "tryptophan shrimp feed", "molting cannibalism"],
  image: {
    ...shrimpCannibalismResource.image,
    alt: "Vannamei shrimp cannibalism (udang vaname kanibal) guide: 30-50% mass molting feed cut, tray checks every meal, 7-10 day sampling, daily carcass removal, and Undip 2021 study data",
  },
  relatedFeature: { label: "Shrimp Disease Alerts & Biosecurity", href: "/features/disease-alerts" },
  keyTakeaways: [
    "Vannamei shrimp cannibalism (udang vaname kanibal) is a natural behavior that spikes during mass molting, feed shortages, or widening size differences in your pond.",
    "In a 2021 Undip laboratory study (0.81 g average test shrimp, 38% protein feed), 2.25% tryptophan per kg of feed produced a 13.33% cannibalism rate, not a 13.33% reduction and not a commercial farm mixing dose.",
    "Check feed trays every feeding session, sample every 7-10 days, and remove dead shrimp every day so carcasses do not trigger attacks or disease spread.",
    "On mass molting day, cut feed by 30-50% while following tray checks across the 3-5 day appetite dip, spread feed evenly with no hungry spots, and run full aeration to keep pre-dawn DO above 5 mg/L.",
  ],
  sections: [
    {
      heading: "What is cannibalism in vannamei shrimp?",
      body: [
        "Cannibalism in vannamei shrimp is the natural behavior where healthy shrimp eat weak, smaller, dead, or freshly molted pond mates.",
        "Every penaeid shrimp species carries this instinct, so there is no pond treatment that cures it outright. What you can control is what triggers it. Attacks jump when shrimp compete for scarce feed, run low on space, or meet pond mates that cannot fight back. A freshly molted shrimp has a soft shell and moves slowly, making it an easy target.",
        "Because healthy shrimp can consume a soft or weak carcass within hours, you often never see the dead shrimp at the pond edge or central drain. Your pond population quietly shrinks while feed rations stay based on the old count, dragging down your [vannamei shrimp survival rate (SR)](/resources/survival-rate-sr-udang-vaname).",
      ],
    },
    {
      heading: "What are the signs of cannibalism in vannamei shrimp?",
      body: [
        "The clearest signs of cannibalism in your pond are missing legs, tails, or antennae on shrimp in feed trays, cast nets, or siphon checks, alongside a steady drop in estimated SR.",
        "Because carcasses disappear fast on the pond floor, do not wait for floating dead shrimp to confirm a problem. Pair physical checks with daily tray logs and [shrimp mortality tracking](/resources/shrimp-mortality-tracking) so hidden losses show up early.",
      ],
      items: [
        "Missing walking legs, swimming legs, tail segments, or clipped antennae when you lift feed trays or inspect siphon drains.",
        "Torn soft-shell fragments or detached shrimp heads showing up during siphoning, especially after a mass molting night.",
        "Widening size variation in sampling nets as larger shrimp win feed competition and prey on smaller shrimp.",
        "Creeping SR loss and rising FCR even though your daily visible dead count looks low.",
      ],
    },
    {
      heading: "Why do vannamei shrimp become cannibalistic?",
      body: [
        "Vannamei shrimp turn cannibalistic because of four main drivers: unsynchronized molting, underfeeding or uneven feed spread, uneven shrimp sizes, and high stocking density paired with water stress that weakens shrimp.",
        "Here is how each trigger works. First, molting leaves a shrimp soft-shelled and defenseless until its new shell hardens. When shrimp molt on scattered days, hard-shelled shrimp easily attack soft-shelled neighbors. Second, when feed runs short or lands in one corner, competition spikes. Smaller shrimp lose out on pellets, grow weaker, and become easy food for larger shrimp.",
        "Third, high density increases contact between shrimp so aggressive encounters happen more often. Fourth, shrimp weakened by low oxygen or poor water cannot escape. Healthy shrimp that eat sick or dead shrimp can also pick up pathogens, though cannibalism alone never proves a specific disease without further testing. Keep core water parameters on target: pre-dawn DO above 5 mg/L (watch 4-5 mg/L, danger below 4 mg/L), pH 7.5-8.5, salinity 10-25 ppt, TAN below 0.5 mg/L, and NH3-N below 0.05 mg/L.",
      ],
    },
    {
      heading: "How do you stop cannibalism in vannamei shrimp?",
      body: [
        "Control cannibalism by checking feed trays every meal, spreading feed evenly, sampling every 7-10 days to track size uniformity, removing dead shrimp every day, and protecting mass molting nights with full aeration.",
        "Fix daily pond fundamentals before looking at feed additives. During mass [vannamei shrimp molting](/resources/udang-vaname-moulting), keep the standard 30-50% feed cut on molting day because appetite drops for 3-5 days around the molt. At the same time, do not starve the pond until non-molting shrimp fight for food. Follow your [feed tray observations](/resources/feed-tray-observations) and [vannamei feeding rate](/resources/vannamei-feeding-rate) closely so every part of the pond gets even coverage.",
      ],
      ordered: true,
      items: [
        "Check feed trays at every feeding session and spread pellets evenly across the entire feeding zone so smaller shrimp are not trapped in hungry spots.",
        "Follow the mass molting feed benchmark: cut feed by 30-50% on mass molting day while reading trays across the 3-5 day appetite dip, then step rations back up as trays clear.",
        "Run full aeration during mass molting, especially overnight through dawn, keeping pre-dawn DO above 5 mg/L so shells harden faster and shrimp stay active.",
        "Run [vannamei shrimp sampling](/resources/cara-sampling-udang-vaname) every 7-10 days to spot uneven growth early. When size spread widens and separation or harvest sorting is planned, follow clean [vannamei shrimp sorting and grading](/resources/sortir-grading-udang-vaname) practices.",
        "Remove dead shrimp every day through siphoning and bank checks. Clearing carcasses promptly reduces both scavenging attacks and pathogen spread from sick shrimp.",
      ],
    },
    {
      heading: "Does tryptophan in feed reduce vannamei shrimp cannibalism?",
      body: [
        "In a 2021 Undip laboratory study on small vannamei shrimp averaging 0.81 g per shrimp fed a 38% protein test diet, adding 2.25% tryptophan per kg of feed produced a 13.33% cannibalism rate.",
        "Why study tryptophan? Tryptophan is an essential amino acid used to produce serotonin, which helps lower aggressive behavior in shrimp. In the Rachmawati study published in Jurnal Kelautan Tropis Vol. 24 No. 3 (2021), researchers tested four doses (0%, 0.75%, 1.5%, and 2.25% per kg of feed) in a 38% protein test feed on 0.81 g shrimp. The best dose in that trial was 2.25% per kg of feed, achieving a 13.33% cannibalism rate. Note the exact wording: 13.33% was the cannibalism rate recorded in that best treatment, not a 13.33% reduction.",
        "Do not mix tryptophan powder into commercial pond feed at that 2.25% laboratory rate. It was a controlled trial on 0.81 g shrimp, not a commercial farm prescription. Follow your feed label and feed manufacturer guidance, and fix feed distribution, size uniformity, water quality, and molting protection first.",
      ],
      table: {
        caption: "Vannamei shrimp cannibalism triggers and benchmarks",
        columns: ["Trigger or benchmark", "Reference value", "Context and pond note"],
        rows: [
          ["Undip 2021 tryptophan best trial dose", "2.25% per kg feed", "Lab trial across 0, 0.75, 1.5, and 2.25% per kg feed, not a farm mixing prescription"],
          ["Undip 2021 cannibalism rate achieved", "13.33%", "Cannibalism rate recorded at 2.25% dose in that study, not a 13.33% reduction"],
          ["Undip 2021 average test shrimp weight", "0.81 g per shrimp", "Small lab-stage shrimp in Jurnal Kelautan Tropis 24(3)"],
          ["Undip 2021 test feed protein", "38%", "Experimental diet in the 2021 study; follow your commercial feed label on farm"],
          ["Size uniformity sampling schedule", "Every 7-10 days", "Track size spread early and plan grading when sizes become uneven"],
          ["Mass molting day feed cut", "30-50%", "Follow feed trays across the 3-5 day appetite dip; do not starve hungry spots"],
          ["Carcass removal & tray checks", "Remove dead shrimp daily; check trays every meal", "Cuts disease transmission risk and prevents feed competition"],
        ],
      },
      afterTable: "Supporting pond water benchmarks: pre-dawn DO above 5 mg/L (watch 4-5 mg/L, danger below 4 mg/L), pH 7.5-8.5, salinity 10-25 ppt, TAN below 0.5 mg/L, and NH3-N below 0.05 mg/L.",
    },
  ],
  example: {
    title: "Worked calculation (example only, not a farm case or pond prediction)",
    paragraphs: [
      "Suppose an example pond holds 100,000 shrimp and we apply the 13.33% cannibalism rate from the 2021 Undip laboratory study purely to illustrate the percentage scale. The arithmetic is: 100,000 shrimp x 13.33% = 100,000 x 0.1333 = 13,330 shrimp.",
      "Under those specific laboratory study conditions, 13.33% represents about 13,330 shrimp out of 100,000. Treat this as an illustration only, never as a forecast for your pond: the Undip 2021 trial tested small 0.81 g shrimp on a 38% protein experimental diet and cannot be transferred directly to commercial grow-out ponds.",
    ],
  },
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Log feed tray checks every session, daily mortality, 7-10 day sampling weights, and size uniformity by pond in Shrimply. Ask Orson to read the trend so cannibalism shows up early through creeping SR loss and widening size spread. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "Are vannamei shrimp naturally cannibalistic?",
      answer: "Yes. Cannibalism is a natural instinct in vannamei shrimp that cannot be cured with medicine, but you can keep it low with even feeding, uniform sizes, full aeration, and careful molting management.",
    },
    {
      question: "Can cannibalism spread disease in a vannamei shrimp pond?",
      answer: "Yes. Healthy shrimp that eat sick or dead shrimp on the pond floor can catch pathogens, so remove dead shrimp every day. However, cannibalism alone never proves a specific disease without proper testing.",
    },
    {
      question: "Does tryptophan in feed reduce vannamei shrimp cannibalism?",
      answer: "In the 2021 Undip laboratory study (Jurnal Kelautan Tropis 24(3)) on 0.81 g shrimp fed a 38% protein diet, the best dose of 2.25% tryptophan per kg of feed produced a 13.33% cannibalism rate (not a 13.33% reduction). It is a small-shrimp lab result, not a commercial mixing recipe, so follow feed manufacturer guidance and fix feed spread, uniformity, and molting care first.",
    },
    {
      question: "When is vannamei shrimp cannibalism most common?",
      answer: "It peaks during molting when shells are soft and shrimp cannot defend themselves, and whenever feed runs short, feed is spread unevenly, sizes vary widely, or stocking density is high.",
    },
    {
      question: "What should you do during mass molting to prevent cannibalism?",
      answer: "Run full aeration to keep pre-dawn DO above 5 mg/L, cut feed by 30-50% on mass molting day while checking trays every session across the 3-5 day appetite dip, spread feed evenly with no hungry spots, and remove dead shrimp daily.",
    },
  ],
};
