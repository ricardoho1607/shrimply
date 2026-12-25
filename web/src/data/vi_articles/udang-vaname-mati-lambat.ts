import type { ResourceArticle } from "../resourceLibrary";
import { runningMortalityResource } from "../runningMortalityResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...runningMortalityResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Vì sao tôm thẻ chân trắng chết rải rác mỗi ngày và xử lý thế nào?",
  seoTitle: "Tôm thẻ chết rải rác hằng ngày: Nguyên nhân và xử lý",
  description: "Tôm thẻ chết 0,5-2% mỗi ngày suốt nhiều tuần có thể là hội chứng chết rải rác. Hãy kiểm tra nguyên nhân trong 24 giờ và giữ DO lúc sáng sớm trên 5 mg/L.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Nếu tôm thẻ của bạn chết 0,5-2% mỗi ngày suốt nhiều tuần vào DOC 35-70, đây có thể là hội chứng chết rải rác, nên bắt đầu phân biệt nguyên nhân trong 24 giờ đầu."],
  readTime: "5 phút đọc",
  tags: ["Tôm thẻ chết rải rác", "RMS", "EHP", "Vibrio"],
  image: { ...runningMortalityResource.image, alt: "Tôm thẻ chết rải rác (udang vaname mati lambat), kiểm tra sàng ăn và DO sáng sớm" },
  relatedFeature: { label: "Phần Mềm Giám Sát Nước", href: "/vi/features/water-quality-monitoring" },
  keyTakeaways: [
    "Tôm thẻ chết rải rác là một kiểu chết. Ghi số chết mỗi ngày theo ao để biết mức chết có tăng không.",
    "Kiểm tra nước và sàng trong 60 phút. Bắt đầu phân biệt nguyên nhân trong 24 giờ.",
    "Giữ DO sáng sớm trên 5 mg/L. Theo dõi sát ở 4-5 mg/L. Dưới 4 mg/L là nguy hiểm.",
    "Ví dụ, giảm lượng thức ăn 30% trong 3 ngày nếu sàng còn dư và tôm ăn yếu.",
  ],
  sections: [
    {
      heading: "Hội chứng tôm thẻ chết rải rác là gì?",
      body: [
        "Với hội chứng chết rải rác (running mortality syndrome, RMS), mỗi ngày có một ít tôm chết và tình trạng này kéo dài nhiều tuần. Tôm yếu có thể chết trước. Xác chìm hoặc bị tôm khác ăn nên dù bạn thấy ít xác, [tỷ lệ sống](/vi/resources/survival-rate-sr-udang-vaname) vẫn giảm dần.",
        "Ghi [số chết mỗi ngày](/vi/resources/shrimp-mortality-tracking) theo ao để biết mức chết có tăng không.",
        "Karuturi ghi nhận mức chết 0,5-2% mỗi ngày. DOC 35-70 là khoảng ngày nuôi ví dụ để theo dõi, không phải tiêu chí chẩn đoán. Nếu tôm chết sớm hơn, hãy kiểm tra ngay.",
        "Ví dụ với 100.000 con. Ngày đầu, 0,5% tương ứng 500 con chết và 2% là 2.000 con. Mỗi ngày tính trên số còn sống. Sau 14 ngày, số chết = 100.000 × (1 − (1 − tỷ lệ chết mỗi ngày)¹⁴), khoảng 6.800 con ở mức 0,5% hoặc 24.600 con ở mức 2%.",
      ],
    },
    {
      heading: "Vì sao mỗi ngày lại chết một ít tôm?",
      body: [
        "Thiếu oxy ban đêm, TAN cao và nhiễm bệnh có thể cùng làm tôm yếu đi. [Mật độ thả](/vi/resources/vannamei-stocking-density) cao làm tăng nhu cầu oxy. Bùn đáy thiếu oxy có thể sinh khí độc H₂S.",
        "Căng thẳng kéo dài khiến tôm dễ bị Vibrio tấn công. [EHP](/vi/resources/ehp-shrimp-disease) làm giảm hấp thu dinh dưỡng. So sánh [tốc độ tăng trưởng](/vi/resources/vannamei-growth-chart) từng tuần và kiểm tra thêm bệnh khác nếu số chết tăng.",
      ],
    },
    {
      heading: "Làm sao phân biệt nguyên nhân trong 24 giờ?",
      body: [
        "Trong 60 phút đầu, kiểm tra 5 [chỉ tiêu nước](/vi/resources/vannamei-water-quality-parameters) và quan sát 5 con trên sàng ăn. Đo DO ngay, xem lại DO sáng sớm rồi đo pH, nhiệt độ, độ mặn và TAN. Khi pH hoặc nhiệt độ tăng, tỷ lệ amoniac tự do gây độc trong tổng nitơ amoni tăng.",
        "Khi [lấy mẫu](/vi/resources/cara-sampling-udang-vaname), xem vỏ có đốm trắng gợi ý [WSSV](/vi/resources/white-spot-syndrome-virus-shrimp) không. Tôm phân đàn có thể liên quan đến EHP. Gan tụy nhạt màu và teo cũng gặp ở [EMS/AHPND](/vi/resources/ems-ahpnd-vibrio-udang-vaname), nhất là khi tôm chết nhanh đầu vụ. Liên hệ phòng xét nghiệm ngay trong ngày để làm PCR tìm EHP hoặc WSSV và kiểm tra Vibrio. Có thể phải chờ hơn 24 giờ mới có kết quả.",
      ],
    },
    {
      heading: "Xử lý tôm thẻ chết rải rác thế nào?",
      body: [
        "Trong 24 giờ đầu, chạy hết quạt nước nếu thiếu oxy, vớt xác và hút cặn nhẹ để tránh khuấy bùn. Nếu DO dưới 4 mg/L, tăng sục khí và gọi kỹ thuật viên ngay.",
        "Nếu [sàng còn thức ăn](/vi/resources/feed-tray-observations) và tôm ăn yếu, bạn có thể thử giảm 30% lượng thức ăn trong 3 ngày. Kiểm tra từng cữ để điều chỉnh. Nếu sàng sạch, đừng tự động giảm. Thức ăn thừa phân hủy làm tăng TAN và tiêu hao oxy.",
        "Theo dõi đến mốc 72 giờ. Khi nước ổn định, dùng vi sinh theo nhãn nếu cần. Chỉ thay nước từ từ khi nước mới an toàn, có nhiệt độ, pH và độ mặn tương tự. Nếu nghi nhiễm bệnh, cách ly ao và không xả nước chưa xử lý.",
      ],
      table: {
        compact: true,
        caption: "Các mốc theo dõi tôm thẻ chết rải rác",
        columns: ["Chỉ tiêu", "Mốc tham khảo"],
        rows: [
          ["Tỷ lệ chết", "0,5-2% mỗi ngày"],
          ["Ví dụ thời gian theo dõi", "DOC 35-70"],
          ["Phân biệt nguyên nhân", "Bắt đầu trong 24 giờ"],
          ["Kiểm tra ban đầu", "60 phút, 5 chỉ tiêu nước và 5 con trên sàng"],
          ["DO sáng sớm", "Mục tiêu trên 5 mg/L. Theo dõi sát ở 4-5 mg/L. Dưới 4 mg/L là nguy hiểm."],
          ["pH", "7,5-8,5"],
          ["TAN", "< 0,5 mg/L"],
          ["NH3-N", "< 0,05 mg/L"],
          ["Độ mặn", "10-25 ppt"],
          ["Ví dụ chỉnh thức ăn", "Giảm 30% trong 3 ngày nếu sàng còn dư và tôm ăn yếu."],
          ["Đánh giá lại", "72 giờ"],
        ],
      },
    },
    {
      heading: "Khi nào nên thu khẩn cấp hoặc thu tỉa?",
      body: [
        "Nếu sau 72 giờ số chết chưa giảm và DO sáng sớm vẫn dưới 4 mg/L, hãy bàn với kỹ thuật viên về [thu tỉa](/vi/resources/panen-parsial-udang-vaname) hoặc thu khẩn cấp. Kiểm tra cỡ bán, người mua và quy định phòng dịch. Giảm sinh khối giúp giảm nhu cầu oxy nhưng không đảm bảo cứu được vụ nuôi.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi số tôm chết mỗi ngày, thức ăn dư trên sàng, DO sáng sớm, TAN và kết quả lấy mẫu từng ao trong Shrimply. Lấy số chết trong ngày chia cho số tôm ước tính còn sống đầu ngày rồi nhân 100. Tách số đếm thực tế khỏi số ước tính. Nhờ Orson xem xu hướng ngay từ tuần đầu. Miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Chết rải rác có giống EMS không?", answer: "Không. EMS thường làm tôm chết nhanh đầu vụ. Chết rải rác kéo dài nhiều tuần, mỗi ngày một ít." },
    { question: "Khi nào cần thu khẩn cấp?", answer: "Nếu sau 72 giờ số chết chưa giảm và DO sáng sớm vẫn dưới 4 mg/L, hãy bàn với kỹ thuật viên về thu tỉa hoặc thu khẩn cấp. Kiểm tra cỡ bán, người mua và quy định phòng dịch. Giảm sinh khối giúp giảm nhu cầu oxy nhưng không đảm bảo cứu được vụ nuôi." },
    { question: "Dấu hiệu nào gợi ý EHP?", answer: "Tôm phân đàn và chậm lớn. Gan tụy nhạt màu và teo không đặc hiệu. Xác nhận EHP bằng PCR." },
    { question: "Kiểm tra ban đầu mất bao lâu?", answer: "Kiểm tra nước và sàng trong 60 phút. Bắt đầu phân biệt nguyên nhân trong 24 giờ." },
    { question: "DO sáng sớm cần đạt bao nhiêu?", answer: "Mục tiêu trên 5 mg/L. Theo dõi sát ở 4-5 mg/L. Dưới 4 mg/L là nguy hiểm." },
  ],
};
