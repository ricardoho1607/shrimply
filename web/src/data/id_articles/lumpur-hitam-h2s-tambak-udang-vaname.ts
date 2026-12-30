import type { ResourceArticle } from "../resourceLibrary";
import { blackSludgeResource } from "../blackSludgeResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...blackSludgeResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  authorHref: "/id/about",
  title: "Kenapa lumpur dasar tambak hitam dan berbau telur busuk (H2S)?",
  seoTitle: "Lumpur Hitam Tambak Udang: Bahaya H2S dan Cara Mengatasi",
  description: "Lumpur hitam di tambak udang berbau telur busuk karena H2S. FAO mencatat 10 ppm di air sela lumpur sedalam 2 cm. Cek anco dan sipon pelan tanpa mengaduk dasar.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Lumpur hitam di dasar kolam mu bisa melepas gas H2S berbau telur busuk, dan menurut FAO larva Penaeus japonicus kehilangan keseimbangan pada 0,1 sampai 2,0 ppm H2S dan mati langsung pada 4 ppm, jadi maksimalkan aerasi dan sipon pelan-pelan tanpa mengaduk dasar."],
  readTime: "4 menit baca",
  tags: ["lumpur hitam H2S tambak udang vaname", "bau telur busuk", "sipon lumpur"],
  image: { ...blackSludgeResource.image, alt: "Lumpur hitam H2S tambak udang vaname, tanda di dasar kolam, aerasi, sipon perlahan dan pengeringan sebelum tebar" },
  relatedFeature: { label: "Monitoring kualitas air", href: "/id/features/water-quality-monitoring" },
  keyTakeaways: [
    "Lumpur hitam H2S tambak udang vaname perlu kamu waspadai terutama di titik yang arusnya lemah. Bau telur busuk tidak memberi tahu kadar H2S.",
    "Menurut FAO, larva Penaeus japonicus kehilangan keseimbangan pada 0,1 sampai 2,0 ppm dan mati langsung pada 4 ppm. Ini gambaran bahaya, bukan batas aman vaname.",
    "Dalam satu kasus FAO, air sela lumpur 2 cm di bawah dasar mengandung 10 ppm H2S, sedangkan air kolam hanya 0,037 sampai 0,093 ppm.",
    "Maksimalkan aerasi malam hari. Sipon pelan-pelan saat endapan muncul, misalnya sekitar DOC 20, lalu ulangi sesuai kondisi kolam mu.",
  ],
  sections: [
    {
      heading: "Apa itu lumpur hitam di dasar tambak udang?",
      body: [
        "Lumpur hitam adalah endapan sisa pakan, kotoran udang dan plankton mati yang membusuk saat oksigen di dasar menipis.",
        "Coba perhatikan bagian tengah kolam mu dan area di belakang kincir. Kalau arusnya lemah, kotoran mudah mengendap di sana. Makin tebal lapisannya, makin sulit oksigen dari air masuk ke sela lumpur.",
      ],
    },
    {
      heading: "Kenapa lumpur hitam berbau telur busuk?",
      body: [
        "Bau telur busuk berasal dari hidrogen sulfida (H2S) yang dihasilkan bakteri saat mengurai bahan yang mengandung belerang tanpa oksigen.",
        "Awalnya bakteri pengurai memakai oksigen lebih cepat daripada pasokan dari air. Saat oksigen habis, dasar jadi anaerob. Selain H2S, penguraian bisa menghasilkan metana dan [amonia](/id/resources/cara-menurunkan-amonia-tambak-udang). Masing-masing perlu dicek terpisah.",
      ],
    },
    {
      heading: "Seberapa bahaya H2S untuk udang vaname?",
      body: [
        "H2S bisa membunuh udang mu kalau banyak gas lepas mendadak, apalagi saat oksigen rendah.",
        "Udang mu banyak beraktivitas di dasar, jadi bisa kena duluan. Pernapasan lewat insang bisa terganggu, nafsu makan turun dan udang bisa kehilangan keseimbangan. Kalau [udang vaname mati lambat](/id/resources/udang-vaname-mati-lambat), cek juga penyebab lain.",
        "Angka larva di tabel berasal dari pengamatan Shigueno (1975) yang dikutip FAO. Jangan pakai angka itu sebagai ambang aman untuk vaname pembesaran di Indonesia.",
      ],
    },
    {
      heading: "Bagaimana cara mengecek lumpur hitam di kolam mu?",
      body: [
        "Cek warna dan tebal endapan di titik yang sama tiap kali kamu periksa anco.",
        "Dari tepi yang aman, lihat apakah ada lumpur hitam pekat di ujung tongkat saat menyentuh dasar pelan. Kalau muncul gelembung berbau telur busuk, hentikan pemeriksaan di titik itu. Jangan mengaduk atau mendekatkan wajah untuk mencium baunya. Gunakan uji H2S untuk mengetahui kadar dalam ppm.",
        "Kalau pakan bersisa di anco atau [udang vaname naik ke permukaan](/id/resources/udang-vaname-naik-ke-permukaan) atau menepi pagi hari, segera ukur oksigen terlarut (DO) dekat dasar dan permukaan.",
      ],
    },
    {
      heading: "Bagaimana cara mengatasi lumpur hitam dan H2S?",
      body: [
        "Maksimalkan aerasi dulu, lalu sipon lumpur sedikit demi sedikit supaya air sela lumpur tidak menyebar sekaligus ke tempat udang mu hidup.",
      ],
      ordered: true,
      items: [
        "Jalankan [kincir air](/id/resources/kincir-air-aerasi-tambak-udang-vaname) penuh terutama malam hari, saat plankton berhenti menghasilkan oksigen. Hindari arus yang menggerus lumpur.",
        "Mulai sipon saat endapan pertama muncul. Sekitar DOC 20 atau hari ke-20 setelah tebar bisa jadi patokan awal, tapi kalau endapan muncul lebih cepat, jangan tunggu. Ulangi berkala.",
        "Cek anco sebelum menambah pakan. Kalau sering bersisa, sesuaikan jatah supaya sisa pakan tidak terus menumpuk.",
        "Kalau perlu dan air tandon aman serta sesuai dengan kondisi kolam mu, ganti 10 sampai 20 persen air secara bertahap supaya udang tidak kaget.",
        "Saat [persiapan tambak](/id/resources/persiapan-tambak-udang-vaname) berikutnya, angkat lumpur berlebih lalu jemur dasar tanah 7 sampai 14 hari sampai retak.",
      ],
      table: {
        caption: "Patokan lumpur hitam dan H2S",
        columns: ["Yang dicek", "Patokan", "Keterangan"],
        rows: [
          ["H2S saat larva kehilangan keseimbangan", "0,1 sampai 2,0 ppm", "Larva Penaeus japonicus (FAO)"],
          ["H2S saat larva mati langsung", "4 ppm", "Larva Penaeus japonicus (FAO)"],
          ["H2S di air sela lumpur", "10 ppm", "2 cm di bawah dasar pada kasus kematian yang dicatat FAO"],
          ["H2S di air kolam", "0,037 sampai 0,093 ppm", "Kasus kematian yang sama (FAO)"],
          ["Tanda lumpur anaerob", "Dasar hitam pekat", "Gelembung berbau busuk bisa muncul saat lumpur terusik"],
          ["Mulai sipon", "Sekitar DOC 20", "Saat endapan muncul, lalu berkala"],
          ["Ganti air", "10 sampai 20 persen", "Bertahap bila air tandon aman"],
          ["Keringkan dasar tanah", "7 sampai 14 hari", "Sampai retak sebelum tebar berikutnya"],
        ],
      },
    },
  ],
  example: {
    title: "Contoh hitung dari angka FAO",
    paragraphs: [
      "10 ppm ÷ 4 ppm = 2,5 kali kadar yang membuat larva Penaeus japonicus mati langsung.",
      "10 ppm ÷ 0,1 ppm = 100 kali batas bawah saat larva mulai kehilangan keseimbangan.",
      "Air sela lumpur bisa menyimpan H2S jauh lebih pekat daripada air di atasnya. Kalau kamu mengaduk dasar sekaligus, H2S bisa lepas ke air tempat udang mu hidup. Perbandingan ini tidak memprediksi kadar di kolam mu setelah lumpur terusik.",
    ],
  },
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Di Shrimply, catat jadwal sipon, sisa pakan di anco, DO subuh, warna, bau dan tebal lumpur per kolam. Minta Orson membaca trennya supaya kamu tahu kalau lumpur makin tebal sebelum udang menepi. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apakah lumpur hitam selalu berbahaya?",
      answer: "Warna hitam saja belum membuktikan kadar H2S berbahaya. Cek DO dan uji H2S, terutama kalau udang mu mulai malas makan.",
    },
    {
      question: "Bagaimana cara mengecek lumpur hitam?",
      answer: "Bandingkan endapan di titik berarus lemah dengan titik dekat kincir. Cek anco dan DO subuh. Bau saja tidak bisa menunjukkan kadar dalam ppm.",
    },
    {
      question: "Apakah kapur bisa mengatasi H2S?",
      answer: "Kapur bisa membantu menjaga pH tetap stabil, tapi tidak mengangkat lumpur. Buang sumber penumpukannya dengan sipon pelan-pelan.",
    },
    {
      question: "Kapan lumpur harus dibuang?",
      answer: "Mulai saat endapan terlihat, misalnya sekitar DOC 20. Ulangi berkala sesuai banyaknya endapan.",
    },
    {
      question: "Kenapa tidak boleh mengaduk lumpur hitam sekaligus?",
      answer: "H2S bisa lepas mendadak. FAO mencatat 10 ppm di air sela lumpur 2 cm di bawah dasar saat air kolam hanya mengandung 0,037 sampai 0,093 ppm.",
    },
  ],
};
