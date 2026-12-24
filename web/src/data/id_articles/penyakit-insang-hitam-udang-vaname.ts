import type { ResourceArticle } from "../resourceLibrary";
import { blackGillResource } from "../blackGillResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...blackGillResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Bagaimana cara mengatasi penyakit insang hitam pada udang vaname?",
  seoTitle: "Insang Hitam Udang Vaname: Gejala dan Cara Mengatasi",
  description: "Kenali insang hitam udang vaname. Cek DO subuh di atas 5 mg/L, cara ganti air 10-30% selama 3 hari dan kapan kapur hidrat 5-10 ppm bisa dipakai di kolam mu.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Untuk mengatasi insang hitam udang vaname mu, jaga DO subuh di atas 5 mg/L, ganti 10-30% air tiap hari selama 3 hari berturut-turut jika air pengganti aman, dan gunakan kapur hidrat 5-10 ppm pada malam hari hanya jika pH, label dan teknisi mendukung."],
  readTime: "5 menit baca",
  tags: ["insang hitam udang vaname", "DO subuh", "kualitas air", "Fusarium"],
  image: { ...blackGillResource.image, alt: "Insang hitam udang vaname dibandingkan dengan insang putih gading, ganti air dan target DO subuh" },
  relatedFeature: { label: "Software Kualitas Air", href: "/id/features/water-quality-monitoring" },
  keyTakeaways: [
    "Insang hitam udang vaname bisa punya beberapa penyebab. Bandingkan insang beberapa ekor sebelum memilih tindakan.",
    "Target DO subuh di atas 5 mg/L. Awasi 4-5 mg/L. Di bawah 4 mg/L berbahaya.",
    "Ganti air 10-30% per hari selama 3 hari berturut-turut jika air pengganti aman.",
    "Gunakan kapur hidrat Ca(OH)₂ 5-10 ppm pada malam hari hanya jika hasil cek pH, label dan teknisi mendukung.",
    "Pakai 2 ppm fermentasi dedak dan molase (1:2) selama 3 hari hanya jika DO stabil dan teknisi menyarankan. Pakai Rhodococcus dan Rhodobacter 0,5-1 ppm sore hari hanya jika sesuai label produk dan hasil cek air.",
  ],
  sections: [
    {
      heading: "Apa penyebab penyakit insang hitam pada udang vaname?",
      body: [
        "Insang udang mu bisa hitam karena kotoran yang menempel atau infeksi, termasuk jamur Fusarium dan Aspergillus flavus.",
        "Warna saja belum memberi tahu kamu penyebabnya. Sisa pakan dan kotoran menumpuk di dasar kolam mu. Saat menguraikannya, bakteri memakai oksigen. Kalau permukaan insang tertutup atau rusak, udang mu sulit mengambil oksigen meski angka [oksigen terlarut (DO)](/id/resources/vannamei-water-quality-parameters) terlihat cukup. DO di bawah 4 mg/L berbahaya dan bikin udang makin sesak.",
      ],
    },
    {
      heading: "Apa gejala insang hitam pada udang vaname?",
      body: [
        "Insang yang biasanya bening atau putih gading berubah jadi cokelat gelap sampai hitam.",
        "Saat [sampling](/id/resources/cara-sampling-udang-vaname) atau angkat anco, bandingkan insang beberapa ekor di bawah cahaya yang sama. Lihat bagian di balik kulit kepala, tepat di atas pangkal kaki. Cek juga apakah insang tampak bengkak. Udang mu bisa lemas, makan lebih sedikit dan tumbuh lebih lambat.",
      ],
    },
    {
      heading: "Bagaimana cara mengatasi insang hitam pada udang vaname?",
      body: [
        "Nyalakan semua kincir kalau udang mu [naik ke permukaan](/id/resources/udang-vaname-naik-ke-permukaan), lalu ukur DO dan cek amonia.",
        "Kurangi pakan kalau [anco masih bersisa](/id/resources/feed-tray-observations). Sipon endapan tanpa mengaduk lumpur. Kalau [amonia tinggi](/id/resources/cara-menurunkan-amonia-tambak-udang), cek dulu air pengganti. Pakai air tandon yang sudah diolah, dengan suhu, pH dan salinitas mendekati kolam mu. Ganti bertahap.",
        "JALA memberi patokan berikut. Jangan campur semua bahan sekaligus. Kapur hidrat Ca(OH)₂ bisa menaikkan pH dengan cepat. Kapur tohor (CaO) berbeda. Tunda fermentasi kalau DO rendah karena penguraian bahan organik memakai oksigen. Cek label [probiotik](/id/resources/probiotik-udang-vaname) karena konsentrasi tiap produk bisa beda.",
      ],
      table: {
        compact: true,
        caption: "Tabel penanganan insang hitam udang vaname",
        columns: ["Tindakan", "Patokan dan syarat"],
        rows: [
          ["Ganti air", "10-30% per hari selama 3 hari berturut-turut jika air pengganti aman."],
          ["Kapur hidrat Ca(OH)₂", "5-10 ppm pada malam hari hanya jika hasil cek pH, label dan teknisi mendukung."],
          ["Fermentasi dedak dan molase", "Rasio 1:2, 2 ppm selama 3 hari hanya jika DO stabil dan teknisi menyarankan."],
          ["Rhodococcus dan Rhodobacter", "0,5-1 ppm sore hari hanya jika sesuai label produk dan hasil cek air."],
          ["DO subuh", "Target di atas 5 mg/L. Awasi 4-5 mg/L. Di bawah 4 mg/L berbahaya."],
          ["Pengeringan dasar sebelum tebar", "Patokan 7-14 hari sampai tanah retak. Setelah insang hitam, sekitar 2 minggu."],
        ],
      },
      afterTable: "Contoh hitung untuk kolam berisi 1.000 m³ air. Tiap hari selama 3 hari, 1.000 m³ × 10-30% = 100-300 m³ air baru. Untuk Ca(OH)₂ murni, 5-10 ppm = 5-10 g/m³. Jadi 1.000 m³ × 5-10 g/m³ = 5-10 kg. Ini hitungan bahan aktif, bukan dosis otomatis untuk kolam mu.",
    },
    {
      heading: "Apakah insang hitam udang vaname bisa sembuh?",
      body: [
        "Bisa membaik kalau kotoran terangkat dan air membaik, tapi ganti kulit tidak menjamin infeksi hilang.",
        "Jaga DO subuh di atas 5 mg/L. Setelah udang mu ganti kulit, cek lagi apakah insang terlihat lebih bersih dan anco mulai habis. Catat [kematian harian](/id/resources/shrimp-mortality-tracking). Kalau kematian naik atau udang tetap sesak, segera hubungi teknisi atau lab tanpa menunggu ganti kulit.",
      ],
    },
    {
      heading: "Bagaimana cara mencegah insang hitam pada udang vaname?",
      body: [
        "Jaga dasar kolam mu tetap bersih dan sesuaikan pakan dengan sisa di anco.",
        "Saat [persiapan tambak](/id/resources/persiapan-tambak-udang-vaname), angkat lumpur, keringkan dasar tanah 7-14 hari sampai retak lalu kapuri sesuai hasil cek tanah. Kalau pernah kena insang hitam, JALA menyarankan sekitar 2 minggu. Pilih benur bebas patogen tertentu (SPF) dan cek hasil PCR untuk lot itu. Selama budidaya, sipon rutin, ganti air bertahap sesuai hasil ukur dan jaga DO subuh di atas 5 mg/L.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat DO sebelum subuh, amonia, sisa pakan di anco, kematian harian dan hasil cek insang saat sampling per kolam di Shrimply. Bandingkan dengan 3-5 hari sebelumnya. Orson membantu kamu melihat apakah DO subuh mulai turun dan pakan mulai tersisa sebelum insang menghitam. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Apakah insang hitam udang vaname bisa sembuh?", answer: "Bisa membaik kalau kotoran terangkat dan air membaik, tapi ganti kulit tidak menjamin infeksi hilang." },
    { question: "Apa penyebab insang udang berubah hitam?", answer: "Insang udang mu bisa hitam karena kotoran yang menempel atau infeksi, termasuk jamur Fusarium dan Aspergillus flavus." },
    { question: "Berapa dosis kapur untuk insang hitam?", answer: "Gunakan kapur hidrat Ca(OH)₂ 5-10 ppm pada malam hari hanya jika hasil cek pH, label dan teknisi mendukung." },
    { question: "Berapa lama dasar tambak dikeringkan?", answer: "Patokan 7-14 hari sampai tanah retak. Setelah insang hitam, sekitar 2 minggu." },
    { question: "Berapa target DO subuh?", answer: "Target di atas 5 mg/L. Awasi 4-5 mg/L. Di bawah 4 mg/L berbahaya." },
    { question: "Berapa banyak air yang diganti?", answer: "10-30% per hari selama 3 hari berturut-turut jika air pengganti aman." },
    { question: "Berapa dosis fermentasi dan probiotik?", answer: "Pakai 2 ppm fermentasi dedak dan molase (1:2) selama 3 hari hanya jika DO stabil dan teknisi menyarankan. Pakai Rhodococcus dan Rhodobacter 0,5-1 ppm sore hari hanya jika sesuai label produk dan hasil cek air." },
  ],
};
