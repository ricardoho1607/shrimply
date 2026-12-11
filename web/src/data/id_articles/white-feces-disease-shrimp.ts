import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID, defaultTechnicalReviewerID } from "./metadata";

export const article: ResourceArticle = {
  slug: "white-feces-disease-shrimp",
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  reviewer: defaultTechnicalReviewerID,
  title: "Cara Mengatasi Berak Putih Udang Vaname (White Feces)",
  seoTitle: "Cara Mengatasi Berak Putih Udang Vaname (White Feces)",
  heading: "Bagaimana cara mengatasi berak putih (white feces) pada udang vaname?",
  description: "Berak putih udang vaname? Potong pakan 30 sampai 50 persen, jaga DO di atas 5 mg/L, naikkan alkalinitas ke 120 sampai 150 ppm. Hindari antibiotik sembarangan.",
  quickAnswerLabel: "Jawaban Singkat",
  quickAnswer: "Penanganan pertama berak putih (white feces) pada udang vaname adalah memotong pakan 30 sampai 50 persen, menjaga DO di atas 5 mg/L, dan menaikkan alkalinitas bertahap ke 120 sampai 150 ppm sambil menyipon dasar kolam.",
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  readTime: "6 menit baca",
  tags: [
    "penyakit berak putih",
    "berak putih udang",
    "WFD",
    "WFS",
    "white feces syndrome",
    "EHP",
    "Vibrio",
    "Bacillus",
    "probiotik tambak",
    "kesehatan usus udang",
  ],
  publishedAt: "2026-06-12",
  updatedAt: "2026-12-12",
  image: {
    src: "/resources/images/white-feces-protocol-topic-20.webp",
    alt: "Infografis protokol berak putih udang vaname: potong pakan 30 sampai 50 persen, DO di atas 5 mg/L, alkalinitas 120 sampai 150 ppm, sipon dasar, pisahkan alat, dan hindari antibiotik sembarangan.",
    width: 1440,
    height: 810,
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Software Peringatan Penyakit", href: "/id/features/disease-alerts" },
  takeaways: [
    "Penanganan pertama berak putih (white feces) pada udang vaname adalah memotong pakan 30 sampai 50 persen, menjaga DO di atas 5 mg/L, dan menaikkan alkalinitas bertahap ke 120 sampai 150 ppm sambil menyipon dasar kolam.",
  ],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Langkah awal cara mengatasi berak putih udang vaname adalah potong pakan 30 sampai 50 persen untuk mengurangi sisa pakan di dasar.",
    "Jaga DO di atas 5 mg/L supaya udang mu cukup oksigen.",
    "Naikkan alkalinitas bertahap ke 120 sampai 150 ppm supaya pH lebih stabil.",
    "Sipon dasar dengan hati-hati untuk membuang lumpur, feses, dan bangkai.",
    "Pisahkan alat kolam bergejala supaya kotoran yang menempel tidak terbawa ke kolam lain.",
  ],
  sections: [
    {
      heading: "Apa penyebab berak putih pada udang vaname?",
      body: [
        "Berak putih muncul saat beberapa faktor bertemu, seperti EHP, Vibrio yang bisa menyebabkan penyakit, dasar kolam kotor, dan kualitas air yang turun.",
        "[EHP](/id/resources/ehp-shrimp-disease) merusak hepatopankreas, organ yang membantu udang mencerna pakan. Saat organ ini rusak, pencernaan dan kesehatan usus ikut terganggu. Vibrio bisa memanfaatkan kondisi udang yang lemah. Studi PLOS ONE memunculkan berak putih saat udang yang sudah terkena EHP terpapar satu galur Vibrio parahaemolyticus tertentu.",
        "Saat jenis dan jumlah bakteri usus berubah, keseimbangannya bisa rusak. Ini disebut disbiosis. Sisa pakan dan kotoran yang menumpuk memberi makan bakteri seperti Vibrio. Bakteri pengurai juga menghabiskan oksigen saat endapan itu membusuk.",
        "Cek [kualitas air kolam mu](/id/resources/vannamei-water-quality-parameters) saat DO (oksigen terlarut) turun di bawah 3,0 mg/L, alkalinitas di bawah 80 ppm, atau ayunan pH harian melebihi 0,5. DO rendah bikin udang lebih sulit mendapat oksigen, dan alkalinitas rendah bikin pH lebih mudah berubah. Studi Scientific Reports juga menemukan perbedaan kualitas air dan komunitas bakteri antara kolam sehat dan kolam bergejala.",
      ],
    },
    {
      heading: "Apa ciri-ciri udang kena berak putih?",
      body: [
        "Cirinya untaian kotoran putih pucat yang mengambang atau menumpuk di anco, dan tanda awalnya bisa muncul 2 sampai 3 hari sebelumnya saat nafsu makan turun.",
        "Cek sudut kolam yang arusnya lemah, area buangan kincir, dan semua anco. Pakai [catatan cek anco](/id/resources/feed-tray-observations) untuk melihat kapan udang mu mulai menyisakan pakan.",
        "Saat sampling, cek usus kosong atau putih kekuningan, hepatopankreas kecil dan pudar, cangkang lembek, dan ukuran yang makin tidak rata. Cek juga apakah pertambahan bobot harian (ADG) melambat, rasio konversi pakan (FCR) naik, atau kematian sedikit demi sedikit terus terjadi. Gejala ini membantu kamu memilih sampel untuk diperiksa.",
      ],
    },
    {
      heading: "Apa beda berak putih dan white gut disease?",
      body: [
        "Berak putih adalah kotoran putih yang mengambang atau terlihat di anco, sedangkan white gut adalah usus udang yang tampak putih atau pucat saat kamu ambil sampel, dan keduanya sering muncul bersamaan.",
        "Usus putih bisa tampak saat usus kosong atau terganggu. Tanda ini bisa menyertai berak putih, EHP, atau masalah terkait Vibrio. Warna usus saja belum cukup untuk menentukan penyebab.",
        "Kalau usus udang mu memutih sebelum terlihat kotoran putih, mulai cek sekarang. Kurangi pakan, ukur DO, cek dasar kolam, dan ambil sampel. Kalau ada lab, minta tes PCR untuk EHP dan hitung Vibrio.",
      ],
    },
    {
      heading: "Bagaimana cara mengatasi berak putih pada udang?",
      body: [
        "Potong pakan 30 sampai 50 persen atau puasakan sejenak bila anco bersisa, jaga DO di atas 5 mg/L, sipon dasar kolam, dan naikkan alkalinitas bertahap ke 120 sampai 150 ppm.",
        "Cek dulu seberapa luas gejalanya. Bandingkan konsumsi pakan dengan catatan 3 sampai 5 hari sebelumnya dan catat kematian harian. Ambil sampel udang. Kalau ada lab, minta PCR EHP dan hitung Vibrio dengan media TCBS.",
        "Pakan yang tidak dimakan membusuk di dasar, memberi makan Vibrio, dan menghabiskan oksigen. Sesuaikan [jatah pakan harian](/id/resources/vannamei-feeding-rate) dengan respons anco. Cek ulang DO, amonia, dan nitrit setelah tindakan. Alkalinitas membantu menahan perubahan pH, jadi naikkan pelan sambil cek pH agar udang mu tidak kaget.",
        "Pisahkan alat dan cegah air buangan masuk ke kolam lain karena keduanya bisa membawa kuman. Hindari disinfektan keras sembarangan di kolam berisi udang karena bisa menambah stres dan mengganggu bakteri pengurai. Kalau kematian terus naik, hubungi ahli kesehatan udang.",
      ],
      table: {
        caption: "Tabel protokol penanganan berak putih",
        compact: true,
        columns: [
          "Yang dicek",
          "Yang kamu lakukan",
        ],
        rows: [
          [
            "Pakan",
            "Potong 30 sampai 50 persen atau puasakan sejenak bila anco bersisa.",
          ],
          [
            "DO",
            "Jaga di atas 5 mg/L dengan aerasi maksimal.",
          ],
          [
            "Alkalinitas",
            "Naikkan bertahap ke 120 sampai 150 ppm.",
          ],
          [
            "Sipon dasar",
            "Sipon intensif dan hati-hati untuk buang lumpur, feses, dan bangkai.",
          ],
          [
            "Peralatan",
            "Pisahkan alat antar kolam. Sterilkan jala, anco, ember, dan selang.",
          ],
          [
            "Antibiotik",
            "Jangan pakai sembarangan. Terapi perlu diagnosis lab dan pengawasan ahli berwenang.",
          ],
        ],
      },
      afterTable: "Kalau pakan harian kolam mu 100 kg, potong 30 sampai 50 persen berarti jatahnya turun jadi 50 sampai 70 kg per hari. Dengan begitu, 30 sampai 50 kg pakan per hari tidak masuk ke kolam. Kalau pakan itu tidak termakan, sisanya bisa membusuk di dasar dan memberi makan Vibrio.",
    },
    {
      heading: "Bolehkah pakai antibiotik untuk berak putih?",
      body: [
        "Jangan pakai antibiotik sembarangan untuk berak putih karena sindrom ini melibatkan beberapa faktor dan bukan infeksi satu bakteri saja.",
        "Antibiotik yang salah bisa membunuh bakteri usus yang membantu pencernaan, membuat bakteri makin kebal, dan meninggalkan residu saat panen. Terapi hanya dipertimbangkan atas diagnosis lab dan di bawah pengawasan dokter hewan atau ahli berwenang.",
        "Kalau kamu pakai suplemen atau [probiotik Bacillus](/id/resources/probiotik-udang-vaname), ikuti label dan rekomendasi ahli. Galur dan jumlah spora yang masih hidup saat dipakai ikut menentukan hasil. Studi npj Biofilms and Microbiomes pada 2024 menguji campuran tertentu yang mengandung Bacillus subtilis. Hasilnya berlaku untuk campuran yang diuji.",
      ],
    },
    {
      heading: "Bagaimana cara mencegah berak putih di siklus berikutnya?",
      body: [
        "Mulai sebelum tebar dengan dasar kolam yang bersih, benur SPF dengan hasil PCR negatif EHP, dan lanjutkan dengan cek anco setiap hari setelah tebar.",
        "Buang lumpur, keringkan dan disinfeksi dasar saat kolam kosong, lalu saring air masuk. Ini mengurangi sisa organik dan peluang kuman terbawa air. SPF berarti benur bebas dari patogen tertentu, jadi cek hasil PCR EHP dari batch yang kamu terima.",
        "Jangan paksa naik pakan kalau anco bersisa. Tiap minggu, tinjau anco, kotoran putih, warna usus, ADG, FCR, DO, pH, alkalinitas, amonia, nitrit, dan [catatan kematian](/id/resources/shrimp-mortality-tracking). Perubahan yang muncul bareng lebih mudah terlihat kalau kamu membandingkan catatannya.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat hasil anco, kotoran putih, DO, dan mortalitas per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam. Catat juga pH, alkalinitas, amonia, nitrit, dan pemakaian probiotik per kolam setiap hari. Bandingkan dengan 3 sampai 5 hari sebelumnya supaya penurunan nafsu makan 2 sampai 3 hari sebelum kotoran putih terlihat tidak terlewat.",
    app: {
      href: "/id/vannamei-shrimp-farming-app",
      label: "Aplikasi budidaya udang Shrimply",
    },
    pricing: {
      href: "/id/pricing",
      label: "Lihat paket Shrimply",
    },
  },
  faqs: [
    {
      question: "Apa tanda awal berak putih pada udang vaname?",
      answer: "Nafsu makan di anco bisa turun 2 sampai 3 hari sebelum untaian kotoran putih terlihat mengambang atau menumpuk di anco.",
    },
    {
      question: "Apakah berak putih disebabkan satu mikroorganisme?",
      answer: "Berak putih bisa timbul dari gabungan EHP, Vibrio, dan kondisi kolam. DO di bawah 3,0 mg/L dan alkalinitas di bawah 80 ppm bisa memperberat stres pada udang mu.",
    },
    {
      question: "Apa langkah tanggap pertama saat terlihat berak putih?",
      answer: "Potong pakan 30 sampai 50 persen, jaga DO di atas 5 mg/L, naikkan alkalinitas bertahap ke 120 sampai 150 ppm, sipon dasar, dan pisahkan peralatan.",
    },
    {
      question: "Apa beda berak putih dan white gut?",
      answer: "Berak putih terlihat sebagai kotoran putih, sedangkan white gut terlihat sebagai usus pucat atau putih saat sampling. Keduanya sering muncul bersamaan dan langkah awal di kolam sama.",
    },
    {
      question: "Apakah berak putih menular ke kolam lain?",
      answer: "Kuman yang terlibat bisa terbawa air dan peralatan ke kolam lain. Pisahkan dan sterilkan alat yang dipakai di kolam bergejala.",
    },
    {
      question: "Apakah udang berak putih masih bisa dipanen?",
      answer: "Udang mu masih bisa dipanen kalau sudah mencapai ukuran jual yang kamu targetkan, meski pertumbuhannya biasanya terhambat. Putuskan berdasarkan kondisi udang dan saran ahli.",
    },
  ],
  sources: [
    {
      title: "White Feces Syndrome, A Multifactorial Syndrome of Cultured Shrimp: A Mini Review",
      publisher: "Fishes",
      url: "https://www.mdpi.com/2410-3888/7/6/339",
    },
    {
      title: "Experimental Reproduction of White Feces Syndrome in Whiteleg Shrimp, Penaeus vannamei",
      publisher: "PLOS ONE",
      url: "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0261289",
    },
    {
      title: "Structure and Co-Occurrence Patterns of Bacterial Communities Associated with White Faeces Disease Outbreaks in Pacific White-Leg Shrimp",
      publisher: "Scientific Reports",
      url: "https://www.nature.com/articles/s41598-020-68891-6",
    },
    {
      title: "Rationally Designed Probiotics Prevent Shrimp White Feces Syndrome via the Probiotics-Gut Microbiome-Immunity Axis",
      publisher: "npj Biofilms and Microbiomes",
      url: "https://www.nature.com/articles/s41522-024-00509-5",
    },
    {
      title: "Effects of Probiotics on Ammonia Degradation in Vitro and in Pacific White Shrimp Ponds",
      publisher: "Responsible Seafood Advocate",
      url: "https://www.globalseafood.org/advocate/effects-of-probiotics-on-ammonia-degradation-in-vitro-and-in-pacific-white-shrimp-ponds/",
    },
    {
      title: "The Role of Probiotics in Vannamei Shrimp Aquaculture Performance",
      publisher: "Veterinary World",
      url: "https://www.veterinaryworld.org/Vol.16/March-2023/26.html",
    },
    { title: "Penaeus vannamei species fact sheet", publisher: "FAO", url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm" },
  ],
};
