import { ehpImage, ehpSources } from "../ehpResource";
import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID, defaultTechnicalReviewerID } from "./metadata";

const quickAnswer = "Penyakit EHP (Enterocytozoon hepatopenaei) pada udang vaname bisa membuat ADG udang mu mendatar di bawah 0,10 g per hari setelah DOC 35 dengan ukuran tidak merata dan FCR naik, jadi minta tes PCR untuk memastikan.";

export const article: ResourceArticle = {
  slug: "ehp-shrimp-disease",
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  reviewer: defaultTechnicalReviewerID,
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  title: "Apa itu penyakit EHP pada udang vaname?",
  seoTitle: "Penyakit EHP Udang Vaname: Gejala, Tes PCR dan Cegah",
  description: "Kenali penyakit EHP udang vaname saat ADG di bawah 0,10 g per hari setelah DOC 35, ukuran tidak merata dan FCR naik. Cek konfirmasi PCR dan pilih benur SPF.",
  quickAnswerLabel: "Jawaban Singkat",
  quickAnswer,
  readTime: "9 menit baca",
  tags: [
    "EHP udang",
    "Enterocytozoon hepatopenaei",
    "stunting pertumbuhan udang",
    "disparitas ukuran vaname",
    "skrining PCR benur",
    "mikrosporidia hepatopankreas",
    "spora dasar kolam",
    "pengapuran CaO pH 12",
    "desinfeksi tambak",
    "Bacillus probiotik",
    "biosekuriti tambak",
    "peringatan penyakit udang",
  ],
  publishedAt: "2026-06-13",
  updatedAt: "2026-12-14",
  image: { ...ehpImage, alt: "Tanda penyakit EHP udang vaname saat udang tetap makan tapi tumbuh lambat, cek ADG dan konfirmasi PCR" },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Software Peringatan Penyakit", href: "/id/features/disease-alerts" },
  takeaways: [quickAnswer],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Penyakit EHP udang vaname bisa membuat ADG di bawah 0,10 g per hari setelah DOC 35.",
    "Kalau anco habis tapi ukuran makin timpang dan FCR naik, cek air dan pakan.",
    "Kirim sampel ke lab untuk PCR. Udang tanpa kotoran putih pun bisa kena EHP.",
    "Isolasi kolam mu dan sesuaikan pakan dengan biomassa nyata. Belum ada obat di kolam.",
    "Pilih benur SPF terskrining PCR dan bersihkan dasar antar siklus.",
  ],
  sections: [
    {
      heading: "Apa itu penyakit EHP pada udang vaname?",
      body: [
        "EHP adalah parasit mikrosporidia yang merusak hepatopankreas udang mu, jadi udang tetap makan tapi nutrisi tidak terserap dengan baik dan pertumbuhannya terhambat.",
        "Kalau [udang mu mati sedikit-sedikit setiap hari](/id/resources/udang-vaname-mati-lambat), cek juga kualitas air dan kemungkinan infeksi lain.",
        "Parasit ini hidup di dalam sel saluran hepatopankreas. Organ ini menghasilkan enzim pencernaan, menyerap nutrisi, menyimpan lemak dan glikogen, serta membantu menetralkan racun.",
        "EHP sering luput karena biasanya tidak memicu kematian massal mendadak seperti WSSV atau AHPND. Ukuran makin timpang, biomassa panen turun dan rasio konversi pakan (FCR) naik karena butuh lebih banyak pakan untuk tiap gram pertambahan bobot.",
        "Air buruk tidak menciptakan EHP. Oksigen rendah menjelang subuh dan dasar kotor bikin udang stres dan lebih rentan terhadap infeksi sekunder.",
      ],
    },
    {
      heading: "Apa gejala udang vaname kena EHP?",
      body: [
        "Pertambahan bobot harian (ADG) bisa mendatar di bawah 0,10 g per hari setelah DOC 35 (hari ke-35 pemeliharaan), ukuran sangat tidak merata dan [FCR](/id/resources/fcr-shrimp-farming) naik padahal air normal dan [anco](/id/resources/feed-tray-observations) habis.",
        "Meski ransum naik, bobot rata-rata (MBW) lambat naik. Dalam satu jala, udang kerdil 4 gram bisa bercampur dengan udang 12 gram. Menurut WOAH, sering kali hanya pertumbuhan lambat yang terlihat.",
        "Sesekali pakan tersisa di anco, usus pucat atau kosong, cangkang lembek atau otot kram. [Kotoran putih](/id/resources/white-feces-disease-shrimp) bisa muncul pada sebagian kasus bersama Vibrio. Tanda ini saja belum cukup untuk diagnosis.",
        "Cek mutu dan jatah pakan, lalu bandingkan [kualitas air](/id/resources/vannamei-water-quality-parameters) pagi dan sore, termasuk DO, pH, suhu, salinitas, amonia dan nitrit. Kalau [pertumbuhan lambat](/id/resources/slow-shrimp-growth-adg-troubleshooting) terus, pakai patokan lapangan ini untuk memutuskan kapan perlu tes, bukan untuk memastikan EHP.",
        "0,10 g per hari × 30 hari = 3 gram per ekor. Kalau ADG berulang kali di bawah itu setelah DOC 35, menunggu sebulan tanpa PCR bisa berarti sebulan pakan untuk tambahan bobot kurang dari 3 gram per ekor.",
      ],
      table: {
        columns: ["Cek", "Patokan di kolam mu", "Langkah kamu"],
        rows: [
          ["ADG", "Di bawah 0,10 g per hari setelah DOC 35", "Cek air, anco, ukuran dan FCR"],
          ["Kecurigaan kuat", "Air normal, anco habis, ADG di bawah kisaran 0,10 sampai 0,15 g per hari setelah DOC 35 sampai 45 selama 2 sampai 3 sampling berturut-turut", "Kirim sampel untuk PCR"],
          ["Pencegahan", "Sebelum tebar", "Benur SPF terskrining PCR dan sterilisasi dasar"],
        ],
      },
    },
    {
      heading: "Bagaimana EHP menyebar di tambak udang?",
      body: [
        "Spora tahan lama bisa masuk lewat benur pembawa, bangkai terinfeksi yang dimakan udang sehat, feses, lumpur dasar dan peralatan bersama.",
        "Udang yang memakan bangkai ikut menelan spora. Sipon bangkai di central drain setiap hari dan jaga oksigen terlarut (DO) di atas 5 mg/L untuk mengurangi stres.",
      ],
      table: {
        columns: ["Jalur Penularan", "Mekanisme Transmisi", "Tingkat Risiko", "Tindakan Pencegahan Kritis"],
        rows: [
          ["Benur / Post-Larvae (PL)", "Benur terinfeksi membawa spora dari hatchery", "Kritis / Sangat Tinggi", "Wajib uji skrining PCR (nested PCR atau qPCR) dari sampel acak batch benur sebelum tebar"],
          ["Kanibalisme Udang", "Udang memangsa bangkai udang terinfeksi yang mati di dasar kolam", "Sangat Tinggi", "Sipon rutin pembuangan bangkai central drain setiap hari, pertahankan DO > 5 mg/L, hindari underfeeding"],
          ["Feses & Sedimen Dasar Kolam", "Spora resisten dikeluarkan via kotoran dan menumpuk pada lumpur anaerobik", "Tinggi", "Keluarkan lumpur tiap hari dan tangani dasar antar siklus"],
          ["Peralatan Kerja Bersama", "Spora menempel pada jala sampling, anco, serok, selang sipon, dan sepatu bot teknisi", "Tinggi", "Pisahkan alat tiap petak"],
          ["Pakan Segar Induk (Polychaeta)", "Induk di hatchery diberi pakan cacing laut atau cumi segar pembawa spora EHP", "Sangat Tinggi (Hatchery)", "Pilih pakan bebas patogen yang dipasteurisasi atau diiradiasi"],
        ],
      },
    },
    {
      heading: "Bagaimana cara memastikan udang kena EHP?",
      body: [
        "Minta lab melakukan tes PCR pada sampel udang atau hepatopankreas karena kamu tidak bisa memastikan EHP dengan mata saja.",
        "Lab bisa memakai nested PCR untuk mendeteksi jejak DNA, qPCR TaqMan untuk mengukur jumlah DNA, LAMP untuk mendeteksi DNA pada suhu tetap atau histopatologi untuk memeriksa jaringan hepatopankreas.",
        "Sambil menunggu, isolasi kolam mu. Jangan pindahkan udang, air atau sedimen. Pisahkan jala, anco, serok, sepatu bot dan selang. Tugaskan orang khusus dan catat siapa yang masuk.",
      ],
    },
    {
      heading: "Bagaimana cara mengelola kolam yang sudah kena EHP?",
      body: [
        "Belum ada obat yang bisa membersihkan EHP di kolam mu, jadi isolasi petak, hitung pakan dari biomassa hasil sampling, lindungi kolam lain dan rencanakan sterilisasi antar siklus.",
        "Pertama, pertahankan pemisahan air, alat dan petugas. Sipon bangkai setiap hari, bersihkan dasar dan jaga DO di atas 5 mg/L.",
        "Lalu hitung biomassa dari MBW terbaru dan perkiraan jumlah udang hidup. Pakai ADG nyata dan respons anco untuk menyesuaikan ransum. Pakan berlebih membusuk, menambah beban organik dan menaikkan FCR tanpa menambah hasil panen.",
        "Bandingkan biaya pakan dengan tambahan bobot sebelum mengubah [jadwal panen](/id/resources/shrimp-harvest-tracking). Hindari antibiotik. Probiotik hanya pendukung.",
        "Di Shrimply, catat asal dan batch benur, tanggal tebar, riwayat kolam, pakan harian, anco, DO, pH, MBW, ADG, FCR, rentang ukuran, [mortalitas](/id/resources/shrimp-mortality-tracking) dan hasil PCR per kolam. Bandingkan 3 sampai 5 sampling terakhir. Orson membantu kamu melihat kapan kenaikan pakan mulai tidak diikuti kenaikan bobot.",
      ],
    },
    {
      heading: "Apakah penyakit EHP bisa diobati?",
      body: [
        "Tidak, belum ada terapi kimia di kolam yang terbukti aman dan efektif membasmi spora di hepatopankreas udang hidup, dan antibiotik tidak bekerja pada EHP.",
        "EHP adalah parasit di dalam sel, bukan bakteri. Antibiotik bisa memicu resistansi antimikroba (AMR) dan meninggalkan residu. Probiotik Bacillus, ragi dan aditif lain hanya bisa mendukung kondisi usus atau air.",
      ],
    },
    {
      heading: "Bagaimana cara mencegah penyakit EHP?",
      body: [
        "Pilih [benur SPF](/id/resources/cara-memilih-benur-vaname) terskrining PCR, tangani spora di dasar saat [persiapan tambak](/id/resources/persiapan-tambak-udang-vaname) dan jalankan biosekuriti harian per kolam.",
        "SPF berarti bebas patogen tertentu. Pastikan hasil PCR negatif untuk EHP cocok dengan batch yang kamu beli. Simpan laporan dan asal hatchery.",
        "Buang lumpur hitam saat kolam kosong. Bahas kisaran 4 sampai 6 ton kapur tohor (CaO) per ha dengan teknisi. Acuan NACA untuk tanah adalah 6 ton per ha pada tanah kering yang kemudian dilembapkan, dengan target pH dasar di atas 12 selama beberapa hari. Rencanakan pengeringan 10 sampai 14 hari. Untuk HDPE, minta teknisi menilai keamanan laburan pekat sesuai bahan pelapis.",
        "Saring dan desinfeksi air tandon. Angka kaporit 20 sampai 30 ppm atau kalium permanganat (KMnO4) 2 sampai 5 ppm adalah acuan umum, bukan jaminan spora mati. Minta ahli setempat memastikan produk, dosis dan waktu kontak sesuai label dan aturan. Jangan campur bahan atau gunakan di kolam berisi udang. Pastikan residu klorin sudah terurai sebelum air masuk.",
        "Pisahkan alat per petak, sediakan bak celup sepatu dan tangan yang sesuai, pasang jaring burung dan pagar kepiting.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat sampling, ADG, pakan, dan hasil PCR per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Lihat aplikasi Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apa itu EHP dan apa gejalanya?",
      answer: "EHP adalah parasit hepatopankreas. ADG bisa di bawah 0,10 g per hari setelah DOC 35, ukuran tidak merata, FCR naik dan usus kosong. Kotoran putih hanya muncul pada sebagian kasus koinfeksi. Minta PCR.",
    },
    {
      question: "Kenapa antibiotik tidak bisa mengobati EHP?",
      answer: "EHP adalah parasit, bukan bakteri. Antibiotik berisiko memicu AMR dan meninggalkan residu.",
    },
    {
      question: "Bagaimana cara membasmi spora di dasar kolam?",
      answer: "Buang lumpur saat kolam kosong dan bahas CaO 4 sampai 6 ton per ha, pH dasar di atas 12 dan pengeringan 10 sampai 14 hari dengan teknisi. Untuk tandon, kaporit 20 sampai 30 ppm atau KMnO4 2 sampai 5 ppm tidak menjamin semua spora mati.",
    },
    {
      question: "Kapan kamu perlu curiga EHP daripada masalah pakan atau air?",
      answer: "Curigai EHP kalau air normal, anco habis dan ADG di bawah kisaran 0,10 sampai 0,15 g per hari setelah DOC 35 sampai 45. Kalau udang 4 sampai 6 gram bercampur dengan 10 sampai 12 gram dan pola ini berulang 2 sampai 3 sampling berturut-turut, kirim sampel untuk PCR.",
    },
    {
      question: "Apakah EHP berkaitan dengan berak putih?",
      answer: "Ya, EHP bersama Vibrio bisa memicu berak putih. Kotoran putih hanya muncul pada sebagian kasus. Kalau tidak ada pun, udang mu masih bisa kena EHP. Konfirmasi dengan PCR.",
    },
    {
      question: "Bolehkah tebar benur tanpa tes PCR?",
      answer: "Tidak disarankan. Pilih benur SPF dan tes PCR tiap batch sebelum tebar karena spora yang telanjur masuk sulit dibersihkan di tengah siklus.",
    },
  ],
  sources: ehpSources,
};
