import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID, defaultOperationsReviewerID } from "./metadata";

export const article: ResourceArticle = {
  slug: "shrimp-harvest-tracking",
  section: "Panen dan Keuangan",
  label: "Panen dan Keuangan",
  author: defaultResourceAuthorID,
  reviewer: defaultOperationsReviewerID,
  title: "Pelacakan Panen Udang: Panduan Pencatatan Sebelum, Selama, dan Setelah Panen",
  description: "Cek kapan panen parsial atau panen total, apa yang perlu kamu catat saat menimbang, dan cara mencocokkan hasil panen dengan catatan kolam mu.",
  readTime: "7 menit baca",
  tags: [
    "pelacakan panen udang",
    "kapan panen udang",
    "panen udang vaname",
    "panen parsial",
    "panen total",
    "size udang",
    "susut timbang",
    "harga udang",
    "rekonsiliasi siklus",
  ],
  publishedAt: "2026-06-08",
  updatedAt: "2026-12-10",
  image: {
    src: "/resources/images/shrimp-harvest-tracking-partial-final-harvest.jpg",
    alt: "Infografis pelacakan panen udang yang menampilkan alur panen parsial, panen total, pencatatan pembeli, bobot timbang riil, harga jual, pendapatan, dan rekonsiliasi performa siklus budidaya",
    width: 1672,
    height: 941,
  },
  relatedFeature: { label: "Software Pelacakan Panen Udang", href: "/id/features/shrimp-harvest-tracking" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  quickAnswerLabel: "Jawaban Cepat",
  takeaways: [
    "Patokan panen parsial adalah DOC 60–80, size 100–80. Patokan panen total adalah DOC 90–100, size 50–40. Kalau kamu mengejar size 30, patokannya DOC 100–120. DOC itu jumlah hari sejak tebar, dan size itu jumlah ekor per kg. Makin besar udang mu, makin sedikit ekor yang masuk dalam satu kg. Cek size dari sampling, kondisi kolam mu, dan jadwal pembeli sebelum menentukan hari panen.",
  ],
  keyTakeaways: [
    "Pisahkan catatan panen parsial dan panen total supaya kamu bisa melacak hasil tiap panen.",
    "Catat bobot timbang, size, pembeli, harga, dan udang yang ditolak.",
    "Setelah panen parsial, hitung ulang jumlah dan total bobot udang yang tersisa, lalu kurangi pakan harian 20–35%.",
    "Cocokkan semua hasil panen dengan catatan pakan, sampling, dan kematian untuk menghitung FCR dan SR akhir.",
  ],
  faqs: [
    {
      question: "Kapan kamu bisa panen parsial atau panen total?",
      answer: "Patokan panen parsial adalah DOC 60–80, size 100–80. Patokan panen total adalah DOC 90–100, size 50–40. Kalau kamu mengejar size 30, patokannya DOC 100–120. Cocokkan patokan ini dengan size dari sampling, oksigen di kolam mu, dan kesiapan pembeli. Kalau oksigen mulai sulit dijaga, jangan menunggu size lebih besar hanya karena patokan DOC belum tercapai.",
    },
    {
      question: "Apa yang perlu kamu catat saat panen parsial?",
      answer: "Catat nomor kolam, tanggal dan jam, jenis panen, bobot kotor, tara, bobot bersih, size, pembeli, harga, dan udang yang ditolak. Setelah itu perbarui sisa populasi dan biomassa, lalu kurangi pakan harian 20–35%.",
    },
    {
      question: "Bagaimana cara mengecek susut timbang?",
      answer: "Tiriskan tiap keranjang selama 30–60 detik dengan cara yang sama supaya air yang masih menempel tidak ikut tertimbang. Pakai anak timbangan standar untuk cek timbangan yang sudah dikalibrasi bersama pembeli. Susut normal dari timbangan tambak ke timbangan penerimaan adalah 1–2%. Kalau susut lebih dari 3%, cek berapa lama perjalanan dari tambak ke tempat penerimaan.",
    },
    {
      question: "Kenapa udang perlu dipuasakan sebelum panen?",
      answer: "Puasakan udang mu setidaknya 4–8 jam sebelum panen. Kalau ususnya lebih kosong, isinya lebih kecil kemungkinan bocor saat udang ditangani. Kebocoran bisa bikin udang lebih cepat rusak.",
    },
    {
      question: "Apa yang perlu kamu lakukan kalau banyak udang sedang ganti kulit?",
      answer: "Jangan panen saat ganti kulit massal. Cek kondisi kulit udang lewat sampling. Udang yang baru ganti kulit masih lunak dan gampang rusak saat ditangkap atau ditimbang.",
    },
    {
      question: "Bagaimana cara menghitung FCR dan SR di akhir siklus?",
      answer: "Gabungkan catatan semua panen parsial dan panen total. Untuk FCR, cocokkan pakan yang dipakai dengan kenaikan biomassa. Untuk SR, bandingkan perkiraan jumlah ekor yang dipanen dengan jumlah benur yang ditebar.",
    },
  ],
  sections: [
    {
      heading: "Apa saja yang perlu kamu catat?",
      body: [
        "Mulai dari catatan kolam mu. Tulis nomor petak, tanggal dan jam, DOC, jenis panen, cara tangkap, dan nomor tarikan jaring atau keranjang.",
        "Catat bobot kotor, tara atau bobot keranjang kosong, bobot bersih yang terjual, size, dan rata-rata bobot dari sampling (MBW). Catat nama pembeli, harga per kg untuk tiap size, bobot dan persentase udang yang ditolak (reject atau BS), serta pembayaran yang kamu terima.",
        "Kalau catatan timbang dan nota pembeli lengkap, kamu bisa cek hasil tiap panen dan tahu dari mana angka penjualan per kolam berasal. Kamu bisa menyatukan catatan itu di [Pelacakan Panen Udang](/id/features/shrimp-harvest-tracking).",
      ],
    },
    {
      heading: "Panen parsial atau panen total?",
      body: [
        "Panen parsial (penjarangan) mengurangi jumlah udang di kolam mu. Udang yang tersisa berebut lebih sedikit oksigen dan ruang. Panen total mengakhiri siklus supaya kamu bisa menyiapkan kolam untuk tebar berikutnya.",
        "[Kapan panen parsial udang vaname dilakukan dan berapa banyak yang dipanen?](/id/resources/panen-parsial-udang-vaname)",
      ],
      table: {
        columns: ["Yang dibandingkan", "Panen parsial", "Panen total"],
        rows: [
          [
            "Tujuan",
            "Kurangi kepadatan dan dapatkan pemasukan lebih awal.",
            "Jual sisa udang dan akhiri siklus.",
          ],
          [
            "Jendela waktu (DOC)",
            "Patokan panen parsial adalah DOC 60–80, size 100–80.",
            "Patokan panen total adalah DOC 90–100, size 50–40. Kalau kamu mengejar size 30, patokannya DOC 100–120.",
          ],
          [
            "Cara tangkap",
            "Pakai jala atau jaring dan sisakan air untuk udang yang masih di kolam.",
            "Turunkan air bertahap dan angkat sisa udang dengan jaring atau pompa panen.",
          ],
          [
            "Dampak pada kolam",
            "Jaring bisa mengaduk lumpur dan bikin udang yang tersisa stres. Cek air dan aerasi.",
            "Begitu kolam kosong, kamu bisa bersihkan dasar dan siapkan kolam untuk siklus berikutnya.",
          ],
          [
            "Setelah panen",
            "Perbarui sisa populasi dan biomassa. Kurangi pakan harian 20–35% mulai jadwal berikutnya.",
            "Gabungkan catatan semua panen untuk menghitung FCR, SR, dan laba bersih.",
          ],
          [
            "Catatan tambahan",
            "Catat bobot dan size yang terangkat, sisa populasi dan biomassa, serta jatah pakan baru.",
            "Catat bobot dan size panen akhir, total bobot semua panen, total reject, dan pemakaian pakan.",
          ],
        ],
      },
    },
    {
      heading: "Dua langkah untuk menyiapkan udang dan menimbangnya",
      body: [],
      items: [
        "Puasakan udang mu setidaknya 4–8 jam sebelum panen. Usus yang lebih kosong mengurangi risiko isinya bocor saat udang ditangani. Isi usus yang bocor bisa bikin udang lebih cepat rusak. Jangan panen saat udang ganti kulit massal karena kulit yang masih lunak gampang rusak saat ditangani.",
        "Tiriskan tiap keranjang selama 30–60 detik dengan cara yang sama supaya air yang masih menempel tidak ikut tertimbang. Pakai anak timbangan standar untuk cek timbangan yang sudah dikalibrasi bersama pembeli. Susut normal dari timbangan tambak ke timbangan penerimaan adalah 1–2%. Kalau susut lebih dari 3%, cek berapa lama perjalanan dari tambak ke tempat penerimaan.",
      ],
    },
    {
      heading: "Catatan sebelum, saat, dan setelah panen",
      body: [],
      items: [
        "Sebelum panen, ambil sampel untuk cek size, keseragaman, dan kondisi kulit udang mu. Sepakati harga per size, tara, dan jadwal angkut dengan pembeli. Hentikan pakan setidaknya 4–8 jam sebelum panen.",
        "Saat panen, catat bobot kotor, tara, dan bobot bersih tiap keranjang. Cek size dari sampel bersama pembeli. Pisahkan dan timbang udang yang ditolak, lalu cocokkan serta tanda tangani catatan timbang bersama pembeli.",
        "Setelah panen parsial, perkirakan jumlah yang terangkat dengan mengalikan bobot panen dalam kg dengan size. Kurangi jumlah itu dari perkiraan populasi sebelumnya. Hitung ulang biomassa, yaitu total bobot udang yang tersisa, dan kurangi pakan harian 20–35%. Jumlah udang yang makan sudah berkurang, jadi jatah lama bisa tersisa di dasar dan membebani kualitas air. Setelah panen total, kumpulkan semua nota timbang dan bukti pembayaran.",
      ],
    },
    {
      heading: "Cocokkan hasil panen dengan catatan satu siklus",
      body: [
        "Untuk menghitung tingkat kelangsungan hidup (SR), jumlahkan perkiraan ekor dari setiap panen parsial dan panen total. Bagi dengan jumlah benur yang kamu tebar, lalu kalikan 100.",
        "Cocokkan total pakan yang dipakai dengan kenaikan biomassa sepanjang siklus. Masukkan semua panen parsial dan panen total supaya hasilnya lengkap. Lihat [cara menghitung FCR udang vaname](/id/resources/fcr-shrimp-farming) untuk menghitung rasio konversi pakan.",
        "Kurangi seluruh biaya satu siklus dari total pendapatan untuk menghitung laba. Bagi total biaya dengan kg udang yang terjual untuk menghitung harga pokok produksi (HPP) per kg. Bandingkan size dari sampel terakhir dengan size hasil timbang untuk cek seberapa akurat sampling mu.",
      ],
    },
  ],
  checklist: [
    "Pisahkan catatan panen parsial dan panen total.",
    "Catat kolam, tanggal, jenis panen, bobot, size, pembeli, harga, dan udang yang ditolak.",
    "Puasakan udang setidaknya 4–8 jam sebelum panen. Jangan panen saat ganti kulit massal.",
    "Tiriskan tiap keranjang selama 30–60 detik dan cek kalibrasi timbangan sebelum mulai.",
    "Setelah panen parsial, perbarui sisa populasi dan biomassa, lalu kurangi pakan harian 20–35%.",
    "Cocokkan semua panen dengan catatan pakan, sampling, dan kematian untuk menghitung FCR dan SR akhir.",
  ],
  sources: [
    {
      title: "Partial Harvesting: A Smart Strategy for Shrimp Farmers",
      publisher: "Responsible Seafood Advocate",
      url: "https://www.globalseafood.org/advocate/partial-harvesting-a-smart-strategy-for-shrimp-farmers/",
    },
    {
      title: "Cultured Aquatic Species Information Programme: Penaeus vannamei",
      publisher: "Food and Agriculture Organization of the United Nations (FAO)",
      url: "https://www.fao.org/fishery/docs/DOCUMENT/aquaculture/CulturedSpecies/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Comparative Analysis of Profitability and Resource Use Efficiency Between Penaeus monodon and Litopenaeus vannamei in India",
      publisher: "Aquaculture Reports",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8096089/",
    },
  ],
};
