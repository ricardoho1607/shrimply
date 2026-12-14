import SeoLandingPageID from "@/components/SeoLandingPageID";
import { featureSeoPages_id, seoMetadataID } from "@/config/seo";

const page = featureSeoPages_id.find(item => item.path === "/id/features/disease-alerts");

export const metadata = seoMetadataID(page!, "/features/disease-alerts");

export default function DiseaseAlertsPageID() {
  return (
    <SeoLandingPageID
      path="/id/features/disease-alerts"
      eyebrow="Peringatan Penyakit"
      title={["Peringatan penyakit", "di sekitar tambak"]}
      intro="Lihat perkiraan wilayah dan status laporan penyakit. Bandingkan dengan catatan kolam sendiri untuk menentukan apa yang perlu diperiksa."
      sections={[
        { title: "Baca status laporan", body: "Peringatan menunjukkan apa yang dilaporkan di suatu wilayah. Laporan dugaan belum menjelaskan apa yang terjadi di kolam Anda." },
        { title: "Ketahui data yang tetap pribadi", body: "Tampilan wilayah menunjukkan perkiraan lokasi. Nama tambak, lokasi tepat, gejala, dan kerugian tetap bersifat pribadi." },
        { title: "Tinjau catatan kolam", body: "Lihat hasil ukur air, catatan anco, dan kematian udang harian. Jika ada kekhawatiran, ikuti prosedur pelaporan dan pemeriksaan di tambak." },
      ]}
      faqs={[{ question: "Apakah peringatan wilayah bisa memastikan penyakit di kolam saya?", answer: "Konfirmasi memerlukan pengamatan di tambak dan pemeriksaan yang sesuai. Peringatan membantu tim menentukan apa yang perlu dicek." }]}
      related={[
        { href: "/id/shrimp-farm-management-software", label: "Software manajemen tambak udang", description: "Lihat cara mengelola catatan dan laporan tiap kolam." },
        { href: "/id/features/water-quality-monitoring", label: "Pencatatan kualitas air", description: "Tinjau kondisi kolam yang dapat memperkuat analisis stres dan risiko penyakit udang." },
        { href: "/id/features/growth-sampling", label: "Sampling pertumbuhan dan pelacakan mortalitas", description: "Hubungkan peringatan penyakit dengan dinamika pertumbuhan, nafsu makan, dan catatan kematian." },
        { href: "/id/resources/shrimp-disease-alerts", label: "Panduan peringatan penyakit udang", description: "Pelajari bagaimana konteks peringatan mendukung respons cepat tambak dan evaluasi biosekuriti." },
        { href: "/id/resources/white-feces-disease-shrimp", label: "Panduan penyakit berak putih (WFD)", description: "Pahami bagaimana gejala, respons pakan, dan catatan kolam membantu evaluasi penyakit." },
        { href: "/id/orson", label: "Orson AI untuk membaca catatan kolam", description: "Lihat bagaimana Orson memanfaatkan data kolam terkini untuk menginterpretasikan sinyal pakan, air, dan penyakit." },
      ]}
    />
  );
}
