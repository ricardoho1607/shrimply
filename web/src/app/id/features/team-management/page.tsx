import SeoLandingPageID from "@/components/SeoLandingPageID";
import { featureSeoPages_id, seoMetadataID } from "@/config/seo";

const page = featureSeoPages_id.find(item => item.path === "/id/features/team-management")!;

export const metadata = seoMetadataID(page, "/features/team-management");

export default function TeamManagementPageID() {
  return (
    <SeoLandingPageID
      path={page.path}
      eyebrow="Manajemen tim"
      title={["Satu tim tambak,", "akses sesuai peran."]}
      intro={page.description}
      sections={[
        { title: "Setujui anggota tim", body: "Pemilik meninjau permintaan untuk bergabung dengan perusahaan. Pastikan peran setiap anggota sesuai dengan tugasnya di tambak." },
        { title: "Catat pekerjaan di kolam", body: "Teknisi mencatat pakan, kualitas air, dan hasil sampling. Mekanik memperbarui riwayat perawatan alat." },
        { title: "Tinjau kegiatan harian", body: "Manajer dapat memeriksa catatan kolam di berbagai lokasi dan membuat laporan. Gunakan data terbaru untuk merencanakan pemeriksaan berikutnya." },
      ]}
      related={[
        { href: "/id/features/shrimp-harvest-tracking", label: "Kolam & panen", description: "Ikuti setiap siklus dari tebar hingga panen parsial dan akhir." },
        { href: "/id/features/disease-alerts", label: "Kesadaran penyakit", description: "Pantau laporan penyakit regional dan tanda risiko tambak." },
        { href: "/id/features/assets-maintenance", label: "Aset & pemeliharaan", description: "Lacak peralatan, riwayat servis, dan perpindahan dengan kode QR." },
      ]}
    />
  );
}
