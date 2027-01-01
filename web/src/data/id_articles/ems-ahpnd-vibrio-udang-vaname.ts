import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID } from "./metadata";
import { emsResource } from "../emsResource";

export const article: ResourceArticle = {
  ...emsResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  title: "Apa itu penyakit EMS/AHPND dan kenapa udang mati mendadak?",
  seoTitle: "EMS / AHPND & Vibrio pada Udang Vaname: Gejala & Pencegahan",
  description: "EMS/AHPND pada udang vaname: kematian mendadak di awal siklus karena Vibrio merusak hepatopankreas. Pencegahannya benur SPF, biosekuriti, dan persiapan tambak.",
  quickAnswer: "EMS/AHPND bisa membunuh sampai 100 persen udang vaname muda dalam 30 sampai 35 hari setelah tebar karena toksin dari bakteri Vibrio merusak hepatopankreas, dan benur SPF serta biosekuriti membantu mencegahnya.",
  readTime: "4 menit baca",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  tags: ["penyakit EMS udang", "AHPND", "Vibrio udang", "udang mati mendadak"],
  relatedFeature: { label: "Peringatan penyakit udang", href: "/id/features/disease-alerts" },
  keyTakeaways: [
    "Kematian akibat EMS/AHPND bisa mencapai 100 persen dalam 30 sampai 35 hari setelah tebar.",
    "Sampai sekarang belum ada obat yang terbukti bisa menyembuhkan EMS/AHPND.",
    "Pakai benur SPF teruji PCR dan jaga biosekuriti sejak sebelum tebar.",
    "Catat kematian harian per kolam supaya kamu bisa melihat lonjakannya.",
  ],
  sections: [
    {
      heading: "Apa itu EMS / AHPND pada udang vaname?",
      body: [
        "EMS/AHPND (early mortality syndrome / acute hepatopancreatic necrosis disease) adalah penyakit akibat jenis bakteri Vibrio tertentu yang merusak hepatopankreas dan menyebabkan kematian dini massal.",
        "Toksin dari bakteri itu merusak sel hepatopankreas, organ yang membantu udang mencerna pakan dan menyerap nutrisi. Saat organ ini rusak, udang mu berhenti makan, sulit menyerap nutrisi, dan bisa mati cepat. Benur bisa terpapar sejak tebar lewat air atau dasar kolam yang tercemar, jadi kematian bisa muncul saat udang masih muda.",
        "Angka di atas menggambarkan wabah berat di awal siklus. Kematian bisa mulai lebih cepat, dan penyebabnya perlu diperiksa. EMS adalah sebutan untuk kematian dini, sedangkan AHPND adalah penyakit tertentu. Belum ada obat yang terbukti menyembuhkan AHPND.",
      ],
    },
    {
      heading: "Apa gejala udang vaname kena Vibrio?",
      body: [
        "Gejala Vibrio penyebab AHPND meliputi udang lemas, tidak mau makan, hepatopankreas pucat dan menyusut, dan kematian mendadak di awal siklus.",
        "Kalau [tubuh udang mu bercahaya di malam hari](/id/resources/vibrio-harveyi-udang-bercahaya), cek juga kemungkinan vibriosis bercahaya.",
        "Kalau kematian memuncak sebelum subuh, segera ukur oksigen terlarut (DO), terutama dekat dasar kolam mu. Sepanjang malam, udang dan mikroba terus memakai oksigen sementara alga berhenti menghasilkan oksigen tanpa cahaya. Cocokkan hasilnya dengan [panduan kualitas air kolam vaname](/id/resources/vannamei-water-quality-parameters).",
        "Kematian di awal siklus yang disertai nafsu makan turun dan hepatopankreas pucat patut dicurigai sebagai AHPND. Waktu kematian saja belum cukup. Minta laboratorium memeriksa sampel udang untuk memastikan penyebabnya.",
        "Kalau anco mendadak turun dan kematian naik, minta lab juga memeriksa [penyakit bintik putih](/id/resources/white-spot-syndrome-virus-shrimp).",
        "[Apa itu penyakit TDSD pada udang vaname dan bagaimana cara mencegahnya?](/id/resources/penyakit-tdsd-udang-vaname)",
      ],
      items: [
        "Cek beberapa anco untuk melihat apakah sisa pakan bertambah.",
        "Periksa udang yang masih hidup tapi lemas. Lihat apakah ususnya kosong dan hepatopankreasnya pucat atau mengecil.",
        "Catat jam lonjakan, jumlah udang mati, dan DO dengan [panduan pencatatan kematian udang](/id/resources/shrimp-mortality-tracking).",
      ],
    },
    {
      heading: "Bagaimana cara mencegah EMS pada udang vaname?",
      body: [
        "Pencegahan EMS dimulai dengan benur SPF teruji PCR, persiapan tambak yang benar, biosekuriti ketat, dan pakan yang tidak berlebih.",
        "SPF berarti bebas dari patogen tertentu yang masuk daftar pemeriksaan asal benur. Cek daftar itu dan minta hasil PCR AHPND untuk lot yang mau kamu tebar. Benur masih bisa terpapar setelah masuk kolam, jadi jaga air dan alat yang masuk.",
      ],
      ordered: true,
      items: [
        "Keringkan dan bersihkan kolam sebelum tebar. Lakukan pengapuran sesuai kondisi dasar kolam dan sterilisasi sesuai prosedur tambak untuk mengurangi sumber penularan dari siklus lama.",
        "Saring air masuk agar hewan pembawa penyakit ikut tersaring. Olah air secara terpisah sebelum masuk ke kolam pembesaran.",
        "Pisahkan serok, ember, dan selang per petak supaya air dan lumpur dari satu petak tidak terbawa ke petak lain.",
        "Ikuti respons anco saat [menyesuaikan porsi pakan](/id/resources/vannamei-feeding-rate). Sisa pakan menambah bahan organik yang bisa dipakai bakteri untuk tumbuh.",
        "Angkat udang mati segera agar tidak dimakan udang lain. Buang sesuai prosedur tambak jauh dari saluran air, lalu catat jumlahnya setiap hari.",
      ],
      table: {
        compact: true,
        caption: "Tabel pencegahan EMS / AHPND",
        columns: ["Hal", "Tindakan atau risiko"],
        rows: [
          ["Kematian", "Sampai 100 persen dalam 30 sampai 35 hari setelah tebar"],
          ["Benur", "SPF dan tes PCR"],
          ["Persiapan tambak", "Pengeringan, pengapuran, sterilisasi penuh"],
          ["Biosekuriti", "Saring air masuk, peralatan terpisah per petak"],
          ["Pakan", "Jangan berlebih, ikuti anco"],
          ["Udang mati", "Buang segera dan catat kematian harian"],
        ],
      },
    },
    {
      heading: "Apakah EMS bisa diobati?",
      body: [
        "Tidak ada obat yang terbukti untuk EMS/AHPND, jadi hentikan penyebaran, buang udang mati, dan perkuat biosekuriti.",
        "Kalau kamu curiga ada wabah, hentikan perpindahan air, udang, dan alat antar petak. Jangan buang air kolam yang dicurigai langsung ke saluran bersama karena airnya bisa membawa bakteri ke petak lain.",
        "Hubungi tenaga kesehatan udang atau laboratorium untuk pemeriksaan. Bahas panen dini dengan petugas setelah menilai ukuran udang dan risiko penyebaran. Setelah siklus ditutup, bersihkan dan lakukan sterilisasi penuh sebelum tebar berikutnya.",
        "Di Shrimply, catat kematian harian per kolam dan bandingkan tren yang dibaca Orson dengan jam kejadian serta hasil ukur DO. Lonjakan dalam 30 hari pertama setelah tebar adalah alasan untuk cek AHPND. Lonjakan sebelum subuh saat DO terukur rendah mengarahkan kamu untuk cek kekurangan oksigen. Pemeriksaan lab membantu memastikan dugaan AHPND.",
      ],
    },
  ],
  example: {
    title: "Contoh hitung dari 100.000 ekor benur",
    paragraphs: [
      "Kalau kamu tebar 100.000 ekor dan kematian akibat EMS/AHPND mencapai 100 persen dalam 30 sampai 35 hari setelah tebar, hitungannya 100.000 × 100 persen = 100.000 ekor hilang. Dari tebar itu tidak ada udang yang bisa dipanen untuk menutup biaya benur dan pakan awal.",
      "Mulai cek anco dan catat kematian sejak minggu pertama. Perubahan nafsu makan dan jumlah udang mati bisa memberi kamu waktu untuk memisahkan petak dan minta pemeriksaan sebelum kematian bertambah.",
    ],
  },
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat kematian harian, DO, dan pertumbuhan udang mu per kolam di Shrimply, dan Orson membantu membaca trennya. Coba gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Udang mati mendadak di awal siklus penyakit apa?",
      answer: "Kematian mendadak di awal siklus patut dicurigai sebagai EMS/AHPND. Cek hepatopankreas, ukur DO, tahan perpindahan air dan alat ke petak lain, lalu minta pemeriksaan sampel.",
    },
    {
      question: "Berapa persen udang bisa mati karena EMS/AHPND?",
      answer: "Kematian akibat EMS/AHPND bisa mencapai 100 persen dalam 30 sampai 35 hari setelah tebar, jadi kematian mendadak di awal siklus harus segera dicek.",
    },
    {
      question: "Apakah semua Vibrio berbahaya bagi udang?",
      answer: "Tidak semua Vibrio berbahaya. AHPND disebabkan oleh jenis Vibrio yang menghasilkan toksin tertentu. Jumlah Vibrio total yang tinggi di air atau dasar tambak bisa jadi sinyal untuk mengecek kondisi kolam, tetapi belum bisa memastikan AHPND atau berak putih.",
    },
    {
      question: "Bolehkah petak sebelah tetap ditebar saat ada EMS?",
      answer: "Tahan tebar baru sampai sumber penularan jelas, petak yang sakit sudah ditangani, dan persiapan tambak diulang dengan sterilisasi penuh.",
    },
  ],
  sources: [
    { ...emsResource.sources[0], title: "Lembar spesies udang vaname (Penaeus vannamei)" },
    { ...emsResource.sources[1], title: "Panduan penanganan AHPND, acuan waktu dan kematian" },
    { ...emsResource.sources[2], title: "Manual penyakit udang budidaya No. 16, edisi ketiga" },
    { ...emsResource.sources[3], title: "Studi Vibrio penyebab EMS dan AHPND" },
    { ...emsResource.sources[4], title: "Publikasi kesehatan hewan akuatik, termasuk penyakit vaname" },
  ],
};
