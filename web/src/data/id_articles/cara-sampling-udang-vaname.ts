import type { ResourceArticle } from "../resourceLibrary";
import { vannameiSamplingResource } from "../vannameiSamplingResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...vannameiSamplingResource,
  section: "Pertumbuhan dan Sampling",
  label: "Pertumbuhan & Sampling",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Bagaimana cara sampling udang vaname yang benar?",
  seoTitle: "Cara Sampling Udang Vaname: ABW, ADG dan Biomassa",
  description: "Cara sampling udang vaname tiap 7-10 hari dengan jala lempar di 3-4 titik. Ambil 100-200 ekor, lalu hitung ABW, size, ADG dan biomassa untuk mengatur pakan.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Sampling udang vaname dilakukan tiap 7-10 hari dengan jala lempar di 3-4 titik kolam mu, mengambil 100-200 ekor, lalu ABW dihitung dari berat total sampel dibagi jumlah ekor."],
  readTime: "4 menit baca",
  tags: ["sampling udang vaname", "ABW", "ADG", "biomassa"],
  image: { ...vannameiSamplingResource.image, alt: "Panduan cara sampling udang vaname tiap 7-10 hari di 3-4 titik, menimbang 100-200 ekor serta menghitung ABW dan size" },
  relatedFeature: { label: "Software Sampling Pertumbuhan Udang", href: "/id/features/growth-sampling" },
  keyTakeaways: [
    "Cara sampling udang vaname yang bisa kamu ulang tiap 7-10 hari adalah menjala total 100-200 ekor dari 3-4 titik yang sama.",
    "Bagi berat total sampel dalam gram dengan jumlah ekor untuk mendapat ABW. Size = 1.000 ÷ ABW.",
    "Patokan ADG saat pertumbuhan cepat pada DOC 45-80 adalah 0,25-0,35 g/hari.",
    "Kalikan perkiraan populasi hidup dengan ABW untuk mendapat biomassa. Cek anco sebelum menambah pakan.",
  ],
  sections: [
    {
      heading: "Apa itu sampling udang vaname dan kenapa harus dilakukan?",
      body: [
        "Sampling itu mengambil dan menimbang sebagian udang mu tiap 7-10 hari supaya kamu tahu pertumbuhannya tanpa mengeringkan kolam.",
        "Dari sekali timbang, kamu dapat berat rata-rata per ekor (ABW). Bandingkan dengan ABW sebelumnya untuk tahu kenaikan berat rata-rata per hari (ADG). Kalau kamu punya perkiraan jumlah udang yang masih hidup, kamu juga bisa menghitung biomassa, yaitu berat semua udang hidup di kolam mu.",
      ],
    },
    {
      heading: "Bagaimana cara sampling udang vaname yang benar?",
      body: [
        "Pakai jala lempar di 3-4 titik yang tersebar di kolam mu dan ambil total 100-200 ekor.",
      ],
      ordered: true,
      items: [
        "Pilih hari dan jam yang bisa kamu ulang. Catat tanggal, jam, umur sejak tebar (DOC) dan titik sampling. Pakai titik yang sama tiap putaran.",
        "Siapkan jala halus yang bersih, wadah berisi air kolam dan timbangan. Taruh wadah timbang kosong di atas timbangan, lalu tekan tare sampai angkanya nol.",
        "Ambil sebagian dari tiap titik tanpa memilih ukuran. Tampung udang mu di air kolam sambil menunggu giliran ditimbang.",
        "Tiriskan sebentar, timbang cepat dan hitung ekornya. Jaga udang tetap basah dan lepaskan pelan ke kolam setelah tiap kelompok ditimbang.",
        "Jumlahkan berat bersih semua kelompok dan jumlah ekornya. Pakai kedua total itu untuk menghitung ABW kolam mu.",
      ],
      noteLabel: "Perhatikan hal ini.",
      note: "Jangan cuma menjala dekat kincir atau titik pakan. Jangan biarkan udang mu mengering di darat. Jumlah tangkapan jala saja belum cukup untuk menghitung tingkat kelangsungan hidup (SR). [Bagaimana cara menghitung survival rate (SR) udang vaname?](/id/resources/survival-rate-sr-udang-vaname)",
    },
    {
      heading: "Bagaimana cara menghitung ABW, ADG, dan biomassa dari hasil sampling?",
      body: [
        "Bagi berat total dengan jumlah ekor untuk mendapat ABW, bagi selisih ABW dengan jarak hari untuk mendapat ADG, lalu kalikan perkiraan populasi hidup dengan ABW untuk mendapat biomassa.",
        "Contoh hitung ABW dan size. Kalau 120 ekor beratnya 600 gram, ABW = 600 ÷ 120 = 5 gram per ekor. Size = 1.000 ÷ 5 = 200 ekor/kg.",
        "Contoh hitung ADG. ABW naik dari 8,0 gram ke 10,1 gram dalam 7 hari. Selisihnya 10,1 - 8,0 = 2,1 gram. ADG = 2,1 ÷ 7 = 0,30 g/hari, masuk patokan 0,25-0,35 g/hari untuk fase pertumbuhan cepat pada DOC 45-80.",
        "Contoh hitung biomassa. Kalau perkiraan populasi hidup 75.000 ekor dan ABW 10 gram, biomassa = 75.000 × 10 = 750.000 gram = 750 kg.",
      ],
      table: {
        compact: true,
        caption: "Tabel rumus sampling udang vaname",
        columns: ["Yang dicek", "Patokan atau rumus"],
        rows: [
          ["Frekuensi", "Tiap 7-10 hari"],
          ["Titik sampling", "3-4 titik"],
          ["Jumlah sampel", "100-200 ekor"],
          ["ABW (g/ekor)", "Berat total sampel (g) ÷ jumlah ekor"],
          ["Size (ekor/kg)", "1.000 ÷ ABW"],
          ["ADG (g/hari)", "(ABW terbaru - ABW sebelumnya) ÷ jumlah hari"],
          ["Patokan ADG pada DOC 45-80", "0,25-0,35 g/hari"],
          ["Biomassa (g)", "Perkiraan populasi hidup × ABW (g/ekor)"],
        ],
      },
      afterTable: "Lihat [tabel pertumbuhan per DOC](/id/resources/vannamei-growth-chart) untuk membandingkan ADG sesuai umur udang mu. Suhu air dan [padat tebar](/id/resources/vannamei-stocking-density) ikut memengaruhi laju tumbuh.",
    },
    {
      heading: "Berapa ekor udang yang diambil dalam satu kali sampling?",
      body: [
        "Ambil total 100-200 ekor dari 3-4 titik di satu kolam.",
        "Udang besar bisa lebih cepat datang ke titik pakan. Kalau kamu cuma menjala di situ atau dekat kincir, udang besar bisa terlalu banyak dalam sampel. ABW jadi terlihat tinggi, sehingga perkiraan biomassa dan jatah pakan ikut terlalu besar. Saat bakteri mengurai sisa pakan, oksigen di kolam mu ikut terpakai.",
        "Dengan mengambil sampel dari beberapa titik, kamu ikut menimbang udang kecil yang mungkin luput di titik pertama.",
      ],
    },
    {
      heading: "Apakah hasil sampling dipakai untuk menentukan dosis pakan?",
      body: [
        "Ya, kamu pakai ABW untuk menghitung size dan biomassa, lalu pakai biomassa untuk menentukan jatah pakan harian.",
        "Cari persentase pakan sesuai ABW di [tabel dosis pakan](/id/resources/vannamei-feeding-rate). Kalikan dengan biomassa dalam kg untuk mendapat jatah awal per hari. Kalau ABW tiba-tiba melonjak tapi [pakan masih tersisa di anco](/id/resources/feed-tray-observations), cek lagi titik sampling dan timbangan sebelum menambah pakan.",
        "Cocokkan total pakan dengan kenaikan biomassa saat [menghitung rasio konversi pakan (FCR)](/id/resources/fcr-shrimp-farming).",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat tanggal sampling, ABW dan pakan per kolam di Shrimply, lalu bandingkan ADG dan biomassa antarsampling. Saat bertanya ke Orson, sertakan DOC, jam, titik sampling, jumlah ekor dan berat total dari catatan lapangan mu. Orson membantu kamu membaca tren pertumbuhan dan menilai apakah jatah pakan perlu disesuaikan. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Seberapa sering sampling udang vaname dilakukan?", answer: "Tiap 7-10 hari. Pakai titik dan jam yang sama supaya hasilnya bisa kamu bandingkan." },
    { question: "Berapa ekor yang diambil tiap sampling?", answer: "Ambil total 100-200 ekor dengan jala lempar dari 3-4 titik kolam mu." },
    { question: "Apakah hasil sampling dipakai untuk menentukan dosis pakan?", answer: "Ya. Pakai ABW dan perkiraan populasi hidup untuk menghitung biomassa, lalu cek anco sebelum mengubah pakan harian." },
    { question: "Bagaimana cara menghitung ABW dan size?", answer: "ABW = berat total sampel dalam gram ÷ jumlah ekor. Size = 1.000 ÷ ABW dalam gram per ekor." },
    { question: "Apakah jumlah udang di jala saja cukup untuk menghitung SR?", answer: "Tidak. Luas yang tertutup jala bisa berbeda tiap lemparan dan sebagian udang bisa lolos. SR = perkiraan populasi hidup ÷ jumlah tebar × 100%." },
    { question: "Berapa patokan ADG pada DOC 45-80?", answer: "Patokan fase pertumbuhan cepat pada DOC 45-80 adalah 0,25-0,35 g/hari. Bagi selisih ABW dengan jumlah hari antarsampling." },
  ],
};
