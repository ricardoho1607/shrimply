import type { ResourceArticle } from "../resourceLibrary";
import { moltingImage, moltingSources } from "../vannameiMolting";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  slug: "udang-vaname-moulting",
  section: "Pertumbuhan dan Sampling",
  label: "Pertumbuhan & Padat Tebar",
  title: "Kenapa udang vaname mati saat moulting dan cangkangnya lunak?",
  seoTitle: "Moulting Udang Vaname: Ciri dan Cara Atasi Gagal Moulting",
  description:
    "Moulting udang vaname: potong pakan 30–50% pada hari ganti kulit, jaga pH 8,0–8,3, dan cek kalium serta magnesium jika cangkang tetap lunak di bawah 15 ppt.",
  quickAnswer:
    "Pada hari moulting (ganti kulit), turunkan pakan udang vaname 30–50% karena udang makan lebih sedikit 3–5 hari di sekitar waktu ganti kulit.",
  author: defaultResourceAuthorID,
  readTime: "4 menit baca",
  updatedAt: "2026-11-25",
  image: {
    ...moltingImage,
    alt: "Ilustrasi udang vaname moulting di dasar tambak, di samping cangkang lama yang kosong",
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Software Sampling Pertumbuhan Udang", href: "/id/features/growth-sampling" },
  relatedArticleSlugs: ["vannamei-water-quality-parameters", "vannamei-feeding-rate"],
  tags: ["udang vaname moulting", "cangkang lunak", "udang mati saat moulting"],
  takeaways: [
    "Potong pakan 30–50% pada hari moulting massal dan cek sisa pakan di anco.",
    "Pantau oksigen menjelang subuh dan usahakan pH 8,0–8,3 tetap stabil.",
    "Cek kadar mineral jika cangkang tetap lunak, terutama di bawah 15 ppt.",
  ],
  keyTakeaways: [
    "Saat moulting massal pada udang vaname, kurangi pakan 30–50% karena udang mu makan lebih sedikit selama 3–5 hari di sekitar waktu ganti kulit.",
    "Ukur oksigen terlarut sebelum subuh pada malam moulting massal karena kadarnya sering paling rendah saat itu.",
    "Pakai pH 8,0–8,3 sebagai acuan saat udang mu ganti kulit.",
    "Kalau cangkang tetap lunak setelah waktunya mengeras, cek kadar kalium dan magnesium, terutama kalau salinitas kolam mu di bawah 15 ppt.",
  ],
  sections: [
    {
      heading: "Apa itu moulting pada udang vaname?",
      body: [
        "Moulting adalah proses ganti kulit (eksoskeleton) agar udang bisa tumbuh, dan udang paling rentan tepat setelah moulting saat cangkang barunya masih lunak.",
        "Udang keluar dari cangkang lama. Cangkang baru mengeras dalam beberapa jam hingga beberapa hari. Selama itu, udang cenderung bersembunyi dan kurang aktif.",
        "Setelah cangkang mengeras, gunakan [tabel pertumbuhan udang vaname](/id/resources/vannamei-growth-chart) untuk membandingkan bobot hasil sampling dengan tren kolam.",
      ],
    },
    {
      heading: "Apa ciri-ciri udang mau moulting?",
      body: [
        "Udang bisa mulai makan lebih sedikit sebelum moulting dan terlihat kurang aktif. Penurunan makan dapat berlangsung 3–5 hari di sekitar ganti kulit, dan banyak cangkang kosong muncul setelah moulting massal.",
        "Pada hari moulting massal, kurangi porsi harian 30–50% dan cek sisa di anco (feeding tray) setiap sesi. Naikkan porsi bertahap saat konsumsi pulih, dengan [tabel pakan udang vaname](/id/resources/vannamei-feeding-rate) sebagai acuan.",
      ],
      items: [
        "Nafsu makan turun dan sisa pakan di anco bertambah.",
        "Cangkang kosong terlihat di permukaan atau dasar tambak.",
        "Sebagian udang kurang aktif atau berkumpul di tepi. Jika terlihat berkumpul, segera ukur oksigen.",
      ],
    },
    {
      heading: "Kenapa udang mati saat moulting?",
      body: [
        "Kadar kalium atau magnesium yang rendah dan kurangnya oksigen terlarut (dissolved oxygen, DO) bisa membuat udang lebih rentan mati saat cangkang barunya masih lunak.",
        "Kekurangan mineral perlu diperiksa terutama di tambak bersalinitas rendah. Udang lain juga bisa menyerang udang yang baru ganti kulit, yang memicu [kanibalisme udang vaname](/id/resources/udang-vaname-kanibal) di kolam.",
        "Maksimalkan aerasi saat moulting massal pada malam hari. Ukur DO sebelum subuh, saat nilainya sering paling rendah, lalu ukur ulang bila aerasi ditambah. Bandingkan hasilnya dengan [panduan kualitas air tambak](/id/resources/vannamei-water-quality-parameters).",
      ],
    },
    {
      heading: "pH berapa yang terbaik untuk moulting udang?",
      body: [
        "Gunakan pH 8,0–8,3 sebagai acuan selama moulting karena pH di atas 8,5 dapat menghambat ganti kulit.",
        "Alkalinitas membantu menahan perubahan pH. Ukur pH pagi dan sore untuk melihat selisih harian. Perubahan besar membuat udang stres dan bisa mengganggu keserempakan ganti kulit. Jika pH berayun lebar, cek alkalinitas sebelum melakukan koreksi.",
      ],
    },
    {
      heading: "Bagaimana cara mengatasi cangkang lunak pada udang?",
      body: [
        "Jika cangkang tetap lunak setelah fase pengerasan, cek kadar mineral, terutama bila salinitas tambak di bawah 15 ppt, dan tambahkan kalium atau magnesium bila hasil uji menunjukkan kekurangan.",
        "Cangkang lunak sesaat setelah moulting adalah normal. Jika kematian meningkat atau cangkang tetap lunak, minta bantuan teknisi atau tenaga kesehatan udang untuk memeriksa penyebabnya.",
      ],
      ordered: true,
      items: [
        "Ukur salinitas dan periksa kadar kalium (K), magnesium (Mg), serta kalsium (Ca) dalam air.",
        "Tambahkan mineral sesuai hasil pengujian dan kebutuhan kolam, lalu ukur ulang.",
        "Jaga pH 8,0–8,3 dan pastikan DO tetap cukup sampai cangkang mengeras.",
      ],
      table: {
        caption: "Tabel patokan moulting udang vaname",
        columns: ["Hal", "Patokan"],
        rows: [
          ["Potong pakan pada hari moulting", "30–50%"],
          ["Makan turun", "3–5 hari di sekitar moulting, sebelum dan sesudah ganti kulit"],
          ["pH acuan saat moulting", "8,0–8,3"],
          ["pH yang dapat menghambat moulting", ">8,5"],
          ["Salinitas untuk cek kebutuhan K/Mg", "<15 ppt"],
        ],
      },
    },
  ],
  checklist: [
    "Catat waktu ganti kulit, kondisi cangkang, dan sisa pakan setiap sesi.",
    "Ukur pH pagi dan sore serta DO sebelum subuh pada malam moulting massal.",
    "Periksa salinitas dan kadar mineral sebelum menambah mineral.",
  ],
  faqs: [
    {
      question: "Apakah semua udang moulting bersamaan?",
      answer: "Tidak selalu. Saat banyak udang moulting bersamaan, kurangi pakan 30–50% pada hari itu dan pantau anco selama 3–5 hari di sekitar ganti kulit.",
    },
    {
      question: "Bolehkah panen saat udang sedang moulting?",
      answer: "Tunda panen saat moulting massal karena cangkang lunak mudah rusak dan harga jual bisa turun.",
    },
    {
      question: "Apa tanda udang gagal moulting?",
      answer: "Udang mati dengan sebagian cangkang lama masih menempel bisa menandakan gagal moulting. Cek kadar mineral dan DO untuk mencari penyebabnya.",
    },
  ],
  sources: moltingSources,
};
