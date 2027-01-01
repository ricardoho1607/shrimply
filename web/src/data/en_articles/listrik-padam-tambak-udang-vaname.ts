import type { ResourceArticle } from "../resourceLibrary";
import { powerOutageResource } from "../powerOutageResource";

export const article: ResourceArticle = {
  ...powerOutageResource,
  section: "Water, Health, and Risk",
  label: "Water Quality",
  authorBlockLabel: "Author and Expert Reviewer",
  authorHref: "/about",
  title: "What should I do if the power goes out at my shrimp pond?",
  seoTitle: "Shrimp Pond Power Outage: What to Do First",
  description: "Start the generator and paddlewheels immediately during a shrimp pond power outage. Watch DO at 4-5 mg/L and pause feeding until aeration and oxygen recover.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["Taiwan’s Agricultural Knowledge Portal, cited by YenProtek, warns that a nighttime outage can kill intensively farmed milkfish in 1-2 hours in the worst conditions, so start your generator and paddlewheels immediately to keep dissolved oxygen (DO) from falling below 4 mg/L."],
  readTime: "4 min read",
  tags: ["shrimp pond power outage", "backup generator", "dissolved oxygen"],
  image: { ...powerOutageResource.image, src: "/resources/images/listrik-padam-tambak-udang-vaname-pondlight-en.jpg", alt: "Power outage at a vannamei pond (listrik padam tambak udang vaname), start the generator and paddlewheels, check DO and pause feeding." },
  relatedFeature: { label: "Water Quality Monitoring", href: "/features/water-quality-monitoring" },
  keyTakeaways: [
    "During a power outage at a vannamei pond, start the generator and run paddlewheels before pumps.",
    "The 1-2 hour warning concerns intensive milkfish ponds in Taiwan under worst-case conditions. There is no safe waiting time for vannamei.",
    "Aim for dawn DO above 5 mg/L. Watch closely at 4-5 mg/L. Below 4 mg/L is dangerous.",
    "Pause feeding until aeration and DO recover. Test the generator weekly.",
  ],
  sections: [
    {
      heading: "Why is a power outage dangerous for shrimp ponds?",
      body: [
        "When paddlewheels stop, less oxygen enters the water while your shrimp keep breathing.",
        "At night, algae stop producing oxygen through photosynthesis. Shrimp, algae and bacteria in the water and mud keep using dissolved oxygen (DO). Bacteria consume more oxygen as they break down leftover feed.",
        "DO may fall more slowly in daylight because plankton still produce oxygen. High biomass, dense blooms, hot water or a buildup of [black sludge](/resources/lumpur-hitam-h2s-tambak-udang-vaname) on the bottom can still put shrimp at risk.",
      ],
    },
    {
      heading: "How long can shrimp survive a power outage?",
      body: [
        "Outage duration alone cannot tell you how long your shrimp will survive.",
        "YenProtek cites Taiwan’s Agricultural Knowledge Portal on intensive milkfish ponds. Without paddlewheels, fish can die in 1-2 hours on a hot night with low atmospheric pressure and deeply coloured water. High biomass and a dirty bottom add to the risk.",
        "This worst-case warning comes from Taiwanese milkfish ponds. It does not measure vannamei survival in Indonesia. If DO is already low when the power cuts out, you have less time to act.",
      ],
    },
    {
      heading: "What should I do first when the power goes out?",
      body: [
        "Start your safely installed generator immediately and run the paddlewheels before the pumps.",
      ],
      ordered: true,
      items: [
        "Check that the wheels turn and move water. If the generator fails, switch to backup aeration and call a technician immediately.",
        "Measure DO near the bottom in several places, including far from the wheels. Repeat until stable. Add aeration immediately if DO keeps falling or drops below 4 mg/L.",
        "Watch for shrimp gathering at the edges or [coming to the surface](/resources/udang-vaname-naik-ke-permukaan). Act before these signs appear.",
        "Pause feeding until aeration returns to normal and DO recovers. Bacteria use extra oxygen to break down uneaten feed.",
      ],
    },
    {
      heading: "How can I prepare my pond for a power outage?",
      body: [
        "Keep a generator ready with enough fuel and a battery-backed alarm that can warn you when mains power fails.",
        "A weekly test start is a practical routine, not a regulation. Follow the manufacturer’s instructions. Check that the alarm works and the night crew knows which equipment to start first.",
        "Base your [paddlewheel load](/resources/kincir-air-aerasi-tambak-udang-vaname) on peak biomass, the greatest total weight of live shrimp in a cycle. Shrimply’s planning guide is 1 HP per 125-250 kg. Adjust for dawn DO in your pond.",
        "Run the generator outdoors with exhaust directed away from people and buildings. Prevent power from feeding back into the grid. Only a qualified electrician should install the generator and automatic transfer switch (ATS) or work on the panel.",
      ],
      table: {
        caption: "Power outage emergency guide",
        columns: ["Check", "Guide"],
        rows: [
          ["Without aeration in the worst conditions", "Intensively farmed milkfish in Taiwan can die in 1-2 hours. This is no safe window for vannamei."],
          ["Dawn DO", "Above 5 mg/L"],
          ["Watch closely", "4-5 mg/L"],
          ["Danger", "Below 4 mg/L"],
          ["Emergency aeration load", "1 HP per 125-250 kg of peak biomass"],
          ["Example with 2,000 kg", "8-16 HP of paddlewheels"],
          ["First step", "Start the generator and paddlewheels"],
          ["Feeding", "Pause until aeration and DO recover"],
          ["Generator test start", "Weekly as a practical routine"],
        ],
      },
    },
  ],
  example: {
    title: "Worked example from real pond records",
    paragraphs: [
      "Ricardo’s 2,000 m² pond ran 16 HP of paddlewheels and yielded 2 tonnes or 2,000 kg at harvest. That gives 2,000 kg ÷ 16 HP = 125 kg per HP.",
      "Lower estimate for aeration load is 2,000 ÷ 250 = 8 HP. Upper estimate is 2,000 ÷ 125 = 16 HP.",
      "Plan backup power and paddlewheels for the actual load you need in the 8-16 HP range. Running every wheel on this pond takes 16 HP. A generator that can only run lights and a small pump falls short.",
    ],
  },
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "In Shrimply, record biomass and dawn DO for each pond. Add the time the power failed and the time the generator started to your pond notes. Ask Orson to review trends so you can prioritise the pond with the most biomass while checking DO. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "Is a generator mandatory for intensive shrimp ponds?",
      answer: "If your pond relies on electric paddlewheels, you need reliable backup power. A generator is a practical option. Check local rules for legal requirements.",
    },
    {
      question: "What size generator do I need?",
      answer: "Allow 1 HP of aeration per 125-250 kg of peak biomass, or 8-16 HP for 2,000 kg. Avoid converting HP directly to kVA. Have a qualified electrician check each motor’s nameplate, starting current and other loads to size the generator.",
    },
    {
      question: "Can I save my shrimp if the power stays off overnight?",
      answer: "Backup aeration can keep shrimp alive if it maintains DO, but survival is never guaranteed. Run the wheels through the night and recheck DO until stable after power returns.",
    },
    {
      question: "Do I need a power outage alarm?",
      answer: "Yes, especially when you are away. Use an alarm with its own battery and check that the night crew receives the warning.",
    },
  ],
};
