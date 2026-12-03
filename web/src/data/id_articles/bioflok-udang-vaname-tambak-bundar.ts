import type { ResourceArticle } from "../resourceLibrary";
import { bioflocRoundTankImage, bioflocRoundTankSlug, bioflocRoundTankSources, bioflocStockingRange } from "../bioflocRoundTank";
import { defaultResourceAuthorID } from "./metadata";

const density = `${bioflocStockingRange} ekor/m³`;
const title = "Bioflok Udang Vaname & Tambak Bundar HDPE: Panduan Lengkap";

export const article: ResourceArticle = {
  slug: bioflocRoundTankSlug,
  section: "Pertumbuhan & Padat Tebar",
  label: "Pertumbuhan & Padat Tebar",
  title,
  seoTitle: title,
  heading: "Bagaimana budidaya bioflok udang vaname di tambak bundar HDPE?",
  description: `Mulai bioflok udang vaname di tambak bundar HDPE dengan ${density}, aerasi 24 jam dan drainase tengah. Pakai molase untuk membantu menjaga rasio C:N.`,
  quickAnswer: `Bioflok udang vaname di tambak bundar HDPE bisa kamu mulai dengan ${density}, aerasi kuat 24 jam, listrik cadangan, dan drainase tengah (central drain).`,
  image: bioflocRoundTankImage,
  imageBeforeQuickAnswer: true,
  readTime: "4 menit baca",
  publishedAt: "2026-12-03",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  relatedFeature: { href: "/id/resources/vannamei-water-quality-parameters", label: "Parameter kualitas air tambak udang vaname" },
  relatedLinks: [],
  takeaways: [],
  keyTakeaways: [
    "Untuk pemula bioflok udang vaname, pakai 100 sampai 200 ekor per m³ sebagai patokan awal. Kolam bundar dengan volume air 100 m³ berisi 10.000 benur pada 100 ekor per m³ dan 20.000 benur pada 200 ekor per m³.",
    "Jalankan aerasi 24 jam dan siapkan listrik cadangan. Flok harus tetap melayang karena saat aerasi mati, flok bisa mengendap, oksigen turun cepat, dan amonia bisa naik.",
    "Jaga rasio karbon terhadap nitrogen (C:N) dengan molase sesuai hasil pantauan. Flok membantu mengolah amonia di kolam mu, jadi kebutuhan ganti air berkurang.",
    "Arus yang berputar dengan baik di tambak bundar HDPE membawa kotoran ke tengah supaya mudah dibuang lewat drainase tengah.",
  ],
  sections: [
    {
      heading: "Apa itu bioflok udang vaname?",
      body: [
        "Bioflok adalah cara budidaya yang membantu bakteri memakai amonia untuk membentuk gumpalan mikroba (flok) dengan menjaga rasio karbon terhadap nitrogen (C:N), jadi air kolam mu jarang perlu diganti.",
        "Molase memberi karbon ke bakteri heterotrof, yaitu bakteri yang tumbuh dengan memakai bahan organik. Bakteri memakai karbon sebagai sumber energi dan nitrogen dari amonia untuk membuat protein sel. Kalau karbon kurang, proses ini melambat dan amonia bisa menumpuk sampai udang mu stres.",
        "Udang mu bisa makan sebagian flok sebagai pakan tambahan. Pakai hasil tes amonia dan kondisi flok untuk memutuskan kapan perlu menambah molase, karena pertumbuhan bakteri juga menghabiskan oksigen.",
      ],
    },
    {
      heading: "Kenapa tambak bundar HDPE cocok untuk bioflok?",
      body: [
        "Di tambak bundar HDPE, drainase tengah memudahkan kamu membuang kotoran yang terkumpul di dasar, dan pelapis HDPE mudah dibersihkan antar siklus.",
        "Arus yang berputar dengan baik membawa kotoran yang mengendap ke tengah. Dinding bundar menghilangkan sudut tempat lumpur biasa menumpuk, tapi arus lemah masih bisa bikin endapan. Buat dasar miring ke tengah, sebar titik aerasi merata dan siapkan genset.",
      ],
    },
    {
      heading: "Berapa padat tebar bioflok untuk pemula?",
      body: [
        `Kalau baru mulai, pakai ${density} sebagai patokan dan pilih batas bawah untuk siklus pertama setelah aerasi dan listrik cadangan kolam mu lulus uji.`,
        "Contoh hitung untuk volume air 100 m³: 100 m³ × 100 ekor/m³ = 10.000 benur, sedangkan 100 m³ × 200 ekor/m³ = 20.000 benur.",
        "Kalau ukuran, tingkat hidup, dan jatah pakan per ekor sama, dua kali jumlah udang bisa mendekati dua kali kebutuhan oksigen dari udang dan beban amonia dari udang serta pakannya. Kebutuhan oksigen seluruh kolam juga dipengaruhi flok. Rencanakan kapasitas aerasi dan listrik cadangan untuk beban yang lebih tinggi sebelum menambah benur.",
        "Semakin padat kolam mu, semakin cepat oksigen bisa turun dan amonia naik, jadi waktu untuk bertindak makin pendek. Cek oksigen terlarut (dissolved oxygen, DO) sebelum subuh bersama [parameter kualitas air tambak udang vaname](/id/resources/vannamei-water-quality-parameters). Panduan [padat tebar udang vaname](/id/resources/vannamei-stocking-density) menjelaskan hubungan jumlah benur, biomassa, dan kapasitas aerasi.",
      ],
    },
    {
      heading: "Apa kunci aerasi di sistem bioflok?",
      body: [
        "Nyalakan aerasi 24 jam agar oksigen cukup dan flok tetap melayang, karena saat aerasi mati flok bisa mengendap, DO bisa turun cepat, dan amonia bisa naik.",
        "Udang mu tetap bernapas saat listrik mati. Mikroba yang mengurai endapan di dasar juga memakai oksigen, jadi cadangan oksigen makin cepat habis.",
      ],
      items: [
        "Jalankan blower atau aerator terus menerus dan cek bagian kolam yang arusnya lemah.",
        "Uji genset dan pastikan alat aerasi utama bisa kembali menyala saat listrik padam.",
        "Ukur volume flok dengan kerucut Imhoff dan cek DO sebelum subuh serta amonia setiap hari. Kalau flok makin banyak atau DO terus turun, cek aliran dan buang kelebihan padatan lewat drainase tengah.",
      ],
      table: {
        caption: "Tabel patokan bioflok tambak bundar",
        compact: true,
        columns: ["Hal", "Patokan"],
        rows: [
          ["Bentuk kolam", "Bundar HDPE, drainase tengah"],
          ["Padat tebar awal", density],
          ["Rasio C:N", "Dijaga dengan molase sesuai hasil pemantauan"],
          ["Aerasi", "24 jam dan listrik cadangan"],
          ["Ganti air", "Minim, flok membantu mengolah amonia di kolam"],
        ],
      },
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat padat tebar, volume flok, DO, dan amonia per kolam di Shrimply, dan Orson membantu membaca trennya. Saat tebar, simpan jumlah benur dan padat tebar per m³ di Catatan Operasional. Tiap hari, isi DO sebelum subuh dan amonia di Kualitas Air, lalu tulis volume flok dan apakah flok masih melayang di catatan itu. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  checklist: [],
  faqs: [
    { question: "Apakah bioflok perlu ganti air?", answer: "Bioflok dirancang untuk minim ganti air karena flok membantu mengolah amonia di kolam, tapi kamu tetap perlu membuang kelebihan lumpur dan memantau kualitas air." },
    { question: "Apa tanda flok yang sehat?", answer: "Flok yang sehat biasanya coklat muda dan melayang merata. Kalau muncul endapan hitam di dasar kolam mu, cek aliran dan DO, karena warna saja belum cukup untuk menilai kondisi flok." },
    { question: "Apakah bioflok cocok untuk pemula?", answer: `Bioflok bisa cocok untuk pemula dengan patokan ${density}, aerasi 24 jam, dan listrik cadangan karena oksigen bisa turun cepat saat aerasi berhenti.` },
  ],
  sources: bioflocRoundTankSources,
};
