import type { ResourceArticle } from "../resourceLibrary";
import { vannameiCycleBudget, vannameiCycleBudgetImage } from "../vannameiCycleBudget";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...vannameiCycleBudget,
  section: "Persiapan, Panen dan Modal",
  label: "Modal Budidaya",
  title: "Berapa modal budidaya udang vaname dan keuntungannya?",
  seoTitle: "Modal Budidaya Udang Vaname dan Keuntungan Siklus",
  description: "Modal budidaya udang vaname: pakan adalah 55-60% dari total biaya. Contoh hitungan tambak 500 m2 dengan padat tebar 14/m2, SR 75%, FCR 1,4, plus rumus BEP.",
  quickAnswer: "Pakan adalah 55-60% dari total biaya budidaya udang vaname, jadi modal dan keuntungan per siklus paling ditentukan oleh FCR.",
  intro: "Dari hitungan contoh kolam 500 m2 di halaman ini, kamu bisa memperkirakan panen 84-105 kg dengan pakan 117,6-147 kg.",
  readTime: "4 menit baca",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  tags: ["harga pakan udang vaname", "modal budidaya udang vaname", "keuntungan tambak udang"],
  image: { ...vannameiCycleBudgetImage, alt: "Ilustrasi udang vaname, pelet pakan, buku catatan, dan kalkulator biaya budidaya" },
  relatedFeature: { label: "Catat biaya per siklus", href: "/id/features/shrimp-farm-finance" },
  sections: [
    {
      heading: "Berapa persen biaya pakan dari total modal budidaya?",
      body: [
        "Biaya pakan adalah 55-60% dari total biaya produksi udang vaname dalam contoh ini.",
        "FCR, atau rasio konversi pakan, menunjukkan berapa kg pakan yang dipakai untuk menghasilkan 1 kg pertambahan bobot udang. Kalau FCR naik, kamu keluar biaya pakan lebih banyak untuk hasil yang sama. Pakai [panduan porsi pakan vaname](/id/resources/vannamei-feeding-rate) untuk menyesuaikan jatah dengan bobot dan respons makan udang mu.",
        "Selain pakan, hitung biaya benur, listrik untuk aerasi, kapur dan probiotik yang dipakai, upah tenaga kerja, serta biaya panen. Kalau kamu baru mulai, catat juga biaya awal seperti bangun kolam dan beli alat. Untuk rincian biaya per siklus, lihat [panduan HPP tambak udang](/id/resources/shrimp-farm-cogs).",
      ],
    },
    {
      heading: "Bagaimana contoh hitungan modal tambak 500 m2?",
      body: [
        "Contoh hitungan memakai tambak 500 m2, padat tebar 14 ekor/m2, SR (survival rate) 75%, dan FCR 1,4. Semua asumsi ada di tabel.",
        "SR adalah persentase benur yang bertahan sampai panen. Cek [panduan padat tebar](/id/resources/vannamei-stocking-density) sebelum pakai angka tebar ini untuk kolam mu. Contoh ini memakai asumsi bobot 16-20 g per ekor dari [panduan waktu panen](/id/resources/kapan-panen-udang-vaname).",
      ],
      table: {
        compact: true,
        caption: "Tabel asumsi contoh hitungan tambak 500 m2",
        columns: ["Asumsi", "Nilai"],
        rows: [
          ["Luas tambak", "500 m2"],
          ["Padat tebar", "14 ekor/m2"],
          ["SR (survival rate)", "75%"],
          ["FCR", "1,4"],
          ["Bobot saat panen", "16-20 g per ekor"],
          ["Porsi biaya pakan", "55-60% dari total biaya"],
          ["BEP harga", "Total biaya dibagi kg panen"],
        ],
      },
      afterTable: "Jumlah tebar = 500 m2 × 14 ekor/m2 = 7.000 benur. Jumlah panen = 7.000 × 75% = 5.250 ekor. Biomassa panen = 5.250 × 16-20 g = 84-105 kg. Perkiraan pakan = 84-105 kg × 1,4 = 117,6-147 kg.",
    },
    {
      heading: "Bagaimana rumus BEP budidaya udang vaname?",
      body: [
        "BEP (break-even point) tercapai saat total pendapatan panen sama dengan total biaya. BEP harga = total biaya ÷ kg udang yang dipanen.",
        "Cek harga pakan per sak dan harga jual per kg di daerah mu karena keduanya bisa berubah tiap hari. Harga pakan per kg = harga per sak ÷ berat sak dalam kg. Kalikan harga per kg dengan perkiraan kebutuhan pakan di atas, lalu jumlahkan dengan biaya lain untuk mendapat total biaya siklus.",
        "Kalau panen 84 kg, BEP harga = total biaya contoh ÷ 84 kg. Kalau panen 105 kg, bagi total biaya untuk skenario itu dengan 105 kg. Ganti biaya dan bobot dengan angka kolam mu. Pendapatan = kg yang terjual × harga jual per kg. Keuntungan siklus = total pendapatan panen dikurangi total biaya siklus.",
        "Masukkan semua hasil panen parsial dan panen akhir supaya hitungannya lengkap. Pakai [panduan pencatatan panen](/id/resources/shrimp-harvest-tracking) untuk mencatat berat dan pendapatan tiap panen.",
      ],
    },
    {
      heading: "Apa yang membuat budidaya udang vaname rugi?",
      body: [
        "FCR di atas target, SR rendah karena penyakit, dan harga panen yang jatuh bisa membuat siklus rugi.",
        "FCR tinggi menaikkan biaya pakan per kg udang. Kalau banyak udang mati, misalnya saat terjadi [EMS/AHPND](/id/resources/ems-ahpnd-vibrio-udang-vaname), hasil panen turun sementara biaya benur dan pakan yang sudah keluar tetap harus ditutup. Kalau harga jual turun di bawah BEP, pendapatan panen tidak menutup biaya.",
        "Catat pakan, biaya, dan hasil panen per kolam dan per siklus. Pakai [panduan FCR udang](/id/resources/fcr-shrimp-farming) untuk mengecek pemakaian pakan dan [panduan arus kas tambak](/id/resources/shrimp-farm-cash-flow) untuk menghitung kapan kamu perlu uang untuk bayar biaya sebelum panen.",
      ],
    },
  ],
  keyTakeaways: [
    "Untuk modal budidaya udang vaname, contoh ini memakai porsi biaya pakan 55-60%.",
    "Dari kolam 500 m2 dengan SR 75%, contoh ini menghasilkan 84-105 kg panen.",
    "Dengan FCR 1,4, contoh ini butuh 117,6-147 kg pakan.",
    "Bagi total biaya dengan kg panen untuk tahu harga jual impas.",
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat pakan, DO, dan pertumbuhan udang mu per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "FCR berapa agar budidaya udang untung?",
      answer: "FCR 1,4 adalah patokan hitungan yang sehat. FCR di atas 1,6 bisa menghapus margin yang tipis karena biaya pakan naik. Di contoh ini, pakan menyerap 55-60% dari total biaya.",
    },
    {
      question: "Apakah SR 75% realistis untuk tambak tradisional?",
      answer: "SR 75% adalah asumsi tengah untuk tambak tradisional sampai semi intensif yang dikelola dengan baik. Pakai catatan kolam mu kalau sudah ada.",
    },
    {
      question: "Berapa modal budidaya vaname per siklus?",
      answer: "Modal tergantung luas, sistem, dan harga pakan setempat. Pakai tabel ini dengan harga pakan di daerah mu pada hari kamu menghitung.",
    },
  ],
};
