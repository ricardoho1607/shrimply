import SeoLandingPageVI from "@/components/SeoLandingPageVI";
import { featureSeoPages_vi, seoMetadataVI } from "@/config/seo";

const page = featureSeoPages_vi.find(item => item.path === "/vi/features/team-management")!;

export const metadata = seoMetadataVI(page, "/features/team-management");

export default function TeamManagementPageVI() {
  return (
    <SeoLandingPageVI
      path={page.path}
      eyebrow="Quản lý đội ngũ"
      title={["Cùng một trại tôm,", "phân quyền theo vai trò."]}
      intro={page.description}
      sections={[
        { title: "Duyệt thành viên", body: "Chủ trại xem xét yêu cầu gia nhập công ty và kiểm tra vai trò của từng người theo nhiệm vụ tại trại." },
        { title: "Ghi chép tại ao", body: "Kỹ thuật viên ghi lượng thức ăn, chỉ số nước và kết quả lấy mẫu. Thợ bảo trì cập nhật lịch sử sửa chữa thiết bị." },
        { title: "Cùng xem lại công việc", body: "Quản lý có thể xem hồ sơ ao ở nhiều địa điểm và lập báo cáo. Cả nhóm dựa vào dữ liệu mới nhất để lên lịch kiểm tra tiếp theo." },
      ]}
      related={[
        { href: "/vi/features/shrimp-harvest-tracking", label: "Ao nuôi & thu hoạch", description: "Theo dõi từ thả giống đến thu tỉa và thu hoạch cuối vụ." },
        { href: "/vi/features/disease-alerts", label: "Nhận biết dịch bệnh", description: "Theo dõi báo cáo dịch bệnh khu vực và dấu hiệu rủi ro tại trang trại." },
        { href: "/vi/features/assets-maintenance", label: "Tài sản & bảo trì", description: "Theo dõi thiết bị, lịch sử bảo dưỡng và di chuyển qua mã QR." },
      ]}
    />
  );
}
