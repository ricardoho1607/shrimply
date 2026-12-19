import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID } from "../id_articles/metadata";

export const article: ResourceArticle = {
  slug: "vannamei-stocking-density",
  section: "Farm Management",
  label: "Farm Management",
  author: {
    type: "Organization",
    name: defaultResourceAuthorID.name,
    role: "Aquaculture operations and data specialists",
    bio: "The team prepares practical guides to pond records, water quality and shrimp production.",
  },
  authorHref: "/about",
  title: "How many vannamei shrimp should I stock per m² and per m³?",
  seoTitle: "Vannamei stocking density per m² and m³ | Calculator",
  description: "Calculate vannamei stocking density per m² and m³ for your pond. Check the seed order with a 5% buffer, projected harvest biomass and aerator power needed.",
  quickAnswerLabel: "Quick Answer",
  readTime: "8 min read",
  tags: [
    "vannamei stocking density per m2",
    "vannamei stocking density",
    "shrimp stocking density",
    "shrimp per square meter",
    "PL per m2",
    "intensive shrimp stocking density",
    "semi intensive shrimp stocking density",
    "super intensive shrimp stocking density",
    "how many shrimp per m2",
    "vannamei stocking calculator",
  ],
  publishedAt: "2026-08-29",
  updatedAt: "2026-12-19",
  image: {
    src: "/resources/images/vannamei-density-pondlight.jpg",
    alt: "Four stocking systems and formulas for PL per m² and m³",
    width: 1672,
    height: 941,
  },
  relatedFeature: { label: "Growth & Sampling Software", href: "/shrimp-growth-sampling-software" },
  relatedLinks: [],
  takeaways: [
    "Vannamei stocking density ranges from 5-15 PL/m² in extensive ponds to 150-300+ PL/m² in super-intensive tanks, with aeration setting a practical limit of about 1 HP per 125-250 kg of peak biomass.",
  ],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Match vannamei stocking density to your system and allow about 1 HP per 125-250 kg of peak biomass.",
    "Add 5% only to your order. Use survival rate to project harvest, not to raise the stocking count.",
    "Divide stocking density (PL/m²) by average water depth (m) to get PL/m³. For example, 100 PL/m² ÷ 1.2 m ≈ 83 PL/m³.",
    "Below 4.0 mg/L pre-dawn DO, increase aeration and cut feed by 15-25%.",
  ],
  sections: [
    {
      heading: "What stocking density suits each farming system?",
      body: [
        "Plan for 5-15 PL/m² in extensive ponds, 20-50 PL/m² in semi-intensive ponds, 60-150 PL/m² in intensive ponds and 150-300+ PL/m² in super-intensive tanks.",
        "PL means post-larvae. Pick the row that matches the equipment you can run all night. Yields are estimates. Size pure oxygen injection separately from mechanical aeration.",
      ],
      table: {
        columns: ["Culture System", "Stocking Density (PL/m²)", "Pond Infrastructure & Aeration", "Target Biomass (kg/m²)", "Typical Harvest Yield"],
        rows: [
          ["Extensive", "5-15 PL/m²", "Large earthen/mangrove ponds. tidal water exchange. 0-2 HP aeration", "0.1-0.4 kg/m²", "1.0-3.5 MT / ha"],
          ["Semi-Intensive", "20-50 PL/m²", "Compacted earthen ponds. mechanical paddlewheels (20-96 HP/ha). commercial pellet feed", "0.5-1.2 kg/m²", "5.0-11.0 MT / ha"],
          ["Intensive", "60-150 PL/m²", "Full HDPE plastic lining. central sludge drain. dedicated aeration (48-200 HP/ha)", "1.2-2.5 kg/m²", "12.0-25.0 MT / ha"],
          ["Super-Intensive", "150-300+ PL/m²", "Circular concrete/HDPE tanks. pure O2 injection + micro-pore diffusers. central toilet flushed daily. Mechanical aeration reference: 120-640+ HP/ha", "3.0-8.0+ kg/m²", "30.0-80.0+ MT / ha"],
        ],
      },
    },
    {
      heading: "How do I calculate how many post-larvae to stock?",
      body: [
        "Stocking count (PL) = water surface area (m²) × stocking density (PL/m²).",
        "For example, 2,500 m² × 100 PL/m² = 250,000 PL. Add 5% to cover transport and acclimatisation stress only, giving an order of 262,500 PL. Your stocking target stays at 250,000 PL.",
        "Never divide the stocking count by survival rate (SR). You would crowd the pond from day one to replace losses that may never happen. Use SR only to project harvest.",
        "At 75% SR, 250,000 × 75% = 187,500 shrimp at harvest. At an average body weight (ABW) of 20 g, biomass = 187,500 × 20 g ÷ 1,000 = 3,750 kg. Plan for 15-30 HP.",
      ],
      calculator: true,
    },
    {
      anchor: "survival-rate",
      heading: "How do you calculate shrimp survival rate?",
      body: [
        "Survival rate (SR) is the percentage of the shrimp actually stocked that survived. Use the number put into the pond, not the number ordered. Before harvest, SR is an estimate. Start with records from comparable crops and update the estimate as you collect sample weights, mortality records and harvest records. A weight sample alone cannot tell you how many shrimp are alive.",
        "To estimate how many shrimp are still in the pond, multiply the stocked count by the estimated SR, then subtract any shrimp already taken in partial harvests if that SR still includes them. For example, 200,000 stocked × 80% = 160,000 estimated survivors. If that includes 20,000 already harvested, about 140,000 remain. Do not subtract those shrimp again if your count already reflects what is left in the pond.",
        "Once the crop is fully harvested, calculate the observed crop SR: (shrimp from all partial harvests + shrimp from the final harvest) ÷ shrimp actually stocked × 100. If the final harvest counts 130,000 and the partial harvest counted 20,000, then (20,000 + 130,000) ÷ 200,000 × 100 = 75%. If you only have weights, estimate the count for each harvest by dividing its weight in kg by that harvest’s average weight per shrimp in kg. Mark the result as an estimate rather than an exact count.",
      ],
    },
    {
      heading: "How do I calculate stocking density per m³ in a round tank?",
      body: [
        "Divide stocking density (PL/m²) by average water depth (m) to get PL/m³. For example, 100 PL/m² ÷ 1.2 m ≈ 83 PL/m³.",
        "Measure the water depth, not the wall height. Water volume in a flat-bottomed round tank (m³) = π × radius (m) × radius (m) × water depth (m). Deeper water gives the same shrimp more volume.",
        "The [round biofloc tank guide](/resources/bioflok-udang-vaname-tambak-bundar) uses a separate range of 100-200 PL/m³. Stocking count = water volume (m³) × stocking density (PL/m³). For example, 100 m³ × 100 PL/m³ = 10,000 PL. Add 5% to order 10,500 PL.",
      ],
    },
    {
      heading: "What limits stocking density?",
      body: [
        "Aeration and sludge removal limit carrying capacity, the weight of shrimp your pond can support while maintaining water quality and growth.",
        "At night algae stop producing oxygen, but shrimp, algae and bacteria keep breathing. Feed waste and faeces settle as sludge. Bacteria use oxygen and release ammonia as they break down waste. Check [water quality](/resources/vannamei-water-quality-parameters) near the bottom just before dawn when dissolved oxygen (DO) is often lowest.",
        "Ricardo harvested 2 tonnes from a 2,000 m² pond with 16 HP. That works out to 1 kg/m², 80 HP/ha and 1 HP per 125 kg. Divide peak biomass (kg) by 250 and then by 125 to estimate each end of the power range.",
        "[How many paddlewheel aerators does a vannamei shrimp pond need?](/resources/kincir-air-aerasi-tambak-udang-vaname)",
        "Compare two calculations. At 100 PL/m² × 50% SR × 15 g you get 0.75 kg/m². At 80 PL/m² × 85% SR × 25 g you get 1.70 kg/m². Fewer PL can mean more than twice the biomass if more shrimp survive and grow larger.",
      ],
      table: {
        columns: ["Standing Biomass (kg)", "Biomass Density (2,500 m² Pond)", "Minimum Aeration (1 HP / 250 kg)", "Recommended Aeration (1 HP / 125 kg)", "Pond Bottom & Sludge Management"],
        rows: [
          ["1,000 kg", "0.40 kg/m²", "4 HP", "8 HP", "Clean pond bottom. natural soil mineralization active. light aerator operation."],
          ["2,000 kg", "0.80 kg/m²", "8 HP", "16 HP", "Early sludge accumulation in center. paddlewheels running throughout night."],
          ["3,500 kg", "1.40 kg/m²", "14 HP", "28 HP", "Heavy organic load. central drain flushing mandatory. continuous aeration from midnight."],
          ["5,000 kg", "2.00 kg/m²", "20 HP", "40 HP", "Near intensive carrying capacity limit. requires HDPE lining and daily siphon extraction."],
          ["7,500 kg+", "3.00+ kg/m²", "30+ HP", "60+ HP", "Super-intensive load. pure oxygen/venturi diffusers and automatic generator backup mandatory."],
        ],
      },
    },
    {
      heading: "What density should I start with as a beginner?",
      body: [
        "Start at the low end for your system, such as 20 PL/m² for a semi-intensive pond. The 14 PL/m² in the [budget example](/resources/modal-budidaya-udang-vaname) is an assumption for a 500 m² pond, not a beginner target.",
        "Use the [first crop guide](/resources/cara-budidaya-udang-vaname-pemula) and test aerators, backup power and drains during [pond preparation](/resources/persiapan-tambak-udang-vaname). Before ordering, [check seed quality](/resources/cara-memilih-benur-vaname), SPF certification and hatchery stress test results.",
      ],
    },
    {
      heading: "How can I spot overstocking and what should I do?",
      body: [
        "If pre-dawn DO falls below 4.0 mg/L, increase aeration immediately, retest DO and cut feed by 15-25%. Shrimp eat less when oxygen is low, leaving more feed for bacteria to break down.",
        "Check bottom DO daily at 04:00-05:30 and compare with afternoon levels. Shrimp clustering near paddlewheels, persistent brown foam, dirty gills or soft shells deserve investigation. None proves overcrowding on its own.",
        "Check size variation and [growth](/resources/vannamei-growth-chart) in weekly samples. Watch for average daily gain (ADG) below 0.15 g/day after day 50 even with empty trays. Overestimating SR leads to excess feed. Check cast net counts and leftovers.",
        "Test total ammonia nitrogen (TAN) and nitrite if foul black sludge spreads to feeding areas. Interpret TAN above 1.0 mg/L alongside pH and temperature. Cut feed by 15-25% if nitrite (NO₂-N) exceeds 0.5 mg/L. Direct circulation toward the central drain and siphon sludge.",
        "Plan for day 80 while still on day 30. Above 250 kg/HP, act before DO drops. If sizes diverge in the first 14 days, also check seed quality and acclimatisation records.",
        "Near 85% of aeration capacity, plan a [partial harvest](/resources/kapan-panen-udang-vaname) of 20-35% of biomass, taking the largest shrimp once DO stabilises. This reduces oxygen and feed demand. Avoid adding PL, feed or nitrogen fertiliser to chase a target. Call a technician if DO stays low or deaths continue.",
      ],
    },
    {
      heading: "How should I plan the next crop?",
      body: [
        "Compare peak biomass and pre-dawn DO across crops before raising density. Consider stocking 20-30% less if rainy or cold weather reduces light and water layers stop mixing. Nursing PL10-PL12 in an aerated tank for 18-25 days to 0.5-1.0 g can shorten grow-out.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record stocking density, sampling results, pre-dawn DO and biomass for each pond in Shrimply. Orson helps you spot trends as biomass rises and DO falls. Free for up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "What stocking density suits each farming system?",
      answer: "Plan for 5-15 PL/m² in extensive ponds, 20-50 PL/m² in semi-intensive ponds, 60-150 PL/m² in intensive ponds and 150-300+ PL/m² in super-intensive tanks.",
    },
    {
      question: "How many PL per m² suit an intensive pond?",
      answer: "The intensive range is 60-150 PL/m². Consider the lower part, 60-100 PL/m², if aeration is limited.",
    },
    {
      question: "How do I calculate how many post-larvae to stock?",
      answer: "For example, 2,500 m² × 100 PL/m² = 250,000 PL. Add 5% to cover transport and acclimatisation stress only, giving an order of 262,500 PL. Your stocking target stays at 250,000 PL.",
    },
    {
      question: "How do I calculate stocking density per m³ in a round tank?",
      answer: "Divide stocking density (PL/m²) by average water depth (m) to get PL/m³. For example, 100 PL/m² ÷ 1.2 m ≈ 83 PL/m³.",
    },
    {
      question: "What limits stocking density?",
      answer: "Aeration and sludge removal limit carrying capacity, the weight of shrimp your pond can support while maintaining water quality and growth.",
    },
    {
      question: "How much aeration do I need?",
      answer: "Allow 1 HP per 125-250 kg of peak biomass. Plan for 16-32 HP at 4,000 kg and 8-16 HP at 2,000 kg.",
    },
    {
      question: "Can crowding slow growth?",
      answer: "Yes, shrimp compete for feed. At 100-120 PL/m², check whether ADG has dropped 15-25% from a comparable crop before targeting 30 shrimp/kg. The drop is not fixed.",
    },
    {
      question: "How do earthen and HDPE ponds differ?",
      answer: "Compare 30-50 PL/m² in a semi-intensive earthen pond with 80-150 PL/m² in an intensive HDPE pond as examples. A central drain removes sludge but you still need to check aeration.",
    },
    {
      question: "When should I harvest part of the stock?",
      answer: "Consider taking 20-35% of biomass near 85% of aeration capacity or if pre-dawn DO falls below 4.0 mg/L after day 65. Restore oxygen first at any age.",
    },
  ],
  sources: [
    {
      title: "Shrimp Standard, Appendix VI: Survival rate calculation",
      publisher: "Aquaculture Stewardship Council",
      url: "https://asc-aqua.org/wp-content/uploads/2023/07/ASC-Shrimp-Standard_v1.2.1.pdf#page=147",
    },
    {
      title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices for Vannamei and Tiger Shrimp",
      publisher: "MPEDA",
      url: "https://mpeda.gov.in/?page_id=728",
    },
  ],
};
