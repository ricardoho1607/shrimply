import type { ResourceArticle } from "../resourceLibrary";
import { powerOutageResource } from "../powerOutageResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...powerOutageResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Kualitas Air",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  authorHref: "/id/about",
  title: "Apa yang harus dilakukan saat listrik padam di tambak udang?",
  seoTitle: "Listrik Padam di Tambak Udang: Yang Harus Dilakukan Cepat",
  description: "Saat listrik padam di tambak udang, segera nyalakan genset dan kincir. Cek DO, waspadai 4-5 mg/L dan tahan pakan sampai aerasi di kolam mu kembali normal.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Menurut Portal Pengetahuan Pertanian Taiwan yang dikutip YenProtek, listrik padam pada malam hari bisa membunuh bandeng di tambak intensif dalam 1-2 jam pada kondisi terburuk, jadi segera nyalakan genset dan kincir di kolam udang mu tanpa menunggu agar DO tidak turun di bawah 4 mg/L."],
  readTime: "4 menit baca",
  tags: ["listrik padam tambak udang vaname", "genset", "oksigen terlarut"],
  image: { ...powerOutageResource.image, src: "/resources/images/listrik-padam-tambak-udang-vaname-pondlight.jpg", alt: "Langkah saat listrik padam tambak udang vaname, nyalakan genset dan kincir, ukur DO dan tunda pakan." },
  relatedFeature: { label: "Monitoring kualitas air", href: "/id/features/water-quality-monitoring" },
  keyTakeaways: [
    "Langkah awal saat listrik padam tambak udang vaname adalah memulihkan aerasi. Nyalakan genset dan kincir dulu, baru pompa.",
    "Di tambak intensif Taiwan, bandeng bisa mati dalam 1-2 jam pada kondisi terburuk. Jangan pakai angka itu sebagai waktu aman untuk vaname.",
    "Jaga DO subuh di atas 5 mg/L. Awasi 4-5 mg/L. Di bawah 4 mg/L sudah berbahaya.",
    "Tahan pakan sampai aerasi normal dan DO pulih. Coba nyalakan genset tiap minggu.",
  ],
  sections: [
    {
      heading: "Kenapa listrik padam berbahaya untuk tambak udang?",
      body: [
        "Begitu kincir berhenti, pasokan oksigen berkurang, sementara udang mu tetap bernapas.",
        "Malam hari, alga berhenti menghasilkan oksigen lewat fotosintesis. Udang, alga dan bakteri di air serta lumpur terus memakai oksigen terlarut (DO). Makin banyak sisa pakan yang diurai bakteri, makin cepat cadangan oksigen habis.",
        "Siang hari DO bisa turun lebih lambat karena plankton masih mendapat cahaya. Risikonya tetap tinggi kalau biomassa besar, air pekat, suhu tinggi atau [lumpur hitam](/id/resources/lumpur-hitam-h2s-tambak-udang-vaname) menumpuk di dasar kolam mu.",
      ],
    },
    {
      heading: "Berapa lama udang bertahan saat listrik padam?",
      body: [
        "Kamu tidak bisa menentukan waktu aman untuk udang mu dari lamanya listrik padam saja.",
        "Menurut YenProtek yang mengutip Portal Pengetahuan Pertanian Taiwan, bandeng di tambak intensif bisa mati dalam 1-2 jam tanpa kincir pada malam yang panas, saat tekanan udara rendah dan warna air pekat. Biomassa besar dan dasar kotor memperburuk keadaan.",
        "Itu gambaran kondisi terburuk pada bandeng di Taiwan. Angka itu tidak mengukur daya tahan vaname di Indonesia. Kalau DO sudah rendah saat listrik mati, kamu punya lebih sedikit waktu untuk bertindak.",
      ],
    },
    {
      heading: "Apa yang harus dilakukan pertama saat listrik padam?",
      body: [
        "Segera nyalakan genset yang sudah terpasang aman dan hidupkan kincir sebelum pompa.",
      ],
      ordered: true,
      items: [
        "Pastikan roda kincir berputar dan air benar-benar bergerak. Kalau genset gagal menyala, gunakan aerasi cadangan dan panggil teknisi segera.",
        "Ukur DO dekat dasar di beberapa titik, termasuk yang jauh dari kincir. Ulangi sampai stabil. Kalau DO terus turun atau di bawah 4 mg/L, tambah aerasi segera.",
        "Perhatikan apakah udang menepi atau [naik ke permukaan](/id/resources/udang-vaname-naik-ke-permukaan). Jangan tunggu tanda ini untuk bertindak.",
        "Tahan pakan sampai aerasi normal dan DO pulih. Sisa pakan yang membusuk membuat bakteri memakai lebih banyak oksigen.",
      ],
    },
    {
      heading: "Bagaimana cara menyiapkan tambak menghadapi listrik padam?",
      body: [
        "Siapkan genset, bahan bakar yang cukup dan alarm listrik padam dengan baterai sendiri agar kamu tetap dapat peringatan saat listrik mati.",
        "Sebagai kebiasaan, coba nyalakan genset tiap minggu sesuai petunjuk pabrik. Ini saran praktis, bukan aturan. Pastikan alarm berbunyi dan petugas malam tahu urutan menyalakan alat.",
        "Hitung [kebutuhan kincir air](/id/resources/kincir-air-aerasi-tambak-udang-vaname) dari biomassa puncak, yaitu total bobot udang hidup tertinggi dalam satu siklus. Patokan Shrimply untuk beban aerasi adalah 1 HP per 125-250 kg. Sesuaikan dengan DO subuh di kolam mu.",
        "Jalankan genset di luar ruangan dan arahkan gas buang menjauhi orang serta bangunan. Jangan sampai arus balik masuk ke jaringan PLN. Serahkan pemasangan genset, sakelar pemindah otomatis (ATS) dan pekerjaan panel hanya kepada teknisi listrik yang kompeten.",
      ],
      table: {
        caption: "Patokan darurat listrik padam",
        columns: ["Yang dicek", "Patokan"],
        rows: [
          ["Tanpa aerasi pada kondisi terburuk", "Bandeng intensif Taiwan bisa mati dalam 1-2 jam. Bukan waktu aman untuk vaname."],
          ["DO subuh", "Di atas 5 mg/L"],
          ["Awasi", "4-5 mg/L"],
          ["Bahaya", "Di bawah 4 mg/L"],
          ["Beban aerasi darurat", "1 HP per 125-250 kg biomassa puncak"],
          ["Contoh biomassa 2.000 kg", "8-16 HP untuk kincir"],
          ["Langkah pertama", "Nyalakan genset dan kincir"],
          ["Pakan", "Tahan sampai aerasi normal dan DO pulih"],
          ["Uji nyala genset", "Tiap minggu sebagai kebiasaan"],
        ],
      },
    },
  ],
  example: {
    title: "Contoh hitung dari data kolam nyata",
    paragraphs: [
      "Kolam Ricardo seluas 2.000 m² memakai kincir 16 HP. Biomassa panen 2 ton atau 2.000 kg. Jadi 2.000 kg ÷ 16 HP = 125 kg per HP.",
      "Batas bawah beban aerasi sebesar 2.000 ÷ 250 = 8 HP. Batas atas sebesar 2.000 ÷ 125 = 16 HP.",
      "Siapkan genset dan kincir cadangan yang mampu menjalankan beban aerasi yang kamu pilih dalam kisaran 8-16 HP. Kalau kamu perlu menjalankan semua kincir di kolam ini, bebannya 16 HP. Genset yang cuma kuat untuk lampu dan pompa kecil tidak cukup.",
    ],
  },
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat biomassa dan DO subuh tiap kolam di Shrimply. Tulis jam listrik padam dan jam genset menyala di catatan kolam mu. Minta Orson membantu membaca trennya supaya kamu bisa mendahulukan kolam dengan biomassa terbesar sambil mengecek DO. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apakah genset wajib di tambak intensif?",
      answer: "Kalau kolam mu bergantung pada kincir listrik, kamu perlu sumber daya cadangan yang siap dipakai. Genset salah satu pilihan praktis. Cek aturan setempat untuk kewajiban hukum.",
    },
    {
      question: "Berapa besar genset yang perlu saya siapkan?",
      answer: "Hitung beban kincir dengan patokan 1 HP per 125-250 kg biomassa puncak, atau 8-16 HP untuk 2.000 kg. Jangan langsung ubah HP ke kVA. Minta teknisi listrik yang kompeten memeriksa pelat spesifikasi tiap motor, arus awal saat menyala dan beban lain untuk menentukan kapasitas genset.",
    },
    {
      question: "Apakah udang bisa diselamatkan bila listrik padam semalaman?",
      answer: "Bisa kalau aerasi cadangan menjaga DO, tapi tidak ada jaminan. Jalankan kincir sepanjang malam dan ukur DO berulang kali sampai stabil setelah listrik kembali.",
    },
    {
      question: "Apakah alarm listrik padam perlu?",
      answer: "Ya, terutama saat kamu tidak di kolam. Pilih alarm dengan baterai sendiri dan pastikan peringatannya sampai ke petugas malam.",
    },
  ],
};
