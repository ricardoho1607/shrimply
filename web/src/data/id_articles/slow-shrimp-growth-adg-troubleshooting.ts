import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  slug: "slow-shrimp-growth-adg-troubleshooting",
  section: "Pertumbuhan dan Sampling",
  label: "Pertumbuhan dan Sampling",
  author: defaultResourceAuthorID,
  title: "Udang Vaname Lambat Tumbuh: Penyebab dan Cara Atasi",
  seoTitle: "Udang Vaname Lambat Tumbuh: Penyebab dan Cara Atasi",
  heading: "Kenapa udang vaname lambat tumbuh dan kerdil?",
  description: "Udang vaname lambat tumbuh? Berat normal DOC 60 adalah 10-12 gram dan DOC 90 adalah 18-22 gram. Cek EHP, FCR, DO, dan kualitas pakan Anda. Hitung ADG udang mu.",
  quickAnswer: "Udang vaname yang sehat mencapai 10-12 gram pada DOC 60 dan 18-22 gram pada DOC 90, di bawah itu berarti pertumbuhan terhambat dan penyebabnya harus dicek.",
  imageBeforeQuickAnswer: true,
  readTime: "8 menit baca",
  tags: [
    "udang tumbuh lambat",
    "troubleshooting ADG",
    "pertambahan bobot harian",
    "MBW udang",
    "biomassa tambak",
    "kelangsungan hidup udang",
    "pertumbuhan vannamei",
    "disparitas ukuran udang",
    "sampling pertumbuhan",
    "evaluasi anco",
    "EHP udang",
  ],
  publishedAt: "2026-07-10",
  image: {
    src: "/resources/images/slow-shrimp-growth-adg-troubleshooting-vannamei.png",
    alt: "Infografis udang vaname lambat tumbuh dan kerdil, dengan langkah cek sampling, pakan, kualitas air, dan kesehatan udang",
    width: 1672,
    height: 941,
  },
  updatedAt: "2026-11-29",
  relatedFeature: { label: "Software Sampling Pertumbuhan Udang", href: "/id/features/growth-sampling" },
  takeaways: ["Penyebab utama adalah EHP, FCR yang memburuk, DO rendah, kualitas pakan buruk, dan padat tebar terlalu tinggi.", "Cek DO dan kualitas air, periksa FCR, dan lakukan tes PCR untuk EHP jika ukuran udang tidak merata."],
  keyTakeaways: [
    "Kalau udang vaname lambat tumbuh, hitung pertambahan bobot harian (ADG). Contohnya, kenaikan bobot rata-rata dari 5 ke 10 gram dalam 20 hari menghasilkan ADG 0,25 gram per hari.",
    "Pakai 10–12 gram pada DOC 60 dan 18–22 gram pada DOC 90 sebagai patokan awal berat udang mu.",
    "Ambil sampel tiap 7–10 hari dengan cara yang sama supaya hasilnya bisa dibandingkan.",
    "Cek oksigen terlarut, terutama menjelang pagi, karena oksigen rendah bisa menurunkan nafsu makan udang mu.",
    "Kalau pertumbuhan tetap lambat dan ukuran makin timpang, minta lab cek EHP dengan tes PCR.",
  ],
  faqs: [
    {
      question: "Apakah udang kerdil bisa mengejar pertumbuhan?",
      answer: "Udang yang terhambat EHP sulit mengejar. Kalau penyebabnya air atau pakan, pertumbuhan bisa membaik setelah kamu memperbaiki penyebabnya."
    },
    {
      question: "Seberapa sering sampling pertumbuhan udang?",
      answer: "Setiap 7-10 hari sekali. Pakai metode yang sama supaya kamu bisa membandingkan hasil dari kolam mu."
    },
    {
      question: "Apa beda ABW dan ADG?",
      answer: "ABW adalah berat rata-rata per ekor. ADG adalah tambahan berat per hari sejak sampling sebelumnya."
    },
    {
      question: "Bagaimana cara menghitung ADG udang?",
      answer: "ADG = (MBW kini dikurangi MBW sebelumnya) dibagi jumlah hari antar sampling. Dari 5 gram ke 10 gram dalam 20 hari, ADG = 0,25 gram per hari."
    },
    {
      question: "Apa arti anco bersih saat MBW stagnan?",
      answer: "Pakan di anco bisa dimakan atau terbawa arus. Cek SR, biomassa, sebaran pakan, posisi anco, isi usus, dan kualitas air sebelum kamu menaikkan pakan."
    },
    {
      question: "Apa patokan berat udang vaname pada DOC 60 dan DOC 90?",
      answer: "Pakai 10-12 gram pada DOC 60 dan 18-22 gram pada DOC 90 sebagai patokan awal, lalu lihat tren di kolam mu."
    }
  ],
  sections: [
    {
      heading: "Berapa berat normal udang vaname DOC 60 dan DOC 90?",
      body: [
        "Berat normal udang vaname adalah 10-12 gram pada DOC 60 dan 18-22 gram pada DOC 90."
      ],
      table: {
        caption: "Tabel target pertumbuhan udang vaname",
        compact: true,
        columns: [
          "Patokan",
          "Target atau catatan"
        ],
        rows: [
          [
            "DOC 60",
            "10-12 gram"
          ],
          [
            "DOC 90",
            "18-22 gram"
          ],
          [
            "Frekuensi sampling",
            "Setiap 7-10 hari"
          ],
          [
            "Yang dicatat",
            "ABW, ADG, SR"
          ]
        ]
      },
      noteLabel: "Rumus ADG udang dan contoh hitung",
      note: "ADG = (MBW kini dikurangi MBW sebelumnya) dibagi jumlah hari antar sampling. Kalau MBW naik dari 5 gram ke 10 gram dalam 20 hari, ADG = 0,25 gram per hari. Target DOC 60 adalah 10-12 gram. Kalau udang mu 8 gram pada DOC 60, bobotnya tertinggal 2-4 gram. Catat ABW di Shrimply tiap minggu dan lihat apakah trennya mendekati target sebelum kamu menaikkan pakan.",
      afterTable: "DOC adalah hari budidaya. Pakai angka ini sebagai patokan awal. Padat tebar, musim, salinitas, pakan, dan kapasitas aerasi memengaruhi laju tumbuh, jadi tiap kolam punya target ADG sendiri. [Bagaimana membaca tabel pertumbuhan udang?](/id/resources/vannamei-growth-chart)"
    },
    {
      heading: "Apa penyebab udang vaname lambat tumbuh?",
      body: [
        "Penyebab utama adalah EHP, FCR yang memburuk, DO rendah, kualitas pakan buruk, dan padat tebar terlalu tinggi.",
        "Mulai dari cek yang paling murah. FCR adalah rasio konversi pakan dan DO adalah oksigen terlarut."
      ],
      ordered: true,
      items: [
        "Cek DO dan kualitas air. DO yang rendah bikin nafsu makan turun. Lihat tren DO terutama menjelang pagi, juga pH pagi dan sore, suhu, salinitas, amonia, dan nitrit. Cek kincir, area yang kurang teraliri, dan endapan organik. [Parameter kualitas air apa yang perlu dicek?](/id/resources/vannamei-water-quality-parameters)",
        "Cek catatan FCR. Kalau pakan yang kamu tebar naik tapi biomassa hampir tetap, cek log pakan, hasil sampling, dan estimasi SR (tingkat kelangsungan hidup). Salah menghitung populasi bisa membuat FCR terlihat berubah.",
        "Cek kualitas dan dosis pakan. Periksa kondisi pakan, sebarannya, posisi anco, dan isi usus. Pakan yang rusak atau tidak tersebar merata bisa mengurangi asupan udang. Anco bersih cuma memberi tahu pakan di titik itu sudah hilang. Kalau ada sisa atau nafsu makan turun, tahan kenaikan ransum sesuai SOP kolam mu. [Berapa dosis pakan yang cocok untuk udang mu?](/id/resources/vannamei-feeding-rate)",
        "Cek kepadatan riil. Hitung ulang populasi dan biomassa dari sampling dan catatan mortalitas. Kalau udang yang bertahan lebih banyak dari perkiraan, persaingan pakan dan kebutuhan oksigen meningkat. Kematian yang luput tercatat bisa bikin kamu memberi pakan untuk biomassa yang sudah berkurang.",
        "Cek EHP (Enterocytozoon hepatopenaei) lewat tes PCR di lab kalau pertumbuhan terus tertahan dan ukuran makin timpang. Catat pola per kolam dan DOC. Batasi perpindahan jala, anco, dan air dari kolam yang dicurigai. EHP dapat mengganggu penyerapan nutrisi. Pertumbuhan lambat saja belum cukup untuk memastikan EHP. Jika udang kerdil juga banyak menunjukkan rostrum bengkok atau antena mengkerut, cek juga kemungkinan [penyakit IHHNV pada udang vaname](/id/resources/penyakit-ihhnv-udang-vaname-kerdil).",
        "[Apa itu penyakit EHP pada udang vaname?](/id/resources/ehp-shrimp-disease)",
      ]
    },
    {
      heading: "Bagaimana cara sampling ABW dan ADG udang?",
      body: [
        "Sampling berat rata-rata (ABW) dan pertumbuhan harian (ADG) dilakukan setiap minggu dan dibandingkan dengan tabel pertumbuhan.",
        "ABW dan MBW sama-sama berarti berat rata-rata per ekor. Timbang sampel yang mewakili beberapa titik di kolam mu dan bagi berat totalnya dengan jumlah ekor. Gunakan cara dan waktu yang konsisten setiap 7-10 hari supaya perbedaan hasil mencerminkan pertumbuhan. Catat DOC, titik sampling, jumlah ekor, ABW, ADG, SR, dan variasi ukuran per kolam. Ulangi sampling yang meragukan sebelum mengubah pakan atau rencana panen."
      ]
    },
    {
      heading: "Apa yang dilakukan jika udang di bawah kurva pertumbuhan?",
      body: [
        "Cek DO dan kualitas air, periksa FCR, dan lakukan tes PCR untuk EHP jika ukuran udang tidak merata.",
        "Ikuti checklist 48 jam ini. Tahan kenaikan pakan karena pakan yang tidak termakan menambah beban organik saat kondisi air atau nafsu makan belum pulih."
      ],
      items: [
        "Hari pertama. Cek ulang MBW, ADG, cara sampling dan jumlah ekor. Cek anco, perilaku udang, mortalitas, dan kincir. Catat kualitas air dan cuaca.",
        "Hari kedua. Bandingkan tren sampling, kualitas air, respons anco, pakan, dan mortalitas. Perbaiki masalah yang paling jelas secara bertahap dan catat tindakan kamu.",
        "Sampling berikutnya. Hitung ulang ABW, ADG, SR, biomassa, dan FCR. Cari perbaikan nafsu makan, air yang stabil, dan kenaikan berat. Hubungi lab kalau pertumbuhan masih macet atau tanda gangguan kesehatan bertambah."
      ]
    },
    {
      heading: "Catat dengan Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Catat pakan, DO, dan pertumbuhan udang mu per kolam di [Shrimply](https://www.shrimplytech.com/id/vannamei-shrimp-farming-app), dan Orson membantu membaca trennya. [Coba gratis hingga 10 kolam](https://www.shrimplytech.com/id/pricing)."
      ]
    }
  ],
  checklist: [],
  sources: [
    {
      title: "Cultured Aquatic Species Information Programme: Penaeus vannamei",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm"
    },
    {
      title: "Shrimp Feed Management: Issues and Perspectives",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/T583/root/18.pdf"
    },
    {
      title: "Best Management Practices for a Mangrove-Friendly Shrimp Farming",
      publisher: "SEAFDEC Aquaculture Department",
      url: "https://repository.seafdec.org/handle/20.500.12066/1947"
    },
    {
      title: "Training Manual on Shrimp Culture and Disease Management in Inland Saline Areas",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2022/12/Final-Training-Manual-shrimp-culture-and-disease-managment_c.pdf"
    },
    {
      title: "Enterocytozoon hepatopenaei Infection in Shrimp: Diagnosis, Interventions, and Food Safety Guidelines",
      publisher: "Microorganisms (MDPI)",
      url: "https://www.mdpi.com/2076-2607/12/1/21"
    }
  ],
  authorHref: "/id/about",
};
