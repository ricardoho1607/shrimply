import SeoLandingPageVI from "@/components/SeoLandingPageVI";
import { featureSeoPages_vi, seoMetadataVI } from "@/config/seo";

const page = featureSeoPages_vi.find(item => item.path === "/vi/features/assets-maintenance")!;

export const metadata = seoMetadataVI(page, "/features/assets-maintenance");

export default function AssetsMaintenancePageVI() {
  return (
    <SeoLandingPageVI
      path={page.path}
      eyebrow="Thiết bị và bảo trì"
      title={["Quét mã để xem", "lịch sử bảo trì."]}
      intro={page.description}
      sections={[
        { title: "Xác định đúng thiết bị", body: "Hai máy quạt nước có thể trông giống nhau. Quét mã trên máy cần sửa để mở đúng hồ sơ trước khi ghi chép." },
        { title: "Theo dõi bàn giao", body: "Khi chuyển máy bơm sang ao khác, hãy ghi lại người nhận. Khi máy về kho, ghi nhận việc trả máy." },
        { title: "Xem lại các lần sửa chữa", body: "So sánh tình trạng máy trước và sau khi bảo trì. Xem phụ tùng đã dùng, giờ công và chi phí của từng lần sửa." },
      ]}
      related={[
        { href: "/vi/features/shrimp-harvest-tracking", label: "Ao nuôi & thu hoạch", description: "Theo dõi từ thả giống đến thu tỉa và thu hoạch cuối vụ." },
        { href: "/vi/features/disease-alerts", label: "Nhận biết dịch bệnh", description: "Theo dõi báo cáo dịch bệnh khu vực và dấu hiệu rủi ro tại trang trại." },
        { href: "/vi/features/team-management", label: "Một đội ngũ kết nối", description: "Cấp quyền phù hợp cho chủ trại, quản lý và kỹ thuật viên." },
      ]}
    />
  );
}
