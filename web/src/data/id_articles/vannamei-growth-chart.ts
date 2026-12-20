import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID, defaultTechnicalReviewerID } from "./metadata";
import { growthChartImage, growthChartSources } from "../vannameiGrowthChartReferences";

export const article: ResourceArticle = {
  slug: "vannamei-growth-chart",
  section: "Pertumbuhan dan Sampling",
  label: "Pertumbuhan & Sampling",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  reviewer: defaultTechnicalReviewerID,
  title: "Tabel Pertumbuhan Udang Vaname DOC 60 dan 90",
  seoTitle: "Tabel Pertumbuhan Udang Vaname DOC 60 dan 90",
  heading: "Berapa berat udang vaname DOC 60 dan DOC 90?",
  description: "Berat udang vaname DOC 60 10,5 sampai 12,5 gram dan DOC 90 18,5 sampai 22,0 gram. Cek tabel acuan, cara sampling tiap 7 sampai 10 hari, dan rumus ABW, ADG, SR.",
  readTime: "7 menit baca",
  quickAnswerLabel: "Jawaban Singkat",
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  publishedAt: "2026-08-29",
  updatedAt: "2026-12-15",
  image: { ...growthChartImage, alt: "Kartu kurva dan tabel pertumbuhan udang vaname dari DOC 30 sampai 120, interval sampling, dan tanda bahaya ADG" },
  imageBeforeQuickAnswer: true,
  keyTakeawaysAfterContent: true,
  relatedFeature: { label: "Software Sampling Pertumbuhan Udang", href: "/id/features/growth-sampling" },
  relatedArticleSlugs: ["kapan-panen-udang-vaname"],
  tags: [
    "grafik pertumbuhan udang vannamei",
    "laju pertumbuhan vannamei",
    "pertumbuhan udang per DOC",
    "bobot udang vaname harian",
    "ADG udang vannamei",
    "pertambahan bobot harian udang",
    "ABW udang",
    "MBW udang vannamei",
    "standar bobot udang vaname",
    "tabel size udang",
    "bobot udang umur 30 hari",
    "bobot udang umur 60 hari",
    "bobot udang umur 90 hari",
  ],
  takeaways: [
    "Berat normal udang vaname mu adalah 10,5 sampai 12,5 gram pada DOC 60 dan 18,5 sampai 22,0 gram pada DOC 90, dengan sampling tiap 7 sampai 10 hari untuk membandingkan ABW dan ADG kolam mu dengan tabel pertumbuhan.",
  ],
  keyTakeaways: [
    "Pakai tabel pertumbuhan udang vaname untuk membandingkan bobot udang mu: 10,5 sampai 12,5 gram pada DOC 60 dan 18,5 sampai 22,0 gram pada DOC 90.",
    "Sampling tiap 7 sampai 10 hari dari beberapa titik di kolam mu, lalu hitung ABW dan ADG.",
    "Kalau ADG di bawah 0,18 g/hari setelah DOC 45 atau turun lebih dari 25 persen, cek DO dini hari dan anco.",
    "Jaga DO dasar di atas 4,0 mg/L sebelum matahari terbit. Kurangi pakan harian 15 sampai 20 persen kalau ada sisa di anco.",
    "Catat tren kolam mu untuk memperkirakan size panen dan cek apakah pertumbuhan masih sesuai target.",
  ],
  sections: [
    {
      heading: "Berapa berat udang vaname DOC 60 dan DOC 90?",
      body: [
        "Berat udang vaname mu biasanya 10,5 sampai 12,5 gram pada DOC 60 dan 18,5 sampai 22,0 gram pada DOC 90.",
        "DOC adalah jumlah hari sejak tebar. Tabel ini memakai padat tebar 60 sampai 120 PL (benur) per m², suhu 28 sampai 32 °C, salinitas 15 sampai 25 ppt, dan protein pakan 35 sampai 38 persen. Acuan [kualitas air udang vaname](/id/resources/vannamei-water-quality-parameters) untuk salinitas lebih luas, yaitu 10 sampai 25 ppt.",
      ],
      afterTable: "Kurva landai di awal karena udang kecil makan sedikit per ekor. Setelah DOC 40, mereka bisa makan lebih banyak dan tumbuh lebih cepat. Saat total bobot udang mendekati batas yang bisa ditopang kolam, kebutuhan oksigen naik dan pertambahan bobot melambat.",
      table: {
        columns: ["DOC (hari)", "Bobot rata-rata, ABW (g)", "ADG (g/hari)", "Size (ekor/kg)", "Fase kolam"],
        rows: [
          ["DOC 30", "3,2 – 4,5 g", "0,10 – 0,15 g/hari", "220 – 310 ekor/kg", "Transisi pakan pendedahan (nursery) ke juvenile pakan butiran; jadwal sampling jala perdana."],
          ["DOC 45", "6,5 – 8,2 g", "0,20 – 0,26 g/hari", "120 – 155 ekor/kg", "Awal fase pertumbuhan cepat (grow-out); pemantauan anco menjadi sangat krusial."],
          ["DOC 60", "10,5 – 12,5 g", "0,25 – 0,32 g/hari", "80 – 95 ekor/kg", "Titik tengah siklus; biomassa melonjak pesat, kebutuhan konsumsi oksigen meningkat tajam."],
          ["DOC 75", "14,5 – 17,0 g", "0,28 – 0,35 g/hari", "58 – 70 ekor/kg", "Puncak laju pertambahan bobot harian (ADG peak); pantau ketat penurunan DO malam hari."],
          ["DOC 90", "18,5 – 22,0 g", "0,25 – 0,33 g/hari", "45 – 55 ekor/kg", "Ukuran panen komersial standar (Size 50); evaluasi kelayakan panen parsial."],
          ["DOC 105", "22,5 – 26,0 g", "0,22 – 0,30 g/hari", "38 – 45 ekor/kg", "Laju tumbuh mulai melandai secara alami; efisiensi pakan menurun seiring puncak biomassa."],
          ["DOC 120", "26,0 – 30,5 g", "0,18 – 0,26 g/hari", "32 – 38 ekor/kg", "Ukuran pasar besar (Size 30); periode risiko tinggi terhadap degradasi kualitas air."],
        ],
      },
    },
    {
      heading: "Bagaimana cara sampling udang yang benar?",
      body: [
        "Sampling udang mu tiap 7 sampai 10 hari, di hari dan jam yang konsisten, dari beberapa titik kolam, lalu timbang, hitung ABW, dan kembalikan udang dengan hati-hati.",
      ],
      items: [
        "Pilih jadwal yang mudah kamu ulang. Siapkan jala halus yang bersih, wadah berisi air kolam, dan timbangan. Catat DOC, tanggal, dan jam.",
        "Ambil sampel dari beberapa titik yang sama tiap putaran. Kalau kamu hanya menjala dekat titik pakan, udang besar yang lebih cepat datang bisa membuat hasil ABW terlalu tinggi.",
        "Hitung ekor dan timbang total udang dari semua titik. Kurangi berat wadah dan air, lalu hitung ABW dari total bobot dan total ekor.",
        "Jaga udang tetap basah, timbang sebentar saja, dan segera lepaskan kembali dengan pelan.",
      ],
      ordered: true,
      afterTable: "[Bagaimana cara sampling udang vaname yang benar?](/id/resources/cara-sampling-udang-vaname) Pakai bobot hasil sampling untuk menyesuaikan [dosis pakan harian](/id/resources/vannamei-feeding-rate) di kolam mu.",
    },
    {
      heading: "Bagaimana rumus ABW, ADG, dan SR udang?",
      body: [
        "ABW adalah berat total sampel dibagi jumlah ekor, ADG adalah kenaikan ABW dibagi jumlah hari antarsampling, dan SR adalah jumlah udang hidup dibagi jumlah yang ditebar dikali 100 persen.",
        "ABW (g/ekor) = berat total sampel (g) ÷ jumlah udang dalam sampel.",
        "ADG (g/hari) = (ABW terbaru − ABW sebelumnya) ÷ jumlah hari antarsampling.",
        "SR (%) = (perkiraan jumlah udang hidup ÷ jumlah benur ditebar) × 100. Jumlah udang dalam jala saja belum cukup untuk menghitung SR.",
        "Contoh ADG. ABW naik dari 5,4 gram pada DOC 48 ke 7,2 gram pada DOC 55. Selisih 1,8 gram dibagi 7 hari menghasilkan sekitar 0,26 g/hari. Kalau lajunya tetap, ABW pada DOC 62 diperkirakan sekitar 9,0 gram.",
        "Size (ekor/kg) = 1.000 ÷ ABW dalam gram. Jika ABW 11,5 gram, hasilnya sekitar 87 ekor per kg, atau size 87.",
        "Contoh hitung SR. Tebar 100.000 benur, perkiraan hidup 75.000 ekor, jadi SR 75 persen.",
      ],
    },
    {
      heading: "Kenapa pertumbuhan udang mandek padahal pakan di anco habis?",
      body: [
        "Anco habis hanya berarti pakan di wadah itu habis, sementara udang mu bisa mandek karena SR lebih tinggi dari perkiraan, sebaran pakan tidak rata, DO dini hari rendah, atau EHP.",
      ],
      items: [
        "Anco ludes dalam 45 menit tapi bobot udang timpang? Cek sebaran dan jumlah pakan. Kalau udang yang hidup lebih banyak dari perkiraan, jatah pakan per ekor lebih kecil. Udang besar juga bisa lebih dulu mendapat pakan.",
        "Sisa pakan di anco setelah 2 sampai 2,5 jam atau usus kosong, bening, atau putus-putus saat jam makan bisa menandakan nafsu makan turun. Bandingkan [hasil kontrol anco](/id/resources/feed-tray-observations) dari beberapa titik.",
        "ADG di bawah 0,18 g/hari setelah DOC 45 atau turun lebih dari 25 persen dari pekan lalu adalah tanda bahaya. Cek DO dini hari dan anco. DO malam di bawah 3,8 mg/L bisa menghentikan pertumbuhan karena udang memakai energinya untuk bertahan hidup.",
        "Alkalinitas di bawah 100 mg/L sebagai CaCO₃ menyulitkan kulit mengeras setelah ganti kulit. Kalau banyak kulit masih lunak, cek [masalah ganti kulit](/id/resources/udang-vaname-moulting).",
        "ADG yang menetap di bawah 0,12 g/hari walau anco habis, apalagi jika ukuran timpang atau kamu melihat kotoran putih, perlu diperiksa. [EHP](/id/resources/ehp-shrimp-disease) bisa mengganggu penyerapan nutrisi. Gejala saja belum cukup untuk memastikan penyebabnya.",
      ],
      ordered: false,
      afterTable: "Data dari Ricardo. Kolam 2.000 m² dengan aerasi 16 HP panen 2 ton. Hitungannya 2.000 kg ÷ 16 HP = 125 kg per HP. Pakai 1 HP per 125 sampai 250 kg biomassa puncak sebagai rentang kerja, lalu cek DO dasar di kolam mu. Alga bernapas pada malam hari, dan bakteri terus mengurai sisa pakan serta lumpur. Proses ini bisa memakai sebagian besar oksigen kolam, sehingga bobot udang saja belum cukup untuk memperkirakan kebutuhan aerasi.",
    },
    {
      heading: "Apa yang dilakukan jika berat udang di bawah kurva pertumbuhan?",
      body: [
        "Cek DO dini hari, anco, alkalinitas, dan FCR dulu. Minta tes PCR jika ADG stagnan lebih dari 14 hari berturut-turut, dan jangan langsung naikkan pakan.",
      ],
      items: [
        "Ukur DO (oksigen terlarut) dekat dasar antara pukul 04.00 sampai 06.00. Jaga DO dasar di atas 4,0 mg/L sebelum matahari terbit.",
        "Cek anco. Kalau pakan tersisa, pangkas jatah harian 15 sampai 20 persen dan pantau lagi. Pakan menyerap 50 sampai 60 persen biaya operasional. Pakan berlebih membusuk, menambah kebutuhan oksigen, dan bisa memicu lonjakan amonia serta nitrit.",
        "Ukur alkalinitas dan jaga di 120 sampai 160 mg/L sebagai CaCO₃ untuk membantu menahan perubahan pH dan menjaga kondisi ganti kulit.",
        "Cek [FCR atau rasio konversi pakan](/id/resources/fcr-shrimp-farming). Kalau makin banyak pakan dibutuhkan untuk kenaikan bobot yang sama, cocokkan catatan pakan, sisa anco, dan hasil sampling.",
        "Kalau pertumbuhan terhenti lebih dari 14 hari berturut-turut, hubungi lab kesehatan ikan untuk PCR. Ikuti [urutan cek saat udang lambat tumbuh](/id/resources/slow-shrimp-growth-adg-troubleshooting) sambil menunggu hasilnya.",
      ],
      ordered: true,
    },
    {
      heading: "Berapa lama udang vaname mencapai size panen?",
      body: [
        "Udang vaname biasanya mencapai size 50 (20 gram) dalam 85 sampai 100 hari dan size 30 sampai 35 (28 sampai 32 gram) dalam 115 sampai 130 hari.",
        "Di atas padat tebar 120 sampai 150 ekor per m², laju tumbuh per ekor bisa turun 15 sampai 25 persen. Udang lebih banyak berebut pakan dan oksigen. Pakai [panduan padat tebar](/id/resources/vannamei-stocking-density) untuk menilai beban kolam mu.",
        "Kalau ABW mendekati target pembeli, cek kekerasan kulit sebelum panen dan [catat hasil panen parsial](/id/resources/shrimp-harvest-tracking) agar perkiraan biomassa untuk pakan dan aerasi tetap sesuai.",
        "[Kapan panen parsial udang vaname dilakukan dan berapa banyak yang dipanen?](/id/resources/panen-parsial-udang-vaname)",
        "Catat ABW, ADG, pakan, anco, DO, dan mortalitas tiap 7 sampai 10 hari per kolam. Bandingkan kurva kolam mu dengan target DOC. Orson membantu membaca tren dan memperkirakan size panen.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat sampling, ABW, ADG, pakan, dan DO per kolam di Shrimply, dan Orson membantu membaca tren pertumbuhan udang mu. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang vaname" },
    pricing: { href: "/id/pricing", label: "Lihat harga" },
  },
  faqs: [
    {
      question: "Berapa bobot rata-rata udang vaname pada DOC 30, 60, dan 90?",
      answer: "Patokan ABW adalah 3,2 sampai 4,5 g pada DOC 30, 10,5 sampai 12,5 g pada DOC 60, dan 18,5 sampai 22,0 g pada DOC 90.",
    },
    {
      question: "Berapa ADG yang baik untuk udang vaname?",
      answer: "Acuan ADG adalah 0,10 sampai 0,15 g/hari pada DOC 1 sampai 30, 0,25 sampai 0,35 g/hari pada DOC 45 sampai 80, dan melandai ke 0,20 sampai 0,26 g/hari setelah DOC 90. Pakai baris DOC di tabel untuk membandingkan hasil sampling pada umur tertentu.",
    },
    {
      question: "Berapa lama udang vaname mencapai size panen?",
      answer: "Size 50 (20 gram) biasanya tercapai dalam 85 sampai 100 hari dan size 30 sampai 35 (28 sampai 32 gram) dalam 115 sampai 130 hari.",
    },
    {
      question: "Kenapa pertumbuhan udang mandek padahal pakan di anco habis?",
      answer: "Anco habis hanya berarti pakan di wadah itu habis. Cek kemungkinan SR lebih tinggi dari perkiraan, sebaran pakan tidak rata, DO dini hari rendah, atau EHP.",
    },
    {
      question: "Bagaimana mengubah ABW menjadi size udang per kg?",
      answer: "Bagi 1.000 dengan ABW dalam gram. Kalau ABW 11,5 gram, hasilnya sekitar 87 ekor per kg, atau size 87.",
    },
    {
      question: "Apakah padat tebar yang tinggi memperlambat pertumbuhan udang?",
      answer: "Ya, di atas 120 sampai 150 ekor per m² laju tumbuh per ekor bisa turun 15 sampai 25 persen karena persaingan pakan dan oksigen meningkat.",
    },
    {
      question: "Seberapa sering kamu perlu sampling udang?",
      answer: "Sampling tiap 7 sampai 10 hari pada hari dan jam yang konsisten supaya kamu bisa membandingkan ABW dan ADG kolam mu.",
    },
    {
      question: "Bagaimana cara sampling dengan stres minimal?",
      answer: "Pakai jala halus yang bersih, jaga udang tetap basah, timbang dengan singkat, lalu segera kembalikan udang ke kolam dengan hati-hati.",
    },
  ],
  checklist: [
    "Jaga jadwal sampling dan ulangi titik yang sama.",
    "Bandingkan catatan ABW dan ADG antarsampling.",
    "Cek DO dasar dini hari dan sisa pakan di anco.",
  ],
  sources: growthChartSources,
};
