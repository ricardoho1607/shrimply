import type { ResourceArticle } from "../resourceLibrary";
import { myoResource } from "../myoResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...myoResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Kenapa tubuh udang vaname memerah dan apa itu penyakit Myo (IMNV)?",
  seoTitle: "Penyakit Myo (IMNV) Udang Vaname: Gejala & Cegah",
  description: "Penyakit Myo (IMNV) pada udang vaname membuat otot ekor putih lalu merah. Kematian bisa mencapai 40-70%. Kenali gejala, cek kualitas air dan minta uji RT-PCR.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Penyakit Myo disebabkan virus IMNV yang merusak otot udang vaname hingga ekor memutih lalu memerah, dan dapat membunuh 40-70 persen populasi tambak."],
  readTime: "5 menit baca",
  tags: ["Myo", "IMNV", "penyakit myo udang vaname", "otot putih", "RT-PCR"],
  image: { ...myoResource.image, alt: "Infografis penyakit myo imnv udang vaname: otot ekor putih lalu merah, kematian 40-70%, uji RT-PCR dan biosekuriti" },
  relatedFeature: { label: "Peringatan penyakit udang", href: "/id/features/disease-alerts" },
  keyTakeaways: [
    "Penyakit Myo udang vaname dapat menyebabkan kematian kumulatif 40-70% saat wabah, biasanya selama berhari-hari sampai berminggu-minggu.",
    "Cek otot ekor yang putih seperti kapas, lalu dapat memerah. Tubuh merah saja belum memastikan Myo.",
    "Konfirmasi IMNV dengan RT-PCR di laboratorium. Belum ada obat spesifik.",
    "Cek SPF dan PCR batch benur, jaga air stabil, angkat udang mati dan pisahkan alat tiap kolam.",
  ],
  sections: [
    {
      heading: "Apa gejala penyakit Myo pada udang vaname?",
      body: [
        "Otot di ruas ekor udang mu memutih seperti awan atau kapas, kemudian bagian bawah tubuh dan ekor bisa memerah seperti udang rebus.",
        "Udang bisa lemah, kram, berenang lambat dan nafsu makannya bisa turun, meski sebagian masih makan sebelum stres memicu gejala berat. IMNV merusak serat otot hingga terjadi nekrosis (kematian jaringan). Otot yang rusak kehilangan warna beningnya lalu dapat berubah merah.",
        "Gejala sering terlihat setelah stres, tetapi warna merah juga bisa muncul karena gangguan kualitas air atau penyakit lain. Putih pada otot di dalam tubuh berbeda dari bintik putih pada cangkang yang kadang terlihat pada [white spot](/id/resources/white-spot-syndrome-virus-shrimp).",
        "Gejala makan turun juga bisa terjadi pada [EMS/AHPND](/id/resources/ems-ahpnd-vibrio-udang-vaname), sedangkan [TDSD](/id/resources/penyakit-tdsd-udang-vaname) terutama menyerang benur.",
      ],
    },
    {
      heading: "Apa penyebab penyakit Myo?",
      body: [
        "Myo disebabkan Infectious Myonecrosis Virus (IMNV), virus RNA untai ganda yang diklasifikasikan dalam literatur sebagai famili Totiviridae.",
        "Penyakit ini pertama dilaporkan di Brasil pada 2002, lalu di Indonesia pada 2006 di Situbondo, Jawa Timur. Fase rawan di kolam pembesaran adalah juvenil sampai menjelang dewasa.",
        "Udang sehat bisa tertular saat memakan udang sakit atau mati (kanibalisme). Penularan melalui air dan dari induk ke benur juga diduga terjadi. Perubahan suhu atau salinitas mendadak, kualitas air buruk dan stres saat penanganan bisa memicu gejala pada udang yang sudah terinfeksi.",
      ],
    },
    {
      heading: "Seberapa berbahaya IMNV bagi tambak?",
      body: [
        "Menurut NACA dan kajian Virus Research, kematian kumulatif saat wabah IMNV dapat mencapai 40-70% populasi, biasanya berhari-hari sampai berminggu-minggu.",
        "Misalnya kolam mu berisi 100.000 ekor. Pada kematian 40%, 100.000 × 40% = 40.000 ekor mati dan 60.000 tersisa. Pada 70%, 100.000 × 70% = 70.000 ekor mati dan 30.000 tersisa. Jadi 40.000-70.000 ekor mati dan hanya 30.000-60.000 tersisa. Ini contoh hitungan risiko, bukan prediksi kolam mu.",
        "Karena kematian berlangsung pelan, pakan yang tetap diberikan seolah populasi masih penuh memburukkan FCR (rasio pakan terhadap pertambahan bobot). Sisa pakan juga menambah beban organik yang menguras oksigen saat terurai. [Catat kematian harian](/id/resources/shrimp-mortality-tracking), revisi perkiraan biomassa dan bandingkan hasil sampling dengan [grafik pertumbuhan vaname](/id/resources/vannamei-growth-chart).",
      ],
      table: {
        compact: true,
        caption: "Penyakit Myo (IMNV) pada udang vaname, fakta kunci",
        columns: ["Yang dicek", "Fakta"],
        rows: [
          ["Gejala khas", "Otot ekor putih lalu tubuh bagian bawah memerah"],
          ["Patogen", "IMNV"],
          ["Kematian saat wabah", "40-70%"],
          ["Pertama di Indonesia", "2006, Situbondo, Jawa Timur"],
          ["Penularan", "Kanibalisme, diduga lewat air dan induk ke benur"],
          ["Diagnosis pasti", "Uji RT-PCR di laboratorium"],
        ],
      },
    },
    {
      heading: "Bagaimana cara mencegah penyakit Myo di kolam mu?",
      body: [
        "Pilih benur bebas IMNV dari sumber tepercaya, minta dokumen SPF (bebas patogen tertentu) dan hasil PCR tiap batch sebelum tebar.",
        "Saat [memilih benur](/id/resources/cara-memilih-benur-vaname), cocokkan nomor batch, tanggal dan daftar patogen yang diuji. PL8 lazim dipakai di Indonesia. PL10 bisa jadi tambahan kehati-hatian untuk perjalanan jauh atau selisih salinitas besar, dan umur PL sendiri tidak menjamin bebas IMNV.",
        "Jaga [kualitas air](/id/resources/vannamei-water-quality-parameters) stabil dengan acuan suhu 28-32°C, salinitas optimal 10-25 ppt, DO di atas 5 mg/L dan pH 7,5-8,5. Ini acuan pembesaran, bukan ambang wabah IMNV. Perubahan bertahap memberi udang waktu menyesuaikan diri.",
        "Angkat udang mati dengan cepat agar tidak dimakan udang sehat. Pakai alat khusus tiap kolam, bersihkan dan disinfeksi sesuai arahan teknisi. Jangan pindahkan alat basah atau air dari kolam yang dicurigai ke kolam lain. Jangan mengandalkan antibiotik atau produk yang mengklaim bisa menyembuhkan virus.",
      ],
    },
    {
      heading: "Apa yang harus dilakukan bila tubuh udang mu memerah?",
      body: [
        "Cek dulu apakah otot ruas ekornya memutih, lalu segera ukur DO, pH, suhu dan salinitas kolam mu serta periksa stresor beberapa hari terakhir.",
        "Isolasi kolam, hentikan perpindahan alat, udang dan air. Hubungi petugas kesehatan hewan akuatik dan lab untuk mengambil sampel udang bergejala sesuai petunjuk lab. Minta RT-PCR (uji molekuler untuk mendeteksi RNA virus) guna memastikan IMNV.",
        "Pantau kematian dan anco setiap hari. Jangan panik panen tanpa memeriksa kondisi, ukuran udang, hasil lab dan arahan petugas. Jaga aerasi serta sesuaikan pakan dengan respons anco sambil menunggu hasil.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat kematian harian, hasil anco, DO dan suhu per kolam di Shrimply. Tambahkan pH, salinitas, hasil sampling dan RT-PCR ke catatan kolam mu. Minta Orson membantu membaca tren kematian yang pelan tapi terus naik terhadap stresor beberapa hari sebelumnya. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    { question: "Kalau tubuh udang memerah, apakah pasti Myo?", answer: "Belum tentu. Stres air dan penyakit lain juga bisa membuat udang merah. Cek otot ekor putih dan minta uji RT-PCR untuk memastikan IMNV." },
    { question: "Apakah ada obat penyakit Myo?", answer: "Belum ada obat spesifik yang terbukti menyembuhkan IMNV. Antibiotik tidak membunuh virus. Fokus pada biosekuriti dan kestabilan air." },
    { question: "Kapan gejala penyakit Myo muncul?", answer: "Gejala sering muncul pada fase juvenil sampai menjelang dewasa, terutama setelah stres. Tidak ada hari pemeliharaan yang pasti. Kematian kumulatif bisa mencapai 40-70% selama berhari-hari sampai berminggu-minggu." },
    { question: "Apakah Myo sama dengan white spot atau EMS?", answer: "Myo merusak otot karena IMNV dan kematian cenderung berlangsung pelan. White spot disebabkan WSSV dan bisa membunuh cepat. EMS/AHPND disebabkan bakteri penghasil toksin, sedangkan TDSD terutama menyerang benur. Minta lab menguji patogen yang dicurigai." },
    { question: "Bagaimana membedakan Myo dari stres biasa?", answer: "Bandingkan kematian harian dan pola otot putih dengan perubahan air serta penanganan terakhir. Stres juga bisa memutihkan otot tanpa IMNV. Hanya pemeriksaan laboratorium seperti RT-PCR yang memastikan infeksi." },
  ],
};
