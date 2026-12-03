import type { ResourceArticle } from "../resourceLibrary";
import { dryingDays, firstStockingDate, lastPlannedStockingDate, pondPreparation, preparationDays, waterDays } from "../pondPreparation";
import { defaultResourceAuthorID } from "./metadata";

const description = `Persiapan tambak udang vaname: keringkan ${dryingDays} hari, kapur dolomit, sterilisasi, dan air siap tebar ${waterDays} hari setelah pengisian. Checklist lengkapnya di sini.`;

export const article: ResourceArticle = {
  ...pondPreparation,
  section: "Persiapan, Panen & Modal",
  label: "Persiapan, Panen & Modal",
  title: "Bagaimana cara persiapan tambak udang vaname sebelum tebar?",
  seoTitle: "Persiapan Tambak Udang Vaname Sebelum Tebar",
  description,
  quickAnswer: `Tambak udang vaname harus dikeringkan ${dryingDays} hari sebelum tebar, lalu dikapur dan disterilisasi, dan air baru siap ditebar ${waterDays} hari setelah pengisian.`,
  readTime: "4 menit baca",
  author: defaultResourceAuthorID,
  authorHref: "/id/about",
  relatedFeature: { label: "Pencatatan Kualitas Air", href: "/id/features/water-quality-monitoring" },
  takeaways: [
    "Bersihkan lumpur hitam sebelum jemur, lalu tebar dolomit merata di dasar yang kering.",
    "Cek air di hari tebar dan sesuaikan benur secara bertahap dengan air kolam.",
  ],
  keyTakeaways: [
    `Untuk persiapan tambak udang vaname, rencanakan ${preparationDays} hari untuk pengeringan dan menunggu air siap, di luar waktu pengapuran, sterilisasi, dan pengisian.`,
    `Keringkan dasar kolam mu ${dryingDays} hari sampai tanah retak setelah lumpur hitam berlebih diangkat.`,
    "Tebar dolomit merata di dasar yang kering untuk membantu menstabilkan pH.",
    `Pakai ${waterDays} hari setelah isi air sebagai patokan, lalu tebar benur kalau plankton sudah tumbuh dan cek salinitas, pH, serta oksigen terlarut sudah aman.`,
  ],
  sections: [
    {
      heading: "Berapa lama pengeringan tambak sebelum tebar?",
      body: [
        `Keringkan dasar tambak ${dryingDays} hari sampai tanah retak agar gas beracun dan patogen di lumpur mati.`,
        "Kuras kolam mu dan angkat lumpur hitam berlebih, terutama di saluran dan sekitar titik buang. Jemur bagian yang masih basah. Kalau perlu, balik lapisan atas tanah supaya bagian lembap kena udara dan lebih cepat kering.",
      ],
    },
    {
      heading: "Bagaimana cara pengapuran tambak yang benar?",
      body: [
        "Tebar kapur dolomit merata di dasar tambak yang kering untuk menstabilkan pH tanah dan air.",
        "Dolomit membantu menetralkan tanah yang asam dan menambah cadangan penyangga pH. Dolomit juga memasok kalsium (Ca) dan magnesium (Mg). Lakukan pengapuran setelah pengeringan dan sebelum isi air.",
      ],
    },
    {
      heading: "Bagaimana cara sterilisasi tambak udang?",
      body: [
        "Sterilisasi dilakukan setelah pengeringan dan pengapuran untuk membunuh patogen dan hama sebelum air diisi.",
        "Desinfeksi dasar dan pematang. Saring air masuk lewat tandon dan cek saringan serta penghalang kepiting. Kepiting dan ikan liar bisa membawa penyakit atau memangsa benur.",
      ],
    },
    {
      heading: "Kapan air tambak siap ditebar benur?",
      body: [
        `Air siap ditebar ${waterDays} hari setelah pengisian, setelah pemupukan menumbuhkan plankton dan salinitas, pH, serta DO dicek aman.`,
        "Setelah isi air, lakukan pemupukan untuk menumbuhkan plankton. Warna hijau atau cokelat muda bisa jadi tanda plankton tumbuh. Ukur oksigen terlarut (dissolved oxygen, DO) karena warna saja belum menunjukkan air siap.",
        "Cek [parameter kualitas air](/id/resources/vannamei-water-quality-parameters) pada hari tebar. Bandingkan salinitas, pH, dan suhu air kolam dengan air dari tempat pembenihan (hatchery), lalu sesuaikan benur secara bertahap agar perubahan air tidak bikin benur stres. Kalau hasil cek belum aman, tunda tebar. Saat air siap, pakai [kalkulator padat tebar](/id/resources/vannamei-stocking-density) untuk menghitung jumlah benur.",
      ],
      table: {
        caption: "Tabel tahapan persiapan tambak",
        compact: true,
        columns: ["Tahap", "Patokan"],
        rows: [
          ["Pengeringan dasar", `${dryingDays} hari sampai tanah retak.`],
          ["Pengapuran", "Dolomit merata di dasar kering."],
          ["Sterilisasi", "Setelah pengapuran, sebelum isi air."],
          ["Pemupukan", "Untuk menumbuhkan plankton."],
          ["Air siap tebar", `${waterDays} hari setelah pengisian.`],
          ["Cek sebelum tebar", "Salinitas, pH, DO."],
        ],
      },
    },
  ],
  checklist: [],
  example: {
    title: "Contoh dari Shrimply",
    paragraphs: [
      `Pengeringan ${dryingDays} hari ditambah ${waterDays} hari setelah isi air memberi waktu persiapan ${preparationDays} hari, di luar waktu kapur, sterilisasi, dan pengisian. Kalau kamu mulai jemur tanggal 1, perkiraan tebar tanggal ${firstStockingDate} sampai ${lastPlannedStockingDate} sebelum tambahan waktu. Tunda kalau air belum siap.`,
      "Catat tanggal mulai jemur, pengapuran, sterilisasi, pengisian, dan pemupukan di catatan kolam Shrimply. Hitung target tebar dari tanggal pengisian yang benar-benar terjadi. Di hari tebar, catat salinitas, pH, dan DO, lalu cek kecocokan air kolam dengan air asal benur.",
    ],
  },
  faqs: [
    {
      question: "Apakah persiapan tambak baru dan tambak lama sama?",
      answer: `Urutan dasarnya sama untuk tambak tanah, dengan patokan jemur ${dryingDays} hari, pengapuran, dan sterilisasi. Kalau tambak lama punya lumpur hitam tebal, angkat dulu sebelum dijemur.`,
    },
    {
      question: "Bolehkah tebar benur langsung setelah air diisi?",
      answer: `Tunggu ${waterDays} hari sebagai patokan dan tebar setelah plankton tumbuh dan hasil cek air aman. Tunda kalau air belum siap.`,
    },
    {
      question: "Apa saja yang dicek sebelum tebar benur?",
      answer: "Ukur salinitas, pH, dan DO air kolam sebelum tebar. Bandingkan salinitas, pH, dan suhu dengan air dari tempat pembenihan, lalu sesuaikan benur secara bertahap.",
    },
  ],
};
