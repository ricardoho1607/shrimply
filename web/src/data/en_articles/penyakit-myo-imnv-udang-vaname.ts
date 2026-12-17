import type { ResourceArticle } from "../resourceLibrary";
import { myoResource } from "../myoResource";

export const article: ResourceArticle = {
  ...myoResource,
  section: "Water, Health, and Risk",
  label: "Disease Risk",
  authorBlockLabel: "Author",
  title: "Why do vannamei shrimp turn red, and what is Myo (IMNV)?",
  seoTitle: "Myo (IMNV) in Vannamei Shrimp: Signs and Prevention",
  description: "Myo (IMNV) damages vannamei shrimp tail muscle, turning it white then red. Outbreaks can kill 40-70% of shrimp. Check the signs, water quality and RT-PCR.",
  quickAnswerLabel: "Quick Answer",
  takeaways: ["Myo disease is caused by IMNV, a virus that damages vannamei shrimp muscle, turning the tail white then red, and can kill 40-70% of a pond's shrimp."],
  readTime: "5 min read",
  tags: ["Myo", "IMNV", "vannamei shrimp disease", "white muscle", "RT-PCR"],
  image: { ...myoResource.image, alt: "Myo IMNV disease in vannamei shrimp (penyakit myo imnv udang vaname): white then red tail muscle, 40-70% mortality, RT-PCR and biosecurity" },
  relatedFeature: { label: "Shrimp disease alerts", href: "/features/disease-alerts" },
  keyTakeaways: [
    "Myo disease in vannamei shrimp can cause cumulative mortality of 40-70% during an outbreak, usually over days to weeks.",
    "Look for cloudy white tail muscle that may turn red. A red body alone cannot establish Myo.",
    "Confirm IMNV with laboratory RT-PCR. There is no specific cure.",
    "Check batch SPF and PCR records, keep water stable, remove dead shrimp and dedicate equipment to each pond.",
  ],
  sections: [
    {
      heading: "What are the signs of Myo disease in vannamei shrimp?",
      body: [
        "Muscle in the tail segments turns cloudy white, like cotton, and the underside and tail may then turn red like cooked shrimp.",
        "Your shrimp may become weak, cramp, swim slowly or feed less, although some continue feeding until stress triggers severe signs. IMNV damages muscle fibres, causing necrosis (tissue death). Damaged muscle loses its translucency and may turn red.",
        "Signs often appear after stress, but poor water quality and other diseases can also cause redness. White muscle inside the body differs from the shell spots sometimes seen with [white spot disease](/resources/white-spot-syndrome-virus-shrimp).",
        "Reduced feeding also occurs with [EMS/AHPND](/resources/ems-ahpnd-vibrio-udang-vaname), while [TDSD](/resources/penyakit-tdsd-udang-vaname) mainly affects postlarvae.",
      ],
    },
    {
      heading: "What causes Myo disease?",
      body: [
        "Myo is caused by infectious myonecrosis virus (IMNV), a double-stranded RNA virus described in the literature as belonging to the Totiviridae family.",
        "The disease was first reported in Brazil in 2002, then in Indonesia in 2006 in Situbondo, East Java. Juvenile to subadult shrimp are vulnerable in grow-out ponds.",
        "Healthy shrimp can catch IMNV by eating sick or dead shrimp (cannibalism). Transmission through water and from broodstock to postlarvae is also suspected. Sudden changes in temperature or salinity, poor water quality and handling stress can trigger signs in infected shrimp.",
      ],
    },
    {
      heading: "How dangerous is IMNV to your farm?",
      body: [
        "NACA and Virus Research report cumulative mortality of 40-70% during IMNV outbreaks, usually over days to weeks.",
        "Suppose your pond has 100,000 shrimp. At 40% mortality, 100,000 × 40% = 40,000 deaths and 60,000 survivors. At 70%, 100,000 × 70% = 70,000 deaths and 30,000 survivors. That means 40,000-70,000 deaths and only 30,000-60,000 survivors. This is a risk calculation for illustration.",
        "As deaths accumulate slowly, feeding as if the pond still has its full population worsens FCR (feed conversion ratio). Uneaten feed adds organic waste that consumes oxygen as it decomposes. [Track daily deaths](/resources/shrimp-mortality-tracking), revise estimated biomass and compare sampling results with the [vannamei growth chart](/resources/vannamei-growth-chart).",
      ],
      table: {
        compact: true,
        caption: "Myo (IMNV) in vannamei shrimp, key facts",
        columns: ["What to check", "Key facts"],
        rows: [
          ["Typical signs", "White tail muscle, then red underside"],
          ["Pathogen", "IMNV"],
          ["Outbreak mortality", "40-70%"],
          ["First in Indonesia", "2006, Situbondo, East Java"],
          ["Transmission", "Cannibalism, suspected via water and broodstock to postlarvae"],
          ["Confirmation", "Laboratory RT-PCR"],
        ],
      },
    },
    {
      heading: "How can you prevent Myo disease in your pond?",
      body: [
        "Choose IMNV-free postlarvae from a trusted hatchery, and ask for specific pathogen free (SPF) documents and the PCR report for each batch before stocking.",
        "When [choosing postlarvae](/resources/cara-memilih-benur-vaname), match the batch code, date and list of tested pathogens. PL8 is common in Indonesia. PL10 may offer extra margin for long transport or large salinity differences, but PL age alone cannot guarantee freedom from IMNV.",
        "Keep [water quality](/resources/vannamei-water-quality-parameters) stable, using grow-out targets of 28-32°C, optimal salinity 10-25 ppt, DO above 5 mg/L and pH 7.5-8.5. These are general rearing targets rather than outbreak thresholds. Gradual changes give shrimp time to adjust.",
        "Remove dead shrimp promptly to reduce cannibalism. Dedicate equipment to each pond, cleaning and disinfecting it as advised by your technician. Avoid moving wet equipment or water from a suspect pond. Do not rely on antibiotics or products claiming to cure the virus.",
      ],
    },
    {
      heading: "What should you do if your shrimp turn red?",
      body: [
        "Check for white muscle in the tail segments first, then immediately measure DO, pH, temperature and salinity and review recent stressors.",
        "Isolate the pond and stop moving equipment, shrimp and water. Contact your aquatic animal health authority and lab to sample symptomatic shrimp following the lab's instructions. Request RT-PCR (a molecular test detecting viral RNA) to confirm IMNV.",
        "Review mortality and feed trays daily. Avoid an emergency harvest without checking shrimp condition, size, lab results and official advice. Maintain aeration and adjust feeding to tray response while waiting for results.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Record daily deaths, feed tray checks, DO and temperature for each pond in Shrimply. Add pH, salinity, sampling and RT-PCR results to your pond notes. Ask Orson to help compare slowly rising mortality with stressors from previous days. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    { question: "Does a red shrimp body always mean Myo?", answer: "No. Water stress and other diseases can also cause redness. Check for white tail muscle and request RT-PCR to confirm IMNV." },
    { question: "Is there a cure for Myo disease?", answer: "There is no proven specific cure for IMNV. Antibiotics cannot kill viruses. Focus on biosecurity and stable water quality." },
    { question: "When do Myo symptoms appear?", answer: "Signs often appear from the juvenile to subadult stage, particularly after stress. There is no fixed day of culture. Cumulative mortality can reach 40-70% over days to weeks." },
    { question: "Is Myo the same as white spot or EMS?", answer: "Myo damages muscle through IMNV, with deaths often accumulating slowly. White spot is caused by WSSV and can kill quickly. EMS/AHPND is caused by toxin-producing bacteria, while TDSD mainly affects postlarvae. Ask your lab to test for suspected pathogens." },
    { question: "How can you distinguish Myo from ordinary stress?", answer: "Compare daily deaths and white muscle with recent water changes and handling. Stress alone can also whiten muscle. Laboratory testing such as RT-PCR is needed to confirm infection." },
  ],
};
