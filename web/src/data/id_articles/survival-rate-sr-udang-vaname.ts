import type { ResourceArticle } from "../resourceLibrary";
import { shrimpSurvivalResource } from "../shrimpSurvivalResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...shrimpSurvivalResource,
  section: "Pertumbuhan dan Sampling",
  label: "Pertumbuhan & Sampling",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorHref: "/id/about",
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  title: "Bagaimana cara menghitung survival rate (SR) udang vaname?",
  seoTitle: "Survival Rate (SR) Udang Vaname: Rumus dan Target per Fase",
  description: "Hitung SR udang vaname dengan membagi jumlah udang panen dengan jumlah benur tebar lalu kalikan 100%. Patokan SR panen intensif 70-85%. Cek contoh hitungnya.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Di tambak intensif, SR akhir 70-85% masih tergolong berhasil sebagai patokan lapangan, dengan rumus jumlah udang yang dipanen ÷ jumlah benur yang ditebar × 100%."],
  readTime: "4 menit baca",
  tags: ["survival rate", "SR", "ABW", "Apa itu survival rate (SR) udang vaname"],
  image: { ...shrimpSurvivalResource.image, alt: "Survival rate (SR) udang vaname, dari 20.000 benur ke 16.500 ekor saat panen, SR akhir 82,5%." },
  relatedFeature: { label: "Software Sampling Pertumbuhan Udang", href: "/id/features/growth-sampling" },
  keyTakeaways: [
    "Survival rate (SR) udang vaname dihitung dari jumlah hidup ÷ tebar awal × 100%.",
    "Dari 20.000 benur, panen 16.500 ekor berarti SR 82,5%.",
    "Pakai 70-85% sebagai patokan lapangan saat panen intensif.",
    "Tiap minggu, cocokkan kematian, anco dan ABW sebelum mengubah pakan.",
  ],
  sections: [
    {
      heading: "Apa itu survival rate (SR) udang vaname?",
      body: [
        "SR adalah persentase benur yang masih hidup sejak tebar sampai kamu menghitungnya.",
        "Untuk memperkirakan tonase panen, kalikan jumlah udang yang masih hidup dengan [bobot rata-rata per ekor (ABW)](/id/resources/vannamei-growth-chart). Hasilnya adalah biomassa. Kalau kamu menaksir SR terlalu tinggi, [jatah pakan harian](/id/resources/vannamei-feeding-rate) ikut kebesaran. Bakteri memakai oksigen saat mengurai sisa pakan, jadi oksigen terlarut (DO) bisa turun dan amonia bisa naik.",
      ],
    },
    {
      heading: "Bagaimana cara menghitung SR udang vaname?",
      body: [
        "Bagi jumlah udang hidup dengan jumlah benur yang kamu tebar, lalu kalikan 100%.",
        "Mulai dari [padat tebar](/id/resources/vannamei-stocking-density) × luas kolam. Dalam contoh JALA, 100 benur/m² × (2 × 100 m²) = 20.000 benur. Dari kedua kolam itu, 16.500 ekor dipanen. Jadi SR = 16.500 ÷ 20.000 × 100% = 82,5%.",
        "Untuk contoh biomassa, pakai ABW 10 g dari contoh sampling. Kalau 16.500 ekor masing-masing berbobot rata-rata 10 g, biomassanya 16.500 × 10 g = 165 kg. Saat mengatur pakan, pakai jumlah yang masih ada di kolam mu setelah panen parsial.",
      ],
    },
    {
      heading: "Berapa target SR udang vaname per fase?",
      body: [
        "Untuk tambak intensif, pakai 70-85% saat panen sebagai patokan lapangan dan cek perkiraan SR sejak minggu pertama.",
        "DOC artinya hari sejak tebar. Semua persentase tetap dihitung dari tebar awal. Patokan PakanPabrik untuk DOC 30 berlaku pada 100-150 benur/m². Bandingkan dengan siklus kolam mu pada kepadatan serupa.",
      ],
      table: {
        compact: true,
        caption: "Patokan lapangan SR kumulatif untuk tambak intensif",
        columns: ["Fase atau hitungan", "SR"],
        rows: [
          ["7 hari pertama", "85-95%"],
          ["DOC 30", "80-90%"],
          ["DOC 31-60", "75-85%"],
          ["DOC 61 → panen (DOC 90-110)", "70-85%"],
          ["Rumus", "Jumlah hidup ÷ tebar awal × 100%"],
          ["Contoh", "16.500 ÷ 20.000 × 100% = 82,5%"],
          ["Kelas SR menurut Jurnal TILAPIA", "Baik >70%, sedang 50-60%, rendah <50%"],
        ],
      },
      afterTable: "Klasifikasi ini tidak memberi kelas untuk SR di atas 60% sampai dengan 70%. Pakai angka aslinya saat membandingkan kolam.",
    },
    {
      heading: "Bagaimana cara memantau SR tanpa mengeringkan tambak?",
      body: [
        "Tiap minggu, cocokkan [catatan kematian](/id/resources/shrimp-mortality-tracking) dengan sisa pakan di anco dan hasil [sampling udang](/id/resources/cara-sampling-udang-vaname).",
        "Kurangi tebar awal dengan perkiraan kematian kumulatif untuk menaksir jumlah yang bertahan. Catat kematian yang terlihat terpisah karena sebagian bangkai bisa luput. Ambil total 100-200 ekor dengan jala di 3-4 titik yang sama tiap 7-10 hari untuk mengecek ABW. Udang berkumpul di sekitar pakan, jadi isi anco atau satu jala tidak mewakili seluruh kolam mu.",
        "SR akhir baru tepat kalau tebar awal dan semua hasil panen dihitung per ekor. Jumlahkan panen parsial dan panen terakhir. Kalau kamu menaksir jumlah dari bobot, SR masih perkiraan.",
      ],
    },
    {
      heading: "Kenapa SR udang vaname turun dan bagaimana cara menjaganya?",
      body: [
        "SR bisa turun karena benur lemah, perubahan suhu atau salinitas yang mendadak, penyakit, kualitas air buruk atau pakan berlebih.",
        "PL8 biasa dipakai di Indonesia. Saat [memilih benur](/id/resources/cara-memilih-benur-vaname), cek dokumen bebas patogen tertentu (SPF), hasil PCR untuk lot itu, keseragaman ukuran dan hasil uji stres. Sebelum tebar, samakan suhu dan salinitas bertahap selama 2-3 jam supaya udang mu tidak kaget.",
        "Kalau kematian naik, segera cek DO, amonia dan sisa pakan. Sesuaikan pakan dengan biomassa dan respons anco. Kalau kematian berlanjut, hubungi teknisi atau lab untuk mencari penyebabnya.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat tebar awal per kolam di Shrimply untuk memantau perkiraan SR udang mu. Masukkan kematian dan pakan harian, ABW tiap sampling serta jumlah tiap panen. Tiap minggu, minta Orson membantu kamu membaca tren SR dan membandingkannya dengan sisa pakan. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Apakah SR hanya bisa dihitung saat panen?", answer: "Tidak. Kamu bisa menaksir SR tiap minggu dari catatan kematian, anco dan sampling jala. SR akhir tepat jika tebar dan semua panen dihitung per ekor." },
    { question: "Apakah SR di bawah 50% berarti gagal?", answer: "Belum tentu. Di bawah 50% termasuk rendah. Periksa kualitas benur, penyakit dan kondisi air sebelum menyimpulkan penyebabnya." },
    { question: "Apakah SR memengaruhi dosis pakan?", answer: "Ya, secara tidak langsung. SR membantu kamu menaksir populasi. Populasi dikali ABW memberi biomassa untuk menentukan pakan harian." },
    { question: "Apa yang paling membantu menjaga SR tetap tinggi?", answer: "Pilih benur SPF, lakukan aklimatisasi bertahap, jaga air tetap stabil dan sesuaikan pakan dengan biomassa serta anco." },
    { question: "Berapa SR panen yang tergolong berhasil di tambak intensif?", answer: "Patokan lapangannya 70-85%. Dalam contoh, 16.500 ÷ 20.000 × 100% = 82,5%." },
  ],
};
