import type { ResourceArticle } from "../resourceLibrary";
import { brackishWaterResource } from "../vannameiBrackishWater";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...brackishWaterResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  title: "Bisakah udang vaname hidup di air payau salinitas rendah dan musim hujan?",
  seoTitle: "Udang Vaname di Air Payau dan Musim Hujan",
  description: "Udang vaname di air payau tumbuh baik pada 10-25 ppt dan bisa dipelihara pada 5-25 ppt dengan penyesuaian mineral. Jaga alkalinitas 100-160 mg/L saat hujan.",
  quickAnswer: "Udang vaname tumbuh optimal pada salinitas 10-25 ppt dan tetap bisa dibudidayakan di air payau 5-25 ppt dengan penyesuaian mineral.",
  readTime: "4 menit baca",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  relatedFeature: { label: "Monitoring kualitas air", href: "/id/features/water-quality-monitoring" },
  takeaways: [],
  keyTakeaways: [
    "Udang vaname di air payau tumbuh optimal pada 10-25 ppt, dan air payau 5-25 ppt masih bisa dipakai dengan penyesuaian mineral.",
    "Di bawah 15 ppt, cek kalium (K), magnesium (Mg), dan kalsium (Ca), lalu tambah yang kurang supaya udang bisa ganti kulit dengan baik.",
    "Jaga alkalinitas 100-160 mg/L agar pH stabil, terutama saat musim hujan.",
    "Setelah hujan deras, cek pH, DO, dan salinitas, buang lapisan air tawar jika masih terpisah, dan tahan kenaikan pakan sampai air stabil.",
    "Salinitas, pH, dan DO bisa turun mendadak saat hujan deras, jadi jaga aerasi tetap jalan.",
  ],
  sections: [
    {
      heading: "Berapa salinitas optimal udang vaname?",
      body: [
        "Salinitas optimal untuk pembesaran udang vaname adalah 10-25 ppt, dan air payau 5-25 ppt masih bisa dipakai dengan penyesuaian mineral.",
        "MPEDA memakai 10-25 ppt sebagai patokan pembesaran. Kondisi benur, sumber air, dan keseimbangan mineral ikut menentukan apakah kolam mu cocok. Kalau salinitas air benur dan air kolam beda jauh, ukur keduanya dan sesuaikan air benur sedikit demi sedikit sebelum tebar. Ini namanya aklimatisasi.",
        "Udang mu mengatur kadar garam di tubuh lewat insang. Kalau salinitas berubah mendadak, udang harus memakai lebih banyak energi untuk menjaga kadar garam tubuhnya dan jadi stres. Perubahan pelan memberi waktu buat udang menyesuaikan diri. Bandingkan juga hasil ukur kolam mu dengan [panduan parameter kualitas air tambak udang vaname](/id/resources/vannamei-water-quality-parameters).",
      ],
      table: {
        compact: true,
        caption: "Tabel patokan salinitas dan musim hujan",
        columns: ["Hal", "Patokan"],
        rows: [
          ["Salinitas optimal", "10-25 ppt"],
          ["Rentang air payau untuk budidaya", "5-25 ppt dengan penyesuaian mineral"],
          ["Mineral yang dicek di bawah 15 ppt", "K, Mg, Ca. Tambah sesuai hasil tes."],
          ["Alkalinitas", "100-160 mg/L sebagai CaCO₃"],
          ["Risiko musim hujan", "Salinitas, pH, dan DO bisa turun mendadak"],
        ],
      },
    },
    {
      heading: "Mineral apa yang kurang di salinitas rendah?",
      body: [
        "Di bawah 15 ppt, cek kalium (K), magnesium (Mg), dan kalsium (Ca), lalu tambah mineral yang terbukti kurang supaya udang bisa ganti kulit dengan baik.",
        "Kalium membantu udang menjaga keseimbangan garam. Kalsium membantu cangkang baru mengeras, dan magnesium ikut mendukung pembentukan cangkang. Kalau keseimbangan mineral terganggu, ganti kulit (moulting) bisa gagal atau cangkang lebih lama lunak. Udang yang masih lunak lebih mudah mati atau dimakan udang lain.",
        "Uji air sumber dan air kolam sebelum tebar. Cek lagi setelah hujan deras atau pergantian air, dan kalau banyak udang masih bercangkang lunak. Kadar tiap mineral tergantung sumber air. Kalau hasilnya kurang, pilih produk mineral untuk tambak sesuai hasil tes dan petunjuk label, tambahkan bertahap, lalu ukur lagi sebelum menambah lebih banyak.",
      ],
    },
    {
      heading: "Apa yang terjadi pada tambak udang saat musim hujan?",
      body: [
        "Saat hujan deras, salinitas, pH, dan oksigen terlarut (dissolved oxygen, DO) bisa turun mendadak sehingga udang stres dan lebih rentan sakit.",
        "Air hujan yang lebih tawar biasanya lebih ringan dan bisa membentuk lapisan di permukaan. Air itu mengencerkan garam dan penyangga pH, sementara limpasan dari tanggul bisa membawa asam. Lapisan air bisa menghambat pasokan oksigen ke dasar, dan bakteri yang mengurai sisa pakan ikut memakai oksigen.",
      ],
      ordered: true,
      items: [
        "Jaga aerasi tetap jalan agar udang tetap dapat oksigen.",
        "Cek pH, DO, dan salinitas di permukaan dan dekat dasar setelah hujan. Kalau lapisan air tawar masih terpisah, buang lewat saluran permukaan yang sesuai tanpa menguras kolam terlalu banyak, lalu cek lagi.",
        "Tahan kenaikan pakan sampai kondisi air stabil dan udang kembali makan normal. Cek sisa pakan di anco (feeding tray) supaya sisa yang membusuk tidak menambah beban oksigen.",
      ],
    },
    {
      heading: "Berapa alkalinitas yang harus dijaga di tambak?",
      body: [
        "Jaga alkalinitas 100-160 mg/L sebagai CaCO₃ agar pH stabil, terutama saat musim hujan.",
        "Alkalinitas adalah cadangan penyangga yang menetralisir asam. Kalau cadangannya tipis, pengenceran dan limpasan saat hujan bisa bikin pH jatuh lebih mudah. Kalau cadangannya cukup, pH biasanya berubah lebih sedikit.",
        "Kalau hasil tes di bawah patokan, gunakan kapur pertanian (kalsium karbonat) sesuai kondisi kolam dan petunjuk produk. Tambahkan bertahap, lalu ukur lagi alkalinitas dan pH sebelum menambah lebih banyak.",
        "Buka Kualitas Air di Shrimply dan catat salinitas, pH, DO, dan alkalinitas tiap hari per kolam. Bandingkan hasil sebelum dan sesudah hujan supaya kamu bisa [membaca tren kualitas air kolam mu](/id/resources/water-quality-trends) dan melihat penurunan sebelum udang menunjukkan tanda stres.",
      ],
    },
  ],
  example: {
    title: "Contoh hitung salinitas",
    paragraphs: [
      "Ppt artinya bagian per seribu. Pada air payau, 5 ppt kira-kira setara dengan 5 gram garam terlarut per liter, dan 10-25 ppt kira-kira setara dengan 10-25 gram per liter. Jadi dalam 1 m³ air (1.000 liter), 10 ppt berarti sekitar 10 kg garam terlarut dan 25 ppt sekitar 25 kg.",
      "Air hujan yang hampir 0 ppt menambah volume air dengan hampir tanpa menambah garam. Kalau lapisan tawar tidak sempat dibuang, permukaan bisa langsung jauh lebih tawar, lalu salinitas rata-rata ikut turun saat air bercampur. Kalau sekitar 10 kg garam sekarang tersebar dalam lebih dari 1.000 liter, hasilnya kurang dari 10 gram per liter.",
    ],
  },
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat salinitas, pH, DO, dan alkalinitas per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apa yang dilakukan setelah hujan deras di tambak?",
      answer: "Cek pH, DO, dan salinitas di permukaan dan dekat dasar, buang lapisan air tawar jika masih terpisah, dan tahan kenaikan pakan sampai air stabil. Saat musim hujan, jaga alkalinitas 100-160 mg/L sebagai CaCO₃.",
    },
    {
      question: "Kenapa udang sering mati setelah hujan?",
      answer: "DO yang rendah, pH yang turun, dan salinitas yang berubah mendadak bisa terjadi bersamaan. Udang mu jadi susah bernapas dan stres. Kalau kematian berlanjut, cek air lagi dan hubungi teknisi akuakultur untuk mencari penyebabnya.",
    },
    {
      question: "Apakah vaname bisa dipelihara jauh dari laut?",
      answer: "Bisa di air payau 5-25 ppt dengan patokan optimal 10-25 ppt. Sesuaikan salinitas bertahap, cek K, Mg, dan Ca terutama di bawah 15 ppt, lalu tambah yang kurang.",
    },
  ],
};
