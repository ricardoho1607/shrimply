import type { ResourceArticle } from "../resourceLibrary";
import { feedingRateImage, feedingRateRows, feedingRateSources } from "../vannameiFeedingRateReferences";
import { defaultResourceAuthorID, defaultNutritionReviewerID } from "./metadata";

export const article: ResourceArticle = {
  slug: "vannamei-feeding-rate",
  section: "Pakan dan Inventaris",
  label: "Manajemen Pakan",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  reviewer: defaultNutritionReviewerID,
  title: "Dosis Pakan Udang Vaname per Hari: Tabel per DOC",
  seoTitle: "Dosis Pakan Udang Vaname per Hari: Tabel per DOC",
  heading: "Berapa dosis pakan udang vaname per hari?",
  description: "Udang vaname 14 gram makan 3,3% dari biomassa per hari. Biomassa 1.000 kg butuh 33 kg pakan per hari. Pakai tabel bobot, kalkulator, dan anco di kolam mu.",
  readTime: "9 menit baca",
  quickAnswerLabel: "Jawaban Singkat",
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  publishedAt: "2026-08-31",
  updatedAt: "2026-12-08",
  image: {
    ...feedingRateImage,
    alt: "Kartu dosis pakan udang vaname: 14 g, 3,3% biomassa, dan 33 kg pakan per hari untuk biomassa 1.000 kg",
  },
  imageBeforeQuickAnswer: true,
  tags: [
    "persentase pakan udang vaname",
    "tabel pakan udang vaname",
    "tabel persentase pakan udang vaname",
    "kalkulator pakan udang",
    "pakan harian udang vaname",
    "persentase pakan berdasarkan bobot tubuh",
    "persentase pakan udang",
    "kebutuhan pakan vaname",
    "cara hitung pakan udang",
    "kontrol anco udang",
    "manajemen pakan tambak",
    "frekuensi pakan harian",
  ],
  takeaways: [
    "Udang vaname 14 gram makan 3,3 persen dari biomassa per hari, jadi 1.000 kg biomassa butuh 33 kg pakan per hari.",
  ],
  keyTakeaways: [
    "Dosis pakan udang vaname per hari untuk bobot 14 g mulai dari 3,3% biomassa, atau 33 kg pakan untuk 1.000 kg biomassa.",
    "Saat udang mencapai sekitar 3,5 g dan anco sudah memberi hasil yang konsisten, pakai hasil anco untuk menyesuaikan pakan.",
    "Bagi 1,2% dari tiap pemberian ke semua anco dan cek setelah 1,5-2,0 jam di fase tengah pembesaran.",
    "Pakai ABW dari sampling terakhir dan kurangi jumlah udang yang sudah dipanen parsial saat menghitung biomassa.",
    "Cek DO dan cuaca sebelum menaikkan pakan.",
  ],
  keyTakeawaysAfterContent: true,
  relatedFeature: { label: "Pengelolaan Pakan dan Stok", href: "/id/features/feed-inventory" },
  sections: [
    {
      heading: "Berapa dosis pakan udang vaname per hari?",
      body: [
        "Dosis pakan adalah persen dari total biomassa udang per hari, dan persennya turun seiring udang membesar, contohnya 3,3 persen untuk udang 14 gram dan 2,7 persen untuk udang 25 gram.",
        "Udang besar bisa makan lebih banyak per ekor, tapi butuh lebih sedikit pakan per gram berat badan karena laju metabolismenya per gram turun. Pakai bobot dari sampling, bukan umur sejak tebar (DOC) saja, karena udang bisa tumbuh beda di tiap kolam. Untuk patokan bobot, lihat [Berapa berat udang vaname DOC 60 dan DOC 90?](/id/resources/vannamei-growth-chart).",
        "Tabel ini memberi jatah awal. Sesuaikan dengan panduan produsen pakan, pelet yang kamu pakai, pakan alami, kepadatan, kualitas air, dan hasil anco.",
      ],
      table: {
        caption: "Tabel pemberian pakan udang vaname berdasarkan bobot",
        compact: true,
        columns: [
          "Bobot rata-rata",
          "Pakan awal (% biomassa per hari)",
        ],
        rows: feedingRateRows("id"),
      },
      note: "Di bawah 1,65 g, ikuti jadwal benur dari hatchery atau produsen pakan berdasarkan jumlah tebar dan DOC. Pakai kalkulator kalau bobot ada di antara dua baris tabel.",
      noteLabel: "Patokan",
    },
    {
      heading: "Apa itu blind feeding pada udang vaname?",
      body: [
        "Blind feeding adalah pemberian pakan terjadwal tanpa cek anco sampai udang mencapai sekitar 3,5 gram.",
        "Udang mu masih kecil di awal siklus. Sedikit udang yang menemukan pakan di anco, jadi sisa di satu titik belum mewakili nafsu makan di kolam mu. Pakai jadwal sesuai jumlah benur, DOC, dan panduan produsen pakan.",
        "Saat hasil sampling menunjukkan bobot sekitar 3,5 g dan beberapa anco menunjukkan pola makan yang konsisten, mulai pakai hasil anco untuk mengatur jatah. Lihat urutannya di [panduan budidaya udang vaname untuk pemula](/id/resources/cara-budidaya-udang-vaname-pemula).",
      ],
    },
    {
      heading: "Kapan pakan udang dinaikkan atau diturunkan?",
      body: [
        "Setelah udang melewati 3,5 gram, pakai hasil anco untuk mengatur pakan. Kalau beberapa anco berulang kali habis dan air stabil, kamu boleh naikkan sedikit. Kalau ada sisa yang konsisten, kurangi jatah berikutnya.",
        "Bagi 1,2% dari tiap pemberian pakan secara merata ke semua anco. Pada fase tengah pembesaran, cek setelah 1,5-2,0 jam. Pakai titik dan waktu cek yang konsisten. Hindari menaruh semua anco di satu arus kincir atau di tempat lumpur menumpuk.",
        "Kalau sisa lebih dari 10% muncul di beberapa anco, kurangi jatah sesuai SOP kolam mu dan cek DO, suhu, pH, cuaca, dan perilaku udang. Kalau satu anco habis tapi yang lain banyak sisa, cek sebaran pakan, arus, dan waktu angkat. Bakteri yang mengurai pakan sisa memakai oksigen dan melepas amonia, sehingga DO turun dan amonia bisa naik. Untuk waktu cek dan aturan penyesuaian, lihat [Bagaimana cara baca anco (feed tray) udang vaname?](/id/resources/feed-tray-observations)",
      ],
    },
    {
      heading: "Bagaimana cara menghitung biomassa tambak udang?",
      body: [
        "Biomassa sama dengan perkiraan jumlah udang hidup dikali berat rata-rata (ABW) dari sampling terakhir.",
        "[Bagaimana cara sampling udang vaname yang benar?](/id/resources/cara-sampling-udang-vaname)",
        "Perkirakan jumlah udang hidup dari jumlah tebar dikali tingkat kelangsungan hidup (SR) dibagi 100, lalu kurangi jumlah ekor yang sudah dipanen parsial jika belum dikurangi dalam estimasi. Kalikan jumlah yang tersisa dengan ABW dalam gram, lalu bagi 1.000 untuk dapat biomassa dalam kg.",
        "Pakan harian (kg) = biomassa (kg) × persentase pakan ÷ 100. Untuk udang 14 g, 1.000 kg × 3,3% = 33 kg pakan per hari.",
        "Untuk ABW 12,0 g, kalkulator mengambil angka di antara dua titik tabel, yaitu 3,47%. Pada biomassa 3.500 kg, 3.500 kg × 3,47% ≈ 121,5 kg per hari, atau sekitar 30,4 kg tiap pemberian bila dibagi 4 kali.",
        "Contoh lain: 200.000 benur dengan SR 80% dan panen parsial 20.000 ekor menyisakan 140.000 ekor. Pada ABW 8,0 g, biomassanya 1.120 kg. Dengan takaran 4,10%, jatah awalnya 45,9 kg per hari.",
        "Masukkan biomassa kolam mu atau hitung dari jumlah tebar, perkiraan SR, panen parsial, dan ABW terbaru.",
        "Kalkulator memakai kurva yang sama dengan modul kolam Shrimply dan membagi jatah harian sesuai jumlah pemberian dan anco yang kamu masukkan. Cek jatah awal ini dengan kualitas air, hasil anco, dan tren pertumbuhan sebelum kamu mengubah pakan.",
      ],
      calculator: true,
    },
    {
      heading: "Apa yang harus kamu cek di air dan cuaca sebelum memberi pakan?",
      body: [
        "Cek DO (oksigen terlarut), suhu, pH, salinitas, dan perubahan cuaca sebelum menebar pakan.",
        "Kalau udang mu makan lebih sedikit, cek air sebelum mengubah jatah pakan. [Berapa DO, pH, suhu, dan salinitas normal untuk udang vaname?](/id/resources/vannamei-water-quality-parameters)",
        "Kalau DO turun di bawah 4 mg/L, di bawah target aman kolam mu, atau sedang turun cepat, tambah aerasi, tunda atau kurangi pakan, dan ukur lagi sebelum lanjut. Cek terutama menjelang subuh dan setelah cuaca ekstrem.",
        "Perubahan suhu dan ganti kulit (moulting) bisa mengubah nafsu makan. Setelah hujan lebat atau perubahan plankton, bandingkan pH, salinitas, dan respons anco dengan kondisi normal. Cek juga mutu dan penyimpanan pelet kalau konsumsi tiba-tiba turun.",
      ],
    },
    {
      heading: "Apa tanda pakan udang berlebih atau kurang?",
      body: [
        "Pakan yang sering tersisa di beberapa anco bisa menandakan pakan berlebih, sedangkan anco yang selalu habis disertai pertumbuhan lambat bisa menandakan pakan kurang.",
        "Pakan berlebih bisa membuat dasar kolam gelap dan berbau, menekan DO menjelang subuh, dan memburukkan FCR. [Bagaimana cara menghitung FCR udang vaname?](/id/resources/fcr-shrimp-farming) Pakai panduan ini untuk membandingkan pakan dengan pertambahan biomassa.",
        "Kalau udang sering mencari makan di tepi atau ukuran makin tidak rata, cek juga sebaran pelet, arus, letak anco, dan cara sampling. Kalau angka pakan atau biomassa melonjak tiba-tiba, cek catatan pakan, mortalitas, panen parsial, dan sampling yang mungkin terlewat.",
      ],
    },
    {
      heading: "Kapan kamu perlu konsultasi dengan ahli?",
      body: [
        "Tahan kenaikan pakan dan hubungi ahli kesehatan udang kalau nafsu makan tetap turun selama beberapa jadwal, kematian berlanjut, atau air sulit distabilkan.",
        "Cari bantuan juga kalau udang berenang tidak normal, tampak berubah, atau kondisi kolam tidak membaik setelah penyesuaian. Bawa catatan air, mortalitas, dan anco supaya ahli bisa memeriksa penyebabnya.",
      ],
    },
    {
      heading: "Bagaimana Shrimply memperkirakan biomassa kolam mu?",
      body: [
        "Shrimply memperkirakan biomassa otomatis dari data tebar, mortalitas, panen parsial, dan ABW hasil sampling.",
        "Catat pakan, DO, dan hasil sampling per kolam. Orson membantu membaca tren pakan dan pertumbuhan supaya kamu bisa memeriksa kapan jatah mulai tidak cocok. Catatan yang kosong atau terlambat bisa membuat estimasi meleset, jadi cek juga langsung di kolam.",
        "Catatan pemberian pakan mengurangi stok gudang. Catatan sampling menyimpan bobot dan konteks pakan tanpa mengurangi stok.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat pakan, DO, dan pertumbuhan udang mu per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam.",
    app: {
      href: "/id/vannamei-shrimp-farming-app",
      label: "Aplikasi budidaya udang Shrimply",
    },
    pricing: {
      href: "/id/pricing",
      label: "Lihat paket",
    },
  },
  faqs: [
    {
      question: "Berapa persentase pakan yang direkomendasikan untuk udang vaname?",
      answer: "Kurva pakan turun dari 6,5% pada ABW 1,65-3,0 g menjadi 2,1% di atas 33,0 g. Patokan untuk 14 g adalah 3,3% dan untuk 25 g adalah 2,7%. Jatah akhir bergantung pada biomassa, pakan, suhu, DO, dan hasil anco.",
    },
    {
      question: "Bagaimana cara menghitung pakan harian untuk udang vaname?",
      answer: "Pakan harian (kg) = biomassa (kg) × persentase pakan ÷ 100. Pada 14 g dan 3,3%, biomassa 1.000 kg butuh 33 kg per hari dan 3.000 kg butuh 99 kg per hari sebelum penyesuaian anco.",
    },
    {
      question: "Berapa kali frekuensi pemberian pakan udang vaname per hari?",
      answer: "Biasanya 3-5 kali per hari. Sesuaikan dengan ukuran udang, ketahanan pelet di air, cara tebar, tenaga kerja, dan kondisi kolam mu.",
    },
    {
      question: "Berapa porsi pakan yang harus diletakkan di anco?",
      answer: "Bagi 1,2% dari setiap pemberian ke semua anco sebagai patokan. Panduan pakan bisa memakai 0,8-2,0% sesuai ukuran, jadi cek SOP kolam dan pakai cara yang konsisten.",
    },
    {
      question: "Berapa lama waktu tunggu sebelum memeriksa anco pakan?",
      answer: "Cek setelah 1,5-2,0 jam pada fase tengah. Untuk udang yang lebih kecil, waktu cek bisa sampai sekitar 2,5 jam. Pada 15 g ke atas, sekitar 1,0-1,5 jam. Sesuaikan dengan ketahanan pelet dan SOP kolam.",
    },
    {
      question: "Bagaimana suhu air dan oksigen terlarut memengaruhi persentase pakan udang?",
      answer: "Suhu memengaruhi metabolisme, dan DO rendah menekan nafsu makan. Kalau DO di bawah 4 mg/L, di bawah target aman kolam, atau turun cepat, tambah aerasi, tunda atau kurangi pakan, dan ukur lagi.",
    },
    {
      question: "Apakah Shrimply menghitung persentase pakan dan estimasi biomassa secara otomatis?",
      answer: "Ya. Shrimply memperkirakan biomassa dari data tebar, mortalitas, panen parsial, dan ABW, lalu memakai kurva pakan yang sama dengan kalkulator ini.",
    },
    {
      question: "Apakah dosis pakan udang sama setiap hari?",
      answer: "Dosis bisa berubah mengikuti ABW, hasil anco, cuaca, dan ganti kulit (moulting).",
    },
    {
      question: "Apa risiko pakan udang berlebih?",
      answer: "Sisa pakan yang terurai bisa menaikkan amonia dan menurunkan DO. Air yang memburuk menambah stres dan risiko gangguan kesehatan. Kalau muncul berak putih, periksa penyebabnya bersama ahli.",
    },
    {
      question: "Apa risiko pakan udang kurang?",
      answer: "Udang bisa tumbuh lebih lambat dan ukurannya makin tidak seragam saat panen.",
    },
  ],
  sources: feedingRateSources("id"),
};
