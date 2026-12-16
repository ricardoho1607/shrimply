import type { ResourceArticle } from "../resourceLibrary";
import { vannameiSeedSelectionBase } from "../vannameiSeedSelection";
import { defaultResourceAuthorID } from "./metadata";

const quickAnswer = "Benur vaname yang bagus adalah benur SPF (specific pathogen free) ukuran PL10-PL12 dengan panjang minimal 0,8 cm, aktif, dan seragam.";

export const article: ResourceArticle = {
  ...vannameiSeedSelectionBase("/id", "Benur vaname di dalam wadah sampel bening, tampak dekat"),
  section: "Manajemen Tambak",
  label: "Benur vaname",
  title: "Bagaimana cara memilih benur vaname yang bagus?",
  seoTitle: "Cara Memilih Benur Vaname yang Bagus: SPF dan PL10",
  description: "Cara memilih benur vaname yang bagus: pilih benur SPF ukuran PL10-PL12, panjang minimal 0,8 cm, aktif dan seragam, lalu aklimatisasi 2-3 jam sebelum tebar.",
  quickAnswer,
  intro: "Di Shrimply, simpan nama hatchery dan umur PL saat mulai siklus kolam mu, lalu tulis panjang benur dan lama aklimatisasi di catatan operasional pada log kualitas air kolam mu. Pantau perkiraan kelangsungan hidup dan pertumbuhan udang mu dari hasil sampling supaya kamu bisa cepat melihat kalau satu kiriman benur tertinggal.",
  readTime: "3 menit baca",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  relatedFeature: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang vaname" },
  takeaways: [
    "Minta sertifikat hatchery dan hasil PCR untuk kiriman yang kamu beli.",
    "Ukur suhu dan salinitas air kantong serta air kolam sebelum tebar.",
  ],
  keyTakeaways: [
    "Saat memilih benur vaname, pilih benur SPF yang aktif dan seragam, ukuran PL10–PL12 dengan panjang minimal 0,8 cm.",
    "Minta sertifikat hatchery dan hasil PCR untuk batch yang kamu beli karena benur yang terlihat sehat belum tentu bebas patogen.",
    "Samakan suhu dan salinitas secara bertahap sebelum tebar. Pakai 2–3 jam sebagai patokan kalau selisih air angkut dan air kolam mu kecil.",
    "Catat asal benur, ukuran PL, dan waktu aklimatisasi per kolam di Shrimply.",
  ],
  sections: [
    {
      heading: "Apa itu benur SPF?",
      body: [
        "Benur SPF adalah benur dari induk yang teruji bebas patogen tertentu (specific pathogen free) dan sudah dites PCR.",
        "Status SPF menunjukkan patogen mana yang dipantau pada stok induk. Benur yang dijual tanpa dokumen bisa terlihat sama, karena kamu tidak bisa melihat patogen dari warna atau gerakannya. Minta sertifikat hatchery dan hasil PCR untuk batch yang akan kamu beli. Cek tanggal, kode batch, dan daftar patogen yang dites. PCR memeriksa materi genetik patogen yang dicari pada sampel benur, jadi hasilnya berlaku untuk sampel dan patogen yang diperiksa.",
        "Pastikan laporan PCR lot itu mencakup [virus bintik putih (WSSV)](/id/resources/white-spot-syndrome-virus-shrimp).",
        "[Apa itu penyakit EHP pada udang vaname?](/id/resources/ehp-shrimp-disease)",
        "[Apa itu penyakit TDSD pada udang vaname dan bagaimana cara mencegahnya?](/id/resources/penyakit-tdsd-udang-vaname)",
      ],
    },
    {
      heading: "Benur ukuran berapa yang siap tebar?",
      body: [
        "Tebar benur ukuran PL10-PL12 dengan panjang minimal 0,8 cm.",
        "PL berarti post-larva, tahap setelah larva. Angkanya menghitung hari sejak benur masuk tahap itu. Benur yang terlalu muda atau kecil masih kurang mampu menyesuaikan kadar garam dalam tubuhnya saat pindah air. Benur lebih mudah stres selama perjalanan dan saat masuk kolam mu, sehingga lebih sedikit yang bisa bertahan. Setelah cek PL dan panjangnya, hitung [padat tebar](/id/resources/vannamei-stocking-density) sesuai daya dukung kolam mu.",
      ],
    },
    {
      heading: "Apa ciri-ciri benur vaname yang sehat?",
      body: [
        "Benur sehat aktif berenang melawan arus, ukurannya seragam, dan tubuhnya bening tanpa cacat.",
        "Ambil sampel di hatchery atau dari kantong saat tiba. Cek ciri-ciri ini di wadah bening.",
      ],
      items: [
        "Buat arus pelan. Lihat apakah benur aktif berenang melawan arus.",
        "Bandingkan panjangnya. Sebagian besar benur seharusnya berukuran mirip.",
        "Lihat warna tubuhnya. Pilih yang bening, tanpa bagian yang putih keruh.",
        "Lihat isi ususnya. Usus yang terlihat berisi menunjukkan benur baru makan.",
        "Cek bentuknya. Cari ekor bengkok atau cacat pada tubuh.",
      ],
    },
    {
      heading: "Bagaimana cara aklimatisasi benur sebelum tebar?",
      body: [
        "Aklimatisasi suhu dan salinitas dilakukan bertahap selama 2-3 jam sebelum benur ditebar ke tambak.",
        "Perubahan mendadak bikin benur sulit menjaga keseimbangan air dan garam dalam tubuhnya. Ukur [suhu dan salinitas](/id/resources/vannamei-water-quality-parameters) air kolam mu dan air angkut. Pakai 2-3 jam sebagai perkiraan saat selisihnya kecil. Kalau selisihnya besar, sepakati penyesuaian yang lebih lama dengan hatchery sebelum kiriman berangkat.",
      ],
      ordered: true,
      items: [
        "Apungkan kantong tertutup di tempat teduh sampai suhu air angkut mendekati suhu air kolam mu. Cek dengan termometer.",
        "Pindahkan benur ke wadah aklimatisasi dengan aerasi. Tambah air kolam sedikit demi sedikit sambil ukur salinitas sampai mendekati air kolam.",
        "Kalau suhu dan salinitas sudah mendekati air kolam dan benur tetap aktif, tebar perlahan.",
      ],
    },
    {
      heading: "Cek sebelum beli dan tebar",
      body: [],
      table: {
        caption: "Tabel kriteria benur vaname yang bagus",
        compact: true,
        columns: ["Kriteria", "Yang kamu cek"],
        rows: [
          ["Status kesehatan", "SPF + tes PCR"],
          ["Ukuran tebar", "PL10-PL12"],
          ["Panjang minimal", "0,8 cm"],
          ["Penampilan", "Aktif, seragam, bening, tanpa cacat"],
          ["Aklimatisasi", "2-3 jam (suhu dan salinitas bertahap)"],
        ],
      },
    },
    {
      heading: "Catat dengan Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Catat asal benur, ukuran PL, dan waktu aklimatisasi per kolam di [Shrimply](/id/vannamei-shrimp-farming-app), dan Orson membantu membaca trennya. [Coba gratis hingga 10 kolam](/id/pricing).",
      ],
    },
  ],
  faqs: [
    {
      question: "Berapa harga benur vaname?",
      answer: "Harga benur berubah mengikuti musim dan hatchery, cek harga langsung ke hatchery pada hari pembelian, jangan pakai harga lama.",
    },
    {
      question: "Bolehkah tebar benur di bawah PL10?",
      answer: "PL di bawah 10 lebih rentan stres. PL10-PL12 adalah ukuran tebar yang disarankan.",
    },
    {
      question: "Apa yang dicek saat benur tiba di tambak?",
      answer: "Cek aktivitas dan keseragaman ukuran, lalu samakan suhu serta salinitas lewat aklimatisasi 2-3 jam sebelum tebar.",
    },
  ],
};
