import type { ResourceArticle } from "../resourceLibrary";
import { runningMortalityResource } from "../runningMortalityResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...runningMortalityResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Kenapa udang vaname mati sedikit-sedikit setiap hari dan bagaimana cara mengatasinya?",
  seoTitle: "Udang Vaname Mati Lambat: Penyebab dan Cara Mengatasi",
  description: "Udang vaname mati 0,5-2 persen per hari selama berminggu-minggu bisa jadi running mortality syndrome. Diagnosis dalam 24 jam, jaga DO subuh di atas 5 mg/L.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Kalau udang vaname mu mati 0,5-2 persen per hari selama berminggu-minggu pada DOC 35-70, polanya bisa cocok dengan running mortality syndrome, jadi mulai diagnosis pembeda dalam 24 jam pertama."],
  readTime: "5 menit baca",
  tags: ["udang vaname mati lambat", "RMS", "EHP", "Vibrio"],
  image: { ...runningMortalityResource.image, alt: "Panduan udang vaname mati lambat, cek anco, air dan DO subuh" },
  relatedFeature: { label: "Software Kualitas Air", href: "/id/features/water-quality-monitoring" },
  keyTakeaways: [
    "Udang vaname mati lambat adalah pola kematian. Catat kematian harian per kolam untuk tahu apakah jumlahnya naik.",
    "Cek air dan anco dalam 60 menit. Mulai diagnosis pembeda dalam 24 jam.",
    "DO subuh harus di atas 5 mg/L. Awasi 4-5 mg/L. Di bawah 4 mg/L berbahaya.",
    "Kalau anco bersisa dan nafsu makan turun, kamu bisa coba kurangi pakan 30 persen selama 3 hari.",
  ],
  sections: [
    {
      heading: "Apa itu udang vaname mati lambat atau running mortality syndrome?",
      body: [
        "Udang vaname mati lambat (RMS) berarti ada udang yang mati sedikit demi sedikit setiap hari selama berminggu-minggu. Yang paling lemah bisa mati duluan. Bangkainya bisa tenggelam atau dimakan udang lain. Jadi, meski yang kamu temukan sedikit, [tingkat kelangsungan hidup (SR)](/id/resources/survival-rate-sr-udang-vaname) bisa terus turun.",
        "Catat [kematian harian](/id/resources/shrimp-mortality-tracking) per kolam untuk tahu apakah jumlahnya naik.",
        "Karuturi mencatat kematian 0,5-2 persen per hari. Pakai DOC 35-70 (hari setelah tebar) sebagai contoh masa pantau, bukan batas diagnosis. Kalau muncul lebih awal, langsung cek.",
        "Contoh hitung dari 100.000 ekor. Pada hari pertama, 0,5 persen berarti 500 ekor mati dan 2 persen berarti 2.000 ekor. Tiap hari hitung lagi dari sisa populasi. Dalam 14 hari, jumlah yang mati = 100.000 × (1 − (1 − laju harian)¹⁴), sekitar 6.800 ekor pada 0,5 persen atau 24.600 ekor pada 2 persen.",
      ],
    },
    {
      heading: "Apa penyebab udang vaname mati sedikit-sedikit setiap hari?",
      body: [
        "Oksigen rendah tiap malam, TAN tinggi dan infeksi bisa bareng-bareng melemahkan udang mu. Makin tinggi [padat tebar](/id/resources/vannamei-stocking-density), makin banyak oksigen yang dibutuhkan. Di dasar berlumpur yang kekurangan oksigen, bisa terbentuk gas hidrogen sulfida (H₂S) yang beracun.",
        "Stres berkepanjangan bikin udang lebih rentan terhadap Vibrio. [EHP](/id/resources/ehp-shrimp-disease) mengganggu penyerapan nutrisi. Bandingkan [pertumbuhan](/id/resources/vannamei-growth-chart) antarpekan dan cek infeksi lain kalau kematian terus naik.",
      ],
    },
    {
      heading: "Bagaimana cara mendiagnosis udang mati lambat dalam 24 jam?",
      body: [
        "Dalam 60 menit pertama, cek 5 [parameter air](/id/resources/vannamei-water-quality-parameters) dan amati 5 ekor dari anco sebagai langkah awal. Ukur DO sekarang, cek catatan DO subuh, lalu ukur pH, suhu, salinitas dan TAN. Saat pH atau suhu naik, lebih banyak TAN berubah jadi amonia bebas yang beracun.",
        "Saat [sampling](/id/resources/cara-sampling-udang-vaname), cek bintik putih di kulit yang bisa mengarah ke [WSSV](/id/resources/white-spot-syndrome-virus-shrimp). Ukuran tidak seragam bisa mengarah ke EHP. Hepatopankreas yang pucat dan mengecil juga bisa terjadi pada [EMS/AHPND](/id/resources/ems-ahpnd-vibrio-udang-vaname), terutama kalau kematian melonjak di awal siklus. Hubungi lab hari itu juga untuk PCR EHP atau WSSV dan pemeriksaan Vibrio. Hasilnya bisa lebih lama dari 24 jam.",
      ],
    },
    {
      heading: "Bagaimana cara mengatasi udang vaname mati lambat?",
      body: [
        "Dalam 24 jam pertama, nyalakan semua kincir kalau DO rendah, angkat bangkai dan sipon endapan tanpa mengaduk lumpur. Kalau DO di bawah 4 mg/L, segera tambah aerasi dan minta bantuan teknisi.",
        "Kalau [anco masih bersisa](/id/resources/feed-tray-observations) dan nafsu makan turun, contoh langkah awalnya kurangi pakan 30 persen selama 3 hari. Cek tiap kali kasih pakan dan sesuaikan lagi. Kalau anco habis, jangan asal potong. Sisa pakan membusuk, menaikkan TAN dan menghabiskan oksigen.",
        "Pantau sampai 72 jam. Setelah air stabil, pakai probiotik sesuai label bila perlu. Ganti air bertahap hanya kalau air pengganti aman dan suhu, pH serta salinitasnya mirip dengan air kolam mu. Kalau curiga ada infeksi, isolasi kolam dan jangan buang air tanpa pengolahan.",
      ],
      table: {
        compact: true,
        caption: "Angka kendali udang vaname mati lambat",
        columns: ["Yang kamu cek", "Patokan"],
        rows: [
          ["Kematian harian", "0,5-2 persen per hari"],
          ["Masa pantau contoh", "DOC 35-70"],
          ["Diagnosis pembeda", "Mulai dalam 24 jam"],
          ["Cek awal", "60 menit, 5 parameter air dan 5 ekor dari anco"],
          ["DO subuh", "Target di atas 5 mg/L. Awasi 4-5 mg/L. Di bawah 4 mg/L berbahaya."],
          ["pH", "7,5-8,5"],
          ["TAN", "< 0,5 mg/L"],
          ["NH3-N", "< 0,05 mg/L"],
          ["Salinitas", "10-25 ppt"],
          ["Contoh penyesuaian pakan", "Kurangi 30 persen selama 3 hari bila anco bersisa dan nafsu makan turun."],
          ["Evaluasi", "72 jam"],
        ],
      },
    },
    {
      heading: "Kapan udang vaname mati lambat harus dipanen darurat atau panen parsial?",
      body: [
        "Kalau setelah 72 jam kematian belum turun dan DO subuh tetap di bawah 4 mg/L, bahas [panen parsial](/id/resources/panen-parsial-udang-vaname) atau panen darurat dengan teknisi. Cek ukuran jual, kesiapan pembeli dan aturan pengendalian penyakit. Mengurangi biomassa menurunkan kebutuhan oksigen, tapi belum tentu menyelamatkan siklus.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat kematian harian, sisa di anco, DO subuh, TAN dan hasil sampling per kolam di Shrimply. Bagi jumlah yang mati hari ini dengan perkiraan populasi tersisa di awal hari, lalu kalikan 100. Pisahkan hitungan bangkai dari taksiran. Minta Orson membaca tren sejak minggu pertama. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Apakah mati lambat sama dengan EMS?", answer: "Tidak. EMS biasanya bikin kematian melonjak di awal siklus. Mati lambat berlanjut sedikit demi sedikit selama berminggu-minggu." },
    { question: "Kapan perlu panen darurat?", answer: "Kalau setelah 72 jam kematian belum turun dan DO subuh tetap di bawah 4 mg/L, bahas panen parsial atau panen darurat dengan teknisi. Cek ukuran jual, kesiapan pembeli dan aturan pengendalian penyakit. Mengurangi biomassa menurunkan kebutuhan oksigen, tapi belum tentu menyelamatkan siklus." },
    { question: "Apa tanda EHP?", answer: "Ukuran makin tidak seragam dan pertumbuhan melambat. Hepatopankreas pucat dan mengecil tidak spesifik. Konfirmasi EHP dengan PCR." },
    { question: "Berapa lama diagnosis awalnya?", answer: "Cek air dan anco dalam 60 menit. Mulai diagnosis pembeda dalam 24 jam." },
    { question: "Berapa target DO subuh?", answer: "Target di atas 5 mg/L. Awasi 4-5 mg/L. Di bawah 4 mg/L berbahaya." },
  ],
};
