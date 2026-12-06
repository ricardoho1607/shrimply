import type { ResourceArticle } from "../resourceLibrary";
import { vannameiBeginnerGuide, vannameiBeginnerImage } from "../vannameiBeginnerGuide";
import { defaultResourceAuthorID } from "./metadata";

const title = "Cara Budidaya Udang Vaname untuk Pemula";
const category = "Persiapan, Panen dan Modal";
const quickAnswer = "Satu siklus budidaya udang vaname berjalan 100-110 hari dari persiapan tambak sampai panen.";

export const article: ResourceArticle = {
  ...vannameiBeginnerGuide,
  section: category,
  label: category,
  title,
  seoTitle: title,
  heading: "Bagaimana cara budidaya udang vaname untuk pemula?",
  description: "Satu siklus budidaya udang vaname berjalan 100-110 hari dari persiapan tambak sampai panen. Ikuti checklist per DOC untuk tebar, pakan, cek air, dan panen.",
  intro: "Di tambak Ricardo, kolam 2.000 m² dengan kincir 16 HP menghasilkan panen 2 ton. Bagi 2.000 kg dengan 16 HP, hasilnya 1 HP per 125 kg panen.",
  readTime: "5 menit baca",
  quickAnswerLabel: "Jawaban Singkat",
  takeaways: [quickAnswer],
  tags: ["cara budidaya udang vaname", "budidaya udang vaname untuk pemula"],
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  image: { ...vannameiBeginnerImage, alt: "Cara budidaya udang vaname pemula: garis waktu persiapan, tebar, fase awal, pertumbuhan, dan panen" },
  relatedFeature: { label: "Aplikasi Budidaya Udang Vaname", href: "/id/vannamei-shrimp-farming-app" },
  sections: [
    {
      heading: "Berapa lama satu siklus budidaya udang vaname?",
      body: [
        "Satu siklus berjalan 100-110 hari dari tebar benur sampai panen.",
        "Panduan ini dimulai dari persiapan tambak. Untuk kalender kerja, hitung 100-110 hari pemeliharaan sejak tebar dan sisihkan waktu persiapan sebelum DOC 1. Umur 90-120 hari adalah jendela panen. Tanggalnya bisa maju atau mundur sesuai ukuran dan kondisi cangkang udang mu.",
        "Hitung jadwal sampling dari angka ini. Pada siklus 100-110 hari, 100 ÷ 10 = 10 dan 110 ÷ 7 ≈ 16. Jadi sampling tiap 7-10 hari memberi perkiraan sekitar 10-16 kali dalam satu siklus. Jumlah aktual bergantung kapan udang mu sudah bisa disampling dengan aman.",
      ],
      table: {
        compact: true,
        caption: "Tabel tahapan satu siklus budidaya (100-110 hari)",
        columns: ["Tahap", "Fokus"],
        rows: [
          ["Persiapan tambak", "Keringkan, kapur dan sterilisasi sesuai kondisi, lalu isi air"],
          ["Tebar benur", "SPF PL10-PL12 plus aklimatisasi"],
          ["Fase awal", "Blind feeding, jaga plankton"],
          ["Pertumbuhan", "Cek anco, sampling tiap 7-10 hari, cek air harian"],
          ["Panen", "Jendela 90-120 hari, cek cangkang dulu"],
        ],
      },
    },
    {
      heading: "Apa langkah budidaya vaname dari awal sampai panen?",
      body: [
        "Urutannya mulai dari persiapan tambak, pilih benur, tebar, atur pakan, jaga kualitas air, cegah penyakit, lalu panen.",
        "Untuk rencana kolam mu, pakai 1 HP per 125-250 kg biomassa puncak, yaitu berat total udang saat kolam paling penuh. Acuan lama 1 HP per 400-500 kg terlalu longgar untuk rencana ini karena udang dan penguraian sisa pakan sama-sama memakai oksigen. Cek lagi lewat bacaan DO kolam mu, terutama menjelang subuh.",
      ],
      ordered: true,
      items: [
        "Siapkan kolam mu sebelum pesan jadwal tebar. [Bersihkan dasar dan siapkan air](/id/resources/persiapan-tambak-udang-vaname) supaya sisa lumpur tidak cepat menghabiskan oksigen setelah air masuk. Tes kincir dan listrik cadangan sebelum ada udang di kolam.",
        "[Pilih benur SPF PL10-PL12](/id/resources/cara-memilih-benur-vaname) dan minta hasil uji dari hatchery. SPF berarti benur bebas dari patogen tertentu yang diuji. PL menunjukkan umur pascalarva.",
        "Tentukan [padat tebar yang sanggup ditopang kolam mu](/id/resources/vannamei-stocking-density) karena kebutuhan oksigen naik saat udang membesar. Saat tebar, sesuaikan suhu dan salinitas air angkut dengan air kolam secara bertahap supaya benur tidak kaget.",
        "Mulai dengan blind feeding, yaitu pakan dari jadwal awal saat benur masih sulit diamati di anco. Begitu udang bisa dipantau lewat anco, [sesuaikan jatah pakan](/id/resources/vannamei-feeding-rate) dengan sisa di anco dan hasil sampling supaya udang cukup makan dan sisa pakan tidak menumpuk.",
        "[Cek kualitas air kolam mu](/id/resources/vannamei-water-quality-parameters) setiap hari. Ukur DO (oksigen terlarut) menjelang subuh karena udang dan plankton memakai oksigen semalaman. Saat gelap, plankton berhenti menghasilkan oksigen.",
        "Cegah penyakit sejak persiapan dan teruskan sampai panen. Pakai alat terpisah per kolam atau bersihkan sebelum pindah, karena air dan kotoran yang ikut nempel bisa membawa kuman. Kalau nafsu makan turun terus atau kematian naik, cek air dan hubungi teknisi.",
        "Ambil sampel untuk cek ukuran dan kekerasan cangkang sebelum [menentukan waktu panen](/id/resources/kapan-panen-udang-vaname). Cangkang lunak mudah rusak saat diangkat. [Catat hasil timbangan setiap panen](/id/resources/shrimp-harvest-tracking) supaya kamu bisa menilai hasil satu siklus.",
      ],
    },
    {
      heading: "Apa checklist per DOC untuk pemula?",
      body: ["Checklist per DOC (day of culture, atau hari pemeliharaan) membagi tugas menurut umur udang: blind feeding di awal, sampling tiap 7-10 hari, dan cek anco setiap pemberian pakan setelah udang mu bisa dipantau di anco.", "Pakai rentang DOC ini buat menyusun jadwal. Mulai cek anco dan sampling saat ukuran dan respons udang mu sudah bisa diamati."],
      table: {
        compact: true,
        caption: "Checklist kolam menurut DOC",
        columns: ["Rentang DOC", "Harian", "Mingguan dan per fase"],
        rows: [
          ["Sebelum DOC 1", "Pantau air saat kolam disiapkan", "Tes kincir dan listrik cadangan, siapkan alat ukur"],
          ["DOC 1-30", "Blind feeding, catat pakan dan DO, pantau plankton", "Cek amonia tiap minggu dan lihat kapan anco mulai bisa dipakai"],
          ["DOC 31-89", "Catat pakan dan DO, cek anco tiap pemberian pakan", "Cek amonia tiap minggu, sampling tiap 7-10 hari saat udang aman ditangani"],
          ["DOC 90-120, jendela panen", "Lanjutkan cek pakan, anco, dan DO", "Cek ukuran dan cangkang sebelum panen, lalu catat hasil timbang"],
        ],
      },
      afterTable: "Catat pakan, DO, dan hasil sampling per kolam sejak DOC 1 di Shrimply. Orson membantu kamu membaca tren, misalnya DO yang terus turun atau pertumbuhan yang melambat, supaya kamu bisa cek kolam mu lebih awal.",
    },
    {
      heading: "Kesalahan pemula apa yang paling mahal?",
      body: ["Kesalahan termahal adalah pakan berlebih dan telat menyadari kualitas air memburuk, karena keduanya bisa bikin udang mu mati sebelum gejalanya kelihatan jelas."],
      items: [
        "Pakan berlebih. Saat sisa pakan membusuk, bakteri memakai oksigen dan amonia bisa naik. Kalau sisa di anco bertambah, cek DO dan kondisi udang sebelum menentukan porsi berikutnya.",
        "Telat cek air. Air bisa terlihat normal saat DO sudah turun. Ukur di jam yang sama dari hari ke hari supaya penurunan kelihatan, terutama menjelang subuh.",
        "Catatan bolong. Mulai catatan sederhana sejak DOC 1: jam, pakan, DO, hasil anco kalau sudah dipakai, dan hasil sampling saat ada. Kalau udang mu mulai kurang makan, kamu bisa lihat apa yang berubah duluan.",
      ],
    },
  ],
  keyTakeaways: [
    "Cara budidaya udang vaname untuk pemula dimulai dari menyiapkan satu petak yang bisa kamu awasi setiap hari.",
    "Rencanakan 100-110 hari sejak tebar, lalu cek ukuran dan cangkang dalam jendela panen 90-120 hari.",
    "Mulai dengan blind feeding, lalu cek anco tiap pemberian pakan saat udang mu sudah bisa dipantau.",
    "Catat pakan dan DO per kolam sejak DOC 1.",
    "Rencanakan sampling tiap 7-10 hari, sekitar 10-16 kali jika dihitung dari durasi penuh.",
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat pakan, DO, dan pertumbuhan udang mu per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Lihat aplikasi Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Tambak ukuran berapa yang cocok untuk pemula?",
      answer: "Mulai dari satu petak kecil yang bisa kamu awasi penuh setiap hari supaya perubahan cepat ketahuan sebelum mengurus lebih banyak petak.",
    },
    {
      question: "Apakah pemula perlu alat ukur kualitas air?",
      answer: "Ya, DO, pH, dan suhu adalah tiga parameter minimum yang harus bisa kamu ukur sejak DOC 1.",
    },
    {
      question: "Kapan pemula tahu siklusnya berhasil?",
      answer: "Siklus berhasil saat hasil panen memenuhi target SR (persentase udang yang hidup) dan FCR (jumlah pakan per kenaikan berat udang) dari hitungan awal. Simpan catatan untuk siklus berikutnya.",
    },
    {
      question: "Kapan udang vaname siap panen?",
      answer: "Pakai 100-110 hari sebagai durasi tipikal sejak tebar dan 90-120 hari sebagai jendela panen. Cek ukuran dan kekerasan cangkang sebelum pilih tanggal.",
    },
    {
      question: "Berapa kali udang perlu disampling?",
      answer: "Sampling tiap 7-10 hari. Untuk siklus 100-110 hari, perkiraan dari durasi penuh sekitar 10-16 kali. Mulai saat udang mu aman ditangani.",
    },
  ],
};
