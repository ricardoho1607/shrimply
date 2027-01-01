import type { ResourceArticle } from "../resourceLibrary";
import { vibrioHarveyiResource } from "../vibrioHarveyiResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...vibrioHarveyiResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Rủi ro dịch bệnh",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả và Người thẩm định",
  authorHref: "/vi/about",
  title: "Vì sao tôm thẻ chân trắng phát sáng ban đêm và nên xử lý thế nào?",
  seoTitle: "Vibrio harveyi ở tôm phát sáng: Dấu hiệu và cách xử lý",
  description: "Tôm thẻ phát sáng xanh vào ban đêm? Học cách phân biệt ánh sáng trên thân tôm với đốm sáng do tảo, giữ đủ oxy đến sáng và biết khi nào cần gửi mẫu xét nghiệm.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Thân tôm thẻ phát sáng xanh lam lục có thể là dấu hiệu bệnh phát sáng do Vibrio harveyi, vì vậy tối nay bạn hãy bật tất cả quạt nước, quan sát 3-5 con tôm yếu trong bóng tối hoàn toàn suốt 5 phút, giảm 30-50% khẩu phần cữ tới nếu còn thức ăn trên sàng và giữ DO lúc sáng sớm trên 5 mg/L."],
  readTime: "4 phút đọc",
  tags: ["Vibrio harveyi", "tôm phát sáng", "bệnh phát sáng"],
  image: { ...vibrioHarveyiResource.image, src: "/resources/images/vibrio-harveyi-udang-bercahaya-pondlight-vi.jpg", alt: "Phân biệt tôm phát sáng (Vibrio harveyi udang bercahaya) với nước lấp lánh, kiểm tra quạt nước và thức ăn dư trên sàng." },
  relatedFeature: { label: "Theo dõi chất lượng nước", href: "/vi/features/water-quality-monitoring" },
  keyTakeaways: [
    "Khi nghi tôm phát sáng do Vibrio harveyi, quan sát 3-5 con tôm yếu trong bóng tối hoàn toàn suốt 5 phút để xem ánh sáng có đi theo thân tôm không.",
    "Bật tất cả quạt nước. Giữ DO lúc sáng sớm trên 5 mg/L, theo dõi sát ở 4-5 mg/L và tăng sục khí ngay khi dưới 4 mg/L.",
    "Nếu còn thức ăn dư, giảm 30-50% khẩu phần cữ tới. Chỉ thay 10-20% nước khi nước cấp đã xử lý, an toàn và phù hợp.",
    "Trong thí nghiệm trên hậu ấu trùng, tỷ lệ sống là 53% ở mật độ vi khuẩn cao nhất và 100% ở nhóm đối chứng. Đây không phải ngưỡng áp dụng cho ao.",
  ],
  sections: [
    {
      heading: "Vì sao tôm thẻ chân trắng phát sáng ban đêm?",
      body: [
        "Một số vi khuẩn Vibrio, trong đó có Vibrio harveyi, tạo ra ánh sáng nhờ phản ứng hóa học mà bạn dễ thấy hơn trong bóng tối.",
        "Hãy nhìn vị trí phát sáng. Nếu chỉ có đốm sáng lóe lên theo gợn nước, nguồn sáng có thể là sinh vật phù du. Nếu nước đã lặng mà ánh sáng vẫn theo thân tôm, hãy nghĩ đến bệnh phát sáng. Nhìn bằng mắt không thể xác định loài vi khuẩn.",
      ],
    },
    {
      heading: "Tôm thẻ nhiễm Vibrio harveyi có dấu hiệu gì?",
      body: [
        "Tôm có thể lờ đờ, phản ứng chậm, ăn ít đi và có những mảng cơ đục.",
        "Kiểm tra thức ăn còn lại trên sàng. Nếu thức ăn dư nhiều hơn, tôm chậm lớn hoặc [tôm chết rải rác](/vi/resources/udang-vaname-mati-lambat), hãy đối chiếu với ghi chép hôm qua và liên hệ phòng xét nghiệm trước khi số tôm chết tăng mạnh.",
      ],
    },
    {
      heading: "Khi nào ao tôm dễ gặp vấn đề với Vibrio harveyi nhất?",
      body: [
        "Nguy cơ tăng khi tôm bị stress và lượng vi khuẩn tăng cao, nhất là ở giai đoạn hậu ấu trùng và tôm còn nhỏ.",
        "Vibrio vốn có trong nước biển và ruột tôm. Khi thức ăn dư và [bùn đen](/vi/resources/lumpur-hitam-h2s-tambak-udang-vaname) tích tụ, vi khuẩn phân hủy chất thải tiêu thụ oxy. Nước ấm, độ mặn cao, thả dày, oxy hòa tan (DO) thấp hoặc nhiệt độ và độ mặn thay đổi đột ngột đều có thể làm tôm thêm stress.",
        "Ví dụ tính từ thí nghiệm trên hậu ấu trùng tôm thẻ. So với nhóm mật độ thấp, mật độ vi khuẩn cao nhất gấp 10.000.000 CFU/mL ÷ 100.000 CFU/mL = 100 lần. Tỷ lệ sống ở nhóm mật độ cao nhất là 53%, còn nhóm đối chứng không bổ sung V. harveyi là 100%.",
        "CFU/mL là số đơn vị hình thành khuẩn lạc trong mỗi mililít. Kết quả này không phải ngưỡng an toàn cho nước ao hay số khuẩn lạc trên TCBS. Hãy hạn chế thức ăn dư, hút bùn và giữ đủ oxy thay vì cố diệt hết Vibrio.",
      ],
    },
    {
      heading: "Xử lý thế nào khi tôm thẻ phát sáng?",
      body: [
        "Bật ngay tất cả quạt nước và đo lại DO đến khi ổn định, kể cả lúc gần sáng.",
        "Đây là các bước thực tế để giảm stress cho tôm. Hãy điều chỉnh cùng kỹ thuật viên theo tình trạng ao. Các con số trong bảng không dự báo dịch bệnh hay bảo đảm tôm sẽ khỏi.",
      ],
      ordered: true,
      items: [
        "Quan sát 3-5 con tôm yếu trong bóng tối hoàn toàn suốt 5 phút. Ghi lại ánh sáng đi theo thân tôm hay chỉ xuất hiện trong nước.",
        "Cách ly ao và dùng dụng cụ riêng. Vớt tôm chết. Liên hệ phòng xét nghiệm thủy sản để gửi mẫu tôm yếu và nước, yêu cầu nuôi cấy trên TCBS và định danh vi khuẩn. Màu khuẩn lạc chưa đủ để xác định loài.",
        "Nếu trên sàng còn thức ăn, giảm 30-50% khẩu phần cữ tiếp theo và kiểm tra lại trước khi tăng. Nếu DO dưới 4 mg/L, tăng sục khí ngay và tạm ngừng cho ăn đến khi DO phục hồi.",
        "Hút bùn nhẹ nhàng, tránh khuấy đáy. Chỉ thay 10-20% nước nếu nước ao lắng đã xử lý, an toàn, có nhiệt độ và độ mặn phù hợp. Nếu dùng men vi sinh Bacillus, làm theo nhãn sản phẩm và hướng dẫn của kỹ thuật viên.",
        "Trước vụ sau, cải tạo đáy ao, lọc và xử lý nước cấp trong ao lắng. Kiểm tra giấy chứng nhận sạch mầm bệnh cụ thể (SPF) và kết quả PCR của đúng lô tôm giống. Dùng bộ dụng cụ riêng cho mỗi ao.",
      ],
      table: {
        caption: "Bảng kiểm tra tôm phát sáng",
        columns: ["Mục kiểm tra", "Mức tham khảo"],
        rows: [
          ["Dấu hiệu điển hình", "Thân tôm phát sáng xanh lam lục trong bóng tối hoàn toàn"],
          ["Kiểm tra nhanh", "3-5 con tôm yếu trong 5 phút"],
          ["Thức ăn", "Nếu còn dư trên sàng, giảm 30-50% khẩu phần cữ tới"],
          ["DO lúc sáng sớm", "Trên 5 mg/L"],
          ["Theo dõi sát", "4-5 mg/L"],
          ["Nguy hiểm", "Dưới 4 mg/L"],
          ["Độ mặn", "10-25 ppt"],
          ["Nhiệt độ", "28-32 °C"],
          ["Thay nước", "10-20% chỉ khi nước cấp đã xử lý, an toàn và phù hợp"],
          ["Xác nhận tại phòng xét nghiệm", "Nuôi cấy trên TCBS và định danh vi khuẩn"],
          ["Tỷ lệ chết do bệnh Vibrio theo DFO Canada", "Từ không đáng kể đến 100%, nhất là hậu ấu trùng và tôm non. Khoảng này không dự báo thiệt hại ở ao nuôi thương phẩm."],
        ],
      },
    },
    {
      heading: "Phân biệt Vibrio harveyi với EMS hoặc AHPND thế nào?",
      body: [
        "Thân tôm yếu phát sáng gợi ý bệnh phát sáng, còn tôm chết sớm kèm gan tụy nhợt màu và teo nhỏ khiến bạn cần nghĩ đến [EMS hoặc AHPND](/vi/resources/ems-ahpnd-vibrio-udang-vaname).",
        "Ở tôm bị AHPND, độc tố của một số vi khuẩn như Vibrio parahaemolyticus làm tổn thương gan tụy, cơ quan giúp tôm tiêu hóa thức ăn. Phát sáng không phải dấu hiệu điển hình của AHPND. Hãy xét nghiệm để xác định nguyên nhân ngay cả khi tôm không phát sáng.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi kết quả quan sát trong tối và thức ăn dư trên sàng vào ghi chú từng ao trong Shrimply. Nhập số tôm chết mỗi ngày, DO lúc sáng sớm, nhiệt độ và độ mặn. Nhờ Orson so sánh xu hướng qua từng ngày để nhận ra ao đang xấu đi trước khi số tôm chết tăng mạnh. Miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Nước ao phát sáng có luôn do Vibrio harveyi không?",
      answer: "Không. Đốm sáng khi nước chuyển động có thể do sinh vật phù du. Nếu thân tôm yếu phát sáng, hãy gửi mẫu xét nghiệm.",
    },
    {
      question: "Vibrio harveyi có phải là EMS không?",
      answer: "Không. Vibrio harveyi là vi khuẩn. EMS chỉ hội chứng chết sớm, còn AHPND là bệnh do độc tố làm tổn thương gan tụy.",
    },
    {
      question: "Việc đầu tiên khi thấy tôm phát sáng là gì?",
      answer: "Bật tất cả quạt nước và đo DO. Giữ DO lúc sáng sớm trên 5 mg/L. Quan sát 3-5 con tôm yếu trong bóng tối hoàn toàn suốt 5 phút và liên hệ phòng xét nghiệm.",
    },
    {
      question: "Có dùng kháng sinh cho tôm nhiễm Vibrio harveyi được không?",
      answer: "Không tự dùng. Hãy chờ kết quả định danh vi khuẩn và chỉ dẫn của bác sĩ thú y thủy sản hoặc chuyên gia có thẩm quyền. Tuân thủ quy định địa phương và thời gian ngừng thuốc để giảm nguy cơ tồn dư và kháng thuốc.",
    },
  ],
};
