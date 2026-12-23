import type { ResourceArticle } from "../resourceLibrary";
import { shrimpSurvivalResource } from "../shrimpSurvivalResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...shrimpSurvivalResource,
  section: "Tăng trưởng & Thu mẫu",
  label: "Tăng trưởng & Thu mẫu",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorHref: "/vi/about",
  authorBlockLabel: "Tác giả và chuyên gia phản biện",
  title: "Cách tính tỷ lệ sống (SR) của tôm thẻ chân trắng như thế nào?",
  seoTitle: "Tỷ lệ sống (SR) tôm thẻ: Công thức và mốc từng giai đoạn",
  description: "Lấy số tôm thu hoạch chia cho số giống đã thả rồi nhân 100% để tính tỷ lệ sống của tôm thẻ. Mốc tham khảo khi thu hoạch ở ao nuôi thâm canh là 70-85%.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Với ao thâm canh, SR cuối vụ 70-85% là mốc tham khảo cho một vụ nuôi thành công, tính bằng số tôm thu hoạch ÷ số tôm thả ban đầu × 100%."],
  readTime: "4 phút đọc",
  tags: ["survival rate", "SR", "ABW", "Tỷ lệ sống (SR) của tôm thẻ là gì"],
  image: { ...shrimpSurvivalResource.image, alt: "Tỷ lệ sống của tôm thẻ (survival rate SR udang vaname) khi thả 20.000 con và thu 16.500 con là 82,5%." },
  relatedFeature: { label: "Phần mềm Quản lý Tăng trưởng & Lấy mẫu Tôm", href: "/vi/features/growth-sampling" },
  keyTakeaways: [
    "Tỷ lệ sống (SR) của tôm thẻ bằng số tôm sống ÷ số thả ban đầu × 100%.",
    "Thả 20.000 con và thu 16.500 con thì SR là 82,5%.",
    "Dùng 70-85% làm mốc tham khảo khi thu hoạch ao thâm canh.",
    "Mỗi tuần, xem số tôm chết, nhá và ABW trước khi chỉnh thức ăn.",
  ],
  sections: [
    {
      heading: "Tỷ lệ sống (SR) của tôm thẻ là gì?",
      body: [
        "SR là phần trăm số tôm bạn đã thả còn sống tại thời điểm kiểm đếm.",
        "Để dự tính sản lượng thu hoạch, bạn nhân số tôm còn sống với [khối lượng trung bình mỗi con (ABW)](/vi/resources/vannamei-growth-chart) để có sinh khối. Nếu ước tính SR quá cao, bạn dễ cho dư [khẩu phần hằng ngày](/vi/resources/vannamei-feeding-rate). Vi khuẩn tiêu thụ oxy khi phân hủy thức ăn thừa nên oxy hòa tan (DO) có thể giảm và amoniac có thể tăng.",
      ],
    },
    {
      heading: "Tính SR của tôm thẻ như thế nào?",
      body: [
        "Lấy số tôm còn sống chia cho số tôm thả ban đầu rồi nhân 100%.",
        "Số tôm thả bằng [mật độ thả](/vi/resources/vannamei-stocking-density) × diện tích ao. Trong ví dụ của JALA, 100 con/m² × (2 × 100 m²) = 20.000 con. Cả hai ao thu được 16.500 con. SR = 16.500 ÷ 20.000 × 100% = 82,5%.",
        "Dùng ABW 10 g trong ví dụ lấy mẫu để tính sinh khối. Nếu 16.500 con có khối lượng trung bình 10 g/con thì sinh khối là 16.500 × 10 g = 165 kg. Sau khi thu tỉa, chỉ tính thức ăn cho số tôm còn trong ao.",
      ],
    },
    {
      heading: "Mỗi giai đoạn nên nhắm đến SR bao nhiêu?",
      body: [
        "Với ao thâm canh, bạn có thể lấy 70-85% lúc thu hoạch làm mốc tham khảo và theo dõi SR ước tính từ tuần đầu.",
        "DOC là số ngày nuôi kể từ khi thả. Tất cả các tỷ lệ đều tính trên số giống thả ban đầu. Mốc DOC 30 của PakanPabrik áp dụng cho mật độ 100-150 con/m². Hãy so sánh các vụ có mật độ tương tự trong ao của bạn.",
      ],
      table: {
        compact: true,
        caption: "Mốc SR tích lũy tham khảo cho ao thâm canh",
        columns: ["Giai đoạn hoặc phép tính", "SR"],
        rows: [
          ["7 ngày đầu", "85-95%"],
          ["DOC 30", "80-90%"],
          ["DOC 31-60", "75-85%"],
          ["DOC 61 → thu hoạch (DOC 90-110)", "70-85%"],
          ["Công thức", "Số tôm sống ÷ số thả ban đầu × 100%"],
          ["Ví dụ", "16.500 ÷ 20.000 × 100% = 82,5%"],
          ["Phân loại theo Jurnal TILAPIA", "Tốt >70%, trung bình 50-60%, thấp <50%"],
        ],
      },
      afterTable: "Cách phân loại này bỏ trống khoảng trên 60% đến hết 70%. Hãy so sánh tỷ lệ thực tế trong khoảng này.",
    },
    {
      heading: "Làm sao theo dõi SR mà không tháo cạn ao?",
      body: [
        "Mỗi tuần, đối chiếu [nhật ký tôm chết](/vi/resources/shrimp-mortality-tracking) với thức ăn thừa trên nhá và kết quả [chài mẫu](/vi/resources/cara-sampling-udang-vaname).",
        "Lấy số tôm thả trừ tổng số tôm chết ước tính từ đầu vụ để ước tính số sống. Ghi riêng số xác đếm được vì có thể bạn không thấy hết. Cứ 7-10 ngày, chài tổng cộng 100-200 con tại cùng 3-4 điểm để kiểm tra ABW. Tôm tụ gần thức ăn nên chỉ đếm tôm trên nhá hay trong chài không thể đại diện cho cả ao.",
        "SR cuối vụ chỉ chính xác khi bạn đếm số con lúc thả và trong mọi lần thu. Cộng số tôm thu tỉa với số thu cuối vụ. Nếu quy đổi từ khối lượng thì SR vẫn là ước tính.",
      ],
    },
    {
      heading: "Vì sao SR giảm và làm sao giữ tỷ lệ sống cao?",
      body: [
        "Giống yếu, thay đổi nhiệt độ hoặc độ mặn đột ngột, bệnh, nước xấu và cho ăn dư đều có thể làm giảm SR.",
        "Ở Indonesia, người nuôi thường dùng PL8. Khi [chọn giống](/vi/resources/cara-memilih-benur-vaname), kiểm tra giấy chứng nhận sạch mầm bệnh cụ thể (SPF), kết quả PCR của lô giống, độ đồng đều và kết quả thử sức chịu đựng. Thuần nhiệt độ và độ mặn từ từ trong 2-3 giờ để tôm không bị sốc khi thả.",
        "Nếu tôm chết nhiều hơn, kiểm tra ngay DO, amoniac và thức ăn thừa. Chỉnh khẩu phần theo sinh khối và mức ăn trên nhá. Nếu tôm tiếp tục chết, nhờ kỹ thuật viên hoặc phòng xét nghiệm tìm nguyên nhân.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi số giống thả từng ao trong Shrimply để theo dõi SR ước tính. Nhập số tôm chết và lượng thức ăn hằng ngày, ABW mỗi lần lấy mẫu và số con mỗi lần thu. Mỗi tuần, nhờ Orson giúp bạn so sánh xu hướng SR với lượng thức ăn còn trên nhá. Miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Chỉ tính được SR khi thu hoạch phải không?", answer: "Không. Bạn có thể ước tính hằng tuần từ nhật ký tôm chết, nhá và chài mẫu. Muốn biết chính xác SR cuối vụ, cần đếm số con lúc thả và mỗi lần thu." },
    { question: "SR dưới 50% có nghĩa là vụ nuôi thất bại không?", answer: "Chưa chắc. Dưới 50% thuộc nhóm thấp. Kiểm tra chất lượng giống, bệnh và nước ao trước khi kết luận." },
    { question: "SR có ảnh hưởng đến khẩu phần không?", answer: "Có, một cách gián tiếp. SR giúp ước tính số tôm. Nhân số tôm với ABW để có sinh khối dùng tính khẩu phần hằng ngày." },
    { question: "Điều gì quan trọng nhất để giữ SR cao?", answer: "Chọn giống SPF, thuần tôm từ từ, giữ nước ổn định và chỉnh thức ăn theo sinh khối và mức ăn trên nhá." },
    { question: "SR khi thu hoạch bao nhiêu là thành công ở ao thâm canh?", answer: "Mốc tham khảo là 70-85%. Trong ví dụ, 16.500 ÷ 20.000 × 100% = 82,5%." },
  ],
};
