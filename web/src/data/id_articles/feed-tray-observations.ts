import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  slug: "feed-tray-observations",
  section: "Pakan dan Inventaris",
  label: "Pakan dan Inventaris",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  title: "Cara Baca Anco Udang Vaname: Tambah atau Kurang Pakan",
  seoTitle: "Cara Baca Anco Udang Vaname: Tambah atau Kurang Pakan",
  description: "Cek anco 1,5 sampai 2 jam setelah tebar pakan saat pembesaran. Kalau kosong, naikkan 5 sampai 10 persen. Kalau sisa di atas 50 persen, stop pakan dan cek air.",
  heading: "Bagaimana cara baca anco (feed tray) udang vaname?",
  quickAnswerLabel: "Jawaban Singkat",
  readTime: "6 menit baca",
  tags: ["cara baca anco", "feed tray udang vaname", "cara cek anco"],
  publishedAt: "2026-06-08",
  updatedAt: "2026-12-10",
  image: {
    src: "/resources/images/vannamei-feed-tray-topic-18.webp",
    alt: "Cara baca anco feed tray udang vaname, dari anco kosong sampai sisa pakan di atas 50 persen",
    width: 1440,
    height: 810,
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: {
    label: "Software Manajemen Pakan",
    href: "/id/features/feed-inventory",
  },
  takeaways: [
    "Anco dicek 1,5 sampai 2 jam setelah pakan ditebar pada fase pembesaran, anco kosong berarti pakan boleh naik 5 sampai 10 persen, dan sisa di atas 50 persen berarti stop pakan dan cek kualitas air.",
  ],
  keyTakeawaysAfterContent: true,
  sections: [
    {
      heading: "Kapan anco dicek setelah pemberian pakan?",
      body: [
        "Anco dicek 1 sampai 2,5 jam setelah pakan ditebar, tergantung fase udang.",
        "DOC adalah jumlah hari sejak benur ditebar. Udang kecil bergerak lebih lambat dan perlu waktu lebih lama untuk menemukan dan makan pelet. Udang besar makan lebih cepat, jadi cek lebih awal sebelum pelet melunak dan hancur. Kalau terlambat, pelet yang hancur bisa terlihat seperti sudah dimakan.",
        "Angkat anco pelan dan jaga tetap datar supaya sisa pelet tidak tumpah. Pakai jeda yang sama tiap sesi untuk fase yang sama.",
      ],
      table: {
        caption: "Waktu cek anco menurut fase udang",
        compact: true,
        columns: ["Fase udang", "DOC atau bobot", "Waktu setelah tebar pakan"],
        rows: [
          ["Benur dan udang muda", "DOC 15 sampai 30", "2,0 sampai 2,5 jam"],
          ["Pembesaran", "DOC 31 sampai 60", "1,5 sampai 2 jam"],
          ["Fase akhir", "DOC di atas 60 atau bobot di atas 15 g", "1,0 sampai 1,5 jam"],
        ],
      },
    },
    {
      heading: "Anco kosong artinya apa?",
      body: [
        "Anco kosong berarti udang makan habis dan pakan sesi berikutnya boleh dinaikkan 5 sampai 10 persen secara bertahap.",
        "Naikkan hanya kalau oksigen terlarut (DO) dan suhu prima. Batasi total kenaikan hingga 10% per 24 jam. Kalau pakan naik terlalu cepat, sisa pelet bisa membusuk, menghabiskan oksigen, dan menaikkan amonia.",
        "Catat hasil tiap anco setiap sesi dan rata-ratakan sebelum mengubah pakan. Satu anco kosong belum tentu berarti seluruh kolam mu lapar. Arus kincir, lumpur, atau titik dengan sedikit oksigen bisa mengubah hasil di satu anco. Cocokkan rata-rata dengan DO, suhu, pH, dan cuaca. Air yang mendingin memperlambat metabolisme, sedangkan perubahan pH tajam dan amonia atau nitrit tinggi bisa bikin udang mu stres dan makan lebih sedikit.",
        "Mulai dari [dosis pakan per hari](/id/resources/vannamei-feeding-rate) berdasarkan perkiraan biomassa. Pakai hasil anco untuk menyesuaikan sesi berikutnya, lalu [hitung FCR](/id/resources/fcr-shrimp-farming) untuk melihat berapa banyak pakan yang terpakai per kilogram pertambahan biomassa. Simpan hasilnya bareng data lain di [catatan tambak di Shrimply](/id/resources/shrimp-farm-record-keeping).",
      ],
    },
    {
      heading: "Anco sisa setengah artinya apa?",
      body: [
        "Anco sisa 20 sampai 50 persen berarti pakan sesi berikutnya dipotong 20 sampai 30 persen.",
        "Supaya hasil antarpetugas bisa dibandingkan, samakan takaran awal dan nilai bagian yang tersisa dari takaran itu setiap kali angkat anco. Samakan patokannya. Habis bersih berarti 0%, sisa tipis di bawah 10%, sisa sedang 20 sampai 50%, dan sisa banyak di atas 50%. Kalau bacaan jatuh di antara kategori, cek ulang takaran dan bandingkan dengan anco lain sebelum mengubah pakan.",
        "Sisa sedang bisa muncul kalau porsi sedikit berlebih atau nafsu makan turun saat mulai moulting (ganti kulit) atau saat DO turun. Ukur DO dan suhu segera, lalu bersihkan sisa pelet yang sudah lunak supaya bacaan berikutnya jelas.",
      ],
    },
    {
      heading: "Anco penuh sisa artinya apa?",
      body: [
        "Anco yang masih penuh berarti pakan dihentikan sementara atau dipotong 50 sampai 100 persen, dan kualitas air serta kesehatan udang harus segera dicek.",
        "Kalau sisa di atas 50%, tunda sesi berikutnya sambil cek air. Tahan kenaikan pakan sampai hasil cek membaik.",
      ],
      items: [
        "Cek DO segera. Di bawah 3,5 ppm adalah kondisi bahaya. Nyalakan seluruh kincir darurat untuk menambah oksigen.",
        "Ukur amonia dan nitrit. Cek dasar kolam untuk mencari udang mati dan masukkan temuannya ke [catatan kematian](/id/resources/shrimp-mortality-tracking).",
        "Cek cangkang dan kondisi udang untuk mencari tanda moulting atau gangguan kesehatan. Kalau kematian terus naik atau udang terus berhenti makan, minta bantuan tenaga kesehatan udang.",
      ],
      table: {
        caption: "Tabel evaluasi sisa anco dan protokol penyesuaian pakan",
        columns: ["Hasil anco", "Kondisi", "Penyesuaian pakan sesi berikutnya", "Tindakan"],
        rows: [
          ["Habis bersih (0% sisa)", "Nafsu makan tinggi, dosis bisa kurang", "Naikkan 5 sampai 10 persen bertahap bila DO dan suhu prima", "Jaga aerasi normal dan pantau amonia"],
          ["Sisa sedikit (di bawah 10%)", "Ransum kemungkinan pas", "Pertahankan dosis", "Lanjutkan aerasi dan cek air sesuai jadwal"],
          ["Sisa sedang (20 sampai 50%)", "Nafsu makan turun, awal moulting, porsi sedikit berlebih, atau DO turun", "Kurangi 20 sampai 30 persen", "Ukur DO dan suhu segera, lalu bersihkan anco"],
          ["Sisa banyak (di atas 50% sampai utuh)", "Kemungkinan stres berat, DO di bawah 3,5 ppm, lonjakan amonia atau nitrit, atau penyakit", "Hentikan sementara atau potong 50 sampai 100 persen", "Nyalakan seluruh kincir darurat, telusuri kematian dan cek kualitas air"],
        ],
      },
    },
    {
      heading: "Bagaimana aturan anco saat udang moulting atau sakit?",
      body: [
        "Saat moulting atau ada tanda penyakit, ikuti sisa anco secara ketat dan jangan naikkan pakan sampai anco kembali habis.",
        "Saat [udang moulting massal](/id/resources/udang-vaname-moulting), nafsu makan bisa turun tajam selama 24 sampai 48 jam. Potong pakan 30 sampai 50% pada hari moulting dan tahan sesi bila sisa anco sudah masuk kategori sisa banyak. Cangkang baru masih lunak, jadi udang bersembunyi dan kurang aktif makan. Pelet yang tertinggal membusuk, memakai oksigen, dan melepas amonia.",
        "Kalau anco tetap bersisa setelah ganti kulit mereda atau kamu melihat tanda sakit, ikuti langkah cek saat [udang tidak mau makan](/id/resources/udang-vaname-tidak-mau-makan).",
      ],
    },
    {
      heading: "Berapa porsi pakan yang diletakkan di anco?",
      body: [
        "Porsi anco adalah 1 sampai 2 persen dari total pakan per sesi, dengan patokan 1,2 sampai 1,5 persen, dibagi rata ke semua anco.",
        "Tempatkan 4 sampai 6 anco untuk kolam 1.000 sampai 3.000 m², berjarak 2 sampai 4 meter dari tanggul. Pilih dasar keras dan bersih dari lumpur hitam, di jalur udang mencari pakan dan di luar arus kencang kincir. Arus kuat bisa menyapu pelet dan bikin anco tampak kosong.",
        "Timbang atau pakai cangkir ukur yang sudah kamu cocokkan dengan timbangan supaya porsi konsisten antar sesi.",
      ],
    },
    {
      heading: "Apa saja yang diperiksa saat anco diangkat, selain sisa pakan?",
      body: [
        "Selain sisa pakan, periksa usus, hepatopankreas, kotoran, dan cangkang moulting di anco.",
        "Amati gerak udang dan periksa beberapa ekor di tempat terang. Anco memberi kamu kesempatan cek kesehatan udang mu setiap hari. Pakai tanda ini untuk menentukan pemeriksaan berikutnya.",
      ],
      items: [
        "Usus penuh, padat, dan cokelat gelap menunjukkan udang baru makan dengan baik. Usus kosong, putus-putus, atau putih pucat bisa terkait stres atau gangguan pencernaan, termasuk infeksi.",
        "Hepatopankreas, organ pencernaan di kepala, biasanya padat dan cokelat kehitaman pada udang sehat. Kalau pucat, bengkak, atau lembek, periksa lebih lanjut karena organ ini membantu mencerna dan menyimpan nutrisi.",
        "Kotoran padat dan tenggelam biasanya normal. Kotoran lembek, berlendir, atau putih bisa jadi tanda awal gangguan seperti berak putih. Cek apakah tanda itu muncul di beberapa anco.",
        "Kalau kamu lihat kotoran putih, baca panduan ini. [Bagaimana cara mengatasi berak putih (white feces) pada udang vaname?](/id/resources/white-feces-disease-shrimp)",
        "Cangkang lepas menandakan udang sedang ganti kulit. Kalau banyak cangkang muncul bersamaan, cek apakah nafsu makan juga turun sebelum mengubah pakan.",
      ],
    },
  ],
  intro: "Kalau kamu menebar 20 kg pakan per sesi dan pakai 4 anco, hitung porsi anco dengan 20 kg × 1,2% = 240 g. Bagi 240 g ke 4 anco, jadi sekitar 60 g per anco.",
  checklist: [
    "Pasang anco di titik yang mewakili kolam mu, bersih dari lumpur dan jauh dari arus kencang.",
    "Timbang porsi anco dan angkat sesuai waktu cek untuk fase udang mu.",
    "Cek sisa pelet, gerak udang, usus, hepatopankreas, kotoran, dan cangkang.",
    "Rata-ratakan hasil semua anco dan bandingkan dengan DO, suhu, pH, dan cuaca sebelum mengubah pakan.",
    "Buang pelet lunak dan bersihkan lumut dari anco sebelum sesi berikutnya.",
  ],
  keyTakeaways: [
    "Cara baca anco dimulai dengan merata-ratakan hasil semua anco di kolam mu.",
    "Untuk DOC 31 sampai 60, cek anco 1,5 sampai 2 jam setelah tebar pakan.",
    "Kalau anco kosong dan DO serta suhu prima, naikkan pakan bertahap 5 sampai 10 persen.",
    "Kalau sisa 20 sampai 50 persen, kurangi pakan berikutnya 20 sampai 30 persen.",
    "Kalau sisa di atas 50 persen, tunda pakan dan cek kualitas air.",
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat hasil anco, DO, dan pertumbuhan udang mu per kolam di Shrimply, dan Orson membantu membaca trennya. Catat setiap sesi, lalu rata-ratakan semua anco. Bandingkan tren nafsu makan dengan DO dan catatan moulting supaya kamu tahu kapan masuk akal menaikkan atau memotong pakan. Coba gratis hingga 10 kolam.",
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
      question: "Berapa banyak pakan yang harus diberikan kepada udang setiap hari?",
      answer: "Pakai feeding rate berbasis biomassa sebagai takaran awal. Sesuaikan bertahap lewat estimasi biomassa, sampling bobot, hasil anco, kualitas air, cuaca, dan tren kematian. Pastikan pertumbuhan dan kondisi air mendukung sebelum menaikkan porsi saat anco habis.",
    },
    {
      question: "Apa arti sisa pakan di anco (feed tray) udang vaname?",
      answer: "Sisa pakan bisa berarti porsi berlebih atau nafsu makan turun akibat DO rendah, stres kualitas air, moulting massal, perubahan cuaca, atau awal infeksi. Cek beberapa titik anco dan baca catatan kualitas air sebelum mengubah porsi secara besar.",
    },
    {
      question: "Berapa porsi pakan yang ideal diletakkan di anco?",
      answer: "Pakai 1 sampai 2 persen dari total pakan per sesi, biasanya 1,2 sampai 1,5 persen, lalu bagi rata. Kalau satu sesi 20 kg dengan 4 anco, alokasi 1,2 persen menghasilkan 240 g total, sekitar 60 g per anco.",
    },
    {
      question: "Berapa lama durasi waktu tunggu sebelum memeriksa anco?",
      answer: "Pada DOC 15 sampai 30, cek setelah 2,0 sampai 2,5 jam. Pada DOC 31 sampai 60, cek setelah 1,5 sampai 2 jam. Pada DOC di atas 60 atau bobot di atas 15 g, cek setelah 1,0 sampai 1,5 jam.",
    },
    {
      question: "Apa saja indikator biologis yang wajib diperiksa saat anco diangkat?",
      answer: "Cek gerak udang, isi usus, kondisi hepatopankreas, kotoran, dan cangkang moulting.",
    },
    {
      question: "Bagaimana aturan baku penyesuaian ransum pakan berikutnya berdasarkan evaluasi anco?",
      answer: "Kalau anco habis, naikkan 5 sampai 10 persen bertahap, maksimal 10 persen per 24 jam, bila DO dan suhu prima. Kalau sisa di bawah 10 persen, pertahankan porsi. Kalau sisa 20 sampai 50 persen, kurangi 20 sampai 30 persen. Kalau sisa di atas 50 persen, hentikan pakan sementara atau potong 50 sampai 100 persen, maksimalkan aerasi, dan cek kualitas air serta kesehatan udang.",
    },
  ],
  sources: [
    {
      title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
      publisher: "Food and Agriculture Organization of the United Nations (FAO)",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices for Shrimp Farming",
      publisher: "Marine Products Export Development Authority (MPEDA)",
      url: "https://mpeda.gov.in/?page_id=728",
    },
  ],
};
