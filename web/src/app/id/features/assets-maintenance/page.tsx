import SeoLandingPageID from "@/components/SeoLandingPageID";
import { featureSeoPages_id, seoMetadataID } from "@/config/seo";

const page = featureSeoPages_id.find(item => item.path === "/id/features/assets-maintenance")!;

export const metadata = seoMetadataID(page, "/features/assets-maintenance");

export default function AssetsMaintenancePageID() {
  return (
    <SeoLandingPageID
      path={page.path}
      eyebrow="Aset dan perawatan"
      title={["Riwayat perawatan alat", "dalam satu pemindaian."]}
      intro={page.description}
      sections={[
        { title: "Kenali unit yang tepat", body: "Dua kincir bisa terlihat sama. Pindai label pada unit yang akan diperbaiki untuk membuka data alat tersebut." },
        { title: "Catat perpindahan alat", body: "Saat pompa dipindahkan ke kolam lain, catat siapa yang menerimanya. Tandai pengembalian saat pompa kembali ke gudang." },
        { title: "Tinjau riwayat perawatan", body: "Bandingkan kondisi alat sebelum dan sesudah servis. Periksa suku cadang, jam kerja, dan biaya untuk setiap perbaikan." },
      ]}
      related={[
        { href: "/id/features/shrimp-harvest-tracking", label: "Kolam & panen", description: "Ikuti setiap siklus dari tebar hingga panen parsial dan akhir." },
        { href: "/id/features/disease-alerts", label: "Kesadaran penyakit", description: "Pantau laporan penyakit regional dan tanda risiko tambak." },
        { href: "/id/features/team-management", label: "Satu tim terhubung", description: "Berikan akses yang tepat kepada pemilik, manajer, dan teknisi." },
      ]}
    />
  );
}
