import type { ResourceArticle } from "../resourceLibrary";
import { planktonDropResource } from "../planktonDropResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...planktonDropResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Xử lý thế nào khi tảo tàn trong ao nuôi tôm?",
  seoTitle: "Tảo tàn trong ao tôm thẻ: Nguyên nhân và cách xử lý",
  description: "Khi tảo tàn trong ao tôm thẻ, giảm khoảng 10-20% thức ăn, bật hết quạt nước và thay dần 10-20% nước nếu nguồn cấp an toàn. Đo DO trước bình minh và pH mỗi ngày.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Khi tảo tàn trong ao, bạn giảm khoảng 10-20% thức ăn, bật hết quạt nước và thay dần khoảng 10-20% nước nếu nguồn cấp an toàn để hạn chế oxy hòa tan (DO) giảm mạnh và tránh làm tôm bị sốc."],
  readTime: "5 phút đọc",
  tags: ["tảo tàn trong ao tôm", "chất lượng nước", "Secchi", "DO"],
  image: { ...planktonDropResource.image, alt: "Xử lý tảo tàn trong ao tôm thẻ, giảm 10-20% thức ăn, thay dần 10-20% nước, độ trong Secchi 30-40 cm và DO trước bình minh trên 5 mg/L" },
  relatedFeature: { label: "Phần Mềm Giám Sát Nước", href: "/vi/features/water-quality-monitoring" },
  keyTakeaways: [
    "Khi tảo tàn trong ao tôm, bật hết quạt nước và giảm khoảng 10-20% thức ăn tùy lượng còn lại trên nhá.",
    "Nếu nguồn cấp an toàn, thay dần khoảng 10-20% nước. Không thay toàn bộ nước ao.",
    "Nước xanh đậm với độ trong Secchi dưới 30 cm cảnh báo tảo có thể phát triển quá dày trước khi tàn. Mục tiêu là 30-40 cm.",
    "Tảo có thể phục hồi sau khoảng 7-10 ngày. Chờ màu nước ổn định và DO trước bình minh trở lại trên 5 mg/L rồi mới tăng thức ăn.",
  ],
  sections: [
    {
      heading: "Tảo tàn trong ao tôm là gì?",
      body: [
        "Tảo tàn là hiện tượng các loài tảo nhỏ tạo màu nước ao, còn gọi là thực vật phù du, đột ngột chết hàng loạt.",
        "Ban ngày, tảo quang hợp tạo oxy. Ban đêm, quá trình này dừng lại nhưng tảo, tôm và vi khuẩn trong nước và bùn đáy vẫn tiêu thụ oxy. Vì vậy, oxy hòa tan (DO) thường thấp nhất ngay trước bình minh.",
        "Khi tảo tàn, ao mất đi một nguồn oxy lớn. Vi khuẩn dùng oxy để phân hủy xác tảo và giải phóng amoniac cùng khí CO₂. CO₂ hòa tan làm nước có tính axit hơn nên DO và pH có thể cùng giảm. Thức ăn thừa phân hủy ở đáy càng làm hao oxy.",
      ],
    },
    {
      heading: "Làm sao nhận biết tảo chết trong ao tôm?",
      body: [
        "Trong khoảng 1-3 ngày, nước có thể chuyển đục, vàng, nâu hoặc đen, cũng có khi đột ngột trong lại.",
        "Nếu nước có mùi hôi nồng, DO buổi sáng rất thấp, pH giảm hoặc tôm nổi đầu, hãy đo ngay DO và pH. Kiểm tra cả amoniac và nitrit. Chỉ nhìn màu nước thì chưa thể kết luận tảo đã tàn.",
        "Nếu tôm vẫn bơi chậm ven bờ vào buổi sáng, xem các nguyên nhân khác trong hướng dẫn này. [Vì sao tôm thẻ chân trắng nổi lên mặt nước và bơi ven bờ ao vào buổi sáng?](/vi/resources/udang-vaname-naik-ke-permukaan)",
        "Nếu nước xanh đậm và đĩa Secchi mất hút ở độ sâu dưới 30 cm, hãy cảnh giác với hiện tượng tảo nở hoa quá dày trước khi tàn. Chỉ số này chưa chứng tỏ tảo đã chết. Kiểm tra [màu nước và độ trong](/vi/resources/shrimp-pond-water-colour-algae) vì bùn lơ lửng cũng có thể che khuất đĩa.",
      ],
    },
    {
      heading: "Vì sao tảo trong ao tôm có thể chết đột ngột?",
      body: [
        "Mưa lớn hoặc thời tiết thay đổi đột ngột có thể khiến tảo đang phát triển quá dày chết hàng loạt.",
        "Cho ăn dư và bón phân quá nhiều làm tăng lượng nitơ (N) và phốt pho (P). Tảo sinh sôi nhanh khiến nước xanh đậm. Trời âm u làm giảm ánh sáng và tảo quang hợp chậm lại. Mưa còn có thể làm nhiệt độ và độ mặn thay đổi nhanh.",
        "Đối chiếu lúc mưa với lúc nước đổi màu. Nếu nước đã xanh đậm trước mưa, kiểm tra thức ăn dư trên nhá và xem lại lần bón phân gần nhất.",
      ],
    },
    {
      heading: "Xử lý nhanh thế nào khi tảo tàn?",
      body: [
        "Bật ngay tất cả quạt nước và đo DO ở nhiều điểm, nhất là gần đáy ao nơi tôm sống.",
        "Dùng các tỷ lệ dưới đây làm mốc ban đầu. Điều chỉnh theo sức ăn của tôm, kết quả đo và độ an toàn của nguồn nước cấp.",
      ],
      ordered: true,
      items: [
        "Giảm khoảng 10-20% [khẩu phần hằng ngày](/vi/resources/vannamei-feeding-rate) đến khi tảo phục hồi. Kiểm tra nhá trước cữ tiếp theo để tránh thức ăn dư phân hủy.",
        "Kiểm tra xem [tất cả quạt nước](/vi/resources/kincir-air-aerasi-tambak-udang-vaname) có hoạt động không. Đo lại DO sau khi tăng sục khí. Theo dõi sát ở mức 4-5 mg/L. Dưới 4 mg/L là nguy hiểm.",
        "Đo pH và độ kiềm, tức khả năng hạn chế biến động pH của nước. Chỉ cân nhắc dùng vôi dolomite để nâng pH khi cả hai đều thấp và kỹ thuật viên khuyến nghị.",
        "Nếu hệ thống cho phép, xả lớp nước mặt chứa nhiều xác tảo sang khu xử lý nước thải.",
        "Nếu có nước cấp an toàn, đã lọc và có nhiệt độ, pH, độ mặn tương đương, thay dần khoảng 10-20% nước ao. Tính cả phần nước mặt đã xả vào lượng này. Không thay toàn bộ.",
        "Xi phông nhẹ nhàng để lấy cặn đáy mà không làm bùn nổi lên.",
        "Đo DO trước bình minh và pH mỗi ngày trong thời gian phục hồi. Đối chiếu với [các chỉ tiêu chất lượng nước](/vi/resources/vannamei-water-quality-parameters), DO trước bình minh trên 5 mg/L và pH 7,5-8,5. Gọi ngay kỹ thuật viên nếu DO vẫn thấp, tôm tiếp tục nổi đầu hoặc [số tôm chết tăng](/vi/resources/shrimp-mortality-tracking).",
      ],
      table: {
        compact: true,
        caption: "Bảng xử lý khẩn cấp khi tảo tàn",
        columns: ["Việc cần làm hoặc dấu hiệu", "Mốc tham khảo cho ao"],
        rows: [
          ["Thức ăn", "Giảm khoảng 10-20% đến khi phục hồi, kiểm tra nhá"],
          ["Thay nước", "Thay dần khoảng 10-20% nếu nguồn cấp an toàn"],
          ["Vôi dolomite", "Đo pH và độ kiềm trước, chỉ dùng khi cần"],
          ["Sục khí", "Bật hết quạt nước"],
          ["Cảnh báo tảo nở hoa", "Nước xanh đậm, độ trong Secchi dưới 30 cm trước khi tảo tàn"],
          ["Độ trong Secchi phù hợp", "30-40 cm khi tảo tạo màu nước"],
          ["DO trước bình minh", "Trên 5 mg/L"],
          ["Phục hồi", "Khi nước ổn định, cân nhắc mật rỉ đường và men vi sinh theo nhãn, sau đó bón ít phân từng đợt nếu cần"],
          ["Thời gian phục hồi", "Khoảng 7-10 ngày tùy điều kiện ao"],
        ],
      },
      noteLabel: "Ví dụ tính lượng nước cần thay.",
      note: "Diện tích 1.000 m² × độ sâu trung bình 1,2 m = 1.200 m³. Với 10%, ta có 1.200 × 10% = 120 m³. Với 20%, ta có 1.200 × 20% = 240 m³. Chỉ thay dần 120-240 m³, không thay hết 1.200 m³.",
      afterTable: "Ví dụ tính lượng thức ăn. Với 100 kg mỗi ngày, 100 × 10% = 10 kg và 100 × 20% = 20 kg. Khẩu phần mới từ 100 - 20 = 80 kg đến 100 - 10 = 90 kg. Với khẩu phần 80-90 kg mỗi ngày, bạn bớt được 10-20 kg thức ăn có nguy cơ dư thừa và phân hủy ở đáy ao mỗi ngày trong lúc tảo phục hồi.",
    },
    {
      heading: "Làm thế nào để tảo phục hồi sau khi tàn?",
      body: [
        "Ổn định DO và pH trước rồi mới giúp tảo phát triển trở lại từ từ.",
        "Nếu kỹ thuật viên khuyên dùng mật rỉ đường và [men vi sinh](/vi/resources/probiotik-udang-vaname), hãy theo hướng dẫn trên nhãn và quy định địa phương. Vi khuẩn có thể giúp phân hủy chất hữu cơ nhưng cũng tiêu thụ oxy. Không thêm mật rỉ đường khi DO thấp. Chỉ bón ít phân từng đợt khi nước đã ổn định và tảo còn thưa. Không bón phân khi tảo còn quá dày.",
        "Tảo có thể phục hồi sau khoảng 7-10 ngày. Trước khi tăng thức ăn, chờ nước ổn định ở màu xanh nâu nhạt, độ trong Secchi đạt 30-40 cm và DO trước bình minh trở lại trên 5 mg/L.",
      ],
    },
    {
      heading: "Làm sao để tránh tảo tàn trở lại?",
      body: [
        "Theo dõi thời tiết và kiểm tra nhá trước khi tăng thức ăn để tránh tích tụ chất dinh dưỡng.",
        "Xi phông đáy định kỳ và chuẩn bị thiết bị sục khí dự phòng trước mưa. Ghi màu nước, độ trong Secchi, pH và DO trước bình minh ở cùng vị trí mỗi ngày. Nếu màu xanh đậm lên và độ trong giảm, xem lại [xu hướng chất lượng nước](/vi/resources/water-quality-trends) rồi đo lại DO trước bình minh.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Mỗi ngày, ghi màu nước, độ trong Secchi, DO trước bình minh, pH và lượng thức ăn của từng ao trong Shrimply. Ghi thêm lượng vôi đã dùng và thể tích nước đã thay. So sánh với số liệu của 3-5 ngày trước khi tảo tàn. Orson giúp bạn đọc xu hướng để phát hiện tảo phát triển quá dày trước khi tàn. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Tảo chết có làm giảm DO không?", answer: "Có. Tảo quang hợp tạo ít oxy hơn trong khi vi khuẩn dùng oxy để phân hủy xác tảo." },
    { question: "Có cần thay toàn bộ nước ao không?", answer: "Không. Nếu nguồn cấp an toàn, hãy thay dần khoảng 10-20% rồi đo lại DO và pH." },
    { question: "Bao lâu thì tảo phục hồi?", answer: "Khoảng 7-10 ngày tùy điều kiện ao. Chờ màu nước ổn định, độ trong Secchi đạt 30-40 cm và DO trước bình minh trên 5 mg/L." },
    { question: "Mưa có thể làm tảo tàn không?", answer: "Có. Mưa lớn có thể làm thay đổi nhiệt độ và độ mặn, còn mây che ánh sáng khiến tảo quang hợp kém." },
    { question: "Cần giảm bao nhiêu thức ăn?", answer: "Ban đầu giảm khoảng 10-20% đến khi tảo phục hồi. Kiểm tra thức ăn dư trên nhá và chờ màu nước cùng DO ổn định rồi mới tăng khẩu phần." },
    { question: "Độ trong Secchi dưới 30 cm có nghĩa là tảo đã chết không?", answer: "Không. Khi nước xanh đậm, đây là cảnh báo tảo quá dày trước khi tàn. Nếu nước đổi màu nhanh trong khoảng 1-3 ngày, hãy đo ngay DO và pH." },
  ],
};
