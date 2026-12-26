import type { ResourceArticle } from "../resourceLibrary";
import { shrimpGradingResource } from "../shrimpGradingResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...shrimpGradingResource,
  section: "Panen dan Keuangan",
  label: "Panen dan Keuangan",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  title: "Bagaimana cara sortir dan grading udang vaname agar harga jual naik?",
  seoTitle: "Sortir Grading Udang Vaname: Standar Size & Cara Sortir",
  description: "Grading udang vaname dihitung dari ekor per kg. U30 berisi 21-30 ekor/kg (rata-rata 33 gram). Cek tabel U20-U70, langkah sortir, dan cara jaga harga jual.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: [
    "Grading udang vaname dihitung dari jumlah ekor per kilogram, U30 berarti 21-30 ekor per kilogram dengan bobot rata-rata 33 gram per ekor pada 30 ekor/kg, dan sortir yang rapi berpotensi menaikkan harga jual dengan contoh kisaran Rp5.000-Rp15.000 per kilogram tergantung pembeli dan hari.",
  ],
  readTime: "5 menit baca",
  tags: ["sortir grading udang vaname", "grading udang vaname U20 U30 U40", "size udang vaname", "ukuran udang vaname per kg"],
  image: {
    ...shrimpGradingResource.image,
    alt: "Infografis standar size sortir grading udang vaname dari U20 sampai U70+ ekor per kg beserta rumus ABW dari sampel 1 kg",
  },
  relatedFeature: { label: "Software Pelacakan Panen Udang", href: "/id/features/shrimp-harvest-tracking" },
  keyTakeaways: [
    "Sortir grading udang vaname mengelompokkan hasil panen berdasarkan jumlah ekor per kg, dengan U30 berisi 21-30 ekor/kg dan bobot rata-rata 33 gram per ekor pada 30 ekor/kg.",
    "Contoh kisaran kenaikan harga dari sortir rapi adalah Rp5.000-Rp15.000/kg, sedangkan jual campur berisiko rugi Rp15.000-Rp20.000/kg dan selisih antar size bisa Rp20.000-Rp50.000/kg, angka ini berbeda tiap pembeli dan hari.",
    "Lakukan pre-cooling di es 0-4°C selama 5-10 menit, timbang sampel 1 kg dengan timbangan digital akurasi 1 gram, lalu selesaikan sortir 15-20 menit per bak isi 50-100 kg.",
    "Jaga toleransi pembeli 2-3 ekor per kg dan lakukan sortir ulang jika campuran size berbeda lebih dari 30 persen dalam satu lot.",
  ],
  sections: [
    {
      heading: "Apa itu grading udang vaname?",
      body: [
        "Grading adalah proses sortir udang berdasarkan jumlah ekor per kilogram, sehingga makin sedikit ekor per kilogram makin besar udang mu dan makin tinggi harganya.",
        "Di pasar udang, kamu sering melihat huruf U di depan angka size, misalnya U20 atau U30. Huruf U berarti under, yaitu di bawah batas jumlah ekor tertentu. Di tambak Indonesia, hitungan yang paling umum adalah ekor per kilogram (kg) untuk udang utuh berkepala. Namun beberapa pembeli ekspor memakai satuan per pon (1 pon sekitar 0,45 kg), terutama untuk udang tanpa kepala. Karena itu, selalu pastikan basis hitungannya ke pembeli sebelum kamu menjual hasil panen dari kolam mu, apakah per kg atau per pon, utuh atau tanpa kepala.",
        "Kenapa grading menentukan pendapatan kolam mu? Pembeli membayar berdasarkan kelas ukuran, bukan rata-rata ukuran terbaik di keranjang. Kalau udang besar dan kecil tercampur dalam satu bak, pembeli biasanya menilai seluruh bak itu memakai harga ukuran yang paling kecil. Cek [grafik pertumbuhan udang vaname](/id/resources/vannamei-growth-chart) sejak sebelum panen supaya kamu sudah tahu perkiraan kelas size yang akan keluar dari kolam mu.",
      ],
    },
    {
      heading: "Berapa standar size udang vaname di pasar Indonesia?",
      body: [
        "Standar size udang vaname di pasar Indonesia umumnya dibagi dari U20 (20 ekor atau kurang per kg) sampai U70+ (lebih dari 60 ekor per kg), dengan U30 berisi 21-30 ekor per kg dan bobot rata-rata 33 gram per ekor pada 30 ekor/kg.",
        "Supaya tidak ada hasil hitung yang jatuh di celah batas, tepat 20 ekor/kg dimasukkan ke kelas U20 (20 ekor atau kurang per kg) sebelum U30 dimulai di 21-30 ekor/kg. Sebagai catatan, SNI 2728:2018 mengatur syarat mutu kesegaran, kebersihan, dan rantai dingin udang segar, bukan tabel batas size yang kaku. Beberapa pembeli juga memakai batas rentang sendiri, jadi cocokkan tabel acuan di bawah ini dengan lembar spesifikasi pembelimu.",
        "Untuk jalur pasar, eksportir umumnya menerima size 30-50 dengan fokus utama di size 30 dan 40, serta U20 untuk pasar ekspor premium. Pasar domestik seperti restoran, hotel, dan supermarket banyak menyerap size 50 dan 60. Sementara itu, size 70 dan 80 lebih banyak masuk ke pasar lokal dan industri pengolah.",
      ],
      table: {
        caption: "Standar size udang vaname per kilogram",
        columns: ["Kelas size", "Jumlah ekor per kg", "Contoh bobot rata-rata / kisaran", "Jalur pasar umum"],
        rows: [
          ["U20", "20 ekor atau kurang per kg", "50 gram atau lebih (pada 20 ekor/kg)", "Ekspor premium dan pasar khusus"],
          ["U30", "21-30 ekor per kg", "33 gram per ekor (pada 30 ekor/kg)", "Ekspor utama (termasuk kelas ekspor size 30-50)"],
          ["U40", "31-40 ekor per kg", "25 gram per ekor (pada 40 ekor/kg)", "Ekspor utama (termasuk kelas ekspor size 30-50)"],
          ["U50", "41-50 ekor per kg", "20 gram per ekor (pada 50 ekor/kg)", "Ekspor (size 30-50) dan domestik (restoran, hotel, supermarket)"],
          ["U60", "51-60 ekor per kg", "17 gram per ekor (pada 60 ekor/kg)", "Domestik (restoran, hotel, supermarket)"],
          ["U70+", "Lebih dari 60 ekor per kg", "14 gram ke bawah (pada 70+ ekor/kg)", "Pasar lokal dan pengolah (size 70 dan 80)"],
          ["Contoh kisaran kenaikan harga (bukan jaminan)", "Sortir dan grading rapi", "Rp5.000-Rp15.000 per kg", "Contoh kisaran dari referensi, berbeda tiap pembeli dan hari"],
          ["Contoh kisaran rugi campur & selisih size (bukan jaminan)", "Tanpa grading / beda kelas", "Rugi Rp15.000-Rp20.000/kg; selisih antar size Rp20.000-Rp50.000/kg", "Contoh kisaran dari referensi, berbeda tiap pembeli dan hari"],
        ],
      },
      afterTable: "Semua angka rupiah di tabel adalah contoh kisaran dari referensi pasar udang Indonesia dan berubah sesuai pembeli, daerah, serta hari panen, bukan jaminan harga.",
    },
    {
      heading: "Bagaimana cara sortir grading udang vaname langkah demi langkah?",
      body: [
        "Dinginkan udang mu dulu di air es 0-4°C selama 5-10 menit, lalu pisahkan yang mati atau cedera, sebar satu lapis di meja grading, timbang sampel 1 kg, dan selesaikan tiap bak isi 50-100 kg dalam 15-20 menit.",
        "Kecepatan dan suhu dingin sama pentingnya dengan ukuran. Kalau udang dibiarkan terlalu lama di suhu ruang, enzim pengurai bekerja lebih cepat sehingga warna cepat kusam, daging lembek, dan pembeli bisa menurunkan mutu meski ukurannya besar. Pastikan juga kamu sudah menyiapkan catatan timbang seperti di [panduan pencatatan panen udang](/id/resources/shrimp-harvest-tracking).",
      ],
      ordered: true,
      items: [
        "Lakukan pre-cooling dengan es curai atau air es bersuhu 0-4°C selama 5-10 menit. Pendinginan cepat menenangkan udang dan memperlambat enzim pemicu noda hitam serta penurunan mutu.",
        "Pisahkan udang mati dan cedera sejak awal. Cangkang pecah, kepala longgar, atau daging lembek harus keluar dulu supaya tidak menjatuhkan penilaian satu bak utuh.",
        "Sebar udang satu lapis di meja grading yang bersih dan punya drainase lancar, di tempat teduh, sambil memakai sarung tangan bersih. Satu lapis membuat beda ukuran langsung terlihat jelas tanpa menggenang di air kotor.",
        "Ambil sampel 1 kg menggunakan timbangan digital dengan akurasi 1 gram, lalu hitung jumlah ekornya satu per satu untuk memastikan kelas size sebelum memberi label.",
        "Pisahkan udang ke bak sortir berinsulasi sesuai kelas size dan kondisi fisiknya. Targetkan durasi sortir 15-20 menit per bak berkapasitas 50-100 kg agar suhu tubuh udang tetap dingin.",
        "Kemas per grade dengan lapisan es curai, tempel label berisi kelas size, bobot bersih, tanggal panen, dan nomor kolam, lalu segera simpan di rantai dingin bersuhu 0-4°C.",
      ],
      noteLabel: "Contoh hitung",
      note: "Rumus ABW (gram) = 1.000 dibagi jumlah ekor dalam 1 kg sampel. Contoh: jika 1 kg sampel berisi 30 ekor, maka ABW = 1.000 / 30 = 33 gram per ekor (dibulatkan), masuk kelas U30 (21-30 ekor/kg). Jika berisi 40 ekor, maka 1.000 / 40 = 25 gram per ekor, masuk U40 (31-40 ekor/kg). Jika berisi 50 ekor, maka 1.000 / 50 = 20 gram per ekor, masuk U50 (41-50 ekor/kg). Pakai hitungan sampel 1 kg ini dulu sebelum melabeli satu bak penuh 50-100 kg supaya hitungan pembeli tetap masuk toleransi 2-3 ekor per kg.",
    },
    {
      heading: "Berapa kerugian jika udang vaname dijual tanpa grading?",
      body: [
        "Menjual udang campur tanpa grading berisiko menimbulkan contoh kisaran kerugian Rp15.000-Rp20.000 per kg, sementara contoh kisaran selisih harga antar size bisa mencapai Rp20.000-Rp50.000 per kg tergantung pembeli dan hari.",
        "Kenapa kerugiannya sebesar itu? Karena pembeli dan pabrik pengolah harus menanggung biaya sortir ulang dan risiko potongan fillet tidak seragam. Akibatnya, saat menemukan bak yang tercampur, pembeli langsung melindungi diri dengan memakai harga size terkecil di bak tersebut. Angka rupiah di atas adalah contoh kisaran dari referensi industri dan selalu berubah mengikuti pembeli, kualitas fisik, serta hari transaksi, bukan jaminan harga.",
        "Perhatikan dua aturan praktis saat berhadapan dengan pembeli. Pertama, toleransi umum pembeli adalah 2-3 ekor per kg dari label grade, jadi cek sampel 1 kg sebelum bak ditutup. Kedua, jika hasil panen dalam satu lot mengandung campuran size berbeda lebih dari 30 persen, lakukan sortir ulang sebelum dijual agar udang besar dari kolam mu tetap mendapat harga kelasnya. Untuk mengurangi ukuran yang terlalu belang sejak di kolam, kamu juga bisa mempelajari [panen parsial udang vaname](/id/resources/panen-parsial-udang-vaname).",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat jumlah ekor sampel per kg, kelas size panen, bobot bersih, grade fisik, dan harga pembeli per kolam di Shrimply. Minta Orson membaca tren ukuran dan harga antar siklus supaya kamu tahu kapan panen dan sortir paling menguntungkan. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Size 30 artinya berapa ekor per kg?",
      answer: "Size 30 atau U30 berarti 21-30 ekor per kg, dengan bobot rata-rata 33 gram per ekor pada hitungan 30 ekor/kg.",
    },
    {
      question: "Size berapa yang diterima eksportir?",
      answer: "Eksportir umumnya menerima size 30-50 dengan fokus utama di size 30 dan 40, sementara U20 (20 ekor atau kurang per kg) masuk pasar ekspor premium sesuai spesifikasi pembeli.",
    },
    {
      question: "Berapa toleransi pembeli untuk label size udang?",
      answer: "Toleransi umum pembeli adalah 2-3 ekor per kg dari label size. Jika campuran size berbeda lebih dari 30 persen dalam satu lot, lakukan sortir ulang sebelum dijual.",
    },
    {
      question: "Berapa lama waktu sortir ideal per bak?",
      answer: "Targetkan 15-20 menit per bak untuk kapasitas 50-100 kg setelah pre-cooling 0-4°C selama 5-10 menit, lalu segera simpan kembali di suhu dingin 0-4°C.",
    },
  ],
};
