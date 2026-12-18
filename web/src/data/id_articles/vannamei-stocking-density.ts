import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID } from "../id_articles/metadata";

export const article: ResourceArticle = {
  slug: "vannamei-stocking-density",
  section: "Manajemen Tambak",
  label: "Manajemen Tambak",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorHref: "/id/about",
  title: "Berapa padat tebar udang vaname per m² dan per m³?",
  seoTitle: "Padat tebar udang vaname per m² dan m³ | Kalkulator",
  description: "Hitung padat tebar udang vaname per m² dan m³ sesuai sistem kolam mu. Cek jumlah benur, cadangan 5%, biomassa panen dan kebutuhan kincir dengan kalkulator.",
  quickAnswerLabel: "Jawaban singkat",
  readTime: "8 menit baca",
  tags: [
    "padat tebar vannamei per m2",
    "padat tebar udang vaname",
    "padat tebar tambak udang",
    "jumlah benur per meter persegi",
    "kebutuhan PL per m2",
    "padat tebar tambak intensif",
    "padat tebar semi intensif",
    "tambak udang super intensif",
    "berapa ekor udang per m2",
    "kalkulator padat tebar vannamei",
  ],
  publishedAt: "2026-08-29",
  updatedAt: "2026-12-16",
  image: {
    src: "/resources/images/vannamei-density-pondlight.jpg",
    alt: "Padat tebar empat sistem dan rumus jumlah benur per m² dan m³",
    width: 1672,
    height: 941,
  },
  relatedFeature: { label: "Software Sampling Pertumbuhan Udang", href: "/id/features/growth-sampling" },
  relatedLinks: [],
  takeaways: [
    "Padat tebar udang vaname berkisar dari 5-15 PL/m² untuk ekstensif sampai 150-300+ PL/m² untuk super-intensif, dan batas amannya bergantung pada aerasi kolam mu, sekitar 1 HP per 125-250 kg biomassa puncak.",
  ],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Untuk padat tebar udang vaname, cocokkan sistem dengan kapasitas kincir, sekitar 1 HP per 125-250 kg biomassa puncak.",
    "Tambahkan 5% hanya saat pesan benur. Pakai SR untuk proyeksi panen.",
    "Bagi padat tebar (PL/m²) dengan kedalaman air rata-rata (m) untuk mendapat PL/m³. Contohnya, 100 PL/m² ÷ 1,2 m ≈ 83 PL/m³.",
    "Kalau DO subuh di bawah 4,0 mg/L, tambah aerasi dan potong pakan 15-25%.",
  ],
  sections: [
    {
      heading: "Berapa padat tebar per sistem budidaya?",
      body: [
        "Pakai kisaran 5-15 PL/m² untuk ekstensif, 20-50 PL/m² untuk semi-intensif, 60-150 PL/m² untuk intensif dan 150-300+ PL/m² untuk super-intensif.",
        "PL berarti benur (post-larva). Cocokkan baris tabel dengan alat yang bisa kamu jalankan sepanjang malam. Angka hasil panen cuma acuan. Hitung kebutuhan injeksi oksigen murni terpisah dari daya kincir.",
      ],
      table: {
        columns: ["Sistem Budidaya", "Padat Tebar (PL/m²)", "Infrastruktur Kolam & Aerasi", "Target Biomassa (kg/m²)", "Tipikal Hasil Panen"],
        rows: [
          ["Ekstensif / Tradisional", "5-15 PL/m²", "Kolam tanah luas/mangrove. pasang surut air laut. aerasi 0-2 HP", "0,1-0,4 kg/m²", "1,0-3,5 Ton / ha"],
          ["Semi-Intensif", "20-50 PL/m²", "Kolam tanah padat. kincir air mekanis (20-96 HP/ha). pakan pelet komersial penuh", "0,5-1,2 kg/m²", "5,0-11,0 Ton / ha"],
          ["Intensif", "60-150 PL/m²", "Pelapis plastik HDPE penuh. central drain pembuang lumpur. aerasi kincir khusus (48-200 HP/ha)", "1,2-2,5 kg/m²", "12,0-25,0 Ton / ha"],
          ["Super-Intensif", "150-300+ PL/m²", "Bak bundar beton/HDPE. injeksi O2 murni + micro-pore diffuser. central drain dibilas/siphon tiap hari. Acuan aerasi mekanis: 120-640+ HP/ha", "3,0-8,0+ kg/m²", "30,0-80,0+ Ton / ha"],
        ],
      },
    },
    {
      heading: "Bagaimana rumus menghitung jumlah benur yang ditebar?",
      body: [
        "Jumlah benur (PL) = luas permukaan air (m²) × padat tebar (PL/m²).",
        "Contohnya, 2.500 m² × 100 PL/m² = 250.000 PL. Tambah 5% untuk stres saat pengiriman dan aklimatisasi saja, jadi pesan 262.500 PL. Target tebar tetap 250.000 PL.",
        "Jangan bagi jumlah tebar dengan tingkat kelangsungan hidup (SR). Kamu bisa menebar terlalu banyak sejak awal untuk mengganti kematian yang belum tentu terjadi. Pakai SR hanya untuk proyeksi panen.",
        "Dengan SR 75%, 250.000 × 75% = 187.500 ekor panen. Kalau berat rata-rata udang mu (ABW) 20 g, biomassa = 187.500 × 20 g ÷ 1.000 = 3.750 kg. Siapkan sekitar 15-30 HP.",
      ],
      calculator: true,
    },
    {
      heading: "Bagaimana cara menghitung padat tebar per m³ untuk kolam bundar?",
      body: [
        "Bagi padat tebar (PL/m²) dengan kedalaman air rata-rata (m) untuk mendapat PL/m³. Contohnya, 100 PL/m² ÷ 1,2 m ≈ 83 PL/m³.",
        "Ukur airnya, jangan pakai tinggi dinding. Volume kolam bundar berdasar rata (m³) = π × jari-jari (m) × jari-jari (m) × kedalaman air (m). Makin dalam airnya, makin besar volume untuk jumlah benur yang sama.",
        "Untuk [kolam bundar bioflok](/id/resources/bioflok-udang-vaname-tambak-bundar), acuan khususnya 100-200 PL/m³. Jumlah benur = volume air (m³) × padat tebar (PL/m³). Contoh 100 m³ × 100 PL/m³ = 10.000 PL. Tambah 5% saat pesan, jadi 10.500 PL.",
      ],
    },
    {
      heading: "Apa yang membatasi padat tebar?",
      body: [
        "Aerasi dan kemampuan membuang lumpur membatasi daya dukung kolam mu, yaitu total bobot udang yang bisa kamu pelihara tanpa mengganggu kualitas air dan pertumbuhan.",
        "Malam hari, alga berhenti menghasilkan oksigen, tapi udang, alga dan bakteri tetap bernapas. Sisa pakan dan kotoran jadi lumpur. Saat bakteri menguraikannya, amonia dilepas dan oksigen terpakai. Cek [kualitas air](/id/resources/vannamei-water-quality-parameters) dekat dasar menjelang subuh, saat oksigen terlarut (DO) sering paling rendah.",
        "Kolam Ricardo seluas 2.000 m² memakai 16 HP dan menghasilkan panen 2 ton. Itu setara dengan 1 kg/m², 80 HP/ha dan 1 HP per 125 kg. Untuk menghitung kisaran daya, bagi biomassa puncak (kg) dengan 250 lalu 125.",
        "[Berapa kincir air yang dibutuhkan tambak udang vaname?](/id/resources/kincir-air-aerasi-tambak-udang-vaname)",
        "Contoh hitungan, 100 PL/m² × 50% SR × 15 g = 0,75 kg/m². Dengan 80 PL/m² × 85% SR × 25 g, hasilnya 1,70 kg/m². Walau tebar lebih sedikit, udang yang bertahan dan tumbuh besar bisa membuat beban kolam lebih dari dua kali lipat.",
      ],
      table: {
        columns: ["Total Biomassa (kg)", "Kepadatan Biomassa (Kolam 2.500 m²)", "Aerasi Minimum (1 HP / 250 kg)", "Aerasi Direkomendasikan (1 HP / 125 kg)", "Manajemen Lumpur & Dasar Kolam"],
        rows: [
          ["1.000 kg", "0,40 kg/m²", "4 HP", "8 HP", "Dasar kolam masih bersih. mineralisasi tanah aktif secara alami. operasional kincir ringan."],
          ["2.000 kg", "0,80 kg/m²", "8 HP", "16 HP", "Mulai terbentuk akumulasi lumpur di tengah. kincir air wajib dinyalakan penuh sepanjang malam."],
          ["3.500 kg", "1,40 kg/m²", "14 HP", "28 HP", "Beban organik tinggi. pembuangan central drain wajib dilakukan rutin. aerasi penuh mulai tengah malam."],
          ["5.000 kg", "2,00 kg/m²", "20 HP", "40 HP", "Mendekati batas carrying capacity intensif. wajib kolam pelapis HDPE dan siphon lumpur harian."],
          ["7.500 kg+", "3,00+ kg/m²", "30+ HP", "60+ HP", "Beban super-intensif. wajib injeksi oksigen murni/venturi diffuser dan kesiapan genset otomatis tanpa jeda."],
        ],
      },
    },
    {
      heading: "Padat tebar berapa untuk pemula?",
      body: [
        "Mulai dari batas bawah sistem kolam mu, misalnya 20 PL/m² untuk semi-intensif. Angka 14 PL/m² pada [contoh hitung modal](/id/resources/modal-budidaya-udang-vaname) cuma asumsi untuk kolam 500 m², bukan aturan pemula.",
        "Ikuti [panduan siklus pertama](/id/resources/cara-budidaya-udang-vaname-pemula) dan uji kincir, genset serta saluran buang saat [menyiapkan tambak](/id/resources/persiapan-tambak-udang-vaname). Sebelum pesan, [cek mutu benur](/id/resources/cara-memilih-benur-vaname), sertifikat SPF dan hasil uji stres dari hatchery.",
      ],
    },
    {
      heading: "Apa tanda terlalu tinggi dan apa yang harus dilakukan?",
      body: [
        "Kalau DO subuh di bawah 4,0 mg/L, segera tambah aerasi, cek ulang DO dan potong pakan 15-25%. Udang mu sulit makan saat kekurangan oksigen. Sisa pakan malah menambah beban bakteri.",
        "Cek DO dasar setiap hari pukul 04.00-05.30 dan bandingkan dengan siang. Udang berkumpul di arus kincir, busa cokelat menetap, insang kotor atau kulit lembek perlu kamu cek, tapi belum membuktikan kolam terlalu padat.",
        "Saat sampling mingguan, cek selisih ukuran dan [pertumbuhan udang](/id/resources/vannamei-growth-chart). Waspadai kenaikan berat harian (ADG) di bawah 0,15 g/hari setelah hari ke-50 meski anco kosong. Kalau perkiraan SR terlalu tinggi, jatah pakan bisa berlebih. Cek populasi dengan jala dan lihat sisa pakan.",
        "Uji amonia total (TAN) dan nitrit bila lumpur hitam berbau menyebar ke area makan. Periksa TAN di atas 1,0 mg/L bersama pH dan suhu. Kalau nitrit (NO₂-N) di atas 0,5 mg/L, potong pakan 15-25%. Arahkan arus kincir ke drainase tengah dan sifon lumpur.",
        "Cek beban hari ke-80 sejak hari ke-30. Kalau sudah lebih dari 250 kg/HP, jangan tunggu sampai DO jatuh. Kalau ukuran tidak seragam sejak 14 hari pertama, cek juga mutu benur dan catatan aklimatisasi.",
        "Saat biomassa mendekati 85% kapasitas aerasi, siapkan [panen parsial](/id/resources/kapan-panen-udang-vaname) 20-35% biomassa dari udang terbesar setelah DO stabil. Ini mengurangi kebutuhan oksigen dan pakan. Jangan tambah benur, pakan atau pupuk nitrogen untuk mengejar target. Hubungi teknisi kalau DO tetap rendah atau kematian berlanjut.",
      ],
    },
    {
      heading: "Bagaimana menyiapkan siklus berikutnya?",
      body: [
        "Bandingkan biomassa puncak dan DO subuh tiap siklus sebelum menaikkan tebar. Kalau hujan atau cuaca dingin mengurangi cahaya dan membuat air berlapis, pertimbangkan tebar 20-30% lebih rendah. Kamu juga bisa mendederkan PL10-PL12 selama 18-25 hari di bak beraerasi sampai 0,5-1,0 g agar waktu di kolam pembesaran lebih pendek.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat padat tebar, hasil sampling, DO subuh dan biomassa per kolam di Shrimply. Orson membantu kamu membaca tren saat biomassa naik dan DO turun. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Berapa padat tebar per sistem budidaya?",
      answer: "Pakai kisaran 5-15 PL/m² untuk ekstensif, 20-50 PL/m² untuk semi-intensif, 60-150 PL/m² untuk intensif dan 150-300+ PL/m² untuk super-intensif.",
    },
    {
      question: "Berapa benur per m² untuk kolam intensif?",
      answer: "Kisaran intensif 60-150 PL/m². Pertimbangkan bagian bawahnya, 60-100 PL/m², kalau kapasitas kincir terbatas.",
    },
    {
      question: "Bagaimana rumus menghitung jumlah benur yang ditebar?",
      answer: "Contohnya, 2.500 m² × 100 PL/m² = 250.000 PL. Tambah 5% untuk stres saat pengiriman dan aklimatisasi saja, jadi pesan 262.500 PL. Target tebar tetap 250.000 PL.",
    },
    {
      question: "Bagaimana cara menghitung padat tebar per m³ untuk kolam bundar?",
      answer: "Bagi padat tebar (PL/m²) dengan kedalaman air rata-rata (m) untuk mendapat PL/m³. Contohnya, 100 PL/m² ÷ 1,2 m ≈ 83 PL/m³.",
    },
    {
      question: "Apa yang membatasi padat tebar?",
      answer: "Aerasi dan kemampuan membuang lumpur membatasi daya dukung kolam mu, yaitu total bobot udang yang bisa kamu pelihara tanpa mengganggu kualitas air dan pertumbuhan.",
    },
    {
      question: "Berapa daya kincir yang perlu disiapkan?",
      answer: "Pakai 1 HP per 125-250 kg biomassa puncak. Untuk 4.000 kg siapkan 16-32 HP, untuk 2.000 kg siapkan 8-16 HP.",
    },
    {
      question: "Apa tebar tinggi bisa memperlambat pertumbuhan?",
      answer: "Bisa, karena udang berebut pakan. Pada 100-120 PL/m², cek apakah ADG turun 15-25% dari siklus pembanding sebelum mengejar ukuran 30 ekor/kg. Besarnya penurunan tidak pasti.",
    },
    {
      question: "Apa bedanya kolam tanah dan HDPE?",
      answer: "Bandingkan contoh 30-50 PL/m² di kolam tanah semi-intensif dengan 80-150 PL/m² di kolam HDPE intensif. Drainase tengah membantu membuang lumpur, tapi kamu tetap perlu cek aerasi.",
    },
    {
      question: "Kapan perlu panen parsial?",
      answer: "Pertimbangkan panen 20-35% biomassa saat beban mencapai 85% kapasitas aerasi atau DO subuh turun di bawah 4,0 mg/L setelah hari ke-65. Pulihkan DO dulu, berapa pun umur udang mu.",
    },
  ],
  sources: [
    {
      title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices for Vannamei and Tiger Shrimp",
      publisher: "MPEDA",
      url: "https://mpeda.gov.in/?page_id=728",
    },
  ],
};
