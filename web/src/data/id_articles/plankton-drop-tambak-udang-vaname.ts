import type { ResourceArticle } from "../resourceLibrary";
import { planktonDropResource } from "../planktonDropResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...planktonDropResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Bagaimana cara mengatasi plankton drop di tambak udang?",
  seoTitle: "Plankton Drop Tambak Udang Vaname: Penyebab dan Solusi",
  description: "Saat plankton drop di tambak udang vaname, kurangi pakan sekitar 10-20%, nyalakan semua kincir dan ganti air 10-20% bertahap bila aman. Cek DO subuh dan pH.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Saat plankton drop di kolam mu, kurangi pakan sekitar 10-20 persen, nyalakan semua kincir dan ganti sekitar 10-20 persen air secara bertahap kalau air pengganti aman supaya DO tidak anjlok dan udang mu tidak stres."],
  readTime: "5 menit baca",
  tags: ["plankton drop tambak udang", "kualitas air", "Secchi", "DO"],
  image: { ...planktonDropResource.image, alt: "Panduan plankton drop tambak udang vaname, kurangi pakan 10-20%, ganti air 10-20% bertahap, Secchi 30-40 cm dan DO subuh di atas 5 mg/L" },
  relatedFeature: { label: "Software Kualitas Air", href: "/id/features/water-quality-monitoring" },
  keyTakeaways: [
    "Untuk mengatasi plankton drop tambak udang, nyalakan semua kincir dan kurangi pakan sekitar 10-20 persen sesuai sisa di anco.",
    "Kalau air pengganti aman, ganti sekitar 10-20 persen bertahap. Jangan kuras kolam mu.",
    "Air hijau pekat dengan Secchi di bawah 30 cm bisa menandakan blooming sebelum drop. Patokan yang bagus 30-40 cm.",
    "Pemulihan bisa makan waktu sekitar 7-10 hari. Tunggu warna air stabil dan DO subuh kembali di atas 5 mg/L sebelum menaikkan pakan.",
  ],
  sections: [
    {
      heading: "Apa itu plankton drop di tambak udang?",
      body: [
        "Plankton drop adalah kematian mendadak sebagian besar fitoplankton, yaitu alga kecil yang memberi warna pada air kolam mu.",
        "Siang hari, fitoplankton membuat oksigen lewat fotosintesis. Malam hari, produksi itu berhenti. Plankton, udang mu dan bakteri di air serta lumpur dasar tetap memakai oksigen. Itu sebabnya oksigen terlarut (DO) biasanya paling rendah menjelang subuh.",
        "Saat plankton mati massal, kolam mu kehilangan pemasok oksigen. Bakteri yang mengurai plankton mati memakai oksigen dan melepas amonia serta karbon dioksida. Karbon dioksida yang larut membuat air lebih asam, jadi DO dan pH bisa turun bersamaan. Sisa pakan ikut membusuk dan menambah kebutuhan oksigen.",
      ],
    },
    {
      heading: "Apa ciri-ciri plankton mati di tambak udang?",
      body: [
        "Dalam sekitar 1-3 hari, air bisa berubah jadi keruh, kuning, coklat atau hitam, atau justru mendadak jernih.",
        "Kalau baunya menyengat, DO pagi sangat rendah, pH turun atau udang mu naik ke permukaan, segera ukur DO dan pH. Cek juga amonia dan nitrit. Warna saja belum cukup untuk memastikan penyebabnya.",
        "Kalau udang mu masih berenang lambat di tepi pada pagi hari, cek penyebab lainnya dalam panduan ini. [Kenapa udang vaname naik ke permukaan dan berenang di tepi tambak pagi hari?](/id/resources/udang-vaname-naik-ke-permukaan)",
        "Saat air hijau pekat, kalau cakram Secchi sudah hilang dari pandangan di bawah 30 cm, waspadai blooming, yaitu pertumbuhan plankton yang terlalu padat sebelum drop. Itu belum berarti plankton mati. Cek [warna dan kecerahan air](/id/resources/shrimp-pond-water-colour-algae) karena lumpur juga bisa menutupi cakram.",
      ],
    },
    {
      heading: "Kenapa plankton tambak udang bisa mati mendadak?",
      body: [
        "Hujan deras atau perubahan cuaca mendadak bisa membuat blooming yang padat runtuh.",
        "Pakan berlebih dan pupuk yang terlalu banyak memasok nitrogen (N) dan fosfor (P). Plankton tumbuh cepat sampai air hijau pekat. Kalau cuaca mendung, cahaya berkurang dan fotosintesis melambat. Hujan juga bisa mengubah suhu dan salinitas dengan cepat.",
        "Cocokkan waktu hujan dengan perubahan warna. Kalau air sudah pekat sebelum hujan, cek sisa pakan di anco dan kapan kamu terakhir memupuk.",
      ],
    },
    {
      heading: "Bagaimana cara mengatasi plankton drop dengan cepat?",
      body: [
        "Segera nyalakan semua kincir dan ukur DO di beberapa titik, terutama dekat dasar tempat udang mu berada.",
        "Pakai persentase di bawah sebagai patokan awal. Sesuaikan dengan nafsu makan udang mu, hasil ukur dan keamanan air pengganti.",
      ],
      ordered: true,
      items: [
        "Kurangi [jatah pakan harian](/id/resources/vannamei-feeding-rate) sekitar 10-20 persen sampai plankton pulih. Cek anco sebelum memberi pakan lagi supaya sisa pakan tidak membusuk.",
        "Pastikan [semua kincir](/id/resources/kincir-air-aerasi-tambak-udang-vaname) berfungsi. Ukur ulang DO setelah aerasi ditambah. Awasi ketat pada 4-5 mg/L. Di bawah 4 mg/L sudah berbahaya.",
        "Cek pH dan alkalinitas, yaitu kemampuan air menahan perubahan pH. Pertimbangkan kapur dolomit untuk menaikkan pH hanya kalau keduanya rendah dan teknisi menyarankannya.",
        "Kalau sistem mu memungkinkan, buang lapisan air permukaan yang penuh sisa plankton ke tempat pengolahan limbah.",
        "Jika tersedia air aman yang sudah disaring dengan suhu, pH dan salinitas serupa, ganti sekitar 10-20 persen air bertahap. Hitung air yang sudah dibuang tadi. Jangan ganti total.",
        "Sipon endapan dasar perlahan supaya lumpur tidak teraduk.",
        "Cek DO subuh dan pH tiap hari selama pemulihan. Bandingkan dengan [patokan kualitas air](/id/resources/vannamei-water-quality-parameters), DO subuh di atas 5 mg/L dan pH 7,5-8,5. Kalau DO tetap rendah, udang masih di permukaan atau [kematian bertambah](/id/resources/shrimp-mortality-tracking), segera hubungi teknisi tambak.",
      ],
      table: {
        compact: true,
        caption: "Tabel tindakan darurat plankton drop",
        columns: ["Tindakan atau tanda", "Patokan untuk kolam mu"],
        rows: [
          ["Pakan", "Kurangi sekitar 10-20 persen sampai pulih, cek anco"],
          ["Ganti air", "Sekitar 10-20 persen bertahap kalau air pengganti aman"],
          ["Kapur dolomit", "Cek pH dan alkalinitas dulu, gunakan hanya bila perlu"],
          ["Aerasi", "Nyalakan semua kincir"],
          ["Waspada blooming", "Air hijau pekat, Secchi di bawah 30 cm sebelum drop"],
          ["Secchi yang bagus", "30-40 cm saat plankton memberi warna air"],
          ["DO subuh", "Di atas 5 mg/L"],
          ["Pemulihan", "Saat air stabil, pertimbangkan molase dan probiotik sesuai label, lalu pupuk ringan bertahap bila perlu"],
          ["Waktu pulih", "Sekitar 7-10 hari, tergantung kondisi kolam"],
        ],
      },
      noteLabel: "Contoh hitung ganti air.",
      note: "Luas 1.000 m² × kedalaman rata-rata 1,2 m = 1.200 m³. Untuk 10%, hitung 1.200 × 10% = 120 m³. Untuk 20%, hitung 1.200 × 20% = 240 m³. Jadi kamu ganti 120-240 m³ bertahap, bukan seluruh 1.200 m³.",
      afterTable: "Contoh hitung pakan. Dari 100 kg per hari, 100 × 10% = 10 kg dan 100 × 20% = 20 kg. Jatah baru 100 - 20 = 80 kg sampai 100 - 10 = 90 kg, atau 80-90 kg per hari. Dengan begitu, 10-20 kg pakan per hari tidak ikut membusuk di dasar selama plankton pulih.",
    },
    {
      heading: "Bagaimana cara memulihkan plankton setelah drop?",
      body: [
        "Stabilkan DO dan pH dulu, lalu bantu plankton tumbuh kembali sedikit demi sedikit.",
        "Kalau teknisi menilai kolam mu perlu molase dan [probiotik](/id/resources/probiotik-udang-vaname), ikuti label produk dan aturan setempat. Bakteri bisa membantu mengurai sisa organik, tapi juga memakai oksigen. Jangan tambah molase saat DO rendah. Pakai pupuk ringan bertahap hanya kalau air sudah stabil dan plankton masih tipis. Jangan pupuk air yang masih pekat.",
        "Pemulihan bisa sekitar 7-10 hari. Lihat tanda di kolam mu sebelum menaikkan pakan. Warna hijau kecoklatan muda sudah stabil, Secchi 30-40 cm dan DO subuh kembali di atas 5 mg/L.",
      ],
    },
    {
      heading: "Bagaimana cara mencegah plankton drop terulang?",
      body: [
        "Pantau cuaca dan cek anco sebelum menambah pakan supaya nutrien tidak menumpuk.",
        "Sipon dasar secara rutin dan siapkan aerasi cadangan sebelum hujan. Catat warna air, Secchi, pH dan DO subuh tiap hari di titik yang sama. Kalau warna makin pekat dan Secchi makin pendek, cek [tren kualitas air](/id/resources/water-quality-trends) dan ukur lagi DO menjelang subuh.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat warna air, Secchi, DO subuh, pH dan pakan tiap kolam di Shrimply setiap hari. Tambahkan catatan tentang kapur dan volume air yang kamu ganti. Bandingkan dengan 3-5 hari sebelum drop. Orson membantu kamu membaca trennya supaya kamu bisa mengenali blooming yang makin pekat sebelum runtuh. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Apakah plankton mati menurunkan DO?", answer: "Ya. Produksi oksigen dari fotosintesis berkurang, sementara bakteri memakai oksigen untuk mengurai plankton mati." },
    { question: "Apakah harus ganti air total?", answer: "Tidak. Kalau air pengganti aman, pakai patokan sekitar 10-20 persen bertahap dan cek DO serta pH lagi." },
    { question: "Berapa lama plankton pulih?", answer: "Sekitar 7-10 hari, tergantung kondisi kolam. Tunggu warna stabil, Secchi 30-40 cm dan DO subuh di atas 5 mg/L." },
    { question: "Apakah hujan bisa menyebabkan plankton drop?", answer: "Ya. Hujan deras bisa mengubah suhu dan salinitas, sementara mendung mengurangi cahaya untuk fotosintesis." },
    { question: "Berapa banyak pakan yang perlu dikurangi?", answer: "Mulai dengan sekitar 10-20 persen sampai pulih. Cek sisa pakan di anco dan jangan naikkan jatah sebelum warna air dan DO stabil." },
    { question: "Apakah Secchi di bawah 30 cm berarti plankton mati?", answer: "Tidak. Saat air hijau pekat, itu peringatan blooming sebelum drop. Kalau warna berubah cepat dalam sekitar 1-3 hari, segera ukur DO dan pH." },
  ],
};
