import type { ResourceArticle } from "../resourceLibrary";
import { shrimpSurfacingResource } from "../shrimpSurfacingResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...shrimpSurfacingResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Kenapa udang vaname naik ke permukaan dan berenang di tepi tambak pagi hari?",
  seoTitle: "Udang Vaname Naik ke Permukaan Pagi Hari: Penyebabnya",
  description: "Udang vaname naik ke permukaan pagi hari saat DO di bawah 3 mg/L. Target DO subuh di atas 5 mg/L. Nyalakan semua kincir, tahan pakan, cek amonia dan anco.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Udang vaname mu naik ke permukaan pagi hari paling sering karena DO sebelum subuh jatuh di bawah 3 mg/L, padahal target DO subuh di atas 5 mg/L, jadi nyalakan semua kincir dan tahan pakan dulu."],
  readTime: "5 menit baca",
  tags: ["udang vaname naik ke permukaan", "DO subuh", "amonia", "aerasi"],
  image: { ...shrimpSurfacingResource.image, alt: "Udang vaname naik ke permukaan saat DO di bawah 3 mg/L, target DO subuh di atas 5 mg/L, nyalakan semua kincir dan tahan pakan" },
  relatedFeature: { label: "Software Kualitas Air", href: "/id/features/water-quality-monitoring" },
  keyTakeaways: [
    "Udang vaname naik ke permukaan pagi hari paling sering saat DO di bawah 3 mg/L. Target DO subuh di atas 5 mg/L, awasi 4-5 mg/L dan anggap di bawah 4 mg/L berbahaya.",
    "Nyalakan semua kincir, tahan kenaikan pakan dan cek DO serta amonia. Jaga NH3-N di bawah 0,05 mg/L dan TAN di bawah 0,5 mg/L.",
    "Kalau penyebabnya DO rendah, udang mu bisa membaik 1-2 jam setelah matahari terbit. Waspadai kematian 10 ekor atau lebih per hari selama 3 hari berturut-turut sebagai contoh patokan, sesuaikan dengan ukuran kolam.",
    "Sipon dasar bila kotor, ganti sekitar 10-20 persen air bertahap bila perlu dan aman, serta jaga Secchi 30-40 cm.",
  ],
  sections: [
    {
      heading: "Kenapa udang vaname naik ke permukaan pagi hari?",
      body: [
        "Udang vaname mu naik ke permukaan pagi hari karena kemungkinan sedang mencari air yang lebih kaya oksigen.",
        "Siang hari plankton membuat oksigen lewat fotosintesis. Malam hari proses itu berhenti, tetapi udang mu, plankton dan bakteri di air serta lumpur dasar tetap memakai oksigen untuk bernapas. Akibatnya oksigen terlarut (DO) paling rendah menjelang subuh. Air dekat permukaan dan kincir bisa lebih kaya oksigen daripada dasar.",
        "Udang vaname biasanya aktif di dasar kolam. Kalau banyak udang mu berenang lambat di tepi pagi hari, anggap itu tanda stres dan segera ukur DO.",
      ],
      noteLabel: "Contoh hitung cadangan oksigen.",
      note: "Misalnya, kolam berisi 1.000 m³ air. Pada DO 5 mg/L, cadangannya 1.000 m³ × 5 g/m³ = 5.000 g = 5 kg oksigen terlarut. Pada DO 3 mg/L, 1.000 m³ × 3 g/m³ = 3.000 g = 3 kg. Selisihnya 5 - 3 = 2 kg. Itulah contoh penurunan cadangan semalaman karena pemakaian oksigen oleh udang, plankton, bakteri dan lumpur. Cadangan sekecil itu menjelaskan kenapa DO bisa anjlok sebelum subuh.",
    },
    {
      heading: "Apa saja penyebab udang berenang di tepi tambak?",
      body: [
        "Penyebab paling umum pagi hari adalah DO di bawah 3 mg/L, tetapi amonia, gas beracun dari dasar, plankton drop dan gangguan insang atau infeksi juga bisa membuat udang mu menepi.",
      ],
      items: [
        "DO rendah. Saat suplai oksigen tidak cukup untuk biomassa dan kebutuhan dasar kolam, udang mu bergerak mendekati permukaan dan kincir.",
        "Amonia dan hidrogen sulfida (H2S). Sisa pakan dan [lumpur hitam](/id/resources/lumpur-hitam-h2s-tambak-udang-vaname) yang membusuk tanpa oksigen bisa melepas H2S, sementara penguraian limbah menghasilkan amonia. Jaga amonia bebas sebagai NH3-N di bawah 0,05 mg/L dan total amonia nitrogen (TAN) di bawah 0,5 mg/L. Waspadai hasil yang mencapai atau melampaui batas itu.",
        "[Plankton drop](/id/resources/plankton-drop-tambak-udang-vaname). Saat alga mati mendadak, produksi oksigen turun dan bakteri memakai oksigen untuk mengurai alga mati.",
        "Infeksi atau gangguan insang. Insang yang terganggu membuat udang mu sulit mengambil oksigen. Periksa lebih lanjut kalau DO sudah membaik tetapi udang tetap gelisah, berubah warna atau mati.",
      ],
    },
    {
      heading: "Bagaimana cara membedakan penyebabnya?",
      body: [
        "Cek DO sebelum subuh dan amonia lebih dulu, lalu lihat kapan udang mu kembali ke dasar, respons pakan, bau air dan kondisi fisiknya.",
        "Kalau DO rendah penyebab utama, udang mu bisa kembali aktif dalam 1-2 jam setelah matahari terbit saat DO naik, dan nafsu makan kembali. Gunakan waktu itu sebagai petunjuk lapangan, sambil ukur ulang DO. Amonia tinggi atau dasar kotor bisa membuat udang tetap gelisah sampai siang, air berbau dan anco masih bersisa. Bintik, warna tubuh yang berubah atau kematian yang meningkat bisa menandakan gangguan kesehatan, perlu pemeriksaan teknisi atau lab.",
        "Cek [patokan kualitas air](/id/resources/vannamei-water-quality-parameters) kolam mu. Ukur TAN, pH, suhu dan salinitas pada sampel dan waktu yang sama untuk menghitung NH3-N dengan satuan yang tepat. Catat [kematian harian](/id/resources/shrimp-mortality-tracking).",
      ],
      table: {
        compact: true,
        caption: "Tabel tanda bahaya udang naik ke permukaan",
        columns: ["Tanda atau parameter", "Target atau kondisi normal", "Waspada dan tindakan"],
        rows: [
          ["DO sebelum subuh", "Di atas 5 mg/L", "Awasi 4-5 mg/L, di bawah 4 mg/L berbahaya, paling sering naik ke permukaan di bawah 3 mg/L"],
          ["Amonia", "NH3-N di bawah 0,05 mg/L, TAN di bawah 0,5 mg/L", "Waspada jika mencapai atau melampaui batas tersebut"],
          ["Perilaku pagi", "Aktif di dasar", "Berenang lambat di tepi atau permukaan"],
          ["Membaik setelah matahari terbit", "Bisa membaik dalam 1-2 jam jika DO rendah penyebabnya", "Masih gelisah sampai siang, cek amonia, dasar dan kesehatan"],
          ["Kematian harian", "Ikuti pola normal kolam mu", "Waspada 10 ekor atau lebih per hari selama 3 hari berturut-turut, contoh patokan tergantung ukuran kolam"],
          ["Tindakan", "Aerasi cukup dan anco terpantau", "Maksimalkan aerasi, tahan pakan, cek DO dan amonia"],
        ],
      },
    },
    {
      heading: "Apa yang harus dilakukan saat udang naik ke permukaan?",
      body: ["Segera nyalakan semua kincir yang aman dipakai, tahan pakan dan ukur DO serta amonia di kolam mu."],
      ordered: true,
      items: [
        "Pastikan [semua kincir](/id/resources/kincir-air-aerasi-tambak-udang-vaname) berfungsi. Ukur DO ulang di beberapa titik dan kedalaman, termasuk dekat dasar.",
        "Jangan naikkan [jatah pakan](/id/resources/vannamei-feeding-rate). Kurangi atau lewati sesi pagi sampai DO pulih, udang normal dan [anco](/id/resources/feed-tray-observations) habis. Sisa pakan yang membusuk menambah kebutuhan oksigen.",
        "Cek DO sebelum subuh dan amonia. Kalau dasar kotor, sipon lumpur pelan-pelan supaya endapan tidak teraduk.",
        "Jika perlu dan tersedia air pengganti yang aman, tersaring dan memiliki suhu, pH serta salinitas serupa, ganti sekitar 10-20 persen air bertahap sesuai hasil ukur. Jangan ganti total. Kalau curiga infeksi, isolasi kolam dan minta arahan teknisi sebelum membuang air.",
        "Hubungi teknisi segera kalau DO tetap rendah, udang masih di permukaan, ada gejala fisik atau kematian naik. Jangan tunggu sampai patokan kematian tercapai.",
      ],
    },
    {
      heading: "Bagaimana cara mencegah udang naik ke permukaan setiap pagi?",
      body: [
        "Tambah aerasi malam hari saat plankton padat atau cuaca mendung dan hujan, sesuaikan padat tebar dengan kapasitas aerasi, dan catat DO subuh setiap hari.",
        "Cek [warna dan kecerahan air](/id/resources/shrimp-pond-water-colour-algae). Target Secchi 30-40 cm saat air berwarna karena plankton; air pekat dengan Secchi di bawah 30 cm perlu diwaspadai sebagai blooming. Mendung mengurangi fotosintesis sehingga cadangan oksigen malam hari bisa lebih kecil.",
        "Pakai acuan operasional 1 HP aerasi per 125-250 kg biomassa puncak, sesuaikan dengan efisiensi kincir dan DO terukur. Siapkan aerasi cadangan, sipon rutin, hindari pakan berlebih dengan cek anco dan bandingkan [tren kualitas air](/id/resources/water-quality-trends) tiap pagi supaya penurunan DO terlihat lebih awal.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat DO sebelum subuh, amonia, anco dan kematian harian per kolam di Shrimply, bersama pH, warna air dan Secchi. Bandingkan dengan 3-5 hari sebelumnya. Orson membantu kamu membaca tren supaya DO subuh yang turun bertahap terlihat sebelum udang mu naik ke permukaan. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Apakah udang naik ke permukaan selalu karena DO rendah?", answer: "Tidak selalu. Amonia, H2S, plankton drop dan gangguan insang atau infeksi juga bisa menyebabkan udang mu menepi. Cek DO dan amonia, lalu amati respons udang." },
    { question: "Kapan kincir harus dinyalakan lebih awal?", answer: "Sebelum subuh, terutama malam mendung, hujan atau saat plankton padat. Pantau DO dan tambah aerasi sesuai kebutuhan." },
    { question: "Bolehkah tetap memberi pakan seperti biasa?", answer: "Tahan kenaikan pakan, kurangi atau lewati sesi pagi sampai DO pulih, udang mu normal dan anco habis." },
    { question: "Angka berapa yang menjadi tanda bahaya?", answer: "DO di bawah 4 mg/L sudah berbahaya dan udang paling sering naik ke permukaan di bawah 3 mg/L. Waspadai NH3-N yang mencapai atau melampaui 0,05 mg/L dan TAN 0,5 mg/L. Kematian 10 ekor atau lebih per hari selama 3 hari berturut-turut adalah contoh patokan waspada, tergantung ukuran kolam." },
    { question: "Berapa target DO subuh?", answer: "Target DO subuh di atas 5 mg/L. Awasi 4-5 mg/L, di bawah 4 mg/L berbahaya, dan di bawah 3 mg/L sering disertai udang naik ke permukaan." },
  ],
};
