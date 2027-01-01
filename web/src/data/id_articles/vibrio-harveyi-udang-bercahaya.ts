import type { ResourceArticle } from "../resourceLibrary";
import { vibrioHarveyiResource } from "../vibrioHarveyiResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...vibrioHarveyiResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  authorHref: "/id/about",
  title: "Kenapa udang vaname bercahaya di malam hari dan bagaimana cara mengatasinya?",
  seoTitle: "Vibrio Harveyi Udang Bercahaya: Gejala dan Cara Atasi",
  description: "Udang vaname bercahaya biru-hijau malam hari? Cek apakah sumbernya tubuh udang atau plankton, kapan perlu ke lab dan cara menjaga DO di kolam mu sampai subuh.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Cahaya biru-hijau pada tubuh udang vaname bisa menandakan luminous vibriosis akibat Vibrio harveyi, jadi malam ini juga nyalakan semua kincir, cek 3-5 udang lemah di tempat gelap total selama 5 menit, kurangi pakan berikutnya 30-50% kalau ada sisa di anco dan jaga DO subuh di atas 5 mg/L."],
  readTime: "4 menit baca",
  tags: ["Vibrio harveyi udang bercahaya", "uji gelap", "vibriosis"],
  image: { ...vibrioHarveyiResource.image, src: "/resources/images/vibrio-harveyi-udang-bercahaya-pondlight.jpg", alt: "Vibrio harveyi udang bercahaya, beda cahaya tubuh dan kilau air, cek kincir dan sisa pakan di anco." },
  relatedFeature: { label: "Monitoring kualitas air", href: "/id/features/water-quality-monitoring" },
  keyTakeaways: [
    "Vibrio harveyi, udang bercahaya dan kilau air bisa bikin kamu ragu. Cek apakah cahaya mengikuti tubuh 3-5 udang lemah selama 5 menit di gelap total.",
    "Nyalakan semua kincir. Jaga DO subuh di atas 5 mg/L, awasi 4-5 mg/L dan segera tambah aerasi di bawah 4 mg/L.",
    "Kalau ada sisa di anco, kurangi pakan berikutnya 30-50%. Ganti air 10-20% hanya kalau air pengganti aman, sudah diolah dan sesuai.",
    "Dalam uji lab postlarva, kelangsungan hidup pada kepadatan bakteri tertinggi 53% dan kontrol 100%. Ini bukan ambang tambak.",
  ],
  sections: [
    {
      heading: "Kenapa udang vaname bercahaya di malam hari?",
      body: [
        "Beberapa jenis Vibrio, termasuk Vibrio harveyi, bisa menghasilkan cahaya lewat reaksi kimia yang lebih mudah kamu lihat dalam gelap.",
        "Coba lihat letak cahayanya. Kalau titik terang cuma muncul di riak saat air bergerak, sumbernya bisa plankton. Kalau cahaya mengikuti tubuh udang mu saat air sudah tenang, curigai vibriosis bercahaya. Mata saja tidak bisa memastikan jenis bakterinya.",
      ],
    },
    {
      heading: "Apa gejala Vibrio harveyi pada udang vaname?",
      body: [
        "Udang mu bisa lemas, lambat merespons, makan lebih sedikit dan terlihat bercak keruh pada ototnya.",
        "Cek sisa pakan di anco, yaitu baki tempat kamu memantau nafsu makan. Kalau sisa makin banyak, pertumbuhan melambat atau [udang mati sedikit demi sedikit](/id/resources/udang-vaname-mati-lambat), bandingkan dengan catatan kemarin dan hubungi lab tanpa menunggu kematian melonjak.",
      ],
    },
    {
      heading: "Kapan Vibrio harveyi paling sering menyerang tambak?",
      body: [
        "Risiko naik saat udang mu stres dan bakteri bertambah banyak, terutama pada benur dan udang muda.",
        "Vibrio memang hidup di air laut dan usus udang. Saat sisa pakan dan [lumpur hitam](/id/resources/lumpur-hitam-h2s-tambak-udang-vaname) menumpuk, bakteri pengurai ikut memakai oksigen. Air hangat, salinitas tinggi, tebar terlalu padat, oksigen terlarut (DO) rendah atau suhu dan salinitas yang berubah mendadak bisa menambah stres.",
        "Contoh hitung uji lab pada postlarva vaname. Kepadatan tertinggi dibanding kelompok berkepadatan rendah adalah 10.000.000 CFU/mL ÷ 100.000 CFU/mL = 100 kali lebih pekat. Di kelompok tertinggi, 53% benur bertahan hidup. Di kontrol tanpa tambahan V. harveyi, 100% bertahan hidup.",
        "CFU/mL menyatakan jumlah unit pembentuk koloni per mililiter. Angka uji ini bukan ambang aman air tambak atau patokan hitungan TCBS kolam mu. Tekan penumpukan sisa pakan dan lumpur serta jaga DO. Kamu tidak perlu mensterilkan seluruh kolam.",
      ],
    },
    {
      heading: "Bagaimana cara mengatasi udang vaname yang bercahaya?",
      body: [
        "Nyalakan semua kincir sekarang dan ukur DO lagi sampai stabil, termasuk menjelang subuh.",
        "Ini langkah praktis untuk mengurangi stres. Sesuaikan dengan kondisi kolam mu bersama teknisi. Angka di tabel bukan batas pasti wabah atau jaminan sembuh.",
      ],
      ordered: true,
      items: [
        "Amati 3-5 udang lemah di tempat gelap total selama 5 menit. Catat apakah cahaya menempel di tubuh atau cuma muncul di air.",
        "Pisahkan kolam dan alatnya. Angkat udang mati. Hubungi lab kesehatan udang untuk mengirim sampel udang lemah dan air. Minta kultur TCBS dan identifikasi bakteri. Warna koloni saja belum memastikan spesies.",
        "Kalau anco masih berisi, kurangi pakan berikutnya 30-50% dan cek lagi sebelum menambah pakan. Kalau DO di bawah 4 mg/L, tambah aerasi segera dan tunda pakan sampai DO pulih.",
        "Sipon lumpur pelan tanpa mengaduk dasar. Ganti air 10-20% hanya kalau air tandon sudah diolah, aman dan suhu serta salinitasnya sesuai. Kalau pakai probiotik Bacillus, ikuti label produk dan arahan teknisi.",
        "Sebelum tebar berikutnya, siapkan dasar kolam, saring dan olah air masuk di tandon. Cek dokumen bebas patogen tertentu (SPF) dan hasil tes PCR untuk batch benur mu. Pakai alat terpisah tiap kolam.",
      ],
      table: {
        caption: "Patokan cek udang bercahaya",
        columns: ["Yang dicek", "Patokan"],
        rows: [
          ["Tanda khas", "Tubuh bercahaya biru-hijau dalam gelap total"],
          ["Uji cepat", "3-5 udang lemah selama 5 menit"],
          ["Pakan", "Kalau tersisa di anco, kurangi 30-50% pada jam makan berikutnya"],
          ["DO subuh", "Di atas 5 mg/L"],
          ["Awasi", "4-5 mg/L"],
          ["Bahaya", "Di bawah 4 mg/L"],
          ["Salinitas", "10-25 ppt"],
          ["Suhu", "28-32 °C"],
          ["Ganti air", "10-20% hanya dengan air olahan yang aman dan sesuai"],
          ["Konfirmasi lab", "Kultur TCBS dan identifikasi bakteri"],
          ["Kematian akibat vibriosis menurut DFO Kanada", "Tidak berarti sampai 100%, terutama pada postlarva dan juvenil muda. Rentang laporan, bukan prediksi kolam pembesaran mu."],
        ],
      },
    },
    {
      heading: "Bagaimana cara membedakan Vibrio harveyi dan EMS atau AHPND?",
      body: [
        "Cahaya di tubuh udang lemah mengarah ke vibriosis bercahaya, sementara kematian dini disertai hepatopankreas pucat dan menyusut lebih mengarah ke [EMS atau AHPND](/id/resources/ems-ahpnd-vibrio-udang-vaname).",
        "Pada AHPND, toksin dari bakteri tertentu seperti Vibrio parahaemolyticus merusak hepatopankreas, organ yang membantu udang mencerna pakan. Cahaya bukan ciri khasnya. Minta lab memastikan penyebabnya meski udang mu tidak bercahaya.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat hasil uji gelap dan sisa anco di catatan tiap kolam. Masukkan kematian harian, DO subuh, suhu dan salinitas di Shrimply. Minta Orson membandingkan tren antarhari untuk melihat kolam mana yang mulai memburuk sebelum kematian melonjak. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apakah cahaya di tambak selalu karena Vibrio harveyi?",
      answer: "Tidak. Kilau yang cuma muncul saat air bergerak bisa berasal dari plankton. Cahaya pada tubuh udang lemah perlu diperiksa di lab.",
    },
    {
      question: "Apakah Vibrio harveyi sama dengan EMS?",
      answer: "Tidak. Vibrio harveyi adalah bakteri. EMS berarti kematian dini, sedangkan AHPND adalah penyakit akibat toksin yang merusak hepatopankreas.",
    },
    {
      question: "Apa yang harus kamu lakukan pertama saat udang bercahaya?",
      answer: "Nyalakan semua kincir dan ukur DO. Jaga DO subuh di atas 5 mg/L. Cek 3-5 udang lemah di gelap total selama 5 menit dan hubungi lab.",
    },
    {
      question: "Bolehkah pakai antibiotik untuk Vibrio harveyi?",
      answer: "Jangan pakai sendiri. Tunggu identifikasi bakteri dari lab dan arahan dokter hewan ikan atau ahli berwenang. Ikuti aturan setempat dan masa henti obat untuk mengurangi risiko residu dan resistensi.",
    },
  ],
};
