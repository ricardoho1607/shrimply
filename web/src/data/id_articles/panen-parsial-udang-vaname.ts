import type { ResourceArticle } from "../resourceLibrary";
import { partialHarvestResource } from "../partialHarvestResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...partialHarvestResource,
  section: "Panen dan Keuangan",
  label: "Panen dan Keuangan",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Kapan panen parsial udang vaname dilakukan dan berapa banyak yang dipanen?",
  seoTitle: "Panen Parsial Udang Vaname: Kapan dan Berapa Banyak?",
  description: "Panen parsial udang vaname bisa dimulai saat udang mu mencapai 10-13 gram per ekor. Ambil 20-30% biomassa, 1-3 kali per siklus dengan jarak 7-14 hari.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Panen parsial pertama bisa kamu lakukan saat udang mu mencapai 10-13 gram per ekor (size 100 pada 10 gram), dengan mengambil 20-30 persen biomassa tiap panen, 1-3 kali per siklus dengan jarak 7-14 hari."],
  readTime: "4 menit baca",
  tags: ["panen parsial", "udang vaname", "biomassa", "size udang"],
  image: { ...partialHarvestResource.image, alt: "Panduan panen parsial udang vaname mulai 10-13 gram per ekor, ambil 20-30% biomassa, 1-3 kali per siklus dengan jarak 7-14 hari" },
  relatedFeature: { label: "Software Pelacakan Panen Udang", href: "/id/features/shrimp-harvest-tracking" },
  keyTakeaways: [
    "Panen parsial udang vaname bisa dimulai pada 10-13 gram per ekor. Size 100 berarti 10 gram per ekor.",
    "Ambil 20-30 persen dari biomassa terbaru tiap panen, 1-3 kali per siklus dengan jarak 7-14 hari.",
    "Pakai jala lempar tanpa mengurangi air. Tunda saat udang mu ganti kulit massal.",
    "Hitung ulang biomassa sisa, lalu kurangi pakan harian sekitar 20-35 persen dan cek anco.",
  ],
  sections: [
    {
      heading: "Apa itu panen parsial udang vaname?",
      body: [
        "Panen parsial itu mengambil sebagian udang dari kolam mu lalu memelihara sisanya sampai lebih besar.",
        "Dari [padat tebar](/id/resources/vannamei-stocking-density), kamu tahu berapa ekor yang masuk ke kolam mu. Saat udang tumbuh, total bobot udang hidup atau biomassa naik meski jumlah ekornya tetap. Kalau kolam mu mulai sulit menyediakan cukup oksigen, mengangkat sebagian biomassa bisa menjaga daya dukung kolam. Udang yang tersisa punya ruang lebih luas dan lebih sedikit saingan untuk mendapat oksigen dan pakan.",
      ],
    },
    {
      heading: "Kapan panen parsial pertama dilakukan?",
      body: [
        "Kamu bisa mulai saat hasil sampling menunjukkan 10-13 gram per ekor dan pembeli menerima size itu.",
        "Di [panduan pencatatan panen](/id/resources/shrimp-harvest-tracking), patokannya DOC 60-80 atau 60-80 hari sejak tebar, dengan size 100-80. Size itu jumlah ekor per kg. Size 100 berarti 10 gram per ekor dan size 80 berarti 12,5 gram. Jadi rentangnya masuk dalam patokan awal JALA. Cek [grafik pertumbuhan](/id/resources/vannamei-growth-chart) dan kondisi kolam mu sebelum menentukan tanggal.",
        "Dalam studi Undip tahun 2016, peneliti memanen sebagian udang di petak 2B pada umur 65 hari. Pada umur 80 hari, mereka memanen semua udang yang tersisa di petak 2B dan seluruh udang di petak 2A. Jadwal itu khusus untuk dua petak tersebut.",
      ],
    },
    {
      heading: "Berapa banyak udang yang dipanen tiap panen parsial?",
      body: [
        "Ambil 20-30 persen dari perkiraan biomassa kolam mu saat itu. Menurut JALA, kamu bisa panen parsial 1-3 kali per siklus dengan jarak 7-14 hari. Hitung lagi sebelum menebar jala karena udang yang tersisa terus tumbuh.",
        "Kalau biomassa 1.000 kg, target panen = 1.000 × 20-30% = 200-300 kg. Kalau kamu ambil 200 kg, sisanya 1.000 - 200 = 800 kg. Kalau kamu ambil 300 kg, sisanya 700 kg. Jadi 700-800 kg masih tumbuh di kolam mu.",
        "Kalau biomassa 2.000 kg, target panen = 2.000 × 20-30% = 400-600 kg. Sisanya 2.000 - 600 = 1.400 kg sampai 2.000 - 400 = 1.600 kg, atau 1.400-1.600 kg.",
      ],
      table: {
        compact: true,
        caption: "Panen parsial udang vaname, angka kunci",
        columns: ["Yang dicek", "Patokan atau hasil studi"],
        rows: [
          ["Panen parsial pertama", "10-13 gram per ekor (size 100 pada 10 gram)"],
          ["Jumlah tiap panen", "20-30 persen biomassa"],
          ["Frekuensi", "1-3 kali per siklus"],
          ["Jarak antar panen", "7-14 hari"],
          ["Amonia akhir dalam studi Undip 2016", "0,050 mg/L dengan panen parsial dibanding 0,120 mg/L dengan panen total saja"],
        ],
      },
    },
    {
      heading: "Bagaimana cara panen parsial yang aman untuk udang sisa?",
      body: [
        "Pakai jala lempar tanpa mengurangi volume air kolam supaya udang yang tersisa tidak stres.",
      ],
      items: [
        "Hitung biomassa sebelum panen dan tetapkan target kg. Kalau alatnya memungkinkan, ambil udang terbesar dulu. Timbang tiap tangkapan supaya kamu tidak mengambil terlalu banyak dan menyisakan terlalu sedikit udang.",
        "Jangan keringkan kolam. Tunda [panen saat moulting massal](/id/resources/kapan-panen-udang-vaname) karena cangkang lunak mudah rusak. Kalau udang mu sakit, tunda panen parsial rutin dan minta arahan petugas kesehatan ikan.",
        "Catat hasil per kolam. Kurangi biomassa awal dengan berat panen nyata sebelum menentukan [pakan berikutnya](/id/resources/vannamei-feeding-rate). Patokan awalnya, kurangi pakan harian 20-35 persen, lalu sesuaikan dengan biomassa sisa dan sisa pakan di anco.",
      ],
    },
    {
      heading: "Apakah panen parsial lebih menguntungkan?",
      body: [
        "Di dua petak yang diteliti Undip pada 2016, keuntungan petak dengan panen parsial lebih besar Rp9.063.000 per siklus per petak dibanding petak dengan panen total saja. Hasil kolam mu bisa berbeda.",
        "Dalam perhitungan studi Undip 2016, nilai kini bersih (NPV) panen parsial Rp426,6 juta dibanding Rp88,4 juta untuk panen total saja. Tingkat pengembalian internal (IRR) masing-masing 69,02% dan 27,09%. Amonia akhir masing-masing 0,050 mg/L dan 0,120 mg/L.",
        "Saat jumlah udang berkurang, kebutuhan pakan ikut turun. Lebih sedikit sisa pakan yang terurai bisa menekan beban amonia. Cek [kualitas air](/id/resources/vannamei-water-quality-parameters) dan masukkan semua hasil panen saat [menghitung FCR](/id/resources/fcr-shrimp-farming) supaya kamu bisa menilai pemakaian pakan selama satu siklus.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat panen parsial, perkiraan biomassa sisa, pakan dan pertumbuhan per kolam di Shrimply. Simpan tanggal, kg dan size yang diambil, lalu catat hasil cek anco dan bobot sampel berikutnya. Minta Orson membandingkan kenaikan bobot per hari sebelum dan sesudah panen untuk melihat apakah udang mu tumbuh lebih cepat. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Apakah air tambak harus dikeringkan saat panen parsial?", answer: "Tidak. Pertahankan volume air supaya udang yang tersisa tidak stres." },
    { question: "Alat apa yang dipakai untuk panen parsial?", answer: "Pakai jala lempar supaya kamu bisa menangkap sebagian udang tanpa menurunkan air." },
    { question: "Kenapa sisa udang bisa tumbuh lebih cepat setelah panen parsial?", answer: "Udang punya lebih banyak ruang dan lebih sedikit saingan untuk mendapat oksigen dan pakan." },
    { question: "Berapa banyak yang diambil tiap panen parsial?", answer: "Ambil 20-30 persen dari perkiraan biomassa terbaru di kolam mu." },
    { question: "Kapan panen parsial pertama bisa dilakukan?", answer: "Saat udang mu mencapai 10-13 gram per ekor. Size 100 berarti 10 gram per ekor." },
    { question: "Berapa kali panen parsial dalam satu siklus?", answer: "Patokannya 1-3 kali per siklus dengan jarak 7-14 hari." },
  ],
};
