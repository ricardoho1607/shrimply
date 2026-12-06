import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID, defaultNutritionReviewerID } from "./metadata";

export const article: ResourceArticle = {
  slug: "vannamei-feeding-rate",
  section: "Pakan dan Inventaris",
  label: "Manajemen Pakan",
  author: defaultResourceAuthorID,
  reviewer: defaultNutritionReviewerID,
  title: "Tabel Pakan Udang Vaname & Kalkulator Pakan Harian",
  description:
    "Lihat tabel persentase pakan berdasarkan bobot udang vaname. Gunakan kalkulator untuk menghitung takaran pakan harian dari biomassa kolam.",
  readTime: "9 menit baca",
  tags: [
    "persentase pakan udang vaname",
    "tabel pakan udang vaname",
    "tabel persentase pakan udang vaname",
    "kalkulator pakan udang",
    "pakan harian udang vaname",
    "persentase pakan berdasarkan bobot tubuh",
    "persentase pakan udang",
    "kebutuhan pakan vaname",
    "cara hitung pakan udang",
    "kontrol anco udang",
    "manajemen pakan tambak",
    "frekuensi pakan harian",
  ],
  publishedAt: "2026-08-31",
  image: {
    src: "/resources/images/vannamei-feeding-rate-calculator-infographic-id.png",
    alt: "Cara memperkirakan biomassa, menghitung pakan harian, membagi ransum, dan memeriksa takaran awal dengan anco, penimbangan, dan kualitas air",
    width: 1672,
    height: 941,
  },
  updatedAt: "2026-11-15",
  relatedFeature: { label: "Pengelolaan Pakan dan Stok", href: "/id/features/feed-inventory" },
  takeaways: [
    "Kalkulator pakan menggunakan kurva pembesaran terintegrasi Shrimply mulai dari ABW 1,65 g; angka ini adalah takaran awal yang perlu diperiksa di kolam.",
    "Pakan harian (kg) = biomassa riil (kg) × persentase pakan (%) ÷ 100.",
    "Jika biomassa diestimasi dari tebar benur, kurangi total panen parsial kumulatif setelah menerapkan estimasi tingkat kelangsungan hidup (SR).",
    "Konfirmasikan setiap hasil perhitungan ransum dengan pemeriksaan beberapa anco, data penimbangan bobot rata-rata dan mortalitas terkini, parameter kualitas air, serta tabel pakan dari produsen.",
  ],
  keyTakeaways: [
    "Pakai tabel pakan udang vaname untuk hitung jatah awal di kolam mu. Contohnya, biomassa 3.000 kg dengan takaran 3,3% menghasilkan 99 kg pakan per hari.",
    "Di tabel, patokan awal untuk udang dengan bobot rata-rata 1,65–3,0 g adalah 6,5% dari biomassa per hari.",
    "Sebelum kamu ubah jatah, cek beberapa anco karena hasil hitung belum tentu sama dengan nafsu makan udang mu.",
  ],
  faqs: [
    {
      question: "Berapa persentase pakan yang direkomendasikan untuk udang vaname?",
      answer:
        "Tidak ada satu angka persentase tunggal yang aman untuk seluruh kondisi kolam. Kalkulator Shrimply menggunakan kurva dasar pembesaran yang menurun dari 6,5% biomassa per hari pada bobot 1,65–3 g ABW hingga 2,1% pada bobot di atas 33 g. Namun, ransum akhir tetap bergantung pada akurasi estimasi biomassa, formulasi pakan, pakan alami, suhu air, kadar oksigen terlarut (DO), serta respons nafsu makan riil di anco.",
    },
    {
      question: "Bagaimana cara menghitung pakan harian untuk udang vaname?",
      answer:
        "Kalikan biomassa riil kolam dengan persentase pakan lalu bagi 100: Pakan harian (kg) = biomassa (kg) × persentase pakan (%) ÷ 100. Sebagai contoh, biomassa 3.000 kg dengan persentase pakan acuan 3,3% menghasilkan pakan 99 kg/hari sebelum penyesuaian kontrol anco dan kualitas air.",
    },
    {
      question: "Berapa kali frekuensi pemberian pakan udang vaname per hari?",
      answer:
        "Jadwal operasional tambak komersial umumnya membagi pakan harian menjadi 3 hingga 5 kali pemberian. Frekuensi ini bergantung pada ukuran udang, ketahanan stabilitas air pelet, metode pemberian pakan (manual atau alat pemberi pakan otomatis), ketersediaan tenaga kerja, dan kondisi kolam. Gunakan tabel produsen pakan dan SOP tambak sebagai jadwal awal, lalu evaluasi hasil kontrol anco dan kurva pertumbuhan sebelum merombak frekuensi.",
    },
    {
      question: "Berapa porsi pakan yang harus diletakkan di anco?",
      answer:
        "Kalkulator ini menggunakan nilai standar 1,2% dari total porsi setiap pemberian pakan yang dibagi rata ke seluruh anco, namun angka ini dapat disesuaikan dengan SOP tambak masing-masing. Berbagai literatur komersial merekomendasikan persentase anco yang bervariasi sesuai ukuran udang (umumnya 0,8%–2,0%), sehingga kunci utamanya adalah menjaga konsistensi metode dan membaca tren perubahan nafsu makan, bukan memperlakukan satu angka persentase sebagai aturan mutlak.",
    },
    {
      question: "Berapa lama waktu tunggu sebelum memeriksa anco pakan?",
      answer:
        "Waktu kontrol anco yang lazim diterapkan adalah sekitar 2,5 jam untuk udang pada fase juvenil awal, 1,5–2,0 jam pada pertengahan fase pembesaran, dan 1,0–1,5 jam untuk udang berukuran besar (>15 g). Selaraskan durasi kontrol dengan daya tahan pelet terhadap pelunakan air, ukuran udang, metode sebar pakan, serta SOP baku di tambak Anda.",
    },
    {
      question: "Bagaimana suhu air dan oksigen terlarut memengaruhi persentase pakan udang?",
      answer:
        "Suhu air dan oksigen terlarut (DO) mengendalikan laju metabolisme serta nafsu makan udang secara langsung, namun respons udang berubah tergantung ukuran tubuh dan kecepatan fluktuasi parameter tersebut. Jika kadar DO berada di bawah target aman tambak (<4 mg/L) atau sedang anjlok, tunda atau kurangi porsi pakan, maksimalkan aerasi kincir air, dan ukur ulang sebelum memberikan pakan kembali; jangan hanya mengandalkan potongan persentase tebakan semata.",
    },
    {
      question: "Apakah Shrimply menghitung persentase pakan dan estimasi biomassa secara otomatis?",
      answer:
        "Ya. Shrimply mengkalkulasi metrik kolam secara otomatis dari data tebar benur, angka kematian (mortalitas), panen parsial kumulatif, pengukuran bobot rata-rata (MBW), dan riwayat log pakan harian menggunakan kurva persentase pakan yang sama persis dengan kalkulator ini. Ketika data historis mencukupi, sistem dapat menampilkan indikasi ketidaksesuaian rasio pakan terhadap biomassa untuk ditelusuri oleh teknisi tambak, tanpa membuat asumsi sepihak mengenai nafsu makan ataupun memvonis diagnosis biologis.",
    },
  ],
  sections: [
    {
      heading: "Jawaban ringkas: Hitung takaran awal, lalu cek kondisi kolam",
      body: [
        "[Kenapa udang vaname di kolam mu lambat tumbuh?](/id/resources/slow-shrimp-growth-adg-troubleshooting)",
        "Estimasi biomassa riil kolam, terapkan persentase pakan sesuai bobot rata-rata tubuh (ABW/MBW) valid terkini, lalu bagi total ransum harian ke dalam jadwal frekuensi pakan harian tambak.",
        "Hasil hitungan kalkulator hanyalah ransum acuan awal. Bias estimasi biomassa, panen parsial, ketersediaan pakan alami, mutu pakan, fluktuasi suhu, kadar oksigen terlarut (DO), dan status kesehatan udang semuanya dapat mengubah daya konsumsi pakan aktual di kolam.",
        "Periksa beberapa anco representatif dan tinjau riwayat data penimbangan, mortalitas harian, panen parsial, serta parameter kualitas air sebelum memutuskan untuk menaikkan atau mempertahankan dosis pakan yang dihitung.",
        "Kalau kamu mau mengubah jumlah pakan per siklus jadi anggaran, lihat contoh [Berapa modal budidaya udang vaname dan keuntungannya?](/id/resources/modal-budidaya-udang-vaname)",
        "Untuk lihat kapan mulai blind feeding dan beralih ke cek anco, baca [Bagaimana cara budidaya udang vaname untuk pemula?](/id/resources/cara-budidaya-udang-vaname-pemula).",
      ],
    },
    {
      heading: "Tabel pemberian pakan udang vaname berdasarkan bobot",
      body: [
        "Cari bobot rata-rata udang pada tabel, lalu kalikan persentase pakan dengan biomassa kolam. Contohnya, pada bobot rata-rata 14 g dan biomassa 1.000 kg, persentase 3,3% menghasilkan takaran awal 33 kg pakan per hari.",
        "Jika bobot rata-rata berada di antara dua baris, gunakan [kalkulator pakan](#calculator) untuk mendapatkan persentase di antara kedua titik tersebut.",
        "Tabel panduan komersial yang dipublikasikan dapat bervariasi karena perbedaan formulasi pelet, padat tebar, produktivitas pakan alami, stabilitas air, dan target rasio konversi pakan (FCR). Perlakukan kurva ini sebagai acuan manajemen dasar yang konsisten, lalu bandingkan dengan rekomendasi pabrik pakan dan respons riil udang di kolam.",
      ],
      table: {
        columns: [
          "Bobot rata-rata udang",
          "Pakan awal (% biomassa per hari)",
        ],
        rows: [
          ["1,65–3,0 g", "6,5%"],
          ["5,0 g", "5,5%"],
          ["7,5 g", "4,2%"],
          ["10,5 g", "3,6%"],
          ["14,0 g", "3,3%"],
          ["17,5 g", "3,1%"],
          ["21,0 g", "2,9%"],
          ["25,0 g", "2,7%"],
          ["29,0 g", "2,5%"],
          ["33,0 g", "2,3%"],
          ["> 33,0 g", "2,1%"],
        ],
      },
      note: "Jangan gunakan kurva pembesaran ini untuk udang dengan bobot di bawah 1,65 g ABW. Pemberian pakan fase pendederan umumnya mengikuti prosedur pembenihan atau tabel produsen pakan berdasarkan jumlah benur yang ditebar (PL) dan umur pemeliharaan (DOC).",
    },
    {
      heading: "Kalkulator Pakan Udang Vaname Interaktif",
      body: [
        "Gunakan kalkulator ini untuk udang dengan bobot 1,65 g ABW ke atas. Masukkan estimasi biomassa riil yang sudah diketahui, atau hitung perkiraan biomassa dari jumlah tebar awal benur, estimasi kelangsungan hidup (SR), jumlah panen parsial kumulatif, dan bobot rata-rata tubuh (ABW/MBW).",
        "Fitur kalkulator ini menggunakan kurva interpolasi linier yang sama persis dengan modul kalkulasi kolam Shrimply. Kalkulator membagi total ransum harian dasar dengan frekuensi pemberian pakan yang Anda tentukan, lalu menghitung takaran pakan yang harus diletakkan pada setiap anco pemantau.",
      ],
      note: "Ransum hasil hitungan bukanlah batas mutlak ataupun instruksi kaku. Jika kontrol anco, parameter kualitas air, cuaca, perilaku udang, atau tren pertumbuhan bobot tidak sejalan dengan angka kalkulator, ikuti SOP pemberian pakan aman tambak Anda dan investigasi penyebabnya sebelum jadwal pakan berikutnya.",
    },
    {
      heading: "Cara menghitung pakan harian udang: Rumus biomassa",
      body: [
        "Untuk menghitung alokasi pakan harian dasar, gunakan estimasi biomassa riil terkini dan persentase pakan sesuai bobot rata-rata udang (ABW/MBW) valid terakhir.",
        "Rumus perhitungan utama adalah: Pakan Harian (kg) = Biomassa Kolam (kg) × [Persentase Pakan (%) ÷ 100]",
        "Jika biomassa belum diketahui secara pasti: Populasi Udang Riil = (Jumlah Tebar Awal × Estimasi SR %) − Jumlah Ekor Panen Parsial Kumulatif. Estimasi Biomassa (kg) = Populasi Riil × ABW (g) ÷ 1.000.",
        "Contoh Perhitungan 1: Pada bobot 12,0 g ABW, kurva terintegrasi menghasilkan angka interpolasi persentase pakan dasar 3,47%. Dengan estimasi biomassa 3.500 kg, kebutuhan pakan harian adalah 3.500 × 0,0347 = 121,5 kg/hari, atau sekitar 30,4 kg per pemberian jika dibagi menjadi empat kali pemberian pakan.",
        "Contoh Perhitungan 2: Dari tebar awal 200.000 benur dengan asumsi SR 80% dan 20.000 ekor telah diambil melalui panen parsial, populasi tersisa adalah 140.000 ekor. Pada bobot 8,0 g ABW, biomassa kolam adalah 1.120 kg dan persentase pakan terinterpolasi adalah 4,10%, menghasilkan dosis pakan 45,9 kg/hari sebelum penyesuaian kontrol anco dan kualitas air.",
      ],
    },
    {
      heading: "Manajemen anco pakan: Jaga konsistensi metode pemantauan",
      body: [
        "Anco membantu teknisi dan operator tambak membandingkan respons nafsu makan udang dari waktu ke waktu. Namun anco tidak mencerminkan nafsu makan setiap individu udang di seluruh penjuru kolam.",
        "Berbagai pedoman komersial merekomendasikan persentase pakan anco dan durasi kontrol yang bervariasi sesuai ukuran udang. Kalkulator menetapkan nilai standar 1,2% dari setiap pemberian pakan yang dibagi rata ke seluruh anco; sesuaikan angka ini dengan SOP tertulis tambak Anda, dan pastikan posisi titik anco, ketepatan waktu kontrol, serta takaran pakan anco selalu konsisten.",
        "Gunakan beberapa anco representatif di titik yang berbeda. Hindari menempatkan seluruh anco hanya pada satu jalur arus kincir, sudut kolam yang mati arusnya, atau area penumpukan lumpur pekat, karena penempatan yang bias dapat menyesatkan evaluasi konsumsi pakan.",
        "Jika anco menyisakan lebih banyak pakan dan terlihat banyak cangkang kosong, lihat panduan [Kenapa udang vaname mati saat moulting dan cangkangnya lunak?](/id/resources/udang-vaname-moulting) untuk menyesuaikan pakan saat ganti kulit.",
      ],
      items: [
        "Semua anco bersih pada satu waktu kontrol: Catat hasilnya, tetapi jangan langsung menaikkan jatah pakan hanya dari satu kali pengamatan anco bersih. Konfirmasikan tren konsistensinya, laju pertambahan bobot harian (ADG) terkini, serta stabilitas kualitas air.",
        "Sisa pakan lebih dari 10% di beberapa anco: Pangkas jatah pakan pada jadwal berikutnya sesuai SOP tambak, lalu segera periksa kadar oksigen terlarut (DO), suhu air, fluktuasi pH, kondisi cuaca, dan perilaku berenang udang.",
        "Hasil anco bertolak belakang (sebagian bersih, sebagian bersisa banyak): Evaluasi pemerataan sebaran tebar pakan, posisi peletakan anco, arah arus kincir, sebaran lumpur dasar, serta pastikan seluruh anco diisi pakan dan diangkat pada waktu yang seragam.",
        "Nafsu makan di anco terus lemah atau angka mortalitas meningkat: Hentikan kenaikan pakan dan segera konsultasikan dengan dokter hewan akuatik atau tenaga ahli patologi; hasil pantauan anco semata tidak dapat mendiagnosis infeksi penyakit.",
      ],
    },
    {
      heading: "Pemeriksaan parameter air dan cuaca sebelum pemberian pakan",
      body: [
        "Oksigen terlarut (DO): Periksa nilai DO terkini dan tren grafiknya sebelum memberi pakan, terutama pada jam kritis menjelang subuh dan setelah cuaca ekstrem. Jika DO berada di bawah target aman tambak (<4 mg/L) atau terus merosot, prioritaskan aerasi kincir air, tunda atau kurangi porsi pakan, dan ukur ulang sebelum melanjutkan jadwal makan.",
        "Suhu air: Respons metabolisme dan nafsu makan udang berubah drastis seiring fluktuasi suhu dan ukuran tubuh. Riset ilmiah membuktikan bahwa suhu optimal untuk pertumbuhan maksimal bersifat spesifik terhadap ukuran udang, sehingga formula pengali suhu tunggal tidak dapat dijadikan patokan mutlak di semua kolam.",
        "Hujan lebat, pergeseran fitoplankton, fluktuasi pH, dan perubahan salinitas: Bandingkan kondisi kolam dengan rentang normal harian dan respons anco sebelumnya. Lakukan penyesuaian pakan secara bertahap dan dapat dikembalikan, lalu konfirmasi pada kontrol anco berikutnya daripada memangkas pakan secara drastis dan membabi buta.",
        "Pakan alami dan mutu pelet pakan: Ketersediaan pakan alami di kolam, stabilitas pelet di air, palatabilitas (daya tarik aroma), dan kepadatan nutrisi memengaruhi nafsu makan udang terhadap pelet komersial. Ikuti spesifikasi label pabrik pakan dan periksa kualitas penyimpanan gudang jika respons anco mendadak anjlok.",
        "Jika pakan mulai tersisa di anco, ikuti langkah pemeriksaan di panduan [Kenapa udang vaname tidak mau makan](/id/resources/udang-vaname-tidak-mau-makan).",
        "Kalau amonia tinggi saat pakan mulai tersisa, lihat langkah penanganan di panduan [Bagaimana cara menurunkan amonia di tambak udang?](/id/resources/cara-menurunkan-amonia-tambak-udang).",
        "Untuk produk yang dicampur ke pakan, cek cara pemakaian dan dosis pada label. Lihat panduan [Bagaimana cara pakai probiotik untuk udang vaname?](/id/resources/probiotik-udang-vaname).",
      ],
    },
    {
      heading: "Otomatisasi persentase pakan dan pelacakan biomassa di Shrimply",
      body: [
        "Shrimply mengintegrasikan data tebar benur, catatan mortalitas harian, riwayat panen parsial kumulatif, dan penimbangan bobot rata-rata terkini untuk mengestimasi populasi serta biomassa kolam secara otomatis. Catatan yang kosong atau terlambat dapat menurunkan akurasi estimasi. Gunakan estimasi aplikasi sebagai pelengkap pemeriksaan langsung di lapangan.",
        "Kurva persentase pakan di halaman ini terhubung langsung dengan mesin kalkulasi kolam Shrimply. Ketika data historis mencukupi, tampilan kolam membandingkan biomassa berbasis pakan dengan biomassa hasil pengambilan sampel dengan jala, lalu menandai ketidaksesuaian berulang untuk diinvestigasi oleh tim tambak.",
        "Pencatatan pemberian pakan riil secara otomatis memotong stok inventaris pakan di gudang. Sebaliknya, pencatatan pengambilan sampel menyimpan data MBW dan konteks pakan tanpa memotong stok gudang, sehingga mencegah data observasi biologis tercatat keliru sebagai mutasi logistik pakan.",
      ],
    },
    {
      heading: "Tanda-tanda peringatan kesalahan alokasi pakan",
      body: [
        "Pahami gejala berikut sebagai sinyal observasi lapangan yang wajib diperiksa, bukan vonis mutlak atas satu penyebab tunggal:",
      ],
      items: [
        "Tanda pemberian pakan berlebih: Pakan berulang kali tersisa di banyak anco, nilai FCR membengkak, ketidaksesuaian rasio pakan terhadap biomassa meningkat, dasar kolam menghitam dan berbau busuk, atau tren penurunan oksigen terlarut (DO) dini hari.",
        "Tanda pemberian pakan kurang: Anco selalu bersih habis disertai laju pertumbuhan lambat (ADG rendah), udang agresif mencari makan di pinggiran kolam, atau total ransum harian terus berada jauh di bawah takaran awal berdasarkan biomassa.",
        "Indikasi masalah distribusi pakan: Hasil anco sangat bertolak belakang antarlokasi atau variasi ukuran udang melebar tajam. Evaluasi radius sebaran tebar pakan, pola arus kincir air, titik peletakan anco, metode pengambilan sampel dengan jala, dan estimasi populasi sebelum menyimpulkan total pakan salah.",
        "Indikasi bias data pencatatan: Terjadi lonjakan atau penurunan drastis kurva pakan secara mendadak akibat catatan mortalitas, panen parsial, pakan harian, atau penimbangan bobot rata-rata yang terlewat. Perbaiki catatan data terlebih dahulu sebelum melakukan perombakan dosis pakan besar-besaran.",
      ],
    },
    {
      heading: "Kapan harus menghentikan kenaikan pakan dan berkonsultasi dengan ahli",
      body: [
        "Segera eskalasikan penanganan ke dokter hewan akuatik atau spesialis patologi ketika angka kematian terus berlanjut, udang menunjukkan pola renang abnormal atau perubahan morfologi organ, nafsu makan di anco tetap lemah selama beberapa jadwal makan berturut-turut, parameter kualitas air sulit distabilkan, atau kondisi kolam tidak membaik setelah koreksi hati-hati. Hasil pantauan anco dan kalkulator pakan tidak dapat mengonfirmasi keberadaan infeksi penyakit menular.",
        "Kalau udang mendadak tidak mau makan dan mulai mati di awal siklus, periksa juga tanda AHPND. [Apa itu penyakit EMS/AHPND dan kenapa udang mati mendadak?](/id/resources/ems-ahpnd-vibrio-udang-vaname)",
      ],
    },
  ],
  checklist: [
    "Gunakan bobot rata-rata udang (ABW/MBW) valid terkini dan estimasi populasi riil yang telah memperhitungkan mortalitas serta panen parsial kumulatif.",
    "Hitung takaran awal pakan harian dan bagi sesuai jadwal pemberian pakan sesuai SOP tambak.",
    "Isi pakan, letakkan, dan pemeriksaan beberapa anco pemantau dengan metode dan durasi yang konsisten setiap saat.",
    "Periksa kadar oksigen terlarut (DO), suhu air, tren pH, kondisi cuaca, dan perilaku udang sebelum menaikkan jatah pakan.",
    "Lakukan penyesuaian pakan dalam skala kecil yang dapat dikembalikan, lalu konfirmasi pada kontrol anco berikutnya dan hasil penimbangan mingguan.",
    "Catat pemberian pakan riil terpisah dari pengambilan sampel agar mutasi inventaris gudang dan kalkulasi FCR tetap akurat dan tepercaya.",
  ],
  sources: [
    {
      title: "Modelling and simulation of feeding rate for Litopenaeus vannamei based on body weight and environmental parameters",
      publisher: "Automatika",
      url: "https://www.tandfonline.com/doi/abs/10.1080/00051144.2022.2031540",
    },
    {
      title: "Study and Analysis of Feeds and Fertilizers for Sustainable Aquaculture Development: Indonesia",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/4/a1444e/a1444e09.pdf",
    },
    {
      title: "Shrimp Feed Management: Issues and Perspectives",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/fishery/docs/CDrom/T583/root/18.pdf",
    },
    {
      title: "Temperature Effects on Growth, Feeding Rate and Feed Conversion of the Pacific White Shrimp",
      publisher: "Aquaculture",
      url: "https://doi.org/10.1016/0044-8486(95)00032-1",
    },
    {
      title: "Cultured Aquatic Species Information Programme: Penaeus vannamei",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/fishery/docs/DOCUMENT/aquaculture/CulturedSpecies/file/en/en_whitelegshrimp.htm",
    },
  ],
};
