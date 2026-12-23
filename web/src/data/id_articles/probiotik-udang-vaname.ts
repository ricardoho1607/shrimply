import type { ResourceArticle } from "../resourceLibrary";
import { vannameiProbioticsBase } from "../vannameiProbiotics";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...vannameiProbioticsBase("/id", "Petambak menuangkan campuran probiotik cokelat dari ember di tepi kolam udang"),
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  title: "Bagaimana cara pakai probiotik untuk udang vaname?",
  seoTitle: "Probiotik Udang Vaname: Jenis, Dosis dan Cara Pakai",
  description: "Probiotik udang vaname bisa difermentasi dengan molase selama 24 jam jika labelnya mengarahkan begitu. Kenali Bacillus, Lactobacillus, dan cara baca dosis.",
  quickAnswer: "Probiotik Bacillus dan Lactobacillus untuk air tambak udang vaname difermentasi dengan molase selama 24 jam sebelum ditebar jika label produk mengarahkan begitu.",
  intro: "Setiap kali kamu pakai probiotik, catat nama produk, dosis sesuai label, lama fermentasi, dan tanggal aplikasi di catatan operasional pada log kualitas air kolam mu di Shrimply. Ukur oksigen terlarut (dissolved oxygen, DO) dan amonia sebelum dan sesudah aplikasi, pada jam yang sama. Bandingkan catatan tiap kolam untuk melihat apakah DO naik atau amonia turun. Catat juga perubahan pakan, aerasi, atau ganti air karena semuanya bisa mengubah hasil.",
  readTime: "4 menit baca",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  relatedFeature: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang vaname" },
  takeaways: [
    "Cek tujuan pemakaian, jenis bakteri, dan konsentrasinya pada label.",
    "Bandingkan DO dan amonia sebelum dan sesudah aplikasi.",
  ],
  keyTakeaways: [
    "Probiotik udang vaname yang umum dipakai adalah Bacillus dan Lactobacillus. Untuk produk air, fermentasi dengan molase 24 jam sebelum tebar jika label produk memintanya.",
    "Dosis mengikuti label produk, karena konsentrasi bakteri tiap produk berbeda.",
    "Probiotik yang sesuai bisa membantu menekan Vibrio, mengurai sisa pakan, dan mengendalikan amonia untuk menjaga kualitas air kolam mu.",
    "Kultur Bacillus untuk kolam bersalinitas sebaiknya memakai air laut bersih tanpa klorin aktif, salinitas dekat kolam, molase dan aerasi kuat sekitar 24 jam sesuai label.",
    "Probiotik dipakai untuk pencegahan dan tidak menggantikan antibiotik bila memang diperlukan untuk pengobatan.",
  ],
  sections: [
    {
      heading: "Apa fungsi probiotik untuk udang vaname?",
      body: [
        "Probiotik yang sesuai bisa membantu menekan Vibrio yang merugikan, mengurai sisa pakan, dan menjaga kualitas air tambak.",
        "Probiotik air bekerja di kolam mu. Bakteri baik bersaing dengan Vibrio untuk tempat dan makanan. Sebagian membantu mengurai bahan organik dan sebagian membantu mengendalikan amonia. Penguraian sisa pakan sendiri juga bisa melepas amonia, jadi tetap ukur [parameter kualitas air](/id/resources/vannamei-water-quality-parameters), terutama DO dan amonia.",
        "Probiotik pakan masuk bersama pakan untuk mendukung kesehatan usus udang mu. Keduanya dipakai untuk pencegahan dan pemeliharaan.",
      ],
    },
    {
      heading: "Jenis probiotik apa yang dipakai di tambak udang?",
      body: [
        "Bacillus dan Lactobacillus termasuk jenis bakteri yang umum dipakai sebagai probiotik untuk udang vaname.",
        "Sebagian jenis Bacillus menghasilkan enzim yang membantu mengurai sisa organik. Lactobacillus menghasilkan asam laktat dan sering dipakai untuk mendukung usus. Peran tiap jenis bisa berbeda, jadi cek tujuan pemakaian di label.",
        "Cari nama bakterinya dan jumlah CFU (colony-forming units) per gram atau mililiter. CFU memperkirakan jumlah bakteri hidup yang bisa membentuk koloni. Konsentrasi ini memberi tahu isi produk. Lihat petunjuk pemakaian untuk menentukan dosis.",
      ],
    },
    {
      heading: "Bagaimana cara fermentasi probiotik yang benar?",
      body: [
        "Fermentasi probiotik air dengan molase selama 24 jam sebelum ditebar jika label produk meminta cara itu.",
        "Gula dalam molase memberi bakteri sumber energi. Lama fermentasi memberi bakteri waktu untuk aktif dan berkembang biak. Produk yang petunjuknya langsung tebar bisa dipakai sesuai label.",
      ],
      ordered: true,
      items: [
        "Campur probiotik, molase, dan air bersih sesuai takaran di label.",
        "Tutup wadah dan atur aerasi sesuai petunjuk produk.",
        "Diamkan selama 24 jam jika itu waktu yang tertulis pada label.",
        "Tebar merata ke kolam mu sesuai petunjuk produk.",
      ],
    },
    {
      heading: "Bagaimana cara kultur Bacillus dengan air laut yang benar?",
      body: [
        "Bacillus bisa dikultur dengan air laut untuk kolam mu, asalkan produk komersialnya memang diarahkan untuk kultur dan labelnya mengizinkan cara ini. Bacillus toleran pada salinitas 0 sampai 35 ppt, jadi yang menentukan bukan air laut atau air tawar saja, melainkan salinitas air kultur yang dekat dengan salinitas kolam tujuan.",
        "Bakteri yang dikultur di air tawar lalu langsung ditebar ke kolam bersalinitas tinggi bisa mengalami syok osmotik, yaitu stres mendadak karena perbedaan salinitas yang besar. Karena itu, untuk kolam air payau atau air laut, kultur sejak awal dengan air laut bersih yang salinitasnya mendekati kolam mu, bukan air tawar lalu dipindah mendadak.",
        "Air kultur harus bersih dan tidak mengandung klorin aktif, karena klorin bisa membunuh bakteri yang sedang kamu kultur. Jangan pakai air keran berklorin. Molase menjadi sumber karbon atau makanan bakteri selama kultur, dan aerasi kuat selama kultur menjaga oksigen tetap tersedia untuk Bacillus.",
      ],
      ordered: true,
      items: [
        "Siapkan wadah bersih dan air laut bersih tanpa klorin aktif, dengan salinitas mendekati salinitas kolam mu.",
        "Masukkan probiotik Bacillus komersial sesuai dosis label dan molase sesuai takaran label. Jangan menebak dosis sendiri, karena konsentrasi tiap produk berbeda.",
        "Aerasi kuat dan terus-menerus selama kultur, wadah ditutup longgar dan ditaruh di tempat teduh.",
        "Kultur sekitar 24 jam, atau selama waktu yang tertulis pada label produk mu.",
        "Setelah kultur selesai, tebar merata ke kolam mu secepatnya sesuai petunjuk label. Jangan simpan hasil kultur lama-lama, karena bakteri aktif dan kualitas campuran bisa menurun.",
        "Ukur DO kolam mu sebelum dan sesudah aplikasi pada jam yang sama, lalu catat hasilnya.",
      ],
    },
    {
      heading: "Berapa dosis probiotik untuk tambak udang?",
      body: [
        "Dosis probiotik mengikuti label karena konsentrasi bakteri tiap produk berbeda.",
        "Kalau label menulis dosis per meter kubik air, pakai volume air kolam mu. Kalau label menulis dosis per kilogram pakan, pakai berat pakan yang akan dicampur.",
        "Seiring umur budidaya, sisa pakan dan kotoran bisa menumpuk sehingga beban organik naik. Cek [takaran pakan harian](/id/resources/vannamei-feeding-rate) dan hasil ukur air sebelum meninjau jadwal pemakaian. Tetap gunakan dosis sesuai label.",
      ],
      table: {
        caption: "Tabel panduan probiotik udang vaname",
        compact: true,
        columns: ["Hal", "Patokan"],
        rows: [
          ["Jenis bakteri", "Bacillus, Lactobacillus"],
          ["Fermentasi", "Dengan molase, 24 jam sebelum aplikasi jika label mengarahkan begitu"],
          ["Dosis", "Ikuti label karena konsentrasi tiap produk berbeda"],
          ["Fungsi", "Pencegahan dan pemeliharaan"],
          ["Antibiotik", "Hindari produk terlarang dan patuhi batas residu pasar tujuan"],
        ],
      },
    },
    {
      heading: "Apakah probiotik bisa menggantikan antibiotik?",
      body: [
        "Probiotik membantu pencegahan, tetapi tidak menggantikan pengobatan yang diperlukan saat udang sakit.",
        "Kiriman ekspor bisa ditolak kalau mengandung residu obat terlarang atau residu yang melebihi batas pasar tujuan. Kalau udang mu sakit atau kematian naik, minta petugas kesehatan ikan memeriksa penyebabnya dan cek aturan pasar tujuan sebelum memakai obat.",
      ],
    },
    {
      heading: "Catat dengan Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Catat aplikasi probiotik, dosis, dan hasil DO serta amonia per kolam di [Shrimply](/id/vannamei-shrimp-farming-app), dan Orson membantu membaca trennya. [Coba gratis hingga 10 kolam](/id/pricing).",
      ],
    },
  ],
  faqs: [
    {
      question: "Seberapa sering probiotik diberikan ke tambak?",
      answer: "Ikuti jadwal pada label selama siklus. Setelah ganti air atau saat sisa pakan dan kotoran bertambah, cek kualitas air dan petunjuk produk sebelum menambah aplikasi.",
    },
    {
      question: "Bolehkah probiotik dicampur ke pakan udang?",
      answer: "Boleh jika label mengizinkan pemakaian lewat pakan. Pakai cara tebar atau campur sesuai label. Untuk produk air yang meminta fermentasi dengan molase, ikuti waktu 24 jam jika tercantum.",
    },
    {
      question: "Apakah probiotik aman untuk udang vaname?",
      answer: "Produk Bacillus atau Lactobacillus untuk vaname bisa dipakai sebagai pencegahan jika kamu mengikuti label. Pantau DO dan amonia setelah aplikasi untuk melihat respons kolam mu.",
    },
    {
      question: "Apakah Bacillus bisa dikultur dengan air laut?",
      answer: "Bisa, jika produk komersialnya diarahkan untuk kultur dan label mengizinkan. Pakai air laut bersih tanpa klorin aktif dengan salinitas dekat kolam mu, tambah molase sesuai label, aerasi kuat sekitar 24 jam, lalu tebar merata secepatnya. Hindari kultur di air tawar lalu langsung tebar ke kolam bersalinitas tinggi karena bakteri bisa syok osmotik.",
    },
  ],
};
