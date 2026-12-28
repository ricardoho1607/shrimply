import type { ResourceArticle } from "../resourceLibrary";
import { ihhnvResource } from "../ihhnvResource";
import { defaultResourceAuthorID } from "./metadata";

export const article: ResourceArticle = {
  ...ihhnvResource,
  section: "Air, Kesehatan, dan Risiko",
  label: "Risiko Penyakit",
  author: { ...defaultResourceAuthorID, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Penulis dan Peninjau Ahli",
  title: "Kenapa udang vaname kerdil dan tumbuh tidak seragam (IHHNV)?",
  seoTitle: "Udang Vaname Kerdil (IHHNV): Gejala, Tes PCR, Cegah",
  description: "IHHNV bikin udang vaname kerdil dengan CV di atas 30 persen dan rostrum bengkok 45-90 derajat. Cek ciri RDS, virus 20-22 nm, konfirmasi PCR, dan benur SPF.",
  quickAnswerLabel: "Jawaban singkat",
  takeaways: [
    "Pada udang vaname, IHHNV biasanya tidak membunuh massal, tetapi bikin udang mu kerdil dan tidak seragam, dengan koefisien variasi ukuran di atas 30 persen pada populasi runt deformity syndrome menurut WOAH, jadi konfirmasi dengan tes PCR di lab dan cegah dari benur SPF.",
  ],
  readTime: "7 menit baca",
  tags: ["udang vaname kerdil", "penyakit IHHNV udang vaname", "runt deformity syndrome", "rostrum bengkok udang vaname", "tes PCR IHHNV"],
  image: {
    ...ihhnvResource.image,
    alt: "Infografis udang vaname kerdil IHHNV: sebaran ukuran RDS CV di atas 30 persen, rostrum bengkok 45-90 derajat, virus 20-22 nm, inkubasi 3-5 minggu, tes PCR lab, dan pencegahan benur SPF",
  },
  relatedFeature: { label: "Sistem Peringatan Dini & Penyakit", href: "/id/features/disease-alerts" },
  keyTakeaways: [
    "Udang vaname kerdil dan belang karena IHHNV disebabkan virus DNA kecil berukuran 20-22 nm dengan masa inkubasi 3-5 minggu yang memicu runt deformity syndrome (RDS), bukan kematian massal mendadak.",
    "Menurut WOAH, populasi udang vaname dengan RDS punya koefisien variasi (CV) ukuran di atas 30 persen (dapat mendekati 90 persen) dengan ciri rostrum bengkok 45-90 derajat ke kiri atau kanan, ruas abdomen keenam berubah bentuk, antena mengkerut, dan kutikula kasar.",
    "Kerdil saja belum membuktikan IHHNV karena EHP, pakan kurang, padat tebar tinggi, dan air buruk juga menghambat pertumbuhan, jadi pastikan lewat tes PCR di laboratorium.",
    "Belum ada obat untuk IHHNV dan antibiotik tidak membunuh virus; pencegahan utama adalah benur SPF dengan dokumen SPF serta hasil PCR batch itu, biosekuriti ketat, dan isolasi kolam bila sudah terinfeksi.",
  ],
  sections: [
    {
      heading: "Apa itu IHHNV pada udang vaname?",
      body: [
        "IHHNV (Infectious Hypodermal and Haematopoietic Necrosis Virus) adalah virus DNA berukuran 20-22 nm yang menyebabkan infeksi kronis pada udang vaname sehingga pertumbuhan melambat dan ukuran di kolam mu jadi kerdil serta tidak seragam.",
        "IHHNV merupakan virus udang penaeid terkecil yang diketahui, tidak berselubung, dan termasuk famili Parvoviridae (Decapod penstylhamaparvovirus 1) menurut manual WOAH. Virus ini dapat menginfeksi seluruh stadia mulai dari telur, larva, postlarva, juvenil, hingga dewasa, dengan masa inkubasi sekitar 3-5 minggu hingga tanda klinis mulai tampak pada juvenil muda.",
        "Kenapa virus ini bikin udang mu kerdil alih-alih mati mendadak? Pada udang vaname (Penaeus vannamei), belum ada bukti IHHNV memicu kematian massal seperti yang bisa terjadi pada Penaeus stylirostris. Namun, IHHNV menyerang jaringan yang sedang tumbuh dan berperan penting seperti insang, hemosit, organ pembentuk darah, jaringan ikat, dan hipodermis pembentuk cangkang. Energi pakan yang seharusnya diubah menjadi daging malah habis dipakai tubuh udang untuk melawan infeksi dan memperbaiki jaringan yang rusak. Akibatnya, pertumbuhan udang mu tertinggal, size panen turun, sebaran ukuran makin melebar, dan FCR ikut kena.",
      ],
    },
    {
      heading: "Apa gejala IHHNV dan runt deformity syndrome pada udang vaname?",
      body: [
        "Gejala khas infeksi IHHNV pada udang vaname adalah runt deformity syndrome (RDS), yaitu pertumbuhan yang sangat tidak merata dengan koefisien variasi (CV) ukuran di atas 30 persen disertai cacat fisik pada cangkang dan rostrum menurut WOAH.",
        "Pada populasi vaname yang bebas IHHNV dan bebas RDS, nilai CV ukuran biasanya berada di kisaran 10-30 persen. Saat RDS menyerang kolam mu, CV ukuran biasanya naik di atas 30 persen dan bisa mendekati 90 persen karena sebagian besar udang tetap kerdil sementara sebagian lain tumbuh lebih besar. Kelainan bentuk muncul karena virus mengganggu jaringan pembentuk kutikula saat udang tumbuh dan berganti kulit.",
        "Meski begitu, tidak semua udang yang terinfeksi IHHNV langsung menunjukkan cacat bentuk yang mencolok. Saat kamu melakukan [sampling udang vaname](/id/resources/cara-sampling-udang-vaname), amati baik sebaran bobot maupun bentuk fisik udang satu per satu.",
      ],
      items: [
        "Rostrum bengkok 45-90 derajat ke kiri atau ke kanan, memendek, atau bentuknya tidak normal.",
        "Ruas abdomen (perut) keenam berubah bentuk atau terlihat melengkung tidak rata.",
        "Antena (flagela antena) tampak mengkerut, kusut, atau tidak lurus.",
        "Permukaan cangkang atau kutikula terasa kasar dan tidak mulus.",
        "Bentuk kepala terlihat menggembung (bubble-heads) atau muncul kelainan kutikula lain.",
        "Ukuran udang dalam satu jala terpaut jauh dengan banyak ekor kerdil (runted), sehingga CV ukuran melampaui 30 persen.",
      ],
    },
    {
      heading: "Kenapa udang vaname kerdil belum tentu kena IHHNV?",
      body: [
        "Udang vaname yang kerdil dan belang di kolam mu belum tentu disebabkan IHHNV, karena parasit EHP, pakan kurang, padat tebar terlalu tinggi, dan kualitas air buruk juga bisa memicu pertumbuhan terhambat.",
        "Jika kamu melihat udang lambat besar tanpa memeriksa keseluruhan faktor kolam, kamu bisa salah mengambil keputusan. Sebagai langkah awal, bandingkan dulu pola pertumbuhan kolam mu dengan panduan [udang vaname lambat tumbuh](/id/resources/slow-shrimp-growth-adg-troubleshooting) untuk mengecek kecukupan pakan, kepadatan, dan kualitas air seperti DO subuh di atas 5 mg/L (awasi 4-5 mg/L, bahaya di bawah 4 mg/L), pH 7,5-8,5, salinitas 10-25 ppt, serta suhu 28-32 C.",
        "Dari sisi penyakit, [penyakit EHP pada udang vaname](/id/resources/ehp-shrimp-disease) juga sangat sering membuat udang kerdil, ukuran belang, dan FCR naik tanpa kematian massal mendadak. Bedanya, EHP merusak hepatopankreas sehingga penyerapan nutrisi terganggu tanpa ciri khas rostrum bengkok 45-90 derajat. Sebaliknya, bila udang mu kerdil sekaligus banyak yang punya rostrum bengkok, ruas abdomen keenam berubah bentuk, dan antena mengkerut, kecurigaan lebih mengarah ke RDS akibat IHHNV. Namun, bentuk fisik saja tetap bukan diagnosis pasti dan harus dipastikan lewat tes PCR di laboratorium.",
      ],
    },
    {
      heading: "Bagaimana cara mendiagnosis IHHNV dengan tes PCR?",
      body: [
        "Satu-satunya cara memastikan IHHNV di kolam mu adalah mengirim sampel udang ke laboratorium untuk tes PCR (real-time PCR atau conventional PCR) dan mengikuti interpretasi hasil dari laboratorium.",
        "Kenapa tidak cukup dilihat mata atau pakai mikroskop biasa? Menurut manual WOAH, pemeriksaan preparat basah (wet mount) di mikroskop tidak bisa mendeteksi IHHNV secara andal, dan sebagian udang bisa membawa virus tanpa cacat bentuk yang jelas. Tes PCR langsung mencari potongan DNA virus IHHNV pada jaringan target sehingga jauh lebih akurat dibanding tebak-tebakan dari ukuran udang.",
        "Saat mengambil sampel untuk tes PCR, pilih udang hidup atau yang masih segar (terutama udang yang terlihat lebih kecil atau menunjukkan cacat bentuk saat fase pembesaran) sesuai arahan laboratorium. Menurut manual WOAH, jaringan yang tepat adalah jaringan target virus seperti insang, pleopod (kaki renang), hemolimf, atau seluruh tubuh PL pada fase benur. Hindari mengirim hepatopankreas, saluran pencernaan tengah, atau mata udang karena jaringan pencernaan bukan organ target IHHNV dan mata udang mengandung zat penghambat reaksi PCR. Selalu ikuti protokol pengambilan, pengawetan, dan pembacaan hasil dari laboratorium pemeriksa, karena pada beberapa pengujian lab perlu memastikan primer yang dipakai benar-benar mendeteksi virus IHHNV aktif.",
      ],
    },
    {
      heading: "Bagaimana cara mencegah IHHNV di tambak udang vaname?",
      body: [
        "Belum ada obat untuk menyembuhkan IHHNV, jadi perlindungan utama kolam mu adalah mencegah virus masuk sejak awal lewat benur SPF yang punya hasil PCR batch itu dan biosekuriti tambak yang disiplin.",
        "Kenapa tidak ada obatnya? IHHNV adalah virus DNA yang menggandakan diri di dalam sel udang, sehingga antibiotik tidak membunuh virus sama sekali. Jangan memakai obat-obatan, dosis disinfektan, atau vitamin apa pun dengan harapan menyembuhkan IHHNV. Manual WOAH juga menegaskan belum ada vaksin maupun terapi kimia yang terbukti menyembuhkan infeksi ini. Karena IHHNV dapat menular secara vertikal dari induk ke telur serta secara horizontal lewat air tercemar, peralatan bersama, dan kanibalisme, kuncinya adalah memutus jalur masuk sebelum tebar.",
        "Terapkan langkah pencegahan berikut sebelum menebar benur, dan ikuti panduan [cara memilih benur udang vaname](/id/resources/cara-memilih-benur-vaname) secara lengkap:",
      ],
      ordered: true,
      items: [
        "Gunakan benur SPF (Specific Pathogen Free) dari hatchery tepercaya, dan pastikan kamu memeriksa dokumen SPF sekaligus hasil tes PCR khusus untuk batch benur yang akan kamu tebar.",
        "Untuk kondisi budidaya normal di Indonesia, pilih benur sekitar PL8 yang lolos cek keseragaman ukuran dan stress test sebelum pengiriman maupun penebaran.",
        "Lakukan aklimatisasi benur secara bertahap selama 2-3 jam saat penebaran agar benur tidak stres suhu maupun salinitas.",
        "Terapkan biosekuriti ketat di seluruh petak: jangan pernah memindahkan air, jala sampling, anco, serok, ember, atau udang antar kolam tanpa pemisahan alat per petak.",
        "Jika ada kolam yang sudah dicurigai atau terkonfirmasi positif IHHNV, segera pisahkan kolam tersebut, hentikan total perpindahan alat, udang, dan air ke kolam lain, dan jangan membuang air kolam ke saluran umum tanpa pengolahan terlebih dahulu.",
        "Pada kolam yang sudah terlanjur terinfeksi di tengah siklus, jaga kualitas air tetap stabil (DO subuh di atas 5 mg/L, awasi 4-5 mg/L, bahaya di bawah 4 mg/L; pH 7,5-8,5; salinitas 10-25 ppt; suhu 28-32 C), catat hasil sampling dan sebaran ukuran secara rutin, serta libatkan teknisi dan laboratorium. Jika diperlukan pemisahan ukuran saat panen, pelajari prinsip [sortir dan grading udang vaname](/id/resources/sortir-grading-udang-vaname), dan ambil keputusan panen bersama teknisi berdasarkan ukuran aktual udang serta hitungan ekonomi kolam mu.",
      ],
      table: {
        caption: "Patokan IHHNV dan runt deformity syndrome",
        columns: ["Parameter atau patokan", "Angka atau status acuan", "Konteks dan sumber acuan"],
        rows: [
          ["Ukuran virus IHHNV", "20-22 nm", "Virus DNA rantai tunggal tanpa selubung, virus udang penaeid terkecil (WOAH, Genics, DFO Canada)"],
          ["Masa inkubasi", "3-5 minggu", "Tanda klinis pada juvenil muda umumnya muncul 3-5 minggu (Genics), selaras dengan catatan WOAH sekitar umur 35 hari"],
          ["Koefisien variasi (CV) ukuran RDS", "Di atas 30 persen", "Dapat mendekati 90 persen pada populasi RDS; populasi bebas RDS biasanya 10-30 persen (WOAH)"],
          ["Ciri rostrum pada RDS", "Bengkok 45-90 derajat", "Bengkok ke kiri atau kanan, disertai ruas abdomen keenam berubah, antena mengkerut, kutikula kasar, atau kepala menggembung (WOAH)"],
          ["Kematian massal pada udang vaname", "Tidak ada bukti kematian massal", "Pada vaname memicu infeksi kronis (RDS) yang menekan pertumbuhan, size panen, keseragaman, dan FCR (WOAH, Genics)"],
          ["Diagnosis pasti", "Tes PCR di laboratorium", "Real-time PCR atau conventional PCR sesuai manual WOAH; ikuti interpretasi laboratorium"],
          ["Pencegahan utama", "Benur SPF dan biosekuriti", "Dokumen SPF plus hasil PCR batch benur, PL8 normal, stress test, aklimatisasi 2-3 jam, pisahkan alat dan air antar kolam; belum ada obat"],
        ],
      },
      afterTable: "Standar kualitas air pendukung untuk menekan stres udang di kolam mu: DO subuh di atas 5 mg/L (awasi 4-5 mg/L, bahaya di bawah 4 mg/L), pH 7,5-8,5, salinitas 10-25 ppt, dan suhu 28-32 C.",
    },
  ],
  example: {
    title: "Contoh hitung CV ukuran (bukan kasus tambak dan bukan diagnosis IHHNV)",
    paragraphs: [
      "Rumus koefisien variasi ukuran adalah: CV = (simpangan baku dibagi rata-rata) dikali 100 persen. Misalkan dalam sebuah contoh hitung sampling, berat rata-rata udang 10 g dan simpangan baku bobotnya 3,5 g. Hitungannya: CV = (3,5 / 10) x 100 persen = 0,35 x 100 persen = 35 persen.",
      "Angka 35 persen berada di atas batas 30 persen menurut WOAH untuk populasi dengan runt deformity syndrome. Ini bukan kasus tambak nyata dan bukan bukti IHHNV dengan sendirinya, melainkan tanda awal agar kamu memeriksa bentuk rostrum, ruas abdomen keenam, serta antena udang, lalu mengirim sampel untuk tes PCR di lab. Dengan mencatat hasil sampling ABW dan sebaran ukuran per kolam di Shrimply, Orson bisa membaca tren CV yang mulai melebar sebelum masuk masa panen.",
    ],
  },
  recordWithShrimply: {
    heading: "Catat dengan Shrimply",
    body: "Catat hasil sampling ABW, sebaran ukuran per kolam, riwayat batch benur SPF, dan hasil uji lab di Shrimply. Minta Orson membaca tren CV ukuran yang melebar sebelum panen agar kamu dan teknisi bisa segera mengecek gejala fisik serta menjadwalkan tes PCR. Gratis hingga 10 kolam.",
    app: { href: "/id/vannamei-shrimp-farming-app", label: "Aplikasi budidaya udang Shrimply" },
    pricing: { href: "/id/pricing", label: "Lihat paket Shrimply" },
  },
  faqs: [
    {
      question: "Apakah IHHNV bisa membunuh udang vaname?",
      answer: "Pada udang vaname, belum ada bukti IHHNV menyebabkan kematian massal mendadak seperti yang terjadi pada P. stylirostris. Dampak utamanya adalah infeksi kronis berupa runt deformity syndrome (RDS) yang membuat udang mu kerdil, ukuran tidak seragam dengan CV di atas 30 persen, size panen turun, dan FCR memburuk.",
    },
    {
      question: "Apakah udang vaname kerdil pasti kena IHHNV?",
      answer: "Tidak. Udang vaname kerdil juga bisa disebabkan EHP, pakan kurang, padat tebar terlalu tinggi, atau kualitas air buruk. Ciri fisik seperti rostrum bengkok 45-90 derajat, ruas abdomen keenam berubah bentuk, dan antena mengkerut lebih mengarah ke RDS akibat IHHNV, tetapi kepastiannya tetap membutuhkan tes PCR di lab.",
    },
    {
      question: "Apakah penyakit IHHNV pada udang vaname bisa disembuhkan?",
      answer: "Tidak. Belum ada obat, vaksin, dosis disinfektan, maupun vitamin yang bisa menyembuhkan IHHNV, dan antibiotik tidak membunuh virus. Jika kolam mu sudah terinfeksi, isolasi kolam, hentikan perpindahan alat, udang, dan air, jaga air tetap stabil, catat sampling serta sebaran ukuran, lalu konsultasikan langkah dan keputusan panen bersama teknisi dan lab.",
    },
    {
      question: "Apakah IHHNV menular ke kolam lain?",
      answer: "Ya. IHHNV menular secara vertikal dari induk ke telur dan secara horizontal melalui air yang terkontaminasi, peralatan bersama seperti jala atau anco, serta kanibalisme. Pisahkan peralatan tiap kolam, isolasi kolam terinfeksi, dan jangan buang air kolam tanpa pengolahan.",
    },
    {
      question: "Kapan waktu yang tepat tes PCR IHHNV untuk benur?",
      answer: "Lakukan sebelum tebar dengan meminta dokumen benur SPF dan hasil tes PCR khusus untuk batch benur yang akan kamu beli (umumnya sekitar PL8 di Indonesia), disertai cek keseragaman, stress test, dan aklimatisasi 2-3 jam. Di masa pembesaran, lakukan tes PCR ke lab bila ukuran udang makin belang dengan CV di atas 30 persen atau muncul ciri fisik RDS.",
    },
  ],
};
