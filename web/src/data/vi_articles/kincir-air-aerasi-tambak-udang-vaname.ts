import type { ResourceArticle } from "../resourceLibrary";
import { aerationResource } from "../aerationResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...aerationResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Ao nuôi tôm thẻ chân trắng cần bao nhiêu máy quạt nước?",
  seoTitle: "Ao tôm thẻ chân trắng cần bao nhiêu HP quạt nước?",
  description: "Tính công suất quạt nước ao tôm thẻ theo sinh khối cao nhất, 1 HP cho 125-250 kg. Với 1.000 kg cần 4-8 HP. Giữ DO trước bình minh trên 5 mg/L mỗi ngày.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Ao tôm thẻ chân trắng cần khoảng 1 HP quạt nước cho mỗi 125-250 kg sinh khối cao nhất và cần duy trì DO trước bình minh trên 5 mg/L."],
  readTime: "5 phút đọc",
  tags: ["quạt nước", "DO", "HP", "vannamei"],
  image: { ...aerationResource.image, alt: "Quạt nước cấp oxy cho ao tôm thẻ, 1 HP cho 125-250 kg sinh khối cao nhất và DO trước bình minh trên 5 mg/L" },
  relatedFeature: { label: "Phần Mềm Giám Sát Nước", href: "/vi/features/water-quality-monitoring" },
  keyTakeaways: [
    "Tính quạt nước ao tôm thẻ theo sinh khối cao nhất, khoảng 1 HP cho 125-250 kg.",
    "Với 1.000 kg, chuẩn bị 4-8 HP. Chọn mức cao nếu DO trước bình minh thường giảm.",
    "Giữ DO trước bình minh trên 5 mg/L. Theo dõi sát mức 4-5 mg/L hoặc xu hướng giảm. Dưới 4 mg/L là nguy hiểm.",
  ],
  sections: [
    {
      heading: "Ao của tôi cần bao nhiêu HP quạt nước?",
      body: [
        "Lấy sinh khối cao nhất tính bằng kg chia cho 250 để ra mức công suất thấp và chia cho 125 để ra mức cao. HP là mã lực. Nếu dùng các máy giống nhau, chia tổng HP đã chọn cho HP của mỗi máy rồi làm tròn lên để ra số máy.",
        "Sinh khối cao nhất là tổng khối lượng tôm sống lớn nhất tại một thời điểm trong vụ. Từ [mật độ thả](/vi/resources/vannamei-stocking-density), ước tính số tôm sống rồi nhân với trọng lượng trung bình dự kiến gần lúc thu hoạch. Cập nhật theo kết quả cân mẫu và [biểu đồ tăng trưởng](/vi/resources/vannamei-growth-chart).",
        "Với 1.000 kg, bạn tính 1.000 ÷ 250 = 4 HP và 1.000 ÷ 125 = 8 HP. Chuẩn bị 4-8 HP, chọn gần 8 HP nếu DO trước bình minh thường giảm.",
        "Ao 2.000 m² của Ricardo dùng 16 HP và thu được 2 tấn tôm, tương đương 1 kg/m², 80 HP/ha và 1 HP cho 125 kg.",
        "Mốc của Shrimply tính đến nhu cầu oxy của cả ao. Tảo và vi khuẩn trong nước và bùn đáy có thể tiêu thụ phần lớn oxy. Càng nhiều thức ăn thừa phân hủy, vi khuẩn càng dùng nhiều oxy.",
        "Để đối chiếu, Boyd ước tính cần thêm 1 HP khi lượng thức ăn hằng ngày tăng thêm 10 kg/ha. Ước tính này dùng mục tiêu oxy khác. Bạn vẫn nên tính theo sinh khối cao nhất và đo DO trước bình minh.",
      ],
      table: {
        compact: true,
        caption: "Công suất quạt nước cho ao tôm thẻ chân trắng",
        columns: ["Sinh khối cao nhất hoặc chỉ tiêu", "Công suất hoặc mức tham khảo"],
        rows: [
          ["500 kg", "2-4 HP"],
          ["1.000 kg", "4-8 HP"],
          ["2.000 kg", "8-16 HP"],
          ["Mốc Shrimply", "1 HP cho 125-250 kg"],
          ["DO trước bình minh", "Trên 5 mg/L"],
          ["DO nguy hiểm", "Dưới 4 mg/L"],
        ],
      },
    },
    {
      heading: "Nên giữ DO trong ao tôm ở mức nào?",
      body: [
        "Giữ oxy hòa tan (DO) trước bình minh trên 5 mg/L. Theo dõi sát khi DO ở mức 4-5 mg/L hoặc giảm liên tục. Dưới 4 mg/L là nguy hiểm, hãy bật ngay tất cả các máy quạt rồi đo lại.",
        "DO thường thấp nhất ngay trước bình minh. Ban đêm quang hợp ngừng nhưng tôm, tảo và vi khuẩn trong nước và bùn vẫn hô hấp. DO cao buổi chiều có thể che khuất mức giảm qua đêm.",
        "Đo sát đáy ở nhiều điểm, kể cả chỗ xa quạt. So sánh [xu hướng DO](/vi/resources/water-quality-trends) cùng giờ mỗi ngày với các [chỉ tiêu chất lượng nước](/vi/resources/vannamei-water-quality-parameters) khác.",
      ],
    },
    {
      heading: "Khi nào cần thêm quạt hoặc bật hết các máy?",
      body: [
        "Tăng quạt khi DO trước bình minh giảm gần 5 mg/L hoặc liên tục đi xuống. Nếu tôm dạt bờ hay tụ quanh quạt, bật ngay tất cả các máy và đo lại DO.",
        "Kéo dài thời gian chạy và đo DO thường xuyên hơn khi mưa, âm u nhiều ngày, sinh khối gần đạt đỉnh hoặc tảo tàn. Thiếu sáng làm giảm lượng oxy do quang hợp. [Màu nước đổi đột ngột](/vi/resources/shrimp-pond-water-colour-algae) có thể báo hiệu tảo tàn.",
        "Đo DO mỗi ngày trước bình minh, chuẩn bị [máy sục khí dự phòng và máy phát điện](/vi/resources/listrik-padam-tambak-udang-vaname), chỉnh dòng để gom bùn vào giữa ao.",
        "Đừng chỉ dựa vào diện tích hoặc đợi tôm dạt bờ mới tăng quạt. Khi sinh khối cao, đừng tắt quạt ban đêm để tiết kiệm điện.",
      ],
    },
    {
      heading: "Nên dùng quạt nước hay máy thổi khí?",
      body: [
        "Chọn quạt nước để tạo dòng chảy vòng quanh ao, hoặc máy thổi khí nối với đầu phân phối khí để tạo bọt gần đáy. Cân nhắc hình dạng ao, nguồn điện, việc bảo dưỡng và thiết bị sẵn có.",
        "Tại Kulon Progo, UGM ghi nhận tôm tăng 0,10 g/ngày ở ao dùng quạt và 0,13 g/ngày ở ao dùng máy thổi khí. Diện tích và mật độ thả khác nhau nên chưa thể quy chênh lệch này cho thiết bị.",
      ],
    },
    {
      heading: "Đặt quạt nước trong ao thế nào?",
      body: [
        "Hướng các quạt theo cùng một chiều quanh ao để dòng nước gom bùn và thức ăn thừa vào giữa ao hoặc hố xả trung tâm. Tránh để hai dòng nước đối đầu nhau.",
        "Kiểm tra vị trí bùn lắng và [thức ăn thừa trên sàng](/vi/resources/feed-tray-observations). Nếu đáy liên tục bị khuấy hoặc có góc nước tù, chỉnh góc quạt rồi đo lại DO sát đáy.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi DO trước bình minh, sinh khối ước tính từ mẫu và thời gian chạy quạt của từng ao trong Shrimply. Thêm DO buổi chiều, lượng thức ăn và kết quả kiểm tra sàng. Nhờ Orson xem DO trước bình minh có giảm khi sinh khối tăng hay không. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Khi nào DO thấp nhất?", answer: "Thường là ngay trước bình minh, sau một đêm không có quang hợp." },
    { question: "Có thể tính số quạt chỉ theo diện tích ao không?", answer: "Không. Tính 1 HP cho 125-250 kg sinh khối cao nhất rồi xem công suất mỗi máy." },
    { question: "DO bao nhiêu là nguy hiểm?", answer: "Dưới 4 mg/L là nguy hiểm. Theo dõi sát mức 4-5 mg/L hoặc xu hướng giảm và giữ DO trước bình minh trên 5 mg/L." },
    { question: "Sinh khối 1.000 kg cần bao nhiêu quạt?", answer: "Cần tổng cộng 4-8 HP. Số máy tùy vào công suất từng máy." },
    { question: "Có thể tắt quạt ban đêm không?", answer: "Đừng tắt khi sinh khối cao. Tôm và vi sinh vật vẫn tiêu thụ oxy suốt đêm." },
  ],
};
