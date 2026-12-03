import type { ResourceArticle } from "../resourceLibrary";
import { harvestImage, harvestSources } from "../vannameiHarvestReferences";
import { defaultResourceAuthorID } from "./metadata";

const quickAnswer = "Udang vaname dipanen pada umur 90-120 hari dengan berat rata-rata 16-20 gram per ekor, tergantung size target yang dikejar.";

export const article: ResourceArticle = {
  slug: "kapan-panen-udang-vaname",
  section: "Panen dan Keuangan",
  label: "Panen dan Keuangan",
  title: "Kapan Panen Udang Vaname? Size dan Cara Panen Benar",
  seoTitle: "Kapan Panen Udang Vaname? Size dan Cara Panen Benar",
  heading: "Kapan udang vaname panen dan size berapa?",
  description: "Kapan panen udang vaname? Umur 90-120 hari dengan berat 16-20 gram. Bedakan panen parsial dan total, dan jangan panen saat udang moulting. Cek cangkang dulu.",
  readTime: "3 menit baca",
  quickAnswerLabel: "Jawaban Singkat",
  tags: [
    "kapan panen udang vaname",
    "size panen",
    "cara panen udang vaname"
  ],
  relatedFeature: {
    label: "Gimana cara catat panen parsial dan total?",
    href: "/id/resources/shrimp-harvest-tracking"
  },
  relatedLinks: [
    {
      href: "/id/resources/shrimp-harvest-tracking",
      label: "Gimana cara catat panen parsial dan total?",
      description: "Catat hasil timbangan dan size aktual setiap panen."
    },
    {
      href: "/id/resources/vannamei-growth-chart",
      label: "Gimana cara baca tren berat udang mu?",
      description: "Bandingkan hasil sampling mingguan sebelum menentukan tanggal panen."
    },
    {
      href: "/id/resources/vannamei-stocking-density",
      label: "Kepadatan berapa yang cocok buat kolam mu?",
      description: "Cek hubungan antara kepadatan, biomassa, dan oksigen di kolam."
    }
  ],
  takeaways: [quickAnswer],
  keyTakeaways: [
    "Untuk menentukan kapan panen udang vaname, cek size dari berat sampel. Contohnya, udang 20 gram berarti size 50 karena 1.000 gram dibagi 20 gram hasilnya 50 ekor per kg.",
    "Pakai umur 90–120 hari dan berat rata-rata 16–20 gram per ekor sebagai patokan sebelum memilih tanggal panen.",
    "Pilih panen parsial kalau sebagian udang mu sudah masuk size target dan kepadatan perlu dikurangi.",
    "Tunda panen saat moulting massal karena cangkang udang mu masih lunak dan mudah rusak.",
  ],
  sections: [
    {
      heading: "Kapan udang vaname siap panen?",
      body: [
        "Udang vaname siap panen pada umur 90-120 hari saat mencapai berat rata-rata 16-20 gram atau size target.",
        "Sebelum menentukan tanggal panen, ambil sampel dari beberapa titik di kolam mu. Timbang semua udang sampel, lalu bagi berat total dengan jumlah ekornya untuk mendapat ABW, yaitu berat rata-rata per ekor. Umur dihitung sejak tebar dan bisa sama di dua kolam, tapi laju tumbuh bisa beda karena pakan dan kondisi air. Cocokkan ABW dan sebaran ukuran sampel dengan size yang diminta pembeli."
      ]
    },
    {
      heading: "Apa beda panen parsial dan panen total?",
      body: [
        "Panen parsial mengambil sebagian udang besar lebih dulu untuk mengurangi kepadatan, sedangkan panen total mengosongkan kolam di akhir siklus.",
        "Pilih parsial kalau sebagian udang mu sudah masuk size target, terutama saat ukuran belum merata atau biomassa mulai menekan DO (oksigen terlarut). Setelah sebagian biomassa diangkat, jumlah udang yang memakai oksigen berkurang. Cek DO lagi dan sesuaikan pakan dengan biomassa yang tersisa. Pilih panen total saat hasil sampling mewakili seluruh kolam dan size sudah sesuai target."
      ]
    },
    {
      heading: "Bolehkah panen saat udang sedang moulting?",
      body: [
        "Tidak, jangan panen saat moulting massal karena cangkang masih lunak dan mudah rusak.",
        "Setelah ganti kulit, cangkang baru butuh waktu untuk mengeras. Cek kekerasan cangkang dari sampel sebelum menjadwalkan panen. Kalau banyak cangkang masih lunak, tunda 1-2 hari dan cek lagi sebelum memastikan jadwal."
      ]
    },
    {
      heading: "Bagaimana cara panen udang vaname yang benar?",
      body: [
        "Kuras air bertahap, tangkap udang, lalu sortir, cuci, dan kemas dengan cepat.",
        "Siapkan jaring, wadah bersih, dan es sebelum mulai. Saat panen total, turunkan air bertahap supaya udang mu tidak langsung berdesakan di air dangkal. Untuk panen parsial, angkat jumlah yang direncanakan sambil menyisakan air dan menjaga aerasi. Pisahkan menurut size, cuci dengan air bersih, lalu segera dinginkan dan kemas agar suhu tetap rendah dan penurunan mutu melambat."
      ]
    },
    {
      heading: "Tabel patokan panen udang vaname",
      body: [
        "Pakai umur 90-120 hari dan berat rata-rata 16-20 gram per ekor sebagai patokan saat mengecek udang mu."
      ],
      table: {
        compact: true,
        caption: "Tabel patokan panen udang vaname",
        columns: [
          "Yang dicek",
          "Patokan"
        ],
        rows: [
          [
            "Umur panen",
            "90-120 hari"
          ],
          [
            "Berat rata-rata",
            "16-20 gram per ekor"
          ],
          [
            "Cek sebelum panen",
            "Kekerasan cangkang dari sampel"
          ],
          [
            "Hindari",
            "Hari moulting massal"
          ],
          [
            "Pengurasan",
            "Bertahap"
          ]
        ]
      },
      noteLabel: "Contoh Hitung dari Shrimply",
      note: "Size adalah jumlah ekor per kilogram. Bagi 1.000 gram dengan berat per ekor. Udang 20 gram berarti size 50. Udang 16 gram berarti sekitar size 62 (hasil hitung 62,5 ekor/kg). Jadi 16-20 gram berarti sekitar size 50-62. Catat ABW hasil sampling di Shrimply setiap minggu. Lihat apakah tren ABW mendekati target 16-20 gram sebelum menentukan tanggal panen."
    }
  ],
  checklist: [],
  faqs: [
    {
      question: "Berapa umur dan berat udang vaname saat panen?",
      answer: quickAnswer
    },
    {
      question: "Apa yang harus dicek sebelum panen udang?",
      answer: "Cek kekerasan cangkang, pastikan udang mu tidak moulting massal, dan timbang sampel dulu."
    },
    {
      question: "Panen parsial cocok kapan?",
      answer: "Saat sebagian udang mu mencapai size target dan kepadatan perlu dikurangi."
    },
    {
      question: "Kenapa panen tidak boleh mendadak?",
      answer: "Menguras air bertahap mengurangi stres saat udang terkumpul di air dangkal. Sortir, cuci, dan dinginkan segera untuk menjaga mutu daging."
    }
  ],
  author: defaultResourceAuthorID,
  image: {
    ...harvestImage,
    alt: "Ilustrasi cara panen udang vaname dengan jaring dan keranjang di tepi kolam",
  },
  sources: harvestSources,
};
