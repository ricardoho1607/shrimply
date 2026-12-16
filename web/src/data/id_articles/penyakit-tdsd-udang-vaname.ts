import type { ResourceArticle } from "../resourceLibrary";
import { tdsdResource } from "../tdsdResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...tdsdResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  author: { ...defaultResourceAuthorID, type: "Organization" },
  authorBlockLabel: "Penulis",
  title: "Apa itu penyakit TDSD pada udang vaname dan bagaimana cara mencegahnya?",
  seoTitle: "Penyakit TDSD Udang Vaname: Gejala & Pencegahan",
  description: "Penyakit TDSD udang vaname menyerang benur PL2-PL7. Kematian bisa mencapai 60% pada hari ke-2 dan lebih dari 90% pada hari ke-3. Cek gejala dan PCR batch mu.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: ["Penyakit TDSD (Translucent Post-Larvae Disease) menyerang benur udang vaname umur PL2-PL7 dan dapat membunuh lebih dari 90 persen populasi dalam 3 hari setelah gejala pertama muncul."],
  readTime: "4 menit baca",
  tags: ["TDSD", "TPD", "Vibrio parahaemolyticus", "PL2-PL7"],
  image: { ...tdsdResource.image, alt: "Infografis penyakit TDSD udang vaname pada PL2-PL7, tubuh transparan, kematian hingga hari ke-2 dan ke-3 serta uji PCR" },
  relatedFeature: { label: "Peringatan penyakit udang", href: "/id/features/disease-alerts" },
  keyTakeaways: [
    "Fase rawan penyakit TDSD udang vaname adalah PL2-PL7. PL menunjukkan umur pascalarva, bukan lama pemeliharaan di kolam.",
    "Sejak gejala muncul, kematian bisa mencapai 60% pada hari ke-2 dan lebih dari 90% pada hari ke-3.",
    "Cek dokumen SPF dan PCR tiap batch. Kalau curiga TPD, langsung pisahkan batch dan hubungi lab.",
  ],
  sections: [
    {
      heading: "Apa gejala awal TDSD pada benur udang vaname?",
      body: [
        "Tubuh benur tampak pucat seperti kaca, hepatopankreas (kelenjar pencernaan) memucat dan usus terlihat kosong. Benur berenang lambat, bisa tenggelam ke dasar dan berhenti makan.",
        "Kalau benur berkumpul di tepi, cek juga oksigen terlarut (DO). Gejala saja belum cukup untuk memastikan penyebabnya. Saat menghubungi lab, sebut TPD, singkatan yang dipakai NACA untuk penyakit ini.",
      ],
    },
    {
      heading: "Apa penyebab penyakit TDSD?",
      body: [
        "Salah satu penyebabnya adalah Vibrio parahaemolyticus (VpTPD) pembawa gen penyandi VHVP-1 dan VHVP-2. Kerusakan pada hepatopankreas dan usus membuat saluran cerna udang mu tampak bening.",
        "Strain penyebab [EMS/AHPND](/id/resources/ems-ahpnd-vibrio-udang-vaname) membawa gen toksin pirAB. Karena gejalanya bisa mirip, minta lab melakukan uji PCR khusus TPD. NACA mencatat wabah di hatchery China pada 2020 dan Vietnam pada 2023.",
      ],
    },
    {
      heading: "Seberapa cepat TDSD membunuh benur?",
      body: [
        "Menurut NACA, kematian kumulatif bisa mencapai 60% pada hari ke-2 dan lebih dari 90% pada hari ke-3. Hitung hari pertama gejala muncul sebagai hari ke-1.",
        "Misalnya, dari 100.000 benur, 100.000 × 60% = 60.000 ekor mati sampai hari ke-2. Sampai hari ke-3, lebih dari 90.000 ekor mati dan kurang dari 10.000 tersisa. Kedua angka dihitung dari batch awal, jadi jangan dijumlahkan.",
        "Kalau kamu menunggu sehari untuk memastikan penyebabnya, hampir seluruh batch bisa hilang. Pisahkan batch segera sambil menunggu hasil lab dan [catat kematian harian](/id/resources/shrimp-mortality-tracking).",
      ],
      table: {
        compact: true,
        caption: "TDSD pada udang vaname, fakta kunci",
        columns: ["Yang dicek", "Fakta"],
        rows: [
          ["Gejala khas", "Tubuh transparan, hepatopankreas pucat, usus tampak kosong"],
          ["Fase rawan", "PL2-PL7"],
          ["Kematian hingga hari ke-2", "60%"],
          ["Kematian hingga hari ke-3", "Lebih dari 90%"],
          ["Penyebab", "VpTPD pembawa gen penyandi VHVP-1 dan VHVP-2"],
          ["Diagnosis pasti", "Uji PCR khusus TPD di laboratorium"],
        ],
      },
    },
    {
      heading: "Bagaimana cara mencegah TDSD di tambak dan hatchery?",
      body: [
        "Saat [memilih benur](/id/resources/cara-memilih-benur-vaname), minta dokumen SPF (bebas patogen tertentu) dan hasil PCR dari hatchery. Cocokkan kode batch dan tanggalnya. Pastikan TPD ikut diuji karena SPF hanya mencakup patogen yang tertera.",
        "Kalau kamu biasa tebar PL8, fase rawan PL2-PL7 umumnya sudah dilewati di hatchery. Dokumen tadi jadi pertahanan utama mu. Pantau makan dan kematian dengan ketat pada hari-hari pertama di kolam mu.",
        "Karantina batch baru. Jangan campur batch atau pindahkan alat antarkolam karena air yang menempel bisa membawa bakteri. Bersihkan dan disinfeksi alat tiap kolam. Sesuaikan [padat tebar](/id/resources/vannamei-stocking-density) dengan aerasi dan pantau [kualitas air](/id/resources/vannamei-water-quality-parameters), terutama DO dan pH.",
        "Kalau memakai probiotik, ikuti label. Jangan mengandalkan antibiotik atau produk yang menjanjikan kesembuhan.",
      ],
    },
    {
      heading: "Apa yang harus dilakukan bila TDSD terdeteksi di kolam mu?",
      body: [
        "Hentikan produksi di unit terdampak dan isolasi total kolam mu. Hentikan perpindahan benur, air dan alat. Jangan buang air yang belum diolah ke saluran umum.",
        "Hubungi petugas kesehatan hewan akuatik setempat. Bila sudah terkonfirmasi, ikuti arahan petugas untuk memusnahkan stok terinfeksi, mengolah air dan mendisinfeksi seluruh fasilitas sebelum mulai lagi.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat batch benur, kematian harian dan DO per kolam di Shrimply sejak hari pertama. Tambahkan umur PL, tanggal tebar, nomor dokumen SPF dan hasil PCR di catatan kolam. Pantau juga nafsu makan dan pH. Minta Orson membantu membaca lonjakan kematian berdasarkan umur PL dan tanggal tebar. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apakah TDSD sama dengan AHPND atau EMS?",
      answer: "Beda. VpTPD membawa gen penyandi VHVP-1 dan VHVP-2, sedangkan strain penyebab AHPND membawa gen toksin pirAB.",
    },
    {
      question: "Umur berapa benur paling rawan TDSD?",
      answer: "PL2-PL7. Umur PL dihitung sejak masuk fase pascalarva, terlepas dari tanggal tebar.",
    },
    {
      question: "Apakah TDSD bisa diobati?",
      answer: "Belum ada obat khusus yang terbukti menghentikan TDSD setelah gejala muncul.",
    },
    {
      question: "Apa yang harus kamu lakukan bila TDSD terdeteksi?",
      answer: "Isolasi kolam, hentikan produksi dan hubungi petugas. Kematian bisa mencapai 60% pada hari ke-2 dan lebih dari 90% pada hari ke-3 sejak gejala muncul.",
    },
    {
      question: "Apakah benur PL8 aman dari TDSD?",
      answer: "PL8 belum tentu kebal. Cek hasil PCR batch dari hatchery dan awasi benur setelah tebar.",
    },
  ],
};
