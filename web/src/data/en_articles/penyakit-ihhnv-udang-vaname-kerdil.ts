import type { ResourceArticle } from "../resourceLibrary";
import { ihhnvResource } from "../ihhnvResource";

export const article: ResourceArticle = {
  ...ihhnvResource,
  section: "Water, Health, and Risk",
  label: "Disease Risk",
  authorBlockLabel: "Author and Expert Reviewer",
  title: "Why are vannamei shrimp stunted and uneven in size (IHHNV)?",
  seoTitle: "Stunted Vannamei Shrimp (IHHNV): Signs, PCR & Prevention",
  description: "IHHNV stunts vannamei shrimp with RDS size CV above 30% and 45-90 degree bent rostrums. Check 20-22 nm virus facts, lab PCR testing, and SPF seed steps.",
  quickAnswerLabel: "Quick Answer",
  takeaways: [
    "In vannamei shrimp, IHHNV usually does not cause mass mortality, but it leaves your shrimp stunted and uneven in size with a size coefficient of variation above 30% in runt deformity syndrome populations according to WOAH, so confirm with laboratory PCR testing and prevent it starting from SPF seed.",
  ],
  readTime: "7 min read",
  tags: ["stunted vannamei shrimp", "IHHNV shrimp disease", "udang vaname kerdil", "runt deformity syndrome", "IHHNV PCR test"],
  image: {
    ...ihhnvResource.image,
    alt: "Stunted vannamei shrimp IHHNV (udang vaname kerdil IHHNV) infographic: RDS size CV above 30%, 45-90 degree bent rostrum, 20-22 nm virus, 3-5 week incubation, lab PCR testing, and SPF seed prevention",
  },
  relatedFeature: { label: "Shrimp Disease Alerts & Biosecurity", href: "/features/disease-alerts" },
  keyTakeaways: [
    "Stunted vannamei shrimp (udang vaname kerdil) caused by IHHNV stem from a tiny 20-22 nm DNA virus with a 3-5 week incubation period that triggers chronic runt deformity syndrome (RDS) rather than sudden mass die-offs.",
    "According to WOAH, vannamei populations with RDS show a size coefficient of variation (CV) above 30% (and up to nearly 90%), alongside a rostrum bent 45-90 degrees left or right, deformed sixth abdominal segment, wrinkled antennae, and cuticular roughness.",
    "Stunted growth alone does not prove IHHNV because EHP, underfeeding, high stocking density, and poor water quality also slow growth, so always confirm with laboratory PCR testing.",
    "There is no cure for IHHNV and antibiotics do not kill viruses; prevention relies on SPF post-larvae with SPF documents and batch-specific PCR results, strict pond biosecurity, and full isolation if a pond tests positive.",
  ],
  sections: [
    {
      heading: "What is IHHNV in vannamei shrimp?",
      body: [
        "IHHNV (Infectious Hypodermal and Haematopoietic Necrosis Virus) is a 20-22 nm DNA virus that causes chronic infection in vannamei shrimp, leaving your crop stunted and uneven in size.",
        "According to the WOAH Aquatic Manual, IHHNV is the smallest known penaeid shrimp virus, a non-enveloped single-stranded DNA parvovirus (Decapod penstylhamaparvovirus 1). It can infect every life stage from eggs and larvae to post-larvae, juveniles, and adults, with an incubation period of roughly 3-5 weeks before clinical signs appear in young juveniles.",
        "Why does it stunt your shrimp instead of wiping out the pond overnight? In Pacific whiteleg shrimp (Penaeus vannamei), there is no evidence that IHHNV causes mass mortality the way acute outbreaks can in Penaeus stylirostris. Instead, the virus damages actively growing ectodermal and mesodermal tissues including gills, haemocytes, haematopoietic organs, connective tissue, and the hypodermis that forms the shell. Energy from feed that should build muscle gets diverted into fighting infection and repairing tissue. The result is lagging growth, smaller harvest sizes, a wider size spread, and a worse FCR.",
      ],
    },
    {
      heading: "What are the signs of IHHNV and runt deformity syndrome in vannamei shrimp?",
      body: [
        "The hallmark of IHHNV in vannamei shrimp is runt deformity syndrome (RDS), characterized by wide size disparity with a coefficient of variation (CV) above 30% plus visible shell and rostrum deformities according to WOAH.",
        "Healthy, RDS-free vannamei populations typically show a size CV of 10-30%. When RDS takes hold in a pond, the CV climbs above 30% and can approach 90% as many shrimp stay runted while others grow normally. Physical deformities develop because the virus disrupts cuticle-forming tissues as shrimp grow and molt.",
        "Not every IHHNV-infected shrimp displays obvious deformities, however. During regular [vannamei shrimp sampling](/resources/cara-sampling-udang-vaname), inspect both individual body shapes and weight spread across the net.",
      ],
      items: [
        "A rostrum bent 45-90 degrees to the left or right, shortened, or otherwise deformed.",
        "A deformed or unevenly curved sixth abdominal segment.",
        "Wrinkled, crinkled, or curled antennal flagella.",
        "Cuticular roughness across the shell surface.",
        "Bubble-heads or other cuticular deformities.",
        "Disparate growth in the cast net with many smaller runted shrimp, pushing the size CV above 30%.",
      ],
    },
    {
      heading: "Why are stunted vannamei shrimp not automatically IHHNV?",
      body: [
        "Stunted and uneven shrimp in your pond are not proof of IHHNV on their own, because EHP, feed shortages, high stocking density, and poor water quality also suppress growth.",
        "Jumping straight to a viral diagnosis without checking basic pond records can lead to costly mistakes. First review feed supply, real stocking density, and core water quality using our guide on [slow shrimp growth and ADG troubleshooting](/resources/slow-shrimp-growth-adg-troubleshooting), keeping pre-dawn DO above 5 mg/L (watch 4-5 mg/L, danger below 4 mg/L), pH 7.5-8.5, salinity 10-25 ppt, and temperature 28-32 C.",
        "Among pathogens, [EHP shrimp disease](/resources/ehp-shrimp-disease) is another major cause of stunted shrimp, wide size variation, and rising FCR without mass mortality. EHP targets the hepatopancreas and blocks nutrient absorption without the classic 45-90 degree bent rostrum. When stunting appears together with bent rostrums, deformed sixth abdominal segments, and wrinkled antennae, suspicion points more strongly toward IHHNV and RDS, yet visual signs still require laboratory PCR confirmation.",
      ],
    },
    {
      heading: "How do you diagnose IHHNV with PCR testing?",
      body: [
        "The reliable way to confirm IHHNV in your pond is to submit shrimp samples to a qualified laboratory for PCR testing (real-time PCR or conventional PCR) and follow the laboratory interpretation.",
        "Why are visual checks or farm microscopes not enough? The WOAH Aquatic Manual notes that wet-mount microscopy cannot reliably detect IHHNV, and chronically infected populations do not always show visible deformities. PCR detects IHHNV viral DNA directly in target tissues, eliminating guesswork.",
        "Follow your laboratory collection protocol using live or fresh samples, focusing on smaller or deformed shrimp during grow-out checks. Under WOAH guidelines, appropriate target tissues include gills, pleopods, haemolymph, or whole post-larvae (PL). Avoid submitting hepatopancreas, midgut tissues, or shrimp eyes, because enteric organs are not IHHNV target tissues and eyes contain PCR inhibitors. Always follow the lab interpretation so active infectious IHHNV is evaluated accurately.",
      ],
    },
    {
      heading: "How do you prevent IHHNV in a vannamei shrimp pond?",
      body: [
        "There is no cure for IHHNV, so your strongest protection is blocking the virus before stocking using certified SPF seed with batch-specific PCR results and strict pond biosecurity.",
        "Why is there no treatment? IHHNV replicates inside shrimp cells as a DNA virus, so antibiotics do not kill it at all. No medication, disinfectant dose, or vitamin cures IHHNV, and WOAH reports no proven vaccine or chemotherapy. Because IHHNV spreads both vertically from infected broodstock to eggs and horizontally via contaminated water, shared tools, and cannibalism, exclusion and biosecurity are essential.",
        "Follow these prevention steps before stocking, alongside our full checklist on [how to choose vannamei shrimp seed](/resources/cara-memilih-benur-vaname):",
      ],
      ordered: true,
      items: [
        "Source SPF (Specific Pathogen Free) post-larvae from a reputable hatchery and verify both the SPF documentation and the PCR test report for that exact seed batch.",
        "In Indonesia and similar grow-out setups, check standard PL8 seed for size uniformity and pass a stress test before transport and stocking.",
        "Acclimatize post-larvae gradually for 2-3 hours at stocking to avoid temperature and salinity shock.",
        "Enforce strict biosecurity across every pond: never move water, cast nets, feed trays, scoops, buckets, or shrimp between ponds.",
        "If any pond is suspected or confirmed positive for IHHNV, isolate it immediately, stop all equipment, shrimp, and water transfers to other ponds, and never discharge untreated pond water.",
        "If IHHNV is already present mid-cycle, keep water quality steady (pre-dawn DO above 5 mg/L, watch 4-5 mg/L, danger below 4 mg/L; pH 7.5-8.5; salinity 10-25 ppt; temperature 28-32 C), log sampling weights and size spread regularly, consult your technician and laboratory, review [vannamei shrimp sorting and grading](/resources/sortir-grading-udang-vaname) if harvest separation is planned, and base harvest timing on actual shrimp size and pond economics with your technician.",
      ],
      table: {
        caption: "IHHNV and runt deformity syndrome reference benchmarks",
        columns: ["Parameter or benchmark", "Reference value or status", "Context and verified source"],
        rows: [
          ["IHHNV virus size", "20-22 nm", "Smallest known penaeid shrimp virus; non-enveloped single-stranded DNA virus (WOAH, Genics, DFO Canada)"],
          ["Incubation period", "3-5 weeks", "Clinical signs in young juveniles typically appear within 3-5 weeks (Genics), matching WOAH onset around 35 days"],
          ["RDS size coefficient of variation (CV)", "Above 30%", "May approach 90% in RDS populations; RDS-free vannamei typically show 10-30% CV (WOAH)"],
          ["RDS rostrum deformity", "Bent 45-90 degrees", "Bent left or right, often with deformed sixth abdominal segment, wrinkled antennae, rough cuticle, or bubble-heads (WOAH)"],
          ["Mass mortality in vannamei", "No evidence of mass mortality", "Causes chronic RDS in vannamei, lowering growth, harvest size, uniformity, and FCR (WOAH, Genics)"],
          ["Definitive diagnosis", "Laboratory PCR test", "Real-time or conventional PCR per WOAH Aquatic Manual; follow laboratory interpretation"],
          ["Primary prevention", "SPF seed and biosecurity", "SPF documentation plus batch PCR result, standard PL8, stress test, 2-3 hour acclimatization, strict pond isolation; no cure"],
        ],
      },
      afterTable: "Supporting pond water targets to minimize stress: pre-dawn DO above 5 mg/L (watch 4-5 mg/L, danger below 4 mg/L), pH 7.5-8.5, salinity 10-25 ppt, and temperature 28-32 C.",
    },
  ],
  example: {
    title: "Worked CV calculation (example only, not a farm case or IHHNV diagnosis)",
    paragraphs: [
      "The size coefficient of variation formula is: CV = (standard deviation divided by mean weight) multiplied by 100%. Suppose a sample calculation has a mean shrimp weight of 10 g and a standard deviation of 3.5 g. The arithmetic is: CV = (3.5 / 10) x 100% = 0.35 x 100% = 35%.",
      "A 35% CV sits above the 30% WOAH benchmark for runt deformity syndrome populations. This is a worked example only, not a real pond case and not proof of IHHNV by itself. Treat a CV above 30% as a signal to check rostrum shape, sixth abdominal segments, and antennae, then confirm with laboratory PCR. By logging ABW sampling and size spread by pond in Shrimply, Orson can spot a widening CV trend well before harvest.",
    ],
  },
  recordWithShrimply: {
    heading: "Record it with Shrimply",
    body: "Log ABW sampling weights, size spread per pond, SPF seed batch records, and laboratory PCR reports in Shrimply. Ask Orson to flag a widening CV trend before harvest so you and your technician can check physical signs and schedule PCR testing early. Free up to 10 ponds.",
    app: { href: "/vannamei-shrimp-farming-app", label: "Shrimply shrimp farming app" },
    pricing: { href: "/pricing", label: "See Shrimply plans" },
  },
  faqs: [
    {
      question: "Can IHHNV kill vannamei shrimp?",
      answer: "In vannamei shrimp, there is no evidence that IHHNV causes sudden mass mortality the way it can in P. stylirostris. Its main impact is chronic runt deformity syndrome (RDS), which stunts growth, pushes size CV above 30%, lowers harvest size, and worsens FCR.",
    },
    {
      question: "Do stunted vannamei shrimp always mean IHHNV?",
      answer: "No. Stunted shrimp can also result from EHP, underfeeding, high stocking density, or poor water quality. Physical deformities such as a rostrum bent 45-90 degrees, a deformed sixth abdominal segment, and wrinkled antennae point closer to RDS from IHHNV, but lab PCR testing is still required to confirm.",
    },
    {
      question: "Can IHHNV in vannamei shrimp be cured?",
      answer: "No. There is no proven medication, vaccine, disinfectant dose, or vitamin that cures IHHNV, and antibiotics do not kill viruses. If a pond is infected, isolate it, stop moving tools, shrimp, and water, keep water stable, track sampling and size spread, and decide harvest timing with your technician and lab based on size and economics.",
    },
    {
      question: "Can IHHNV spread to other ponds?",
      answer: "Yes. IHHNV spreads vertically from infected broodstock to eggs and horizontally through contaminated water, shared tools like cast nets or feed trays, and cannibalism. Keep equipment dedicated per pond, isolate infected ponds, and never discharge water without treatment.",
    },
    {
      question: "When should you run an IHHNV PCR test on shrimp seed?",
      answer: "Test before stocking by verifying both SPF documentation and the PCR result for that specific post-larvae batch (commonly around PL8 in Indonesia), alongside uniformity checks, stress testing, and 2-3 hour acclimatization. During grow-out, submit samples to a lab if size CV exceeds 30% or RDS deformities appear.",
    },
  ],
};
