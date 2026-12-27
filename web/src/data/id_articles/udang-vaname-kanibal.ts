import type { ResourceArticle } from "../resourceLibrary";
import { shrimpCannibalismResource } from "../shrimpCannibalismResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...shrimpCannibalismResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  title: "Kenapa udang vaname saling makan (kanibal) dan cara mengatasinya?",
  seoTitle: "Udang Vaname Kanibal: Penyebab, Ciri dan Cara Mengatasi",
  description: "Udang vaname kanibal paling sering saat moulting dan pakan kurang. Cek ciri, penyebab, studi triptofan Undip 2021 (13,33%), dan cara mencegahnya di kolam.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: [
    "Udang vaname mu paling sering kanibal saat moulting dan saat pakan kurang, dan dalam studi Undip 2021 triptofan 2,25 persen per kg pakan menghasilkan tingkat kanibalisme 13,33 persen, jadi perbaiki pakan, keseragaman ukuran dan aerasi dulu sebelum memikirkan tambahan apa pun.",
  ],
  readTime: "6 menit baca",
  tags: ["udang vaname kanibal", "kanibalisme udang vaname", "udang vaname saling makan", "triptofan pakan udang", "udang moulting kanibal"],
  image: {
    ...shrimpCannibalismResource.image,
    alt: "Infografis udang vaname kanibal: potong pakan 30-50 persen hari moulting, cek anco tiap sesi, sampling 7-10 hari, angkat udang mati tiap hari, dan data studi Undip 2021",
  },
  relatedFeature: { label: "Sistem Peringatan Dini & Penyakit", href: "/id/features/disease-alerts" },
  keyTakeaways: [
    "Udang vaname kanibal adalah sifat alami yang memuncak saat moulting massal, pakan kurang, atau ukuran di kolam mu makin belang.",
    "Dalam studi laboratorium Undip 2021 (udang uji rata-rata 0,81 g per ekor, pakan protein 38 persen), triptofan 2,25 persen per kg pakan menghasilkan tingkat kanibalisme 13,33 persen, bukan penurunan 13,33 persen dan bukan resep takaran pakan di tambak.",
    "Cek anco tiap sesi pakan, lakukan sampling tiap 7-10 hari, dan angkat udang mati tiap hari agar bangkai tidak memicu serangan maupun penularan penyakit.",
    "Saat hari moulting massal, ikuti patokan potong pakan 30-50 persen sambil baca anco karena nafsu makan turun 3-5 hari, sebar pakan merata tanpa titik lapar, dan nyalakan aerasi penuh dengan DO subuh di atas 5 mg/L.",
  ],
  sections: [
    {
      heading: "Apa itu kanibalisme pada udang vaname?",
      body: [
        "Kanibalisme pada udang vaname adalah perilaku alami saat udang sehat memakan sesamanya yang lemah, lebih kecil, mati, atau baru selesai moulting.",
        "Sifat ini memang ada pada semua keluarga udang dan tidak bisa diobati dengan obat kolam. Namun, di kolam mu, perilaku ini bisa ditekan serendah mungkin karena kanibalisme baru melonjak saat udang lapar, terdesak ruang, atau berhadapan dengan teman sekolam yang tidak bisa melawan. Udang yang baru ganti kulit (moulting) cangkangnya masih lunak dan geraknya lambat, sehingga langsung jadi sasaran empuk.",
        "Masalahnya, korban kanibalisme sering habis dimakan dalam hitungan jam sehingga bangkainya tidak pernah kamu temukan di permukaan atau central drain. Akibatnya, populasi di kolam mu diam-diam tergerus sementara jatah pakan masih dihitung memakai populasi lama, yang ujungnya menekan [survival rate (SR) udang vaname](/id/resources/survival-rate-sr-udang-vaname).",
      ],
    },
    {
      heading: "Apa ciri-ciri udang vaname kanibalisme?",
      body: [
        "Ciri paling jelas udang vaname kanibal di kolam mu adalah anggota tubuh udang yang tidak lengkap saat dicek di anco, jala sampling, atau siphon dasar, disertai SR yang pelan-pelan terkikis.",
        "Karena bangkai sering habis dimakan sebelum sempat mengapung, kamu tidak bisa menunggu banyak udang mati terlihat di pinggir kolam. Gabungkan pemeriksaan fisik udang dengan tren catatan anco dan [pelacakan mortalitas udang](/id/resources/shrimp-mortality-tracking) harian agar masalah terbaca lebih awal.",
      ],
      items: [
        "Kaki jalan, kaki renang, ekor, atau antena terlihat putus dan terpotong saat kamu mengangkat anco atau memeriksa hasil siphon.",
        "Sisa potongan cangkang lunak atau kepala udang tanpa badan muncul di titik siphon, terutama setelah malam moulting massal.",
        "Ukuran udang di jala sampling makin belang (besar dan kecil terpaut jauh) karena udang besar menang berebut pakan lalu memangsa yang kecil.",
        "Estimasi SR turun diam-diam dan FCR terasa naik meski catatan udang mati harian terlihat sedikit.",
      ],
    },
    {
      heading: "Kenapa udang vaname jadi kanibal?",
      body: [
        "Udang vaname di kolam mu jadi kanibal karena empat pemicu utama: moulting tidak serentak, pakan kurang atau tidak merata, ukuran udang terlalu belang, serta padat tebar tinggi ditambah air yang membuat udang lemah.",
        "Kenapa mekanismenya bekerja seperti itu? Pertama, saat moulting, udang melepas cangkang lama agar bisa tumbuh, sehingga tubuhnya lunak dan tidak mampu mempertahankan diri. Jika udang di kolam mu ganti kulit pada hari yang berbeda-beda, udang yang cangkangnya sudah keras akan mudah menyerang udang yang baru lunak. Kedua, ketika pakan kurang atau menumpuk di satu sisi kolam, persaingan makan langsung naik. Udang kecil kalah rebut pakan, makin lemah, lalu berubah jadi makanan mudah bagi udang yang lebih besar.",
        "Ketiga, kepadatan tinggi memperpendek jarak temu antar udang sehingga frekuensi benturan dan serangan ikut naik. Keempat, udang yang lemah karena oksigen rendah atau stres air lebih cepat jadi sasaran. Udang sehat yang memakan udang sakit atau bangkai juga berisiko ikut tertular penyakit, meski kanibalisme sendiri bukan bukti satu penyakit tertentu tanpa pemeriksaan lanjut. Karena itu, jaga kualitas air tetap di patokan aman: DO subuh di atas 5 mg/L (awasi di 4-5 mg/L, bahaya di bawah 4 mg/L), pH 7,5-8,5, salinitas 10-25 ppt, TAN di bawah 0,5 mg/L, dan NH3-N di bawah 0,05 mg/L.",
      ],
    },
    {
      heading: "Bagaimana cara mengatasi udang vaname kanibal?",
      body: [
        "Atasi kanibalisme di kolam mu dengan menyamakan akses pakan lewat cek anco tiap sesi, menjaga keseragaman ukuran lewat sampling tiap 7-10 hari, mengangkat udang mati tiap hari, dan mengamankan fase moulting massal.",
        "Jangan langsung mencari bahan tambahan sebelum dasar pengelolaan kolam beres. Saat fase [moulting udang vaname](/id/resources/udang-vaname-moulting) massal, patokan potongan pakan 30-50 persen pada hari moulting tetap berlaku karena nafsu makan udang memang turun 3-5 hari di sekitar ganti kulit. Namun jangan mengosongkan pakan sampai udang yang tidak moulting kelaparan dan berebut. Sesuaikan porsi dengan [pengamatan anco](/id/resources/feed-tray-observations) dan [dosis pakan udang vaname](/id/resources/vannamei-feeding-rate) agar tidak ada titik lapar di kolam mu.",
      ],
      ordered: true,
      items: [
        "Cek anco tiap sesi pakan dan sebar pakan merata ke seluruh area makan kolam mu supaya tidak ada sudut lapar tempat udang kecil kalah rebut.",
        "Ikuti patokan hari moulting massal: potong pakan 30-50 persen sambil tetap membaca sisa anco selama 3-5 hari masa nafsu makan turun, lalu naikkan lagi bertahap saat anco mulai habis bersih.",
        "Nyalakan aerasi penuh saat moulting massal, terutama malam hingga subuh, dan pastikan DO subuh bertahan di atas 5 mg/L agar cangkang cepat mengeras dan udang tidak lemas.",
        "Lakukan [sampling udang vaname](/id/resources/cara-sampling-udang-vaname) tiap 7-10 hari untuk memantau keseragaman ukuran. Jika ukuran di kolam mu makin belang dan sudah masuk rencana pemisahan atau panen bertahap, terapkan prinsip [sortir dan grading udang vaname](/id/resources/sortir-grading-udang-vaname).",
        "Angkat udang mati tiap hari lewat siphon dan pembersihan pinggir kolam. Mengangkat bangkai cepat mencegah udang sehat memakan udang sakit dan memutus peluang penularan penyakit.",
      ],
    },
    {
      heading: "Apakah triptofan dalam pakan mengurangi kanibalisme udang vaname?",
      body: [
        "Dalam studi laboratorium Undip 2021 pada udang vaname kecil rata-rata 0,81 g per ekor dengan pakan uji protein 38 persen, penambahan asam amino triptofan 2,25 persen per kg pakan menghasilkan tingkat kanibalisme 13,33 persen.",
        "Kenapa triptofan diteliti? Triptofan adalah asam amino esensial yang menjadi bahan pembentuk serotonin, senyawa yang berperan menekan sifat agresif udang. Pada penelitian Rachmawati di Jurnal Kelautan Tropis Vol. 24 No. 3 (2021), diuji empat dosis triptofan yaitu 0 persen, 0,75 persen, 1,5 persen, dan 2,25 persen per kg pakan buatan berprotein 38 persen pada udang uji berbobot rata-rata 0,81 g per ekor. Dosis terbaik dalam studi itu adalah 2,25 persen per kg pakan dengan tingkat kanibalisme 13,33 persen. Perlu kamu catat dengan tepat: 13,33 persen adalah tingkat kanibalisme yang masih terjadi pada perlakuan terbaik tersebut, bukan angka penurunan sebesar 13,33 persen.",
        "Jangan langsung mencampur bubuk triptofan sendiri ke pakan komersial kolam mu memakai dosis lab 2,25 persen itu. Hasil tersebut berasal dari percobaan wadah laboratorium pada udang kecil 0,81 g, bukan resep lapangan untuk tambak budidaya. Ikuti label pakan pabrik dan arahan pembuat pakan, lalu bereskan dulu kecukupan pakan, keseragaman ukuran, kualitas air, dan pengamanan moulting di kolam mu.",
      ],
      table: {
        caption: "Pemicu dan patokan kanibalisme udang vaname",
        columns: ["Parameter atau patokan", "Angka acuan", "Konteks dan catatan lapangan"],
        rows: [
          ["Triptofan studi Undip 2021 (dosis terbaik uji)", "2,25 persen per kg pakan", "Uji lab 4 dosis (0, 0,75, 1,5, 2,25 persen/kg pakan), bukan resep campur pakan kolam"],
          ["Tingkat kanibalisme studi Undip 2021", "13,33 persen", "Tingkat kanibalisme yang dihasilkan pada dosis 2,25 persen, bukan penurunan 13,33 persen"],
          ["Bobot rata-rata udang uji Undip 2021", "0,81 g per ekor", "Udang ukuran kecil skala laboratorium di Jurnal Kelautan Tropis 24(3)"],
          ["Kadar protein pakan uji Undip 2021", "38 persen", "Pakan buatan uji dalam studi Undip 2021; di tambak ikuti label pabrik pakan"],
          ["Jadwal sampling ukuran", "Tiap 7-10 hari", "Cek keseragaman ukuran sejak dini; lakukan grading bila ukuran makin belang"],
          ["Potong pakan hari moulting massal", "30-50 persen", "Ikuti anco karena nafsu makan turun 3-5 hari; jangan kosongkan pakan sampai udang berebut"],
          ["Pengangkatan udang mati & cek anco", "Angkat tiap hari; cek anco tiap sesi", "Kurangi bangkai pemicu penularan penyakit dan cegah titik lapar di kolam"],
        ],
      },
      afterTable: "Patokan kualitas air pendukung di tambak: DO subuh di atas 5 mg/L (awasi 4-5 mg/L, bahaya di bawah 4 mg/L), pH 7,5-8,5, salinitas 10-25 ppt, TAN di bawah 0,5 mg/L, dan NH3-N di bawah 0,05 mg/L.",
    },
  ],
  example: {
    title: "Contoh hitung (bukan kasus tambak dan bukan prediksi kolam mu)",
    paragraphs: [
      "Misalkan dalam sebuah contoh hitung ada kolam berisi 100.000 ekor udang dan angka tingkat kanibalisme studi laboratorium Undip 2021 sebesar 13,33 persen dipakai hanya untuk melihat skala persentasenya. Hitungannya: 100.000 ekor × 13,33 persen = 100.000 × 0,1333 = 13.330 ekor.",
      "Artinya, persentase 13,33 persen setara dengan sekitar 13.330 ekor dari 100.000 ekor pada kondisi studi laboratorium tersebut. Tegaskan bahwa ini bukan prediksi kematian kolam mu: studi Undip 2021 dilakukan di skala lab pada udang uji rata-rata 0,81 g per ekor dengan pakan protein 38 persen, sehingga angkanya tidak bisa dipindahkan langsung ke kolam budidaya komersial.",
    ],
  },
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat hasil cek anco tiap sesi, kematian harian, sampling tiap 7-10 hari, dan sebaran ukuran udang per kolam di Shrimply. Minta Orson membaca trennya supaya tanda kanibalisme cepat terlihat dari SR yang terkikis dan ukuran yang makin tidak seragam. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apakah udang vaname memang kanibal?",
      answer: "Ya, kanibalisme adalah sifat alami udang vaname yang tidak bisa diobati, tetapi bisa ditekan dengan pakan merata, ukuran seragam, aerasi cukup, dan pengamanan saat moulting.",
    },
    {
      question: "Apakah kanibalisme udang vaname menyebarkan penyakit?",
      answer: "Bisa. Udang sehat yang memakan udang sakit atau bangkai di dasar kolam berisiko tertular penyakit, sehingga kamu perlu mengangkat udang mati tiap hari, meski kanibalisme sendiri belum membuktikan penyakit tertentu tanpa pemeriksaan lanjut.",
    },
    {
      question: "Apakah triptofan dalam pakan mengurangi kanibalisme udang vaname?",
      answer: "Dalam studi laboratorium Undip 2021 (Jurnal Kelautan Tropis 24(3)) pada udang uji rata-rata 0,81 g per ekor dan pakan protein 38 persen, dosis terbaik 2,25 persen triptofan per kg pakan menghasilkan tingkat kanibalisme 13,33 persen (bukan penurunan 13,33 persen). Ini hasil lab pada udang kecil, bukan takaran campur pakan tambak, jadi ikuti label pabrik pakan dan bereskan pakan, keseragaman ukuran, serta moulting dulu.",
    },
    {
      question: "Kapan kanibalisme udang vaname paling sering terjadi?",
      answer: "Kanibalisme paling sering melonjak saat moulting ketika cangkang udang masih lunak dan tidak bisa melawan, serta saat pakan kurang, sebaran pakan tidak merata, ukuran udang belang, atau kepadatan tinggi.",
    },
    {
      question: "Apa yang harus dilakukan saat moulting massal agar udang tidak kanibal?",
      answer: "Nyalakan aerasi penuh agar DO subuh tetap di atas 5 mg/L, potong pakan 30-50 persen pada hari moulting massal sambil cek anco tiap sesi selama 3-5 hari masa nafsu makan turun, sebar pakan merata tanpa titik lapar, dan angkat udang mati tiap hari.",
    },
  ],
};
