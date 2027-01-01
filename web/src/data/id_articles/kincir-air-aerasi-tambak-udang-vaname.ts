import type { ResourceArticle } from "../resourceLibrary";
import { aerationResource } from "../aerationResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...aerationResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Berapa kincir air yang dibutuhkan tambak udang vaname?",
  seoTitle: "Kincir Air Tambak Udang Vaname: Berapa HP yang Perlu?",
  description: "Hitung kincir air tambak udang vaname dari biomassa puncak. Siapkan 1 HP per 125-250 kg, atau 4-8 HP untuk 1.000 kg. Jaga DO subuh di atas 5 mg/L tiap hari.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Kebutuhan kincir air tambak udang vaname dihitung dari biomassa puncak, sekitar 1 HP untuk 125-250 kg udang, dengan DO subuh dijaga di atas 5 mg/L."],
  readTime: "5 menit baca",
  tags: ["kincir air", "DO", "HP", "vannamei"],
  image: { ...aerationResource.image, alt: "Panduan kincir air aerasi tambak udang vaname, 1 HP per 125-250 kg biomassa puncak dan DO subuh di atas 5 mg/L" },
  relatedFeature: { label: "Software Kualitas Air", href: "/id/features/water-quality-monitoring" },
  keyTakeaways: [
    "Hitung kincir air tambak udang vaname dari biomassa puncak, sekitar 1 HP per 125-250 kg.",
    "Untuk 1.000 kg, siapkan 4-8 HP. Pilih ujung atas kalau DO subuh sering turun.",
    "Jaga DO subuh di atas 5 mg/L. Awasi 4-5 mg/L atau tren turun. Di bawah 4 mg/L berbahaya.",
  ],
  sections: [
    {
      heading: "Berapa HP kincir yang dibutuhkan tambak saya?",
      body: [
        "Bagi biomassa puncak kolam mu dalam kg dengan 250 untuk batas bawah HP dan dengan 125 untuk batas atas. HP itu daya mesin. Untuk tahu jumlah kincir, bagi total HP yang kamu pilih dengan HP tiap unit yang sama besar, lalu bulatkan ke atas.",
        "Biomassa puncak itu total bobot udang hidup paling tinggi selama satu siklus. Mulai dari [padat tebar](/id/resources/vannamei-stocking-density), perkirakan jumlah udang yang masih hidup, lalu kalikan dengan bobot rata-rata menjelang panen. Perbarui perkiraan lewat sampling dan [grafik pertumbuhan](/id/resources/vannamei-growth-chart).",
        "Kalau puncaknya 1.000 kg, hitung 1.000 ÷ 250 = 4 HP dan 1.000 ÷ 125 = 8 HP. Siapkan 4-8 HP. Pilih mendekati 8 HP kalau DO subuh sering turun.",
        "Kolam Ricardo seluas 2.000 m² memakai 16 HP dan panen 2 ton. Itu setara dengan 1 kg/m², 80 HP/ha dan 1 HP per 125 kg.",
        "Patokan Shrimply memperhitungkan beban seluruh kolam. Alga dan bakteri di air serta lumpur bisa menghabiskan sebagian besar oksigen. Makin banyak sisa pakan yang terurai, makin besar kebutuhan oksigennya.",
        "Sebagai pembanding, Boyd memperkirakan tambahan 1 HP untuk tiap kenaikan pakan harian 10 kg/ha. Target oksigennya berbeda. Tetap pakai biomassa puncak dan cek DO subuh di kolam mu.",
      ],
      table: {
        compact: true,
        caption: "Kebutuhan kincir air tambak udang vaname",
        columns: ["Biomassa puncak atau parameter", "Daya atau acuan"],
        rows: [
          ["500 kg", "2-4 HP"],
          ["1.000 kg", "4-8 HP"],
          ["2.000 kg", "8-16 HP"],
          ["Patokan Shrimply", "1 HP per 125-250 kg"],
          ["DO subuh", "Di atas 5 mg/L"],
          ["DO berbahaya", "Di bawah 4 mg/L"],
        ],
      },
    },
    {
      heading: "Berapa DO yang harus dijaga di tambak udang?",
      body: [
        "Jaga oksigen terlarut (DO) subuh di atas 5 mg/L. Awasi ketat kalau DO 4-5 mg/L atau terus turun. Di bawah 4 mg/L sudah berbahaya, segera nyalakan semua kincir dan ukur lagi.",
        "DO biasanya paling rendah menjelang subuh. Malam hari fotosintesis berhenti, tapi udang mu, alga dan bakteri di air serta lumpur tetap bernapas. Angka siang yang tinggi bisa menutupi penurunan itu.",
        "Ukur dekat dasar di beberapa titik, termasuk yang jauh dari kincir. Bandingkan [tren DO](/id/resources/water-quality-trends) pada jam yang sama dan cek [parameter kualitas air](/id/resources/vannamei-water-quality-parameters) lainnya.",
      ],
    },
    {
      heading: "Kapan kincir harus ditambah atau dinyalakan penuh?",
      body: [
        "Tambah aerasi saat DO subuh mendekati 5 mg/L atau turun terus. Kalau udang menepi atau berkumpul di kincir, nyalakan semua kincir sekarang dan cek DO lagi.",
        "Saat hujan, mendung berhari-hari, biomassa mendekati puncak atau [warna air berubah mendadak](/id/resources/shrimp-pond-water-colour-algae) karena plankton mati massal, tambah jam nyala dan pantau DO lebih sering. Cahaya berkurang berarti produksi oksigen turun.",
        "Ukur DO subuh tiap hari, siapkan [aerasi cadangan dan genset](/id/resources/listrik-padam-tambak-udang-vaname), lalu atur arus supaya lumpur terkumpul di tengah.",
        "Jangan hitung dari luas saja atau tunggu udang menepi. Saat biomassa tinggi, jangan matikan kincir malam hari untuk hemat listrik.",
      ],
    },
    {
      heading: "Kincir atau blower, mana yang lebih baik?",
      body: [
        "Pilih kincir kalau kamu perlu arus memutar, atau blower dengan selang dan diffuser kalau kamu perlu menyebar gelembung dekat dasar. Sesuaikan dengan bentuk kolam, daya listrik, perawatan dan alat yang tersedia.",
        "Di Kulon Progo, UGM mencatat pertumbuhan 0,10 g/hari di kolam kincir dan 0,13 g/hari di kolam blower. Luas dan padat tebarnya berbeda, jadi selisih itu belum tentu karena alatnya.",
      ],
    },
    {
      heading: "Bagaimana cara menata posisi kincir di kolam mu?",
      body: [
        "Arahkan kincir searah mengelilingi kolam supaya arus membawa lumpur dan sisa pakan ke tengah atau central drain. Jangan arahkan dua arus saling berhadapan.",
        "Cek tempat lumpur mengendap dan [sisa pakan di anco](/id/resources/feed-tray-observations). Kalau dasar terus teraduk atau ada sudut yang airnya diam, ubah sudut kincir dan ukur lagi DO dekat dasar.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat DO subuh, biomassa hasil sampling dan jam nyala kincir per kolam di Shrimply. Tambahkan DO sore, jumlah pakan dan hasil cek anco. Minta Orson membantu melihat apakah DO subuh makin turun saat biomassa naik. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Kapan DO paling rendah?", answer: "Biasanya menjelang subuh, setelah semalaman tanpa fotosintesis." },
    { question: "Apakah jumlah kincir dihitung dari luas tambak?", answer: "Tidak. Gunakan 1 HP per 125-250 kg biomassa puncak, lalu sesuaikan jumlah unit dengan daya tiap kincir." },
    { question: "Berapa DO yang berbahaya?", answer: "Di bawah 4 mg/L berbahaya. Awasi 4-5 mg/L atau tren turun dan jaga DO subuh di atas 5 mg/L." },
    { question: "Berapa kincir untuk biomassa 1.000 kg?", answer: "Siapkan total 4-8 HP. Jumlah kincir tergantung daya tiap unit." },
    { question: "Bolehkah kincir dimatikan malam hari?", answer: "Jangan matikan saat biomassa tinggi. Udang mu dan mikroba tetap memakai oksigen sampai subuh." },
  ],
};
