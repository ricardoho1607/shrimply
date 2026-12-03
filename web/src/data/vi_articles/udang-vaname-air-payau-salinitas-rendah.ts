import type { ResourceArticle } from "../resourceLibrary";
import { brackishWaterResource } from "../vannameiBrackishWater";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...brackishWaterResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  title: "Tôm thẻ chân trắng có sống được trong nước lợ độ mặn thấp và qua mùa mưa không?",
  seoTitle: "Tôm thẻ chân trắng nuôi nước lợ mùa mưa",
  description: "Tôm thẻ chân trắng tăng trưởng tốt ở 10-25 ppt và có thể nuôi ở 5-25 ppt khi điều chỉnh khoáng. Giữ độ kiềm 100-160 mg/L để pH ổn định trong suốt mùa mưa.",
  quickAnswer: "Tôm thẻ chân trắng tăng trưởng tốt nhất ở độ mặn 10-25 ppt và có thể nuôi trong nước lợ 5-25 ppt khi điều chỉnh khoáng.",
  readTime: "4 phút đọc",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả và thẩm định chuyên môn",
  relatedFeature: { label: "Theo dõi chất lượng nước", href: "/vi/features/water-quality-monitoring" },
  takeaways: [],
  keyTakeaways: [
    "Tôm thẻ chân trắng nuôi nước lợ tăng trưởng tốt nhất ở 10-25 ppt và có thể nuôi ở 5-25 ppt khi điều chỉnh khoáng.",
    "Dưới 15 ppt, kiểm tra kali (K), magiê (Mg) và canxi (Ca), rồi bổ sung khoáng còn thiếu để tôm lột xác thuận lợi.",
    "Giữ độ kiềm 100-160 mg/L để ổn định pH, nhất là vào mùa mưa.",
    "Sau mưa lớn, đo pH, DO và độ mặn, tháo lớp nước ngọt trên mặt nếu còn phân tầng và tạm ngừng tăng thức ăn đến khi nước ổn định.",
    "Độ mặn, pH và DO có thể giảm đột ngột khi mưa lớn, vì vậy hãy duy trì sục khí.",
  ],
  sections: [
    {
      heading: "Độ mặn tối ưu cho tôm thẻ chân trắng là bao nhiêu?",
      body: [
        "Độ mặn tối ưu khi nuôi thương phẩm tôm thẻ chân trắng là 10-25 ppt và có thể dùng nước lợ 5-25 ppt khi điều chỉnh khoáng.",
        "MPEDA dùng khoảng 10-25 ppt làm mốc tham khảo khi nuôi thương phẩm. Ao có phù hợp hay không còn tùy chất lượng tôm giống, nguồn nước và cân bằng khoáng. Nếu độ mặn của nước trại giống và nước ao chênh nhau nhiều, hãy đo cả hai và điều chỉnh từ từ nước chứa tôm giống trước khi thả. Đó là cách thuần độ mặn.",
        "Tôm điều hòa lượng muối trong cơ thể qua mang. Khi độ mặn thay đổi đột ngột, tôm phải dùng nhiều năng lượng hơn để giữ cân bằng muối nên dễ bị stress. Điều chỉnh từ từ giúp tôm có thời gian thích nghi. Bạn cũng có thể đối chiếu kết quả đo với [hướng dẫn thông số chất lượng nước ao tôm thẻ](/vi/resources/vannamei-water-quality-parameters).",
      ],
      table: {
        compact: true,
        caption: "Bảng tham khảo độ mặn và quản lý mùa mưa",
        columns: ["Chỉ tiêu", "Mốc tham khảo"],
        rows: [
          ["Độ mặn tối ưu", "10-25 ppt"],
          ["Khoảng độ mặn nước lợ dùng để nuôi", "5-25 ppt khi điều chỉnh khoáng"],
          ["Khoáng cần kiểm tra dưới 15 ppt", "K, Mg, Ca. Bổ sung theo kết quả xét nghiệm."],
          ["Độ kiềm", "100-160 mg/L tính theo CaCO₃"],
          ["Rủi ro mùa mưa", "Độ mặn, pH và DO có thể giảm đột ngột"],
        ],
      },
    },
    {
      heading: "Nước có độ mặn thấp có thể thiếu khoáng nào?",
      body: [
        "Dưới 15 ppt, hãy kiểm tra kali (K), magiê (Mg) và canxi (Ca), rồi bổ sung khoáng thiếu theo kết quả đo để hỗ trợ tôm lột xác.",
        "Kali giúp tôm giữ cân bằng muối. Canxi giúp vỏ mới cứng lại, còn magiê hỗ trợ hình thành vỏ. Mất cân bằng khoáng có thể làm tôm lột xác không thành công hoặc mềm vỏ lâu. Tôm mềm vỏ dễ chết hoặc bị tôm khác ăn.",
        "Kiểm tra nước nguồn và nước ao trước khi thả. Đo lại sau mưa lớn, sau khi thay nước hoặc khi nhiều con bị mềm vỏ kéo dài. Hàm lượng khoáng tùy nguồn nước. Nếu kết quả cho thấy thiếu khoáng, hãy chọn sản phẩm khoáng dùng trong nuôi tôm theo kết quả đo và hướng dẫn trên nhãn, bổ sung từ từ rồi đo lại trước khi thêm.",
      ],
    },
    {
      heading: "Ao nuôi tôm thay đổi thế nào vào mùa mưa?",
      body: [
        "Mưa lớn có thể làm độ mặn, pH và oxy hòa tan (dissolved oxygen, DO) giảm đột ngột, khiến tôm bị stress và dễ mắc bệnh hơn.",
        "Nước mưa ít mặn thường nhẹ hơn và có thể tạo một lớp trên mặt ao. Lớp nước này làm loãng muối và chất đệm pH, còn nước chảy từ bờ ao có thể mang theo axit. Phân tầng có thể cản oxy xuống đáy ao, trong khi vi khuẩn phân hủy thức ăn thừa cũng tiêu thụ oxy.",
      ],
      ordered: true,
      items: [
        "Duy trì sục khí để tôm có đủ oxy.",
        "Đo pH, DO và độ mặn gần mặt và đáy ao sau mưa. Nếu lớp nước ngọt còn tách riêng, tháo qua cửa xả mặt phù hợp để tránh làm ao cạn quá mức, rồi đo lại.",
        "Tạm ngừng tăng thức ăn đến khi nước ổn định và tôm ăn bình thường trở lại. Kiểm tra thức ăn dư trong sàng ăn (feeding tray) để thức ăn phân hủy không làm tăng tiêu hao oxy.",
      ],
    },
    {
      heading: "Nên giữ độ kiềm ao nuôi tôm ở mức nào?",
      body: [
        "Giữ độ kiềm 100-160 mg/L tính theo CaCO₃ để ổn định pH, nhất là vào mùa mưa.",
        "Độ kiềm là khả năng dự trữ của nước để trung hòa axit. Khi độ kiềm thấp, nước mưa pha loãng và nước chảy từ bờ dễ làm pH giảm hơn. Nếu độ kiềm đủ, pH thường thay đổi ít hơn.",
        "Nếu đo được độ kiềm dưới mốc tham khảo, dùng vôi nông nghiệp (canxi cacbonat) phù hợp với điều kiện ao và hướng dẫn sản phẩm. Bổ sung từ từ, rồi đo lại độ kiềm và pH trước khi thêm.",
        "Mở mục Chất lượng nước trong Shrimply và ghi độ mặn, pH, DO và độ kiềm của từng ao mỗi ngày. So sánh số liệu trước và sau mưa để [đọc xu hướng chất lượng nước ao tôm](/vi/resources/water-quality-trends) và phát hiện chỉ số giảm trước khi tôm có dấu hiệu stress.",
      ],
    },
  ],
  example: {
    title: "Ví dụ tính độ mặn",
    paragraphs: [
      "Ppt nghĩa là phần nghìn. Trong nước lợ, 5 ppt tương đương khoảng 5 gam muối hòa tan mỗi lít, còn 10-25 ppt tương đương khoảng 10-25 gam mỗi lít. Vậy trong 1 m³ nước (1.000 lít), 10 ppt tương đương khoảng 10 kg muối hòa tan, còn 25 ppt khoảng 25 kg.",
      "Nước mưa gần 0 ppt làm tăng lượng nước mà hầu như không thêm muối. Nếu lớp nước ngọt còn trong ao, độ mặn bề mặt có thể giảm nhanh. Khi nước trộn lẫn, độ mặn trung bình cũng giảm. Nếu khoảng 10 kg muối hòa trong hơn 1.000 lít nước, mỗi lít sẽ chứa ít hơn 10 gam muối.",
    ],
  },
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi độ mặn, pH, DO và độ kiềm của từng ao trong Shrimply để Orson giúp bạn đọc xu hướng. Dùng thử miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply (tiếng Anh)" },
  },
  faqs: [
    {
      question: "Cần làm gì sau mưa lớn ở ao nuôi tôm?",
      answer: "Đo pH, DO và độ mặn gần mặt và đáy ao, tháo lớp nước ngọt trên mặt nếu còn phân tầng và tạm ngừng tăng thức ăn đến khi nước ổn định. Vào mùa mưa, giữ độ kiềm 100-160 mg/L tính theo CaCO₃.",
    },
    {
      question: "Vì sao tôm hay chết sau mưa?",
      answer: "DO thấp, pH giảm và độ mặn thay đổi đột ngột có thể xảy ra cùng lúc, khiến tôm khó hô hấp và bị stress. Nếu tôm tiếp tục chết, kiểm tra lại nước và liên hệ kỹ thuật viên thủy sản để tìm nguyên nhân.",
    },
    {
      question: "Có thể nuôi tôm thẻ chân trắng xa biển không?",
      answer: "Có thể nuôi trong nước lợ 5-25 ppt, với khoảng tối ưu 10-25 ppt. Điều chỉnh độ mặn từ từ, kiểm tra K, Mg và Ca, nhất là dưới 15 ppt, rồi bổ sung khoáng còn thiếu.",
    },
  ],
};
