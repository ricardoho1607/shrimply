import type { ResourceArticle } from "../resourceLibrary";
import { defaultNutritionReviewerID, defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  slug: "udang-vaname-tidak-mau-makan",
  section: "Pakan dan Inventaris",
  label: "Manajemen Pakan",
  title: "Kenapa udang vaname tidak mau makan?",
  seoTitle: "Udang Vaname Tidak Mau Makan: Penyebab dan Cara Atasi",
  description:
    "Udang vaname tidak mau makan? Sisa pakan di anco setelah 2 jam menandakan nafsu makan turun. Cek DO di atas 4 mg/L, pH 7,5 sampai 8,5, dan suhu 28 sampai 32°C.",
  quickAnswer:
    "Jika pakan di anco masih sisa setelah 2 jam, udang vaname sedang tidak mau makan dan penyebab paling umumnya adalah kualitas air yang buruk.",
  author: defaultResourceAuthorID,
  reviewer: defaultNutritionReviewerID,
  readTime: "4 menit baca",
  publishedAt: "2026-11-25",
  updatedAt: "2026-11-25",
  image: {
    src: "/resources/images/shrimp-feed-tray-observation-vannamei-pond.png",
    alt: "Petambak memeriksa pakan yang tersisa di anco kolam udang vaname",
    width: 1448,
    height: 1086,
  },
  relatedFeature: { label: "Software Manajemen Pakan", href: "/id/features/feed-inventory" },
  tags: ["udang vaname tidak mau makan", "nafsu makan udang", "sisa pakan di anco"],
  takeaways: [
    "Cek sisa pakan di anco setelah 2 jam.",
    "Ukur oksigen terlarut (DO), pH, suhu, dan amonia.",
    "Kurangi pakan 30 sampai 50 persen dan maksimalkan aerasi.",
  ],
  keyTakeaways: [
    "Kalau udang vaname tidak mau makan, cek beberapa anco 2 jam setelah tebar pakan untuk melihat apakah pakan masih tersisa.",
    "Ukur oksigen terlarut (DO), pH, suhu, dan amonia karena air yang kurang baik bisa menurunkan nafsu makan udang mu.",
    "Kurangi pakan 30–50% saat nafsu makan turun supaya sisa pakan tidak menumpuk di dasar kolam mu.",
    "Tahan kenaikan pakan sampai anco kembali habis dan kualitas air stabil.",
  ],
  sections: [
    {
      heading: "Jawaban singkat",
      body: [
        "Sisa pakan di anco setelah 2 jam menandakan nafsu makan udang vaname turun, dan kualitas air adalah hal pertama yang perlu diperiksa.",
      ],
    },
    {
      heading: "Kenapa udang vaname tidak mau makan?",
      body: [
        "Penyebab paling umum adalah kualitas air buruk: DO di bawah 4 mg/L, pH di luar 7,5 sampai 8,5, atau suhu di luar 28 sampai 32C.",
      ],
      ordered: true,
      items: [
        "Kualitas air. Ukur DO, pH, suhu, dan amonia. Bandingkan dengan [panduan parameter kualitas air vaname](/id/resources/vannamei-water-quality-parameters) dan catatan kolam sebelumnya.",
        "Stres dan perubahan cuaca mendadak. Cek apakah nafsu makan turun setelah hujan lebat atau perubahan suhu atau salinitas yang cepat.",
        "Penyakit. Periksa tanda lain seperti udang lemas, kotoran putih, atau kematian yang meningkat. Pertimbangkan EMS/AHPND, berak putih (WFD), dan white spot (WSSV).",
        "Kualitas pakan. Cek apakah pelet sudah basi, lembap, atau rusak, serta pastikan ukurannya sesuai dengan ukuran udang.",
      ],
    },
    {
      heading: "Bagaimana cara cek udang mau makan atau tidak?",
      body: [
        "Cek anco 2 jam setelah pemberian pakan. Anco kosong menunjukkan udang makan normal, sedangkan pakan sisa menunjukkan nafsu makan turun.",
        "Bandingkan beberapa anco di kolam dengan porsi dan waktu cek yang sama agar hasilnya bisa dibandingkan dari satu sesi ke sesi berikutnya.",
      ],
      ordered: true,
      items: [
        "Angkat anco perlahan agar pelet yang tersisa tidak jatuh.",
        "Nilai sisa pakan sebagai habis, sisa sedikit, atau sisa banyak.",
        "Catat hasil setiap sesi pakan. Gunakan [panduan observasi anco](/id/resources/feed-tray-observations) untuk membandingkan hasil antar titik atau sesi.",
      ],
    },
    {
      heading: "Apa yang harus dilakukan saat udang tidak mau makan?",
      body: [
        "Kurangi pakan 30 sampai 50 persen, maksimalkan aerasi, dan jangan naikkan pakan sampai anco kembali habis.",
      ],
      ordered: true,
      items: [
        "Ukur DO, pH, dan suhu. Perbaiki kondisi secara bertahap menuju rentang acuan dan ukur ulang setelah tindakan.",
        "Sipon sisa pakan dan endapan dari dasar tambak.",
        "Jika amonia tinggi, pertimbangkan penggantian sebagian air sesuai prosedur tambak. Gunakan air yang sudah diperiksa dan hindari perubahan suhu atau salinitas mendadak.",
        "Tahan kenaikan pakan sampai anco kembali habis dan kualitas air stabil. Gunakan [tabel pakan vaname](/id/resources/vannamei-feeding-rate) sebagai acuan saat menyesuaikan porsi kembali.",
        "Pantau anco setiap sesi untuk melihat apakah nafsu makan pulih.",
      ],
    },
    {
      heading: "Kapan udang tidak mau makan menjadi tanda penyakit?",
      body: [
        "Jika udang tidak mau makan lebih dari 2 hari disertai udang lemas atau kematian, curigai EMS/AHPND, berak putih, atau white spot.",
        "Bandingkan tanda yang terlihat dengan panduan [EMS/AHPND](/id/resources/shrimp-disease-alerts), [berak putih](/id/resources/white-feces-disease-shrimp), dan [white spot](/id/resources/white-spot-syndrome-virus-shrimp). Hubungi tenaga kesehatan hewan akuatik atau laboratorium untuk memastikan penyebabnya. Jika kematian naik mendadak, segera minta bantuan.",
        "Catat jumlah udang mati setiap hari per kolam bersama hasil anco dan kualitas air. Gunakan [panduan pencatatan kematian udang](/id/resources/shrimp-mortality-tracking) untuk melihat trennya.",
      ],
    },
    {
      heading: "Tabel cek cepat saat udang tidak mau makan",
      body: [
        "Gunakan angka ini sebagai acuan cek cepat untuk tambak pembesaran dan bandingkan dengan kondisi normal kolam.",
        "Untuk amonia, pastikan hasil uji menunjukkan amonia bebas (NH₃). Jika alat membaca amonia total (TAN), gunakan pH, suhu, dan salinitas untuk menafsirkan hasilnya.",
      ],
      table: {
        columns: ["Yang diperiksa", "Acuan cek cepat"],
        rows: [
          ["Oksigen terlarut (DO)", "Lebih dari 4 mg/L, idealnya 5 mg/L atau lebih"],
          ["pH", "7,5 sampai 8,5"],
          ["Suhu", "28 sampai 32°C"],
          ["Amonia bebas (NH₃)", "Kurang dari 0,05 mg/L sebagai acuan konservatif"],
          ["Sisa pakan di anco setelah 2 jam", "0 (habis)"],
        ],
      },
    },
  ],
  checklist: [
    "Catat jam pemberian pakan, jumlah yang diberikan, dan hasil cek anco per kolam.",
    "Ukur ulang kualitas air setelah melakukan perbaikan.",
    "Catat jumlah udang mati setiap hari dan bandingkan dengan hasil cek anco.",
  ],
  faqs: [
    {
      question: "Berapa lama udang vaname bisa tidak makan?",
      answer: "Udang vaname sehat pada fase pembesaran umumnya dapat bertahan tanpa pakan selama 1 sampai 2 hari. Cari penyebab segera saat nafsu makan turun, terutama jika kondisi berlanjut lebih dari 2 hari.",
    },
    {
      question: "Apakah udang moulting tidak mau makan?",
      answer: "Ya, udang makan lebih sedikit selama 3 sampai 5 hari di sekitar waktu ganti kulit (moulting), termasuk sebelum dan sesudahnya.",
    },
    {
      question: "Apakah pakan harus dihentikan total saat udang tidak mau makan?",
      answer: "Kurangi pakan 30 sampai 50 persen dulu. Hentikan pemberian pakan sementara jika semua pakan masih tersisa di anco saat dicek 2 jam setelah pemberian pakan pada 2 sesi berturut-turut. Segera periksa kondisi kolam.",
    },
  ],
  sources: [
    {
      title: "Lembar spesies Penaeus vannamei dan panduan budidaya",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Manual budidaya udang, pengelolaan pakan, dan pemeriksaan anco",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2022/12/Final-Training-Manual-shrimp-culture-and-disease-managment_c.pdf",
    },
    {
      title: "Buku catatan tambak udang dan acuan kualitas air",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2024/11/Shrimp-crop-insurance-Farm-Record-Book.pdf",
    },
    {
      title: "Panduan lapangan tanda penyakit udang dan ikan air payau",
      publisher: "ICAR-CIBA",
      url: "https://www.ciba.res.in/wp-content/uploads/2019/04/2017-Field-guide-for-diagnosis-prevention-and-control-of-diseases-of-shrimp-and-finfish-in-brackishwater-aquaculture.pdf",
    },
    {
      title: "Studi perilaku makan vaname setelah puasa singkat dan saat ganti kulit",
      publisher: "Bardera dkk., Aquaculture",
      url: "https://research-portal.uws.ac.uk/en/publications/the-effect-of-short-term-feed-deprivation-and-moult-status-on-fee/",
    },
  ],
};
