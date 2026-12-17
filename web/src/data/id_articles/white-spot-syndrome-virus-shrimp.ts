import type { ResourceArticle } from "../resourceLibrary";
import { whiteSpotImage, whiteSpotSources } from "../whiteSpotResource";
import { defaultResourceAuthorID } from "./metadata";

const quickAnswer = "Penyakit bintik putih (white spot syndrome virus atau WSSV) pada udang vaname bisa membunuh 80 sampai 100 persen populasi kolam mu dalam 3 sampai 10 hari, jadi isolasi kolam dan uji PCR harus jalan sebelum bintik putih 0,5 sampai 2 mm terlihat.";

export const article: ResourceArticle = {
  slug: "white-spot-syndrome-virus-shrimp",
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  title: "Apa itu penyakit bintik putih (white spot) pada udang vaname?",
  seoTitle: "Penyakit Bintik Putih Udang Vaname: Gejala dan Atasi",
  description: "Bintik putih 0,5-2 mm bisa muncul terlambat. WSSV bisa menyebabkan kematian 80-100 persen dalam 3-10 hari. Segera isolasi kolam dan uji PCR. Tidak ada obat.",
  quickAnswerLabel: "Jawaban Singkat",
  quickAnswer,
  readTime: "6 menit baca",
  tags: ["WSSV", "PCR", "penyakit bintik putih udang vaname", "gejala white spot", "isolasi kolam", "panen darurat"],
  publishedAt: "2026-06-13",
  updatedAt: "2026-12-13",
  image: { ...whiteSpotImage, alt: "Protokol penyakit bintik putih udang vaname saat konsumsi pakan di anco turun 30-50%" },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Software Peringatan Penyakit", href: "/id/features/disease-alerts" },
  takeaways: [quickAnswer],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Penyakit bintik putih udang vaname bisa menyebabkan kematian 80-100% dalam 3-10 hari.",
    "Saat anco turun 30-50%, cek central drain meski baru 1-2 ekor mati. Pada fase akut nafsu makan bisa turun di atas 80%.",
    "Jangan tunggu bintik 0,5-2 mm. Isolasi kolam dan minta PCR.",
    "Kunci inlet dan outlet. Hentikan pakan atau kurangi 70-80% dan nilai panen hari itu.",
    "Tidak ada obat. Bedakan klorin penutupan 30-40 ppm, air buangan panen 30-50 ppm dan tandon 20-30 ppm bersama petugas.",
  ],
  sections: [
    {
      heading: "Apa itu penyakit bintik putih pada udang vaname?",
      body: [
        "Penyakit bintik putih disebabkan oleh WSSV yang sangat menular dan bisa mematikan 80-100% udang mu dalam 3-10 hari.",
        "Kalau kematian naik pelan dan otot ekor memutih atau memerah, baca [Kenapa tubuh udang vaname memerah dan apa itu penyakit Myo (IMNV)?](/id/resources/penyakit-myo-imnv-udang-vaname) untuk mencari tanda dan langkah pemeriksaan Myo.",
        "WSSV adalah virus DNA untai ganda dari keluarga Nimaviridae yang masuk daftar penyakit WOAH. Kalau [EHP](/id/resources/ehp-shrimp-disease) biasanya bikin pertumbuhan lambat dan ukuran tidak rata, WSSV bisa memicu kematian mendadak. Udang yang makan bangkai terinfeksi ikut terpapar. Air, serok basah dan kepiting bisa membawa virus ke petak lain sebelum kamu melihat bintik.",
        "Kalau kolam mu berisi 100.000 ekor, 100.000 × 80% = 80.000 ekor. Pada 100%, semua 100.000 ekor mati. Itu gambaran risiko dalam 3-10 hari, bukan ramalan. Menunggu bintik satu hari saja bisa menghabiskan kesempatan panen darurat.",
      ],
    },
    {
      heading: "Apa gejala penyakit white spot pada udang?",
      body: [
        "Konsumsi pakan di [anco](/id/resources/feed-tray-observations) bisa turun 30-50% dalam 24-48 jam, lalu udang mu lesu di permukaan atau di tepi kolam.",
        "Tubuh bisa kemerahan, cangkang mengendur dan hepatopankreas, organ pencernaan udang, memucat. Endapan kalsium berupa bintik 0,5-2 mm di sisi dalam karapas bisa terlambat muncul, samar atau tidak terlihat sama sekali. [EMS/AHPND](/id/resources/ems-ahpnd-vibrio-udang-vaname) juga bisa bikin udang berhenti makan dan mati cepat. Pakai tabel ini untuk bertindak, bukan untuk memastikan penyakit.",
      ],
      table: {
        columns: ["Fase", "Tanda pada udang", "Pakan dan kematian", "Tindakan"],
        rows: [
          ["Awal", "Respons makan melambat", "Anco turun 30-50%, bisa baru 1-2 ekor mati di saringan central drain", "Kunci aliran air, cek suhu dan DO, hubungi lab untuk PCR"],
          ["Akut", "Udang memerah, cangkang longgar, berkumpul di tepi", "Nafsu makan anjlok di atas 80%, kematian naik cepat", "Isolasi total, pasang jaring burung, cek ukuran"],
          ["Terminal", "Bintik 0,5-2 mm bisa terlihat, udang sekarat di dasar atau mengapung", "Kematian bisa mencapai 80-100% dalam 3-10 hari", "Panen jika diizinkan atau tutup kolam dengan pengawasan petugas (klorin 30-40 ppm)"],
        ],
      },
    },
    {
      heading: "Apa pemicu wabah white spot di tambak?",
      body: [
        "Suhu di bawah 27°C terutama 22-26°C, oksigen terlarut (DO) di bawah 4 mg/L saat fajar dan selisih pH pagi ke sore di atas 0,5 perlu kamu waspadai.",
        "Hujan bisa menurunkan suhu dan salinitas mendadak. Udang mu perlu energi untuk menjaga keseimbangan garam, sementara bakteri pengurai lumpur hitam memakai oksigen. Stres bisa melemahkan pertahanan udang dan suhu yang sesuai bisa mempercepat perbanyakan WSSV bila virus sudah ada. Cek [kualitas air](/id/resources/vannamei-water-quality-parameters) pada jam yang sama dan cari celah masuk kepiting. Angka ini tanda waspada, bukan batas pasti wabah.",
      ],
    },
    {
      heading: "Bagaimana cara memastikan udang kena white spot?",
      body: [
        "Minta lab menguji WSSV dengan PCR sesuai pedoman WOAH karena bintik saja tidak cukup.",
        "Hubungi lab sebelum mengambil sampel. Pilih udang hidup bergejala karena bangkai lama sudah rusak. Ikuti arahan lab untuk pengawetan sampel dengan alkohol 95% atau pengawet yang diminta. Tulis nomor petak, tanggal dan umur budidaya (DOC). Kirim sesuai aturan setempat. Lab bisa memakai nested PCR atau real-time PCR untuk mendeteksi DNA virus.",
      ],
    },
    {
      heading: "Apa yang dilakukan saat white spot terdeteksi?",
      body: [
        "Begitu curiga, isolasi total, kunci inlet dan outlet, hentikan pakan atau kurangi 70-80%, minta PCR dan nilai peluang panen darurat hari itu.",
        "Laporkan ke penanggung jawab dan petugas kesehatan ikan setempat. Jangan buang air terinfeksi atau pindahkan udang, lumpur, serok, ember dan jala ke petak lain. Batasi orang dan kendaraan, disinfeksi sepatu serta alat dan pasang jaring burung supaya bangkai tidak terbawa.",
        "Pakan yang membusuk memperbanyak bakteri pengurai yang menghabiskan oksigen. Jaga aerasi dan cek DO lagi. Di Shrimply, catat per kolam jam anco mulai turun, [kematian di central drain](/id/resources/shrimp-mortality-tracking), suhu fajar, DO dan pH pagi serta sore. Tambahkan hasil PCR dan riwayat perpindahan alat di catatan operasional. Bandingkan 3-5 hari terakhir dengan bantuan Orson untuk melihat perubahan mana yang muncul dulu. Jangan tunggu catatan lengkap untuk isolasi.",
      ],
    },
    {
      heading: "Kapan panen darurat dipilih dan kapan kolam ditutup?",
      body: [
        "Pertimbangkan [panen darurat](/id/resources/shrimp-harvest-tracking) kalau udang mu masih banyak yang hidup dan ukuran jual tercapai, misalnya size 100 ke atas secara bobot (100 ekor/kg atau lebih besar per ekor) atau bobot rata-rata (MBW) di atas kisaran 8-10 gram.",
        "Minta izin petugas dan cek keamanan pangan dulu. Pisahkan alat panen dan disinfeksi setelah dipakai. Tampung air buangan panen di instalasi pengolahan air limbah (IPAL). Acuan klorin untuk air buangan panen 30-50 ppm sebelum pembuangan.",
        "Kalau udang masih kecil dan kematian tak terkendali, bahas penutupan kolam dengan petugas. Acuan klorin untuk penutupan kolam 30-40 ppm. Tetap tahan air di petak. Ketiga rentang klorin di halaman ini adalah acuan lapangan untuk situasi berbeda. Minta ahli menetapkan produk, dosis dan waktu kontak sesuai beban organik dan aturan lokal. Jangan alirkan air sebelum pengolahan, sisa klorin dan izin pembuangan diperiksa.",
      ],
    },
    {
      heading: "Apakah penyakit bintik putih bisa diobati?",
      body: [
        "Tidak ada obat yang terbukti menyembuhkan WSSV di kolam. Antibiotik menargetkan bakteri sehingga tidak mempan melawan virus dan pemakaian sembarangan berisiko meninggalkan residu serta memicu resistensi.",
        "Vitamin C, mineral, probiotik, herbal dan beta-glukan juga tidak menyembuhkan infeksi. Utamakan isolasi untuk melindungi kolam lain.",
      ],
    },
    {
      heading: "Bagaimana cara mencegah penyakit bintik putih?",
      body: [
        "Pilih [benur SPF](/id/resources/cara-memilih-benur-vaname) dengan hasil PCR WSSV negatif untuk lot yang kamu beli, saring air tandon dengan mesh 200-300 mikron, pasang pagar kepiting minimal 50 cm dan pisahkan alat per petak.",
        "SPF berarti bebas patogen tertentu saat diperiksa. Simpan sertifikat asal benur. Endapkan air di tandon agar partikel turun. Acuan klorin untuk air tandon sebelum tebar 20-30 ppm. Minta petugas memastikan air aman sebelum masuk kolam. Saringan menahan pembawa seperti larva krustasea, tetapi virus bebas bisa lolos.",
        "Pakai pagar licin, beri kode warna pada anco, jala dan ember, sediakan footbath dan tempat cuci tangan. Kelola lumpur hitam secara terpisah. Antarsiklus, keringkan dasar dan bahas pengapuran hingga pH dasar di atas 11 dengan teknisi. Itu untuk dasar kosong, bukan air tempat udang mu hidup.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat hasil anco, mortalitas, suhu, dan DO per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Lihat aplikasi Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apa tanda paling awal WSSV pada udang mu?",
      answer: "Konsumsi di anco bisa turun 30-50% saat baru 1-2 ekor mati di central drain. Saat akut, nafsu makan bisa turun di atas 80%.",
    },
    {
      question: "Kondisi air apa yang perlu kamu waspadai?",
      answer: "Cek suhu di bawah 27°C terutama 22-26°C, DO fajar di bawah 4 mg/L, selisih pH di atas 0,5 dan salinitas yang turun mendadak.",
    },
    {
      question: "Apa antibiotik bisa menyembuhkan WSSV?",
      answer: "Tidak. Belum ada obat untuk WSSV dan antibiotik tidak bekerja pada virus.",
    },
    {
      question: "Apa yang harus kamu lakukan kalau curiga WSSV?",
      answer: "Isolasi total, lapor petugas, tahan air, hentikan pakan atau kurangi 70-80% dan minta PCR. Kematian bisa mencapai 80-100% dalam 3-10 hari.",
    },
    {
      question: "Kapan sebaiknya panen darurat atau tutup kolam?",
      answer: "Nilai panen saat size 100 atau lebih besar per ekor atau MBW di atas 8-10 gram jika diizinkan. Bila udang kecil dan kematian tak terkendali, bahas penutupan (30-40 ppm klorin) dengan petugas. Air buangan panen punya acuan berbeda (30-50 ppm).",
    },
    {
      question: "Apa udang kena white spot aman dikonsumsi manusia?",
      answer: "WSSV menyerang udang dan krustasea lain, bukan manusia. Udang yang mati massal tidak layak dijual. Ikuti arahan ahli dan aturan keamanan pangan untuk hasil panen.",
    },
    {
      question: "Apa beda bercak WSSV dan bercak biasa?",
      answer: "Bintik 0,5-2 mm di dalam karapas disertai anco anjlok dan kematian cepat lebih mencurigakan. Bercak mineral bisa mirip. Minta PCR untuk memastikan.",
    },
  ],
  sources: whiteSpotSources,
};
