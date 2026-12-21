import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  slug: "shrimp-pond-water-colour-algae",
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorHref: "/id/about",
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  title: "Warna Air Tambak Udang Vaname: Arti Hijau dan Keruh",
  seoTitle: "Warna Air Tambak Udang Vaname: Arti Hijau dan Keruh",
  heading: "Warna air tambak udang yang bagus itu seperti apa?",
  description: "Warna air tambak udang yang bagus: hijau plankton dengan kecerahan 30-40 cm. Air merah atau hitam tanda bahaya. Cek arti tiap warna dan cara mengatasinya.",
  quickAnswer: "Warna air tambak udang yang bagus adalah hijau dari fitoplankton dengan kecerahan (transparansi) 30-40 cm.",
  readTime: "13 menit baca",
  tags: [
    "warna air tambak udang",
    "fitoplankton tambak udang",
    "alga tambak udang",
    "sianobakteri",
    "alga crash",
    "oksigen terlarut",
  ],
  publishedAt: "2026-08-28",
  image: {
    src: "/resources/images/shrimp-pond-water-colour-algae-infographic.jpg",
    alt: "Infografis Shrimply membandingkan warna air tambak udang hijau, cokelat kekuningan, hijau-biru, dan hijau tua disertai panduan pemantauannya",
    width: 1672,
    height: 941,
  },
  updatedAt: "2026-11-30",
  relatedFeature: { label: "Software Pemantauan Kualitas Air", href: "/id/features/water-quality-monitoring" },
  takeaways: [
    "Pakai warna air sebagai petunjuk awal, lalu ukur kondisi kolam mu.",
    "Kalau warna air berubah cepat, segera cek DO, pH, kecerahan Secchi, amonia, dan nitrit.",
    "Cek jenis plankton dengan mikroskop sebelum mempertimbangkan bahan kimia.",
  ],
  keyTakeaways: [
    "Warna air tambak udang yang bagus adalah hijau stabil dari fitoplankton, dengan kecerahan Secchi 30–40 cm saat oksigen terlarut (DO) dan pH stabil.",
    "Ukur kecerahan tiap pagi di titik yang sama supaya hasil kolam mu bisa dibandingkan.",
    "Kalau warna air berubah cepat, segera cek DO, pH, kecerahan Secchi, amonia, dan nitrit.",
    "Cek jenis plankton dengan mikroskop sebelum mempertimbangkan bahan kimia karena satu warna bisa punya beberapa penyebab.",
  ],
  sections: [
    {
      heading: "Warna air tambak apa yang bagus untuk udang vaname?",
      body: [
        "Air hijau dari fitoplankton dengan kecerahan 30-40 cm adalah kondisi yang bagus untuk udang vaname.",
        "Untuk cek kecerahan kolam mu, turunkan cakram Secchi perlahan sampai cakram tepat hilang dari pandangan. Baca kedalaman di tali dari permukaan air. Ukur pagi hari di titik yang sama dengan kondisi cahaya yang mirip.",
        "Ini cara membaca hasilnya kalau warna air terutama berasal dari plankton. Di bawah 30 cm, plankton kemungkinan terlalu padat. Cek DO sebelum fajar dan pH sore, nyalakan aerasi penuh kalau DO turun, dan kurangi pakan kalau masih tersisa di anco. Pada 30-40 cm, pertahankan pengelolaan kalau warna, DO, dan respons makan stabil. Di atas 40 cm, plankton kemungkinan terlalu tipis. Kalau air mendadak bening, cek DO, amonia, dan nitrit karena plankton bisa baru saja mati massal. Kalau beningnya bertahap dan udang mu normal, pantau trennya setiap hari tanpa menambah pakan untuk mengejar warna.",
        "Fitoplankton adalah alga kecil yang melayang di air. Saat kena cahaya, fitoplankton membuat oksigen dan mengambil karbon dioksida, sehingga DO (oksigen terlarut) dan pH naik. Jumlah plankton yang stabil membantu menahan lonjakan di siang hari. Fitoplankton juga bisa jadi pakan alami untuk udang muda dan mengurangi cahaya yang mencapai dasar, sehingga lumut dasar lebih sulit tumbuh. Malam hari plankton ikut memakai oksigen, jadi cek DO sebelum fajar, saat biasanya paling rendah. Bandingkan hasilnya dengan [acuan kualitas air udang vaname](/id/resources/vannamei-water-quality-parameters).",
      ],
    },
    {
      heading: "Air tambak coklat teh artinya apa?",
      body: [
        "Air coklat teh biasanya berasal dari diatom dan umumnya masih aman selama kecerahan tetap 30-40 cm.",
        "Diatom adalah jenis alga yang bisa jadi pakan alami. Warna coklat teh yang merata dan stabil bisa berasal dari diatom. Cek dengan mikroskop kalau kamu perlu memastikan jenis planktonnya, karena alga lain juga bisa membuat air coklat.",
        "Kalau warna coklat muncul setelah hujan mengikis tanggul atau arus kincir mengaduk dasar, cek apakah partikel tanah mengendap dalam sampel air. Perbaiki sumber erosi dan arahkan arus supaya dasar kolam mu tidak terus teraduk. Kalau warna coklatnya dari diatom yang stabil, lanjutkan pemantauan DO, pH, dan kecerahan.",
      ],
    },
    {
      heading: "Air tambak merah atau hitam apakah berbahaya?",
      body: [
        "Ya, air merah atau hitam adalah tanda bahaya, biasanya plankton mati massal atau bahan organik berlebih, dan harus segera ditangani.",
        "Kurangi pakan, jalankan aerasi semaksimal mungkin, dan sipon endapan tanpa mengaduk dasar. Ganti sebagian air jika perlu dan hanya kalau air tandon aman. Ukur DO sekarang dan cek lagi sebelum fajar. Saat plankton mati, bakteri memakai oksigen untuk menguraikannya, sementara kolam kehilangan sebagian pasokan oksigen dari fotosintesis.",
        "Warna merah atau coklat kemerahan juga bisa berasal dari alga berpigmen seperti dinoflagellata. Cek udang mu, bau air, buih, dan perubahan warna. Pakai mikroskop atau minta bantuan laboratorium kalau udang stres atau kematian bertambah.",
      ],
    },
    {
      heading: "Air tambak keruh harus bagaimana?",
      body: [
        "Air keruh harus dicek penyebabnya, lumpur teraduk, plankton mati, atau pakan berlebih, lalu ditangani dengan sipon, ganti air sebagian, dan pengurangan pakan.",
        "Catat warna, kecerahan, dan perubahan kolam mu tiap hari supaya kamu bisa [membaca tren kualitas air](/id/resources/water-quality-trends) bersama data DO, pH, dan pakan. Cocokkan tindakan dengan tanda yang kamu temukan.",
        "[Bagaimana cara mengatasi plankton drop di tambak udang?](/id/resources/plankton-drop-tambak-udang-vaname)",
      ],
      items: [
        "Lumpur teraduk. Cek kondisi setelah hujan, tanggul yang terkikis, dan arus kincir yang mengenai dasar. Atur arah arus tanpa mengurangi aerasi dan sipon endapan yang bisa dibuang dengan aman.",
        "Plankton mati massal. Kalau air mendadak bening atau keruh susu setelah sebelumnya pekat, ukur DO, amonia, dan nitrit. Maksimalkan aerasi, sipon bahan organik, dan pertimbangkan ganti air sebagian kalau pasokannya aman.",
        "Pakan berlebih. Cek sisa di anco dan lumpur di saluran buang. Kurangi porsi sesuai nafsu makan dan biomassa terkini. Sipon sisa pakan supaya pembusukannya tidak terus memakai oksigen.",
      ],
    },
    {
      heading: "Apa arti tiap warna air tambak?",
      body: [
        "Pakai warna air kolam mu untuk memilih apa yang perlu dicek, karena satu warna bisa punya beberapa penyebab.",
      ],
      table: {
        columns: ["Warna air", "Kemungkinan indikasi", "Potensi manfaat atau risiko", "Langkah pengecekan selanjutnya"],
        rows: [
          ["Hijau stabil", "Fitoplankton hijau atau campuran", "Kondisi yang bagus jika kecerahan 30-40 cm dan DO serta pH stabil", "Cek DO sebelum fajar, pH sore, dan kecerahan Secchi"],
          ["Hijau kecokelatan", "Fitoplankton campuran atau partikel tanah yang melayang", "Warna ini bisa muncul di kolam yang stabil. Periksa lebih lanjut jika warna berubah cepat atau air makin pekat.", "DO menjelang fajar, pH pagi dan sore, serta tren kecerahan"],
          ["Hijau kekuningan", "Campuran alga hijau, sianobakteri, atau partikel tersuspensi", "Bisa normal atau menandakan adanya transisi pergantian dominasi alga", "Bandingkan perubahan warna selama beberapa hari dan amati di bawah mikroskop"],
          ["Coklat teh", "Kemungkinan diatom atau partikel tanah", "Umumnya aman jika berasal dari diatom, kecerahan 30-40 cm, dan kondisi stabil", "Cek endapan dalam sampel dan pastikan jenis plankton dengan mikroskop bila perlu"],
          ["Cokelat", "Kemungkinan diatom, dinoflagellata, atau plankton campuran", "Bisa menguntungkan atau berbahaya tergantung pada jenis spesies dan kepadatannya", "Identifikasi mikroskopis, tren oksigen terlarut (DO), dan pH"],
          ["Hijau kebiruan (Blue-green)", "Kemungkinan sianobakteri (alga hijau-biru)", "Beberapa spesies menghasilkan bau tanah/amis, menurunkan kualitas air, atau melepaskan toksin", "Periksa lapisan buih/lendir di permukaan (scum) dan lakukan uji mikroskopis atau laboratorium"],
          ["Hijau tua / pekat", "Blooming fitoplankton yang sangat padat", "Risiko tinggi lonjakan pH sore, penurunan kritis DO dini hari, dan keruntuhan alga (crash)", "DO sebelum matahari terbit, pH saat fajar dan sore hari, serta kecerahan Secchi disk"],
          ["Merah atau cokelat kemerahan", "Alga berpigmen, termasuk kemungkinan dinoflagellata", "Beberapa spesies dapat mengiritasi insang atau meracuni udang", "Identifikasi mikroorganisme sebelum menentukan tindakan perlakuan"],
          ["Hitam", "Bisa terkait bahan organik berlebih atau lumpur dasar yang membusuk", "Pembusukan memakai oksigen dan bisa bikin udang stres", "Cek DO segera, periksa lumpur, dan jalankan langkah darurat"],
          ["Bening", "Kepadatan plankton rendah, terjadi alga crash, atau pengendapan partikel berat", "Produktivitas alami menurun; perubahan mendadak sering mendahului krisis oksigen atau lonjakan amonia", "Oksigen terlarut, amonia, nitrit, dan riwayat perubahan warna beberapa hari terakhir"],
          ["Keruh susu atau keputihan", "Kematian massal alga, ledakan bakteri, partikel lempung, atau bahan organik tersuspensi", "Indikasi proses pembusukan aktif yang menguras pasokan oksigen", "Oksigen terlarut, amonia, bau air, kondisi lumpur dasar, dan uji mikroskopis"],
          ["Kecerahan Secchi ideal", "30-40 cm", "Target praktis saat plankton memberi warna air", "Cek penyebab kekeruhan sebelum menafsirkan kepadatan plankton"],
        ],
      },
    },
    {
      heading: "Angka kualitas air apa yang perlu kamu cek?",
      body: [
        "Pakai kecerahan 30-40 cm sebagai target praktis, lalu cek DO dan pH untuk melihat apakah kolam mu tetap stabil.",
      ],
      table: {
        columns: ["Parameter", "Acuan praktis", "Tanda peringatan / bahaya", "Konteks penting"],
        rows: [
          ["Oksigen terlarut (DO)", "Di atas 4 mg/L", "DO sebelum fajar turun atau udang stres", "Kebutuhan berubah sesuai biomassa, suhu, dan salinitas"],
          ["pH", "7,5-8,5 dengan perubahan harian kurang dari 0,5", "pH sore mendekati 9,0 atau melebihi 9,5", "Bandingkan hasil pagi dan sore"],
          ["Kecerahan Secchi", "30-40 cm", "Kurang dari 30 cm bisa berarti plankton terlalu padat. Di atas 40 cm bisa berarti plankton terlalu tipis.", "Tafsir ini berlaku saat plankton memberi warna air, karena lumpur juga mengurangi kecerahan"],
          ["Warna air", "Stabil dari hari ke hari", "Warna mendadak berubah, bening, atau berbuih", "Cek di titik dan waktu yang sama setiap hari"],
        ],
      },
    },
    {
      heading: "Apa arti air hijau kebiruan dan berbuih?",
      body: [
        "Air hijau kebiruan, lapisan lendir di permukaan, atau bau tanah bisa menandakan sianobakteri, yang sering disebut alga hijau-biru. Air hangat, cahaya kuat, sirkulasi lemah, dan nutrien yang tidak seimbang bisa mendukung pertumbuhannya.",
        "Sebagian genus sianobakteri (seperti Microcystis atau Oscillatoria) mampu memproduksi toksin berbahaya bagi udang dan mencemari cita rasa daging (off-flavor). Namun, pengamatan warna semata belum membuktikan adanya racun. Segera lakukan pengujian mikroskopis atau analisis laboratorium jika udang mengalami stres berat atau mortalitas.",
      ],
    },
    {
      heading: "Tanda apa yang berarti air kolam mulai berbahaya?",
      body: [
        "Waspadai warna yang berubah mendadak, bau busuk, DO dini hari yang terus turun, atau udang mu yang mulai naik ke permukaan.",
      ],
      items: [
        "Warna air berubah sangat drastis, mendadak bening, atau membentuk lapisan buih pekat (scum) di permukaan.",
        "Air tambak mengeluarkan bau busuk, bau tanah menyengat, atau aroma aneh lainnya.",
        "Kecerahan Secchi turun cepat atau jadi kurang dari 30 cm, atau selisih pH pagi dan sore lebih dari 0,5.",
        "Kadar oksigen terlarut (DO) dini hari terus menurun dari hari ke hari.",
        "Nafsu makan di anco menurun drastis, atau udang berkerumun di dekat kincir dan tepi pematang.",
        "Udang terlihat berenang menggantung di permukaan air pada siang hari atau terjadi peningkatan angka kematian.",
        "Blooming alga mulai rontok atau mati massal setelah beberapa hari berturut-turut cuaca mendung/hujan.",
      ],
    },
    {
      heading: "Apa yang perlu kamu cek kalau warna air berubah?",
      body: [
        "Cek pakan, lumpur, arus, cuaca, dan air tandon untuk mencari perubahan yang terjadi sebelum warna air bergeser.",
      ],
      ordered: true,
      items: [
        "Cek sisa pakan di anco, biomassa dari hasil sampling, dan lumpur di saluran buang. Kalau pakan terus tersisa, hitung ulang porsinya.",
        "Cek amonia, nitrit, dan fosfat. Lihat lagi catatan pupuk dan pakan beberapa hari terakhir untuk mencari sumber nutrien berlebih.",
        "Kalau jenis plankton mulai bergeser, cek dengan mikroskop dan bahas hasilnya dengan teknisi sebelum mengubah pasokan nutrien.",
        "Cek saluran buang tengah. Lumpur hitam dengan bau telur busuk bisa menandakan bagian dasar kolam kekurangan oksigen.",
        "Cek sudut kolam yang tidak kena arus kincir, tempat buih terkumpul, dan bagian air yang warnanya berbeda.",
        "Saat cuaca panas terik, bandingkan warna air, pH sore, dan DO selama beberapa hari.",
        "Sebelum memasukkan air tandon, cek alga, partikel lumpur, dan risiko masuknya penyakit.",
        "Setelah hujan lebat, ukur salinitas dan DO di beberapa kedalaman. Air hujan tawar bisa membentuk lapisan di permukaan dan mengganggu plankton.",
      ],
    },
    {
      heading: "Apa yang harus kamu lakukan saat kondisi air memburuk cepat?",
      body: [
        "Utamakan oksigen untuk udang mu, lalu cari penyebab perubahan air sambil memantau respons udang.",
      ],
      ordered: true,
      items: [
        "Ukur oksigen terlarut sebelum fajar. Maksimalkan seluruh kincir aerasi jika kadar DO turun atau udang tampak stres, dan lanjutkan pemantauan berkala hingga parameter dan perilaku udang stabil.",
        "Ukur pH pagi dan sore hari. Kalau air pekat dan pH sore naik tajam, fotosintesis mungkin terlalu kuat. Selisih pH pagi dan sore yang makin lebar menandakan kondisi mulai berubah.",
        "Periksa anco dan biomassa. Sesuaikan porsi pakan berikutnya berdasarkan sisa pakan di anco, kondisi fisik udang, dan biomassa terkini, jangan hanya berpatokan pada rencana pakan tertulis sebelumnya.",
        "Periksa lumpur dasar dan alga yang mati. Buang endapan bahan organik mati melalui sifon atau central drain secara hati-hati bila sistem kolam memungkinkan, tanpa mengaduk sedimen beracun ke kolom air.",
        "Konfirmasi jenis fitoplankton dominan melalui pemeriksaan mikroskop atau laboratorium rujukan saat terjadi perubahan warna mendadak, timbul busuk/scum, atau kondisi udang terganggu.",
        "Evaluasi kelayakan air pengganti. Lakukan pergantian air hanya jika sumber air di tandon aman, terfiltrasi baik, dan memenuhi kaidah biosekuriti, serta hindari perubahan drastis pada suhu, salinitas, atau pH.",
        "Segera hubungi ahli kesehatan hewan akuatik jika kematian udang terus berlanjut, udang tetap stres, atau terdapat kecurigaan infeksi patogen menular.",
      ],
      note: "Cek penyebab perubahan warna sebelum menambah produk apa pun. Kalau alga pekat mati sekaligus, bakteri memakai banyak oksigen saat menguraikannya. Ikuti aturan setempat dan arahan teknisi sebelum memakai bahan kimia.",
    },
    {
      heading: "Bagaimana cara bikin air tambak hijau kecoklatan yang stabil?",
      body: [
        "Beri pakan sesuai biomassa terkini dan hasil cek anco, cukupkan aerasi, sipon lumpur, dan pantau kecerahan menuju 30-40 cm dari hari ke hari.",
        "Pakan yang habis dimakan membantu menjaga pasokan nutrien lebih stabil. Sisa pakan dan lumpur yang membusuk memakai oksigen dan melepas nutrien yang bisa bikin plankton tumbuh terlalu cepat. Aerasi memasok oksigen saat gelap dan membantu arus membawa kotoran ke tempat sipon.",
        "Kalau perlu ganti air, ganti sebagian saja dari tandon yang aman dan tersaring. Cek dulu suhu, salinitas, dan pH supaya perubahan mendadak tidak bikin udang mu stres atau plankton rontok. Utamakan tren warna, kecerahan, dan DO yang stabil sebelum mencoba mengubah warna air.",
      ],
    },
    {
      heading: "Bagaimana cara menjaga plankton sepanjang siklus?",
      body: [
        "Jaga pakan, aerasi, pembuangan lumpur, dan kualitas air tandon secara rutin supaya DO dan nutrien di kolam mu lebih stabil.",
      ],
      items: [
        "Sesuaikan pakan dengan biomassa terbaru dan cek anco secara rutin.",
        "Pastikan kapasitas kincir aerasi dan pola arus sirkulasi memadai seiring pertambahan biomassa udang.",
        "Bersihkan dan buang endapan lumpur secara rutin antar siklus maupun selama pemeliharaan sesuai desain konstruksi tambak.",
        "Pantau tren akumulasi nutrien terlarut dan bahan organik secara berkala.",
        "Lindungi kualitas air intake melalui filtrasi fisik, kolam tandon pengendapan, dan sterilisasi biosekuriti.",
        "Cek alkalinitas, yaitu kemampuan air menahan perubahan pH. Minta panduan teknisi kalau nilainya perlu diperbaiki.",
        "Bandingkan data parameter harian yang sedang berjalan dengan riwayat siklus budidaya yang sukses sebelumnya.",
        "Lakukan pemeriksaan mikroskopis secara berkala ketika komposisi komunitas plankton mulai bergeser.",
        "Dokumentasikan dinamika cuaca, curah hujan, pergantian air, dan perubahan warna air kolam secara teratur.",
      ],
    },
    {
      heading: "Kapan kamu perlu cek warna air dan kualitas air?",
      body: [
        "Cek warna dan kecerahan tiap pagi di titik yang sama, dan tambah frekuensi cek kalau air berubah cepat atau udang mu terlihat stres.",
      ],
      table: {
        columns: ["Parameter pemantauan", "Waktu pengecekan yang disarankan", "Kondisi yang menuntut pengecekan lebih sering"],
        rows: [
          ["Oksigen terlarut (DO)", "Sebelum fajar dan sore hari, setiap hari", "Blooming pekat, cuaca mendung, peningkatan dosis pakan, atau udang stres"],
          ["pH", "Saat matahari terbit dan sore hari, setiap hari", "Perubahan warna air yang cepat atau fluktuasi harian melebihi 0,5"],
          ["Warna air", "Tiap pagi di titik yang sama", "Warna berubah mendadak"],
          ["Kecerahan Secchi", "Tiap pagi dengan kondisi cahaya yang mirip", "Air makin gelap atau DO sebelum fajar turun"],
          ["Respons pakan di anco", "Pada setiap jadwal kontrol anco", "Nafsu makan menurun atau kondisi air kolam tidak stabil"],
          ["Mortalitas dan perilaku udang", "Minimal satu kali sehari secara rutin", "Tampak gejala stres, udang berenang menggantung, atau kecurigaan penyakit"],
          ["Alkalinitas", "Sesuai jadwal rutin manajemen kualitas air tambak", "Setelah hujan lebat atau saat pH harian berfluktuasi lebar"],
          ["Amonia (TAN/NH3) dan nitrit (NO2)", "Sesuai jadwal monitoring berkala tambak", "Terjadi algae crash, pakan berlebih di anco, atau mortalitas meningkat"],
          ["Identifikasi plankton (mikroskop)", "Secara berkala jika fasilitas tersedia", "Muncul buih scum, bau menyengat, perubahan warna tiba-tiba, atau air tidak kunjung stabil"],
        ],
      },
    },
    {
      heading: "Kapan kamu perlu menghubungi ahli atau laboratorium?",
      body: [
        "Hubungi ahli kalau udang mu terus mati, tetap naik ke permukaan meski aerasi sudah penuh, atau air kolam terus memburuk. Siapkan catatan kualitas air, pakan, kematian, dan cuaca, lalu ikuti petunjuk laboratorium untuk mengambil sampel.",
      ],
      items: [
        "Kematian udang terus berlanjut atau jumlahnya kian bertambah.",
        "Udang tetap berenang menggantung di permukaan air meskipun aerasi kincir telah dimaksimalkan.",
        "Blooming alga hijau-biru (BGA), alga merah, atau penampakan warna abnormal bertahan lama dan sulit dikendalikan.",
        "Terbentuk lapisan lendir/scum tebal di permukaan atau timbul bau busuk yang kuat.",
        "Air kolam berulang kali mengalami keruntuhan alga (crash) atau parameter kualitas air tidak kunjung membaik.",
        "Terdapat kecurigaan kuat adanya paparan mikotoksin/algotoksin atau serangan penyakit menular.",
      ],
    },
    {
      heading: "Catat dengan Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Catat warna air, kecerahan Secchi, pakan, dan DO per kolam di [Shrimply](https://www.shrimplytech.com/id/vannamei-shrimp-farming-app), dan Orson membantu membaca trennya. [Coba gratis hingga 10 kolam](https://www.shrimplytech.com/id/pricing).",
      ],
    },
  ],
  checklist: [],
  faqs: [
    {
      question: "Warna air apa yang paling ideal untuk tambak udang?",
      answer: "Air hijau dari fitoplankton dengan kecerahan 30-40 cm adalah target yang bagus. Kalau air coklat teh karena diatom, kondisi juga umumnya aman selama kecerahan tetap 30-40 cm dan DO serta pH stabil.",
    },
    {
      question: "Apakah air tambak hijau pekat bagus?",
      answer: "Tidak. Air hijau pekat bisa membuat DO turun sebelum fajar karena plankton ikut memakai oksigen di malam hari.",
    },
    {
      question: "Bagaimana cara mengukur kecerahan air tambak?",
      answer: "Turunkan cakram Secchi sampai tepat hilang dari pandangan, lalu catat kedalamannya dari permukaan air. Target kecerahan 30-40 cm.",
    },
    {
      question: "Apa penyebab munculnya alga hijau-biru (blue-green algae) di tambak?",
      answer: "Suhu air yang hangat, penetrasi sinar matahari yang kuat, penumpukan nutrien terlarut, dan sirkulasi air yang kurang merata dapat memicu dominasi sianobakteri. Komposisi spesies dan kondisi lingkungan tambak menentukan seberapa besar risiko toksin yang ditimbulkan.",
    },
    {
      question: "Bagaimana cara petambak mengendalikan blooming alga secara aman?",
      answer: "Mulailah dengan mengevaluasi oksigen terlarut, memaksimalkan aerasi kincir, memantau fluktuasi pH, membatasi pakan, menyifon endapan lumpur dasar, serta mengidentifikasi jenis plankton. Pertimbangkan pergantian air atau perlakuan lain hanya setelah memastikan aspek biosekuriti, kondisi udang, dan petunjuk teknis yang tepat.",
    },
    {
      question: "Apa yang terjadi saat alga di tambak mendadak mati (algae crash)?",
      answer: "Air kolam biasanya mendadak berubah menjadi bening atau keruh keputihan seperti susu. Proses penguraian bangkai sel alga oleh bakteri akan menguras habis oksigen terlarut serta memicu lonjakan amonia dan beban bahan organik.",
    },
    {
      question: "Bagaimana algae crash memengaruhi kadar oksigen terlarut (DO)?",
      answer: "Kolam kehilangan pasokan oksigen dari fotosintesis siang hari, sementara dekomposisi bakteri menyerap oksigen dalam jumlah masif. Titik DO terendah dan paling mematikan bagi udang umumnya terjadi menjelang fajar.",
    },
    {
      question: "Apakah diatom bermanfaat bagi tambak udang?",
      answer: "Diatom adalah pakan alami yang sangat bernutrisi dan mendukung perkembangbiakan zooplankton. Kendati demikian, warna air cokelat semata belum bisa memastikan bahwa diatom yang mendominasi kolam tanpa uji mikroskop.",
    },
    {
      question: "Bagaimana cara mengidentifikasi alga yang berbahaya bagi udang?",
      answer: "Gunakan pemeriksaan mikroskop dan, jika dicurigai ada paparan racun alga, kirimkan sampel ke laboratorium pengujian. Warna air dan aroma tidak sedap hanyalah sinyal peringatan awal, bukan bukti konfirmasi definitif.",
    },
    {
      question: "Kapan warna air tambak harus dicek?",
      answer: "Cek warna dan kecerahan air setiap hari, idealnya pagi, di titik yang sama dengan kondisi cahaya yang mirip.",
    },
  ],
  sources: [
    {
      title: "Penaeus vannamei Species Fact Sheet",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices for Shrimp Farming",
      publisher: "Marine Products Export Development Authority",
      url: "https://mpeda.gov.in/?page_id=728",
    },
    {
      title: "Australian Prawn Farming Manual",
      publisher: "Australian Centre for International Agricultural Research",
      url: "https://www.aciar.gov.au/sites/default/files/legacy/node/737/Australian%20prawnfarming%20manual%20final.pdf",
    },
    {
      title: "Manual on Pond Culture of Penaeid Shrimp: Indicators of Problems in a Pond",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/4/ac006e/AC006E11.htm",
    },
    {
      title: "Shrimp Culture: Pond Design, Operation and Management , Water Quality",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/4/AC210E/AC210E09.htm",
    },
    {
      title: "Cyanobacteria (Blue-Green Algae) and Water Quality",
      publisher: "Australian Government",
      url: "https://www.waterquality.gov.au/issues/blue-green-algae",
    },
    {
      title: "Characterising and Managing Harmful Algal Blooms That Cause Production Loss on Australian Prawn Farms",
      publisher: "Queensland Department of Agriculture and Fisheries",
      url: "https://era.dpi.qld.gov.au/id/eprint/6101/",
    },
    {
      title: "Co-Occurrence of White Shrimp Mortalities and Microcystin Toxin in a Shrimp Facility",
      publisher: "Aquaculture",
      url: "https://doi.org/10.1016/j.aquaculture.2006.08.037",
    },
  ],
};
