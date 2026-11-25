import SeoLandingPageID from "@/components/SeoLandingPageID";
import { featureSeoPages_id, seoMetadataID } from "@/config/seo";

const page = featureSeoPages_id.find(item => item.path === "/id/features/feed-management");

export const metadata = seoMetadataID(page!, "/features/feed-management");

export default function FeedManagementPageID() {
  return (
    <SeoLandingPageID
      path="/id/features/feed-management"
      eyebrow="Manajemen Pakan"
      title="Manajemen pakan udang untuk merencanakan jadwal dan ransum setiap kolam."
      intro="Shrimply membantu tim tambak merencanakan pakan harian, mencatat jumlah yang diberikan, dan meninjau hasil cek anco bersama FCR dan stok pakan."
      sections={[
        {
          title: "Atur jadwal dan ransum harian",
          body: "Gunakan bobot rata-rata dari sampling terakhir dan estimasi biomassa kolam untuk menentukan ransum awal. Bagi ransum harian ke tiap waktu pemberian pakan sesuai jadwal tambak.",
        },
        {
          title: "Catat pakan yang diberikan",
          body: "Setelah pemberian pakan, catat jumlah aktual dan jenis pakan yang digunakan di setiap kolam. Tim bisa membandingkan pemakaian dengan rencana harian.",
        },
        {
          title: "Gunakan hasil cek anco untuk menyesuaikan ransum",
          body: "Periksa beberapa anco 1,5 hingga 2 jam setelah pemberian pakan. Catat sisa pakan dan tinjau bersama kondisi air sebelum menyesuaikan ransum berikutnya.",
        },
        {
          title: "Pantau efisiensi pakan dengan FCR",
          body: "Tinjau rasio konversi pakan (FCR) bersama catatan pakan dan hasil sampling. Perbandingan pakan yang digunakan dengan pertambahan biomassa membantu tim menilai efisiensi tiap kolam.",
        },
        {
          title: "Cocokkan pemakaian pakan dengan stok",
          body: "Catatan pemberian pakan mengurangi stok sesuai jumlah yang dipakai. Periksa stok yang tersisa sebelum merencanakan pemberian pakan berikutnya atau memesan lagi.",
        },
      ]}
      checklist={[
        "Gunakan bobot rata-rata dan biomassa terbaru untuk menentukan ransum awal.",
        "Bagi ransum harian sesuai jadwal, lalu catat pakan yang benar-benar diberikan.",
        "Periksa beberapa anco dan catat pakan yang tersisa.",
        "Tinjau FCR bersama pemakaian pakan dan pertambahan biomassa.",
        "Periksa stok sebelum menyiapkan ransum berikutnya.",
      ]}
      faqs={[
        {
          question: "Berapa ransum awal untuk udang dengan bobot rata-rata 14 g?",
          answer: "Panduan Shrimply menggunakan 3,3% dari biomassa kolam per hari sebagai titik awal. Sesuaikan ransum dengan hasil cek anco dan kondisi kolam.",
        },
        {
          question: "Kapan anco perlu diperiksa?",
          answer: "Mulai cek 1,5 hingga 2 jam setelah pemberian pakan. Bandingkan hasil dari beberapa anco sebelum mengubah ransum.",
        },
        {
          question: "Kapan stok pakan berkurang di Shrimply?",
          answer: "Stok berkurang saat tim mencatat pakan yang benar-benar diberikan. Catatan pakan saat sampling digunakan untuk tinjauan FCR dan proyeksi.",
        },
      ]}
      related={[
        { href: "/id/features/feed-inventory", label: "Inventaris pakan", description: "Lacak pemakaian dan stok pakan yang tersedia untuk tiap kolam." },
        { href: "/id/resources/vannamei-feeding-rate", label: "Panduan feeding rate udang vannamei", description: "Cari ransum awal berdasarkan bobot rata-rata dan biomassa." },
        { href: "/id/resources/feed-tray-observations", label: "Panduan observasi anco", description: "Gunakan hasil cek anco untuk membaca respons makan udang." },
        { href: "/id/features/growth-sampling", label: "Sampling pertumbuhan dan pelacakan FCR", description: "Tinjau penggunaan pakan bersama pertumbuhan dan biomassa." },
        { href: "/id/resources/fcr-shrimp-farming", label: "FCR dalam budidaya udang", description: "Pelajari cara menilai efisiensi pakan dari catatan tambak." },
        { href: "/id/how-it-works", label: "Cara kerja Shrimply", description: "Lihat bagaimana catatan harian dipakai untuk meninjau hasil kolam." },
      ]}
    />
  );
}
