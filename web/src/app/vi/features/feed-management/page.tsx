import SeoLandingPageVI from "@/components/SeoLandingPageVI";
import { featureSeoPages_vi, seoMetadataVI } from "@/config/seo";

const page = featureSeoPages_vi.find(item => item.path === "/vi/features/feed-management");

export const metadata = seoMetadataVI(page!, "/features/feed-management");

export default function FeedManagementPageVI() {
  return (
    <SeoLandingPageVI
      path="/vi/features/feed-management"
      eyebrow="Quản lý cho ăn"
      title="Quản lý cho tôm ăn theo lịch và khẩu phần của từng ao."
      intro="Shrimply giúp đội ngũ trang trại lên kế hoạch cho ăn hằng ngày, ghi lượng thức ăn đã dùng và xem kết quả kiểm tra nhá/vó cùng với FCR và lượng tồn kho."
      sections={[
        {
          title: "Lập lịch và tính khẩu phần hằng ngày",
          body: "Dựa vào trọng lượng trung bình từ lần lấy mẫu gần nhất và sinh khối ước tính để tính khẩu phần ban đầu. Chia khẩu phần ngày thành từng cữ theo lịch của trại.",
        },
        {
          title: "Ghi lượng thức ăn thực tế theo ao",
          body: "Sau khi cho ăn, ghi lượng và loại thức ăn đã dùng cho từng ao. Đội ngũ có thể đối chiếu lượng thực tế với kế hoạch trong ngày.",
        },
        {
          title: "Dùng kết quả kiểm tra nhá/vó để điều chỉnh khẩu phần",
          body: "Kiểm tra nhiều nhá/vó sau khi cho ăn từ 1,5 đến 2 giờ. Ghi lượng thức ăn còn lại và xem cùng tình trạng nước trước khi điều chỉnh cữ tiếp theo.",
        },
        {
          title: "Theo dõi hiệu quả sử dụng thức ăn qua FCR",
          body: "Xem hệ số chuyển đổi thức ăn (FCR) cùng nhật ký cho ăn và kết quả lấy mẫu tăng trưởng. So sánh lượng thức ăn đã dùng với phần sinh khối tăng thêm để đánh giá hiệu quả từng ao.",
        },
        {
          title: "Đối chiếu lượng đã dùng với tồn kho",
          body: "Nhật ký cho ăn trừ lượng thức ăn đã dùng khỏi tồn kho. Kiểm tra lượng còn lại trước khi lên lịch cho ăn tiếp hoặc đặt thêm thức ăn.",
        },
      ]}
      checklist={[
        "Dùng trọng lượng trung bình và sinh khối gần nhất để tính khẩu phần ban đầu.",
        "Chia khẩu phần theo lịch từng cữ và ghi lượng thức ăn đã dùng cho mỗi ao.",
        "Kiểm tra nhiều nhá/vó và ghi lượng thức ăn còn lại.",
        "Xem FCR cùng lượng thức ăn đã dùng và phần sinh khối tăng thêm.",
        "Kiểm tra tồn kho trước khi chuẩn bị khẩu phần tiếp theo.",
      ]}
      faqs={[
        {
          question: "Tôm nặng trung bình 14 g thì nên bắt đầu với khẩu phần bao nhiêu?",
          answer: "Hướng dẫn của Shrimply lấy 3,3% sinh khối trong ao mỗi ngày làm mức khởi đầu. Điều chỉnh khẩu phần theo kết quả kiểm tra nhá/vó và tình trạng ao.",
        },
        {
          question: "Khi nào nên kiểm tra nhá/vó?",
          answer: "Bắt đầu kiểm tra sau khi cho ăn từ 1,5 đến 2 giờ. So sánh kết quả ở nhiều nhá/vó trước khi đổi khẩu phần.",
        },
        {
          question: "Khi nào Shrimply trừ tồn kho thức ăn?",
          answer: "Hệ thống trừ tồn kho khi đội ngũ ghi lượng thức ăn thực tế đã cho xuống ao. Số liệu thức ăn khi lấy mẫu dùng để xem FCR và dự báo.",
        },
      ]}
      related={[
        { href: "/vi/features/feed-inventory", label: "Quản lý kho thức ăn", description: "Theo dõi lượng thức ăn đã dùng và lượng tồn kho cho các ao." },
        { href: "/vi/resources/vannamei-feeding-rate", label: "Bảng tỷ lệ cho ăn tôm thẻ chân trắng", description: "Tính khẩu phần ban đầu theo trọng lượng trung bình và sinh khối." },
        { href: "/vi/resources/feed-tray-observations", label: "Hướng dẫn kiểm tra nhá/vó", description: "Dựa vào kết quả kiểm tra nhá/vó để theo dõi sức ăn của tôm." },
        { href: "/vi/features/growth-sampling", label: "Lấy mẫu tăng trưởng và theo dõi FCR", description: "Xem lượng thức ăn đã dùng cùng tốc độ tăng trưởng và sinh khối." },
        { href: "/vi/resources/fcr-shrimp-farming", label: "FCR trong nuôi tôm", description: "Tìm hiểu cách dùng nhật ký ao để đánh giá hiệu quả sử dụng thức ăn." },
        { href: "/vi/how-it-works", label: "Cách Shrimply hoạt động", description: "Xem cách dùng nhật ký hằng ngày để đánh giá tình hình từng ao." },
      ]}
    />
  );
}
