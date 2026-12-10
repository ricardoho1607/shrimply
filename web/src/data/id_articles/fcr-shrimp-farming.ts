import type { ResourceArticle } from "../resourceLibrary";
import { fcrShrimpFarmingSources } from "../fcrShrimpFarmingSources";
import { defaultResourceAuthorID, defaultNutritionReviewerID } from "./metadata";

export const article: ResourceArticle = {
  slug: "fcr-shrimp-farming",
  section: "Pakan dan Inventaris",
  label: "Pakan dan Inventaris",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  reviewer: defaultNutritionReviewerID,
  readTime: "7 menit baca",
  publishedAt: "2026-06-08",
  relatedFeature: { label: "Software Manajemen Pakan", href: "/id/features/feed-inventory" },
  title: "Cara Menghitung FCR Udang Vaname & Target Ideal per Fase",
  seoTitle: "Cara Menghitung FCR Udang Vaname & Target Ideal per Fase",
  description: "FCR = total pakan ÷ pertambahan biomassa. Target FCR udang vaname: starter 1,1-1,3, grower 1,2-1,4, finisher 1,3-1,5. FCR di atas 1,6 adalah tanda ada masalah.",
  heading: "Bagaimana cara menghitung FCR udang vaname?",
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  quickAnswerLabel: "Jawaban Singkat",
  updatedAt: "2026-12-09",
  tags: [
    "FCR",
    "meningkatkan FCR",
    "rasio konversi pakan",
    "efisiensi pakan",
    "pemborosan pakan",
    "biomassa udang",
    "panen parsial",
    "evaluasi anco",
  ],
  image: {
    src: "/resources/images/vannamei-fcr-topic-17.webp",
    alt: "Kartu cara menghitung FCR udang vaname dengan rumus dan target per fase",
    width: 1440,
    height: 810,
  },
  imageBeforeQuickAnswer: true,
  keyTakeawaysAfterContent: true,
  takeaways: ["FCR udang vaname dihitung dari total pakan dibagi pertambahan biomassa, dengan target 1,1–1,3 pada starter, 1,2–1,4 pada grower, 1,3–1,5 pada finisher, dan FCR di atas 1,6 adalah tanda ada masalah."],
  keyTakeaways: [
    "Cara menghitung FCR udang vaname adalah membagi total pakan yang diberikan dengan pertambahan biomassa pada periode yang sama.",
    "Tambahkan semua panen parsial dan kurangi biomassa awal saat menghitung pertambahan biomassa.",
    "Pakai target 1,1–1,3 untuk starter, 1,2–1,4 untuk grower, dan 1,3–1,5 untuk finisher.",
    "Kalau FCR di atas 1,6, cek sisa di anco, catatan kematian, data biomassa, dan kondisi air.",
  ],
  sections: [
    {
      heading: "Bagaimana rumus menghitung FCR udang vaname?",
      body: [
        "FCR sama dengan total pakan yang diberikan dibagi pertambahan biomassa, dan pertambahan biomassa sama dengan biomassa akhir di kolam ditambah semua panen dikurangi biomassa awal periode.",
        "FCR menunjukkan berapa kilogram pakan yang kamu berikan untuk setiap kilogram pertambahan biomassa udang. Ambil angka pakan dan biomassa dari kolam dan periode yang sama.",
        "Pertambahan biomassa = biomassa akhir di kolam + total biomassa yang dipanen − biomassa awal periode.",
        "Pada contoh hitung ini, kolam menerima 2.400 kg pakan, dengan biomassa awal 100 kg, biomassa tersisa 1.500 kg, dan panen parsial 500 kg. Pertambahan biomassa = 1.500 + 500 − 100 = 1.900 kg. FCR = 2.400 ÷ 1.900 = 1,26 setelah dibulatkan.",
        "Udang yang dipanen parsial sudah keluar dari kolam, tapi tetap hasil periode itu. Biomassa awal sudah ada sebelum periode dimulai, jadi kamu kurangi supaya yang dihitung hanya pertambahan biomassa. Hitungan ini memakai biomassa kolam dan hasil panen yang tercatat, tanpa koreksi mortalitas.",
        "Pakan bisa menyerap 50–70% biaya operasional. FCR yang lebih rendah biasanya berarti kamu memakai lebih sedikit pakan untuk menghasilkan setiap kilogram tambahan udang. Lihat juga pertumbuhan dan tingkat kelangsungan hidup supaya kamu tahu apakah kolam mu masih mengejar target panen.",
        "FAO mencatat bahwa kumpulan mikroba di sistem bioflok bisa menjadi sumber makanan tambahan. Bandingkan FCR dari sistem yang mirip karena jumlah makanan alami dan kondisi air ikut memengaruhi hasil.",
      ],
    },
    {
      heading: "Berapa FCR udang vaname yang ideal per fase?",
      body: [
        "FCR ideal adalah 1,1–1,3 pada fase starter DOC 1–30, 1,2–1,4 pada grower DOC 31–70, dan 1,3–1,5 pada finisher DOC 71 sampai panen.",
        "DOC adalah jumlah hari sejak tebar. Saat udang mu makin besar, porsi energi pakan untuk memelihara tubuh bisa makin besar dibanding porsi untuk tumbuh. Itu sebabnya kolam bisa butuh lebih banyak pakan untuk menambah satu kilogram biomassa. Pakai angka ini sebagai patokan kerja dan lihat juga tren kolam mu.",
      ],
      table: {
        caption: "Tabel target FCR udang vaname per fase",
        compact: true,
        columns: ["Fase", "DOC", "FCR ideal"],
        rows: [
          ["Starter", "1–30", "1,1–1,3"],
          ["Grower", "31–70", "1,2–1,4"],
          ["Finisher", "71–panen", "1,3–1,5"],
          ["Bermasalah", "-", "Di atas 1,6"],
        ],
      },
    },
    {
      heading: "Kenapa FCR udang bisa di atas 1,6?",
      body: [
        "FCR di atas 1,6 biasanya disebabkan pakan berlebih, kematian udang yang tidak tercatat, atau kualitas air yang buruk.",
        "Cocokkan pakan yang benar-benar masuk kolam dengan sisa pakan di anco dan catatan keluar-masuk stok gudang. Pakan berlebih menambah pembilang FCR, sementara selisih stok bisa membuat angka pakan yang tercatat meleset.",
        "Cek catatan kematian, riwayat DO menjelang subuh, amonia dan nitrit, serta bobot dari sampling terakhir. Udang yang mati diam-diam di dasar kolam mudah terlewat dan estimasi biomassa yang terlalu tinggi bisa membuat FCR terlihat lebih bagus.",
        "Cocokkan [catatan panen parsial](/id/resources/shrimp-harvest-tracking) dengan kolam dan periode yang tepat. Panen yang terlewat membuat pertambahan biomassa tercatat terlalu kecil dan FCR terlihat lebih tinggi.",
        "Baca FCR bersama bobot rata-rata (MBW), pertambahan bobot harian (ADG), tingkat kelangsungan hidup, dan kualitas air. FCR yang terlihat bagus bisa muncul saat udang makan sedikit dan tumbuh terlalu lambat untuk mencapai ukuran panen.",
      ],
    },
    {
      heading: "Bagaimana cara menurunkan FCR udang vaname?",
      body: [
        "Turunkan FCR dengan cek anco setiap pemberian pakan, mencatat kematian setiap hari, dan menjaga DO di atas 5 mg/L.",
        "Kalau udang mu makan lebih sedikit, cek air sebelum mengubah jatah pakan. [Berapa DO, pH, suhu, dan salinitas normal untuk udang vaname?](/id/resources/vannamei-water-quality-parameters)",
        "Di [catatan tambak di Shrimply](/id/shrimp-farm-management-software), kamu juga bisa mencatat kematian, sampling, dan panen per kolam. Orson membantu kamu membaca tren FCR dan memeriksa apakah kenaikannya bertepatan dengan pakan berlebih, catatan kematian yang kosong, atau DO yang turun.",
      ],
      ordered: true,
      items: [
        "Pakai [dosis pakan harian](/id/resources/vannamei-feeding-rate) sebagai titik awal dan cek anco setiap kali memberi pakan. Sesuaikan porsi berikutnya dengan sisa pakan dan nafsu makan supaya lebih sedikit pelet terbuang. Untuk waktu cek dan aturan penyesuaian, lihat [Bagaimana cara baca anco (feed tray) udang vaname?](/id/resources/feed-tray-observations)",
        "Isi [catatan kematian](/id/resources/shrimp-mortality-tracking) setiap hari. Kalau perkiraan jumlah udang hidup terlalu tinggi, dosis berdasarkan biomassa bisa melebihi yang mampu dimakan udang mu.",
        "Jaga oksigen terlarut (DO) di atas 5 mg/L sebagai target kerja, terutama menjelang subuh, dan pantau amonia. Oksigen rendah dan amonia tinggi bisa menekan nafsu makan dan pertumbuhan, sehingga lebih banyak pakan tersisa atau dibutuhkan untuk pertambahan bobot yang sama.",
        "Ambil sampel dari beberapa titik kolam untuk memperkirakan bobot rata-rata udang (MBW). Sampel yang mewakili kolam membantu kamu menetapkan dosis dan menghindari FCR yang tampak rendah karena biomassa ditaksir terlalu tinggi.",
        "Cek FCR tiap minggu dengan data pakan dan biomassa pada periode yang sama. Kalau naik, cek anco, kematian, air, dan sampling sebelum mengubah porsi. Kalau tiba-tiba turun, cek ulang bobot dan kelengkapan panen supaya kamu tahu apakah hasilnya memang membaik.",
      ],
    },
    {
      heading: "Bagaimana memilih pakan supaya FCR rendah?",
      body: [
        "Pilih pakan dengan protein dan kualitas pelet yang sesuai fase, dan nilai pakan dari FCR yang kamu capai di kolam mu, bukan dari klaim di karung.",
        "Pilih pelet yang tetap utuh cukup lama untuk dimakan. Kalau pelet cepat hancur, sebagian nutrisi larut ke air dan sisa di anco lebih sulit dibaca. Sesuaikan protein dengan kebutuhan fase dan lihat respons makan serta pertumbuhan udang mu.",
        "Kalau membandingkan dua pakan, catat pakan terpakai, biomassa awal dan akhir, dan semua panen per kolam. Bandingkan FCR pada fase, kondisi air, dan kepadatan yang mirip. Cek juga pertumbuhan dan kelangsungan hidup karena perbedaan kondisi kolam ikut memengaruhi hasil.",
      ],
    },
  ],
  checklist: [
    "Pakai jumlah pakan yang benar-benar masuk kolam dan cocokkan catatannya dengan gudang.",
    "Catat kematian harian dan timbang semua panen parsial.",
    "Baca FCR bersama bobot rata-rata, pertumbuhan harian, kelangsungan hidup, dan kondisi air.",
    "Cek ulang catatan saat FCR tiba-tiba naik atau turun.",
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat pakan, DO, dan pertumbuhan udang mu per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket" },
  },
  faqs: [
    {
      question: "Bagaimana cara menghitung FCR pada tambak udang?",
      answer: "Bagi total pakan yang diberikan dengan pertambahan biomassa pada periode yang sama. Tambahkan biomassa akhir di kolam dan semua panen, termasuk panen parsial, lalu kurangi biomassa awal periode.",
    },
    {
      question: "Mengapa nilai FCR udang saya membengkak atau meningkat?",
      answer: "FCR di atas 1,6 adalah tanda untuk cek pakan berlebih, nafsu makan, bias estimasi biomassa, kematian yang tidak tercatat, panen parsial yang terlewat, kualitas air, dan selisih stok pakan. Cek anco, DO, amonia, nitrit, sampling, dan catatan kematian sebelum mengubah dosis.",
    },
    {
      question: "Kapan FCR udang dihitung?",
      answer: "Hitung FCR final saat panen. Untuk FCR sementara, pakai pakan kumulatif dan estimasi biomassa saat sampling, dengan semua panen pada periode yang sama.",
    },
    {
      question: "Apakah FCR bisa di bawah 1?",
      answer: "Sangat jarang di tambak. Patokan kerja yang sehat adalah 1,1–1,5, tergantung fase.",
    },
    {
      question: "Apakah FCR sama di semua tambak?",
      answer: "Tidak. Kualitas benur, pakan, air, dan cara kamu mengelola anco memengaruhi FCR di tiap kolam.",
    },
    {
      question: "Berapa FCR udang vaname yang ideal per fase?",
      answer: "Targetnya 1,1–1,3 pada starter DOC 1–30, 1,2–1,4 pada grower DOC 31–70, dan 1,3–1,5 pada finisher DOC 71 sampai panen. FCR di atas 1,6 adalah tanda ada masalah.",
    },
  ],
  sources: fcrShrimpFarmingSources,
};
