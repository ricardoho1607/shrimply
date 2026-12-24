import type { ResourceArticle } from "../resourceLibrary";
import { blackGillResource } from "../blackGillResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...blackGillResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Làm sao để xử lý bệnh đen mang ở tôm thẻ chân trắng?",
  seoTitle: "Đen mang ở tôm thẻ chân trắng: Dấu hiệu và cách xử lý",
  description: "Nhận biết bệnh đen mang ở tôm thẻ, giữ DO lúc sáng sớm trên 5 mg/L và xem khi nào nên thay 10-30% nước mỗi ngày trong 3 ngày hoặc dùng vôi tôi 5-10 ppm.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Để xử lý đen mang ở tôm thẻ, bạn giữ DO lúc sáng sớm trên 5 mg/L, thay 10-30% nước mỗi ngày trong 3 ngày liên tiếp nếu nước cấp an toàn và chỉ dùng vôi tôi 5-10 ppm vào ban đêm khi kết quả đo pH, hướng dẫn trên nhãn và cán bộ kỹ thuật cho phép."],
  readTime: "5 phút đọc",
  tags: ["đen mang ở tôm thẻ", "DO sáng sớm", "chất lượng nước", "Fusarium"],
  image: { ...blackGillResource.image, alt: "So sánh mang trắng ngà với mang tôm thẻ bị đen (insang hitam udang vaname), lượng nước thay và DO sáng sớm" },
  relatedFeature: { label: "Phần Mềm Giám Sát Nước", href: "/vi/features/water-quality-monitoring" },
  keyTakeaways: [
    "Đen mang ở tôm thẻ có nhiều nguyên nhân. So sánh mang của vài con trước khi chọn cách xử lý.",
    "Mục tiêu DO sáng sớm trên 5 mg/L. Theo dõi sát ở 4-5 mg/L. Dưới 4 mg/L là nguy hiểm.",
    "Thay 10-30% nước mỗi ngày trong 3 ngày liên tiếp nếu nước cấp an toàn.",
    "Dùng vôi tôi Ca(OH)₂ ở mức 5-10 ppm vào ban đêm chỉ khi kết quả đo pH, hướng dẫn trên nhãn và cán bộ kỹ thuật cho phép.",
    "Dùng 2 ppm cám gạo ủ với mật rỉ đường (1:2) trong 3 ngày nếu DO ổn định và có hướng dẫn kỹ thuật. Dùng Rhodococcus và Rhodobacter 0,5-1 ppm vào buổi chiều nếu phù hợp với nhãn sản phẩm và kết quả kiểm tra nước.",
  ],
  sections: [
    {
      heading: "Vì sao tôm thẻ chân trắng bị đen mang?",
      body: [
        "Mang có thể sẫm màu do cặn bẩn bám vào hoặc do nhiễm tác nhân gây bệnh như nấm Fusarium và Aspergillus flavus.",
        "Chỉ nhìn màu mang thì chưa biết được nguyên nhân. Thức ăn thừa và chất thải tích tụ dưới đáy ao. Vi khuẩn tiêu thụ oxy khi phân hủy chúng. Mang bị bám bẩn hoặc tổn thương khiến tôm khó lấy oxy dù chỉ số [oxy hòa tan (DO)](/vi/resources/vannamei-water-quality-parameters) có vẻ đủ. DO dưới 4 mg/L rất nguy hiểm vì tôm càng khó thở.",
      ],
    },
    {
      heading: "Tôm thẻ bị đen mang có dấu hiệu gì?",
      body: [
        "Mang bình thường trong hoặc trắng ngà, khi bị bệnh chuyển sang nâu sẫm đến đen.",
        "Khi [lấy mẫu tôm](/vi/resources/cara-sampling-udang-vaname) hoặc nhấc sàng ăn, bạn so màu mang của vài con dưới cùng ánh sáng. Nhìn qua vỏ đầu ngực ngay phía trên gốc chân bò và xem mang có sưng không. Tôm có thể yếu, giảm ăn và chậm lớn.",
      ],
    },
    {
      heading: "Xử lý đen mang ở tôm thẻ như thế nào?",
      body: [
        "Bật hết quạt nước nếu [tôm nổi đầu](/vi/resources/udang-vaname-naik-ke-permukaan), rồi đo DO và kiểm tra amoniac.",
        "Giảm thức ăn nếu [sàng còn dư](/vi/resources/feed-tray-observations). Xi phông chất thải, tránh khuấy bùn. Nếu [amoniac cao](/vi/resources/cara-menurunkan-amonia-tambak-udang), kiểm tra nước cấp trước. Thay nước từ từ bằng nước ao lắng đã xử lý, có nhiệt độ, pH và độ mặn gần với nước ao nuôi.",
        "Dưới đây là các phương án theo JALA. Tránh dùng tất cả cùng lúc. Vôi tôi Ca(OH)₂ có thể làm pH tăng nhanh và khác với vôi sống (CaO). Khi DO thấp, hoãn dùng hỗn hợp ủ vì quá trình phân hủy tiêu hao oxy. Đọc nhãn [men vi sinh](/vi/resources/probiotik-udang-vaname) vì nồng độ từng sản phẩm khác nhau.",
      ],
      table: {
        compact: true,
        caption: "Bảng xử lý đen mang ở tôm thẻ chân trắng",
        columns: ["Biện pháp", "Mức tham khảo và điều kiện"],
        rows: [
          ["Thay nước", "10-30% mỗi ngày trong 3 ngày liên tiếp nếu nước cấp an toàn."],
          ["Vôi tôi Ca(OH)₂", "5-10 ppm vào ban đêm chỉ khi kết quả đo pH, hướng dẫn trên nhãn và cán bộ kỹ thuật cho phép."],
          ["Cám gạo ủ với mật rỉ đường", "Tỷ lệ 1:2, dùng 2 ppm trong 3 ngày nếu DO ổn định và có hướng dẫn kỹ thuật."],
          ["Rhodococcus và Rhodobacter", "0,5-1 ppm vào buổi chiều nếu phù hợp với nhãn sản phẩm và kết quả kiểm tra nước."],
          ["DO sáng sớm", "Mục tiêu trên 5 mg/L. Theo dõi sát ở 4-5 mg/L. Dưới 4 mg/L là nguy hiểm."],
          ["Phơi đáy trước khi thả", "Khoảng 7-14 ngày đến khi đất nứt. Sau vụ có tôm đen mang, phơi khoảng 2 tuần."],
        ],
      },
      afterTable: "Ví dụ tính cho ao chứa 1.000 m³ nước. Mỗi ngày trong 3 ngày, lượng nước mới là 1.000 m³ × 10-30% = 100-300 m³. Với Ca(OH)₂ tinh khiết, 5-10 ppm = 5-10 g/m³, nên 1.000 m³ × 5-10 g/m³ = 5-10 kg. Đây là khối lượng hoạt chất, cần kiểm tra điều kiện ao trước khi dùng.",
    },
    {
      heading: "Tôm thẻ bị đen mang có hồi phục được không?",
      body: [
        "Mang có thể sạch hơn khi cặn bẩn bong ra và nước tốt lên, nhưng lột xác không đảm bảo tôm hết nhiễm bệnh.",
        "Giữ DO sáng sớm trên 5 mg/L. Sau khi tôm lột xác, xem mang có sạch hơn và thức ăn dư có giảm không. Ghi [số tôm chết hằng ngày](/vi/resources/shrimp-mortality-tracking). Nếu số chết tăng hoặc tôm vẫn khó thở, liên hệ ngay cán bộ kỹ thuật hoặc phòng xét nghiệm, đừng chờ tôm lột xác.",
      ],
    },
    {
      heading: "Làm sao để phòng đen mang ở tôm thẻ?",
      body: [
        "Giữ đáy ao sạch và điều chỉnh khẩu phần theo lượng thức ăn còn trên sàng.",
        "Khi [chuẩn bị ao](/vi/resources/persiapan-tambak-udang-vaname), dọn bùn rồi phơi đáy đất 7-14 ngày đến khi nứt và bón vôi theo kết quả kiểm tra đất. Sau vụ có tôm đen mang, JALA khuyên phơi khoảng 2 tuần. Chọn giống sạch các mầm bệnh cụ thể (SPF) và kiểm tra kết quả PCR của lô giống. Xi phông định kỳ, thay nước từ từ theo kết quả đo và giữ DO sáng sớm trên 5 mg/L.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi DO trước bình minh, amoniac, thức ăn dư trên sàng, số tôm chết hằng ngày và tình trạng mang khi lấy mẫu theo từng ao trên Shrimply. So với 3-5 ngày trước, Orson giúp bạn nhận ra DO sáng sớm giảm và thức ăn bắt đầu dư trước khi mang chuyển đen. Miễn phí đến 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Tôm thẻ bị đen mang có hồi phục được không?", answer: "Mang có thể sạch hơn khi cặn bẩn bong ra và nước tốt lên, nhưng lột xác không đảm bảo tôm hết nhiễm bệnh." },
    { question: "Vì sao mang tôm chuyển đen?", answer: "Mang có thể sẫm màu do cặn bẩn bám vào hoặc do nhiễm tác nhân gây bệnh như nấm Fusarium và Aspergillus flavus." },
    { question: "Dùng bao nhiêu vôi tôi khi tôm đen mang?", answer: "Dùng vôi tôi Ca(OH)₂ ở mức 5-10 ppm vào ban đêm chỉ khi kết quả đo pH, hướng dẫn trên nhãn và cán bộ kỹ thuật cho phép." },
    { question: "Phơi đáy ao bao lâu?", answer: "Khoảng 7-14 ngày đến khi đất nứt. Sau vụ có tôm đen mang, phơi khoảng 2 tuần." },
    { question: "DO sáng sớm nên đạt bao nhiêu?", answer: "Mục tiêu trên 5 mg/L. Theo dõi sát ở 4-5 mg/L. Dưới 4 mg/L là nguy hiểm." },
    { question: "Nên thay bao nhiêu nước?", answer: "10-30% mỗi ngày trong 3 ngày liên tiếp nếu nước cấp an toàn." },
    { question: "Liều hỗn hợp ủ và men vi sinh là bao nhiêu?", answer: "Dùng 2 ppm cám gạo ủ với mật rỉ đường (1:2) trong 3 ngày nếu DO ổn định và có hướng dẫn kỹ thuật. Dùng Rhodococcus và Rhodobacter 0,5-1 ppm vào buổi chiều nếu phù hợp với nhãn sản phẩm và kết quả kiểm tra nước." },
  ],
};
