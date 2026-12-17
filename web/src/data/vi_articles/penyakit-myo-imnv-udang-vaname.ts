import type { ResourceArticle } from "../resourceLibrary";
import { myoResource } from "../myoResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...myoResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Rủi ro dịch bệnh",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Vì sao tôm thẻ chân trắng đỏ thân và bệnh Myo (IMNV) là gì?",
  seoTitle: "Bệnh Myo (IMNV) ở tôm thẻ: Dấu hiệu và phòng ngừa",
  description: "Bệnh Myo (IMNV) làm cơ đuôi tôm thẻ trắng đục rồi đỏ, có thể gây hao hụt 40-70% khi bùng phát. Nhận biết triệu chứng, kiểm tra nước và xét nghiệm RT-PCR.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Bệnh Myo do virus IMNV làm tổn thương cơ tôm thẻ chân trắng, khiến đuôi trắng đục rồi đỏ và có thể làm chết 40-70% số tôm trong ao."],
  readTime: "5 phút đọc",
  tags: ["Myo", "IMNV", "bệnh tôm thẻ chân trắng", "đục cơ", "RT-PCR"],
  image: { ...myoResource.image, alt: "Bệnh Myo IMNV ở tôm thẻ (penyakit myo imnv udang vaname): cơ đuôi trắng rồi đỏ, hao hụt 40-70%, RT-PCR và an toàn sinh học" },
  relatedFeature: { label: "Cảnh báo dịch bệnh ở tôm", href: "/vi/features/disease-alerts" },
  keyTakeaways: [
    "Bệnh Myo ở tôm thẻ chân trắng có thể gây hao hụt tích lũy 40-70% khi bùng phát, thường kéo dài nhiều ngày đến nhiều tuần.",
    "Kiểm tra cơ đuôi trắng đục như bông rồi có thể chuyển đỏ. Đỏ thân đơn thuần chưa đủ xác định Myo.",
    "Xác nhận IMNV bằng RT-PCR tại phòng xét nghiệm. Chưa có thuốc đặc trị.",
    "Kiểm tra SPF và PCR từng lô giống, giữ nước ổn định, vớt tôm chết và dùng dụng cụ riêng cho từng ao.",
  ],
  sections: [
    {
      heading: "Bệnh Myo ở tôm thẻ chân trắng có dấu hiệu gì?",
      body: [
        "Cơ ở các đốt đuôi tôm trắng đục như mây hoặc bông, sau đó mặt bụng và đuôi có thể chuyển đỏ như tôm luộc.",
        "Tôm có thể yếu, co rút, bơi chậm và giảm ăn, dù một số con vẫn ăn đến khi bị stress nặng. IMNV làm hỏng sợi cơ, gây hoại tử (chết mô). Cơ bị tổn thương mất độ trong rồi có thể chuyển đỏ.",
        "Dấu hiệu thường xuất hiện sau stress, nhưng chất lượng nước kém và bệnh khác cũng có thể làm tôm đỏ. Cơ trắng bên trong cơ thể khác với đốm ở vỏ đôi khi gặp trong [bệnh đốm trắng](/vi/resources/white-spot-syndrome-virus-shrimp).",
        "Giảm ăn cũng có thể gặp khi nhiễm [EMS/AHPND](/vi/resources/ems-ahpnd-vibrio-udang-vaname), còn [TDSD](/vi/resources/penyakit-tdsd-udang-vaname) chủ yếu ảnh hưởng đến tôm giống.",
      ],
    },
    {
      heading: "Nguyên nhân nào gây bệnh Myo?",
      body: [
        "Myo do virus gây hoại tử cơ truyền nhiễm (IMNV), một virus RNA sợi kép được xếp vào họ Totiviridae trong tài liệu khoa học.",
        "Bệnh được báo cáo lần đầu ở Brazil năm 2002, sau đó ở Indonesia năm 2006 tại Situbondo, Đông Java. Tôm từ giai đoạn ấu niên đến gần trưởng thành dễ mắc bệnh trong ao nuôi thương phẩm.",
        "Tôm khỏe có thể nhiễm IMNV khi ăn tôm bệnh hoặc tôm chết. Lây qua nước và từ tôm bố mẹ sang tôm giống cũng được nghi ngờ. Thay đổi nhiệt độ hay độ mặn đột ngột, nước kém và stress do thao tác có thể kích hoạt triệu chứng ở tôm đã nhiễm virus.",
      ],
    },
    {
      heading: "IMNV nguy hiểm đến mức nào đối với ao nuôi?",
      body: [
        "Theo NACA và nghiên cứu trên Virus Research, tỷ lệ chết tích lũy khi IMNV bùng phát có thể đạt 40-70%, thường kéo dài nhiều ngày đến nhiều tuần.",
        "Ví dụ ao của bạn có 100.000 con. Với tỷ lệ chết 40%, 100.000 × 40% = 40.000 con chết và 60.000 con sống. Với 70%, 100.000 × 70% = 70.000 con chết và 30.000 con sống. Như vậy 40.000-70.000 con chết và chỉ còn 30.000-60.000 con. Đây là ví dụ tính rủi ro.",
        "Tôm chết dần nên nếu vẫn cho ăn như còn đủ đàn, FCR (hệ số chuyển đổi thức ăn) sẽ xấu đi. Thức ăn dư tăng chất hữu cơ và tiêu hao oxy khi phân hủy. [Ghi nhận hao hụt hằng ngày](/vi/resources/shrimp-mortality-tracking), cập nhật sinh khối ước tính và đối chiếu kết quả lấy mẫu với [bảng tăng trưởng tôm thẻ](/vi/resources/vannamei-growth-chart).",
      ],
      table: {
        compact: true,
        caption: "Bệnh Myo (IMNV) ở tôm thẻ chân trắng, thông tin chính",
        columns: ["Nội dung kiểm tra", "Thông tin"],
        rows: [
          ["Dấu hiệu điển hình", "Cơ đuôi trắng rồi mặt bụng đỏ"],
          ["Tác nhân", "IMNV"],
          ["Tỷ lệ chết khi bùng phát", "40-70%"],
          ["Lần đầu ở Indonesia", "2006, Situbondo, Đông Java"],
          ["Đường lây", "Ăn tôm bệnh hoặc chết, nghi qua nước và từ bố mẹ sang giống"],
          ["Xác nhận", "Xét nghiệm RT-PCR tại phòng xét nghiệm"],
        ],
      },
    },
    {
      heading: "Làm sao phòng bệnh Myo trong ao của bạn?",
      body: [
        "Chọn tôm giống không nhiễm IMNV từ trại uy tín, yêu cầu giấy SPF (sạch các mầm bệnh cụ thể) và kết quả PCR từng lô trước khi thả.",
        "Khi [chọn tôm giống](/vi/resources/cara-memilih-benur-vaname), đối chiếu mã lô, ngày và danh sách mầm bệnh được xét nghiệm. PL8 thường được thả ở Indonesia. PL10 có thể giúp tăng mức an toàn khi vận chuyển xa hoặc chênh lệch độ mặn lớn, nhưng tuổi PL không đảm bảo sạch IMNV.",
        "Giữ [chất lượng nước](/vi/resources/vannamei-water-quality-parameters) ổn định với các mức tham khảo nuôi thương phẩm là nhiệt độ 28-32°C, độ mặn tối ưu 10-25 ppt, DO trên 5 mg/L và pH 7,5-8,5. Đây là mức nuôi tham khảo, không phải ngưỡng bùng phát IMNV. Thay đổi từ từ để tôm kịp thích nghi.",
        "Vớt tôm chết nhanh để giảm ăn nhau. Dùng dụng cụ riêng cho từng ao, vệ sinh và khử trùng theo hướng dẫn kỹ thuật. Không chuyển dụng cụ ướt hoặc nước từ ao nghi nhiễm sang ao khác. Không dựa vào kháng sinh hay sản phẩm hứa chữa virus.",
      ],
    },
    {
      heading: "Bạn cần làm gì khi tôm bị đỏ thân?",
      body: [
        "Kiểm tra xem cơ các đốt đuôi có trắng đục không, rồi đo ngay DO, pH, nhiệt độ và độ mặn, đồng thời xem lại các yếu tố stress gần đây.",
        "Cách ly ao, ngừng chuyển dụng cụ, tôm và nước. Liên hệ cơ quan thú y thủy sản và phòng xét nghiệm để lấy mẫu tôm có triệu chứng theo hướng dẫn. Yêu cầu RT-PCR (xét nghiệm phân tử phát hiện RNA virus) để xác nhận IMNV.",
        "Theo dõi hao hụt và sàng ăn mỗi ngày. Không vội thu hoạch khẩn cấp khi chưa kiểm tra tình trạng, cỡ tôm, kết quả xét nghiệm và hướng dẫn của cơ quan chuyên môn. Duy trì sục khí, điều chỉnh thức ăn theo sàng ăn trong khi chờ kết quả.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi số tôm chết hằng ngày, kết quả kiểm tra sàng ăn, DO và nhiệt độ theo từng ao trong Shrimply. Thêm pH, độ mặn, kết quả lấy mẫu và RT-PCR vào ghi chú ao. Nhờ Orson giúp so sánh xu hướng tôm chết tăng dần với các yếu tố stress trong những ngày trước. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Tôm đỏ thân có chắc là bệnh Myo không?", answer: "Chưa chắc. Stress do nước và bệnh khác cũng có thể gây đỏ thân. Kiểm tra cơ đuôi trắng đục và làm RT-PCR để xác nhận IMNV." },
    { question: "Bệnh Myo có thuốc chữa không?", answer: "Chưa có thuốc đặc trị được chứng minh chữa khỏi IMNV. Kháng sinh không diệt virus. Tập trung vào an toàn sinh học và giữ nước ổn định." },
    { question: "Khi nào triệu chứng Myo xuất hiện?", answer: "Triệu chứng thường xuất hiện từ giai đoạn ấu niên đến gần trưởng thành, nhất là sau stress. Không có ngày nuôi cố định. Tỷ lệ chết tích lũy có thể đạt 40-70% trong nhiều ngày đến nhiều tuần." },
    { question: "Myo có giống bệnh đốm trắng hay EMS không?", answer: "Myo do IMNV làm hỏng cơ, tôm thường chết dần. Bệnh đốm trắng do WSSV có thể làm tôm chết nhanh. EMS/AHPND do vi khuẩn sinh độc tố, còn TDSD chủ yếu ảnh hưởng đến tôm giống. Yêu cầu xét nghiệm các mầm bệnh nghi ngờ." },
    { question: "Làm sao phân biệt Myo với stress thông thường?", answer: "So sánh số tôm chết hằng ngày và dấu hiệu trắng cơ với thay đổi nước và thao tác gần đây. Stress cũng có thể làm trắng cơ khi không nhiễm IMNV. Xét nghiệm như RT-PCR mới xác nhận được nhiễm virus." },
  ],
};
