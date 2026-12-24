import type { ResourceArticle } from "../resourceLibrary";
import { ammoniaResourceBase } from "../shrimpPondAmmonia";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...ammoniaResourceBase("/id", "Ilustrasi pengambilan sampel air dan aerasi untuk panduan cara menurunkan amonia tambak udang"),
  title: "Bagaimana cara menurunkan amonia di tambak udang?",
  seoTitle: "Cara Menurunkan Amonia Tambak Udang Vaname dengan Cepat",
  description: "Cara menurunkan amonia tambak udang: jaga NH3 di bawah 0,05 mg/L dan nitrit di bawah 1 mg/L, kurangi pakan, aerasi penuh, sipon, dan ganti air 10–20% bertahap.",
  quickAnswer: "Amonia (NH3) di tambak udang harus di bawah 0,05 mg/L dan nitrit di bawah 1 mg/L, di atas itu, kurangi pakan dan maksimalkan aerasi hari ini juga.",
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  readTime: "4 menit baca",
  author: defaultResourceAuthorID,
  relatedFeature: { label: "Monitoring kualitas air", href: "/id/features/water-quality-monitoring" },
  tags: ["cara menurunkan amonia tambak udang", "amonia tinggi", "nitrit tinggi"],
  takeaways: [
    "Bandingkan hasil tes dengan acuan untuk bentuk senyawa yang sama.",
    "Kurangi pakan dan maksimalkan aerasi segera saat salah satu angka mencapai batas.",
    "Ukur amonia, pH, dan suhu bersamaan agar perubahan dari hari ke hari bisa dibandingkan.",
  ],
  keyTakeaways: [
    "Cara menurunkan amonia di tambak udang dimulai dengan mengurangi atau menghentikan pakan sementara supaya bahan organik yang masuk ke kolam mu berkurang.",
    "Pakai kadar amonia bebas (NH₃) di bawah 0,05 mg/L sebagai acuan untuk kolam mu.",
    "Pakai kadar nitrit di bawah 1 mg/L sebagai acuan untuk kolam mu.",
    "Saat amonia tinggi, tambah aerasi sampai batas aman supaya udang mu dapat oksigen dan bakteri bisa mengurai limbah.",
    "Ganti air 10–20% secara bertahap kalau air pengganti layak, supaya amonia encer tanpa perubahan kondisi air yang mendadak.",
  ],
  sections: [
    {
      heading: "Berapa batas aman amonia dan nitrit di tambak udang?",
      body: [
        "Amonia (NH3) aman di bawah 0,05 mg/L dan nitrit aman di bawah 1 mg/L.",
        "Kadar tinggi bisa bikin udang mu stres, berhenti makan, atau mati mendadak.",
      ],
      table: {
        compact: true,
        caption: "Tabel batas aman & tindakan amonia",
        columns: ["Parameter / tindakan", "Nilai"],
        rows: [
          ["Target amonia bebas (NH₃)", "<0,05 mg/L"],
          ["Target nitrit (NO₂)", "<1 mg/L"],
          ["Ganti air saat amonia tinggi", "10–20% bertahap jika air pengganti layak"],
          ["Tindakan pertama", "Kurangi atau hentikan pakan sementara dan maksimalkan aerasi"],
          ["Pendukung", "Sipon lumpur, probiotik, molase (C:N)"],
        ],
      },
    },
    {
      heading: "Kenapa amonia tambak udang bisa tinggi?",
      body: [
        "Amonia naik karena sisa pakan, kotoran udang, dan dasar tambak yang kotor menumpuk lebih cepat daripada bakteri pengurai bekerja.",
      ],
      ordered: true,
      items: [
        "Pakan berlebih. Pakan yang tersisa membusuk dan melepaskan amonia. Cek beberapa anco (feeding tray) dan pakai [panduan pakan vaname](/id/resources/vannamei-feeding-rate) untuk menyesuaikan jatah.",
        "Lumpur dasar tebal. Kotoran dan sisa pakan mengendap, lalu terus melepas amonia saat terurai.",
        "Plankton mati massal. Kalau warna air mendadak berubah, cek amonia dan oksigen karena penguraian plankton menambah beban organik dan memakai oksigen.",
        "Aerasi kurang. Saat oksigen rendah, udang lebih mudah stres dan bakteri yang mengubah amonia dan nitrit bekerja lebih lambat.",
      ],
    },
    {
      heading: "Bagaimana cara menurunkan amonia tambak dengan cepat?",
      body: [
        "Kurangi atau hentikan pakan sementara, maksimalkan aerasi, sipon lumpur dasar, dan ganti air 10–20%.",
        "Cek ulang amonia dan nitrit setelah tindakan.",
        "Kalau insang udang mu juga terlihat gelap, cek penyebabnya. [Bagaimana cara mengatasi penyakit insang hitam pada udang vaname?](/id/resources/penyakit-insang-hitam-udang-vaname)",
      ],
      ordered: true,
      items: [
        "Kurangi atau hentikan pakan sementara. Ini mengurangi bahan organik baru yang masuk. Naikkan lagi bertahap setelah air stabil dan respons anco pulih.",
        "Maksimalkan aerasi yang aman. Jalankan kincir yang siap dipakai dan cek oksigen terlarut (DO). Oksigen membantu udang bernapas dan mendukung bakteri pengurai.",
        "Sipon lumpur dasar. Angkat sisa pakan dan kotoran dari titik kumpul tanpa mengaduk endapan ke seluruh kolam.",
        "Ganti air 10–20% bertahap sesuai prosedur tambak. Uji air pengganti dan pastikan amonia serta nitritnya lebih rendah, dengan pH, suhu, dan salinitas yang mendekati air kolam. Air ini membantu mengencerkan amonia.",
        "Pertimbangkan probiotik yang sesuai dengan sistem kolam. Ikuti petunjuk produk dan pantau respons air.",
        "Pertimbangkan molase untuk mengatur rasio karbon terhadap nitrogen (C:N) hanya bila sistem mendukungnya dan oksigen cukup, karena bakteri tambahan juga memakai oksigen.",
      ],
    },
    {
      heading: "Apakah probiotik dan molase bisa menurunkan amonia?",
      body: [
        "Ya, probiotik dan molase (pengatur rasio C:N) membantu bakteri baik mengikat amonia menjadi biomassa yang aman bagi udang.",
        "Molase memberi karbon kepada bakteri heterotrof. Dengan karbon dan oksigen yang cukup, bakteri ini memakai nitrogen dari amonia untuk tumbuh. Probiotik bekerja sesuai jenis bakterinya dan kondisi air. Bakteri perlu waktu untuk berkembang, jadi tetap kurangi pakan dan sipon saat amonia tinggi.",
      ],
    },
    {
      heading: "Kenapa pH dan suhu mempengaruhi bahaya amonia?",
      body: [
        "Semakin tinggi pH dan suhu air, semakin besar bagian amonia total yang berubah menjadi NH3 beracun.",
        "Ukur amonia, pH, dan suhu dari waktu pengambilan sampel yang sama, catat salinitas, lalu bandingkan [tren kualitas air harian](/id/resources/water-quality-trends) pada jam yang sama.",
        "Bandingkan juga oksigen dan salinitas kolam mu dengan [acuan parameter kualitas air vaname](/id/resources/vannamei-water-quality-parameters) sebelum mengubah pakan atau mengganti air.",
      ],
    },
  ],
  checklist: [],
  example: {
    title: "Contoh dari Shrimply",
    paragraphs: [
      "Dalam contoh hitung, NH₃ sebesar 0,10 mg/L adalah dua kali batas acuan 0,05 mg/L. Hari itu juga, kurangi atau hentikan pakan sementara, maksimalkan aerasi, sipon lumpur, lalu ganti air 10–20% jika air pengganti layak. Cek ulang amonia bersama pH dan suhu pada jam yang sama.",
      "Catat amonia, pH, dan suhu pada jam yang sama setiap hari di Shrimply. Kalau amonia naik 3 hari berturut-turut meski masih di bawah batas, cek sisa pakan dan tumpukan lumpur, lalu tangani penyebabnya sebelum udang mu berhenti makan.",
    ],
  },
  faqs: [
    {
      question: "Apakah amonia tinggi bisa membunuh udang?",
      answer: "Ya, amonia tinggi bisa bikin udang stres, berhenti makan, atau mati mendadak. Untuk pembesaran, targetkan NH₃ di bawah 0,05 mg/L dan nitrit di bawah 1 mg/L sebagai acuan tindakan.",
    },
    {
      question: "Apakah harus ganti air total saat amonia tinggi?",
      answer: "Tidak, ganti air 10–20% secara bertahap jika air pengganti layak agar pH, suhu, dan salinitas tidak berubah mendadak.",
    },
    {
      question: "Kapan amonia tambak harus dicek?",
      answer: "Cek amonia minimal seminggu sekali saat kolam stabil dan segera saat udang tidak mau makan atau warna air berubah. Cek harian pada jam yang sama saat angka naik atau kamu sedang menanganinya.",
    },
  ],
};
