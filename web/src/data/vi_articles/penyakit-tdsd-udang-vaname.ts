import type { ResourceArticle } from "../resourceLibrary";
import { tdsdResource } from "../tdsdResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...tdsdResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Rủi ro dịch bệnh",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Bệnh TDSD ở tôm thẻ chân trắng là gì và phòng bệnh thế nào?",
  seoTitle: "Bệnh TDSD ở tôm thẻ chân trắng và cách phòng",
  description: "TDSD ở tôm thẻ chân trắng thường gặp ở PL2-PL7. Tỷ lệ chết có thể đạt 60% vào ngày 2 và hơn 90% vào ngày 3. Xem dấu hiệu và cách kiểm tra PCR từng lô giống.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Bệnh TDSD (Translucent Post-Larvae Disease) thường gặp ở tôm thẻ chân trắng giai đoạn PL2-PL7 và có thể làm chết hơn 90% đàn trong 3 ngày kể từ khi xuất hiện dấu hiệu đầu tiên."],
  readTime: "4 phút đọc",
  tags: ["TDSD", "TPD", "Vibrio parahaemolyticus", "PL2-PL7"],
  image: { ...tdsdResource.image, alt: "Bệnh TDSD ở tôm thẻ PL2-PL7, thân trong suốt, tỷ lệ chết đến ngày 2 và 3 và xét nghiệm PCR" },
  relatedFeature: { label: "Cảnh báo dịch bệnh ở tôm", href: "/vi/features/disease-alerts" },
  keyTakeaways: [
    "Tôm thẻ chân trắng dễ mắc TDSD ở PL2-PL7. Tuổi PL tính từ khi tôm chuyển sang giai đoạn hậu ấu trùng, độc lập với ngày thả.",
    "Từ khi có dấu hiệu, tỷ lệ chết có thể đạt 60% vào ngày 2 và hơn 90% vào ngày 3.",
    "Kiểm tra giấy SPF và kết quả PCR từng lô. Cách ly ngay lô nghi nhiễm và liên hệ phòng xét nghiệm.",
  ],
  sections: [
    {
      heading: "Dấu hiệu sớm của TDSD ở tôm giống thẻ chân trắng là gì?",
      body: [
        "Thân tôm nhợt và trong như kính, gan tụy nhạt màu, đường ruột trông rỗng. Tôm bơi yếu, có thể chìm xuống đáy và bỏ ăn.",
        "Nếu tôm tụ quanh bờ, hãy kiểm tra cả oxy hòa tan (DO). Chỉ nhìn dấu hiệu thì chưa thể kết luận. Khi liên hệ phòng xét nghiệm, hãy dùng tên TPD, cách viết tắt của NACA cho bệnh này.",
      ],
    },
    {
      heading: "Nguyên nhân nào gây bệnh TDSD?",
      body: [
        "Một tác nhân là chủng Vibrio parahaemolyticus (VpTPD) mang gen mã hóa VHVP-1 và VHVP-2. Tổn thương gan tụy và ruột làm đường tiêu hóa trông trong suốt.",
        "Chủng gây [EMS/AHPND](/vi/resources/ems-ahpnd-vibrio-udang-vaname) mang gen độc tố pirAB. Dấu hiệu có thể giống nhau nên bạn cần yêu cầu xét nghiệm PCR đặc hiệu cho TPD. NACA ghi nhận dịch tại trại giống ở Trung Quốc năm 2020 và Việt Nam năm 2023.",
      ],
    },
    {
      heading: "TDSD làm tôm giống chết nhanh đến mức nào?",
      body: [
        "Theo NACA, tỷ lệ chết cộng dồn có thể đạt 60% vào ngày 2 và hơn 90% vào ngày 3. Ngày xuất hiện dấu hiệu đầu tiên là ngày 1.",
        "Ví dụ với lô 100.000 con, đến ngày 2 có 100.000 × 60% = 60.000 con chết. Đến ngày 3, hơn 90.000 con đã chết, còn lại dưới 10.000 con. Cả hai số đều tính trên lô ban đầu nên đừng cộng lại.",
        "Chờ thêm một ngày để xác nhận có thể khiến bạn mất gần hết lô giống. Hãy cách ly lô nghi nhiễm ngay khi chờ kết quả và [ghi số tôm chết hằng ngày](/vi/resources/shrimp-mortality-tracking).",
      ],
      table: {
        compact: true,
        caption: "Bệnh TDSD ở tôm thẻ chân trắng, thông tin chính",
        columns: ["Nội dung", "Thông tin"],
        rows: [
          ["Dấu hiệu điển hình", "Thân trong suốt, gan tụy nhợt, ruột trông rỗng"],
          ["Giai đoạn nguy cơ cao", "PL2-PL7"],
          ["Tỷ lệ chết đến ngày 2", "60%"],
          ["Tỷ lệ chết đến ngày 3", "Hơn 90%"],
          ["Tác nhân", "VpTPD mang gen mã hóa VHVP-1 và VHVP-2"],
          ["Chẩn đoán xác định", "Xét nghiệm PCR đặc hiệu cho TPD tại phòng xét nghiệm"],
        ],
      },
    },
    {
      heading: "Phòng TDSD ở ao nuôi và trại giống thế nào?",
      body: [
        "Khi [chọn tôm giống](/vi/resources/cara-memilih-benur-vaname), hãy yêu cầu trại giống cung cấp giấy chứng nhận SPF (sạch các mầm bệnh cụ thể) và kết quả PCR của lô giống. Đối chiếu mã lô và ngày xét nghiệm. Kiểm tra xem có xét nghiệm TPD không vì SPF chỉ áp dụng cho mầm bệnh ghi trên giấy.",
        "Nếu bạn thường thả PL8, giai đoạn nguy cơ cao PL2-PL7 thường diễn ra ở trại giống. Kiểm tra giấy tờ là bước phòng bệnh đầu tiên. Theo dõi sát sức ăn và số tôm chết trong những ngày đầu sau thả.",
        "Cách ly lô mới. Không trộn lô hay dùng chung dụng cụ giữa các ao vì nước bám trên dụng cụ có thể mang vi khuẩn. Vệ sinh và khử trùng dụng cụ. Chọn [mật độ thả](/vi/resources/vannamei-stocking-density) phù hợp với khả năng cấp oxy và theo dõi [chất lượng nước](/vi/resources/vannamei-water-quality-parameters), nhất là DO và pH.",
        "Nếu dùng men vi sinh, hãy làm theo nhãn. Đừng trông chờ vào kháng sinh hay sản phẩm quảng cáo chữa khỏi bệnh.",
      ],
    },
    {
      heading: "Phải làm gì khi phát hiện TDSD trong ao?",
      body: [
        "Ngừng sản xuất tại khu vực bị ảnh hưởng và cách ly hoàn toàn ao bệnh. Ngừng vận chuyển tôm, nước và dụng cụ. Không xả nước chưa xử lý ra kênh chung.",
        "Liên hệ cơ quan thú y thủy sản địa phương. Khi bệnh được xác nhận, làm theo hướng dẫn để tiêu hủy đàn nhiễm bệnh, xử lý nước và khử trùng toàn bộ cơ sở trước khi nuôi lại.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi lô tôm giống, số tôm chết hằng ngày và DO từng ao trong Shrimply từ ngày đầu. Thêm tuổi PL, ngày thả, số giấy SPF và kết quả PCR vào ghi chú ao. Theo dõi cả sức ăn và pH. Nhờ Orson đối chiếu lúc số tôm chết tăng đột ngột với tuổi PL và ngày thả. Miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "TDSD có giống AHPND hay EMS không?",
      answer: "Không. VpTPD mang gen mã hóa VHVP-1 và VHVP-2, còn chủng gây AHPND mang gen độc tố pirAB.",
    },
    {
      question: "Tôm ở tuổi nào dễ mắc nhất?",
      answer: "PL2-PL7. Tuổi PL tính từ đầu giai đoạn hậu ấu trùng, không phụ thuộc ngày thả.",
    },
    {
      question: "Có chữa được TDSD không?",
      answer: "Chưa có thuốc đặc trị được chứng minh có thể chặn bệnh khi đã xuất hiện dấu hiệu.",
    },
    {
      question: "Cần làm gì khi phát hiện TDSD?",
      answer: "Cách ly ao, ngừng sản xuất và báo cơ quan thú y. Tỷ lệ chết có thể đạt 60% vào ngày 2 và hơn 90% vào ngày 3 từ khi xuất hiện dấu hiệu.",
    },
    {
      question: "Tôm PL8 có an toàn trước TDSD không?",
      answer: "PL8 không đảm bảo tôm miễn nhiễm. Hãy kiểm tra kết quả PCR của lô giống và theo dõi sát sau thả.",
    },
  ],
};
