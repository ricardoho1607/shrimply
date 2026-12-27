import type { ResourceArticle } from "../resourceLibrary";
import { moltingImage, moltingSources } from "../vannameiMolting";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "udang-vaname-moulting",
  section: "Tăng trưởng & Thu mẫu",
  label: "Tăng trưởng & Mật độ thả",
  title: "Vì sao tôm thẻ chân trắng chết khi lột xác và bị mềm vỏ?",
  seoTitle: "Tôm Thẻ Lột Xác: Dấu Hiệu và Cách Xử Lý Mềm Vỏ",
  description:
    "Giảm 30–50% thức ăn trong ngày tôm thẻ lột xác, giữ pH 8,0–8,3 và kiểm tra kali, magiê nếu vỏ tôm chậm cứng, nhất là khi độ mặn của ao nuôi dưới 15 ppt.",
  quickAnswer:
    "Giảm 30–50% thức ăn trong ngày tôm thẻ lột xác vì tôm ăn ít hơn trong 3–5 ngày quanh thời điểm lột.",
  author: defaultResourceAuthorVI,
  readTime: "4 phút đọc",
  updatedAt: "2026-11-25",
  image: {
    ...moltingImage,
    alt: "Minh họa tôm thẻ chân trắng vừa lột xác bên cạnh lớp vỏ cũ rỗng dưới đáy ao",
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Phần mềm Quản lý Tăng trưởng & Lấy mẫu Tôm", href: "/vi/features/growth-sampling" },
  relatedArticleSlugs: ["vannamei-water-quality-parameters", "vannamei-feeding-rate"],
  tags: ["tôm thẻ lột xác", "tôm mềm vỏ", "tôm chết khi lột xác"],
  takeaways: [
    "Giảm 30–50% thức ăn trong ngày tôm lột đồng loạt và kiểm tra thức ăn dư trên nhá.",
    "Đo oxy trước bình minh và cố gắng giữ pH ổn định ở 8,0–8,3.",
    "Kiểm tra hàm lượng khoáng nếu vỏ chậm cứng, nhất là khi độ mặn dưới 15 ppt.",
  ],
  keyTakeaways: [
    "Vào ngày tôm thẻ chân trắng lột xác đồng loạt, giảm 30–50% lượng thức ăn vì tôm ăn ít hơn trong 3–5 ngày quanh thời điểm lột.",
    "Đo oxy hòa tan trước bình minh sau đêm tôm lột đồng loạt vì đây thường là lúc oxy thấp nhất.",
    "Lấy pH 8,0–8,3 làm khoảng tham chiếu khi tôm lột xác.",
    "Nếu vỏ vẫn mềm sau thời gian đáng lẽ đã cứng lại, kiểm tra kali và magiê, nhất là khi độ mặn trong ao dưới 15 ppt.",
  ],
  sections: [
    {
      heading: "Lột xác ở tôm thẻ chân trắng là gì?",
      body: [
        "Lột xác là quá trình tôm bỏ lớp vỏ ngoài để lớn lên, và tôm dễ tổn thương nhất ngay sau khi lột vì vỏ mới còn mềm.",
        "Tôm thoát ra khỏi lớp vỏ cũ. Vỏ mới cứng lại trong vài giờ đến vài ngày. Trong thời gian này, tôm thường ẩn mình và ít di chuyển.",
        "Khi vỏ đã cứng, dùng [bảng tăng trưởng tôm thẻ chân trắng](/vi/resources/vannamei-growth-chart) để đối chiếu khối lượng mẫu với xu hướng tăng trưởng của ao.",
      ],
    },
    {
      heading: "Dấu hiệu nào cho biết tôm sắp lột xác?",
      body: [
        "Tôm có thể bắt đầu ăn ít và giảm hoạt động trước khi lột. Tình trạng giảm ăn có thể kéo dài 3–5 ngày quanh thời điểm lột, và nhiều vỏ rỗng xuất hiện sau khi tôm lột đồng loạt.",
        "Trong ngày tôm lột đồng loạt, giảm khẩu phần 30–50% và kiểm tra nhá (feeding tray) sau mỗi cữ. Khi tôm ăn trở lại, tăng dần khẩu phần theo [bảng cho ăn tôm thẻ](/vi/resources/vannamei-feeding-rate).",
      ],
      items: [
        "Tôm ăn ít, thức ăn dư trên nhá tăng.",
        "Vỏ rỗng xuất hiện trên mặt nước hoặc dưới đáy ao.",
        "Một số tôm ít di chuyển hoặc tập trung ven bờ. Nếu tôm tụ ven bờ, đo oxy ngay.",
      ],
    },
    {
      heading: "Vì sao tôm chết khi lột xác?",
      body: [
        "Hàm lượng kali hoặc magiê thấp và thiếu oxy hòa tan (dissolved oxygen, DO) có thể làm tăng nguy cơ tôm chết khi vỏ mới còn mềm.",
        "Đặc biệt lưu ý kiểm tra thiếu khoáng ở ao có độ mặn thấp. Tôm vừa lột cũng có thể bị những con khác tấn công, làm tăng nguy cơ [tôm thẻ chân trắng ăn thịt nhau](/vi/resources/udang-vaname-kanibal) trong ao.",
        "Tăng cường sục khí vào ban đêm khi tôm lột đồng loạt. Đo DO trước bình minh, khi DO thường thấp nhất, rồi đo lại sau khi tăng sục khí. Đối chiếu kết quả với [hướng dẫn chất lượng nước ao nuôi](/vi/resources/vannamei-water-quality-parameters).",
      ],
    },
    {
      heading: "pH bao nhiêu là tốt nhất khi tôm lột xác?",
      body: [
        "Dùng pH 8,0–8,3 làm khoảng tham chiếu khi tôm lột xác vì pH trên 8,5 có thể cản trở quá trình lột.",
        "Độ kiềm giúp hạn chế biến động pH. Đo pH vào sáng và chiều để xem độ chênh trong ngày. Dao động lớn có thể làm tôm bị stress và lột kém đồng loạt. Nếu pH dao động mạnh, kiểm tra độ kiềm trước khi điều chỉnh.",
      ],
    },
    {
      heading: "Xử lý tôm mềm vỏ như thế nào?",
      body: [
        "Nếu vỏ chậm cứng, kiểm tra hàm lượng khoáng, nhất là khi độ mặn dưới 15 ppt, và bổ sung kali hoặc magiê nếu kết quả cho thấy thiếu.",
        "Vỏ mềm ngay sau khi lột là bình thường. Nếu tôm chết nhiều hơn hoặc vỏ vẫn mềm, nhờ kỹ thuật viên hoặc chuyên gia sức khỏe thủy sản xác định nguyên nhân.",
      ],
      ordered: true,
      items: [
        "Đo độ mặn và kiểm tra hàm lượng kali (K), magiê (Mg) và canxi (Ca) trong nước.",
        "Bổ sung khoáng theo kết quả kiểm tra và nhu cầu của ao, sau đó đo lại.",
        "Giữ pH ở 8,0–8,3 và duy trì đủ DO đến khi vỏ cứng.",
      ],
      table: {
        caption: "Bảng tham chiếu lột xác ở tôm thẻ chân trắng",
        columns: ["Nội dung", "Mốc tham chiếu"],
        rows: [
          ["Giảm thức ăn trong ngày lột", "30–50%"],
          ["Tôm giảm ăn", "3–5 ngày quanh thời điểm lột, gồm trước và sau khi lột"],
          ["pH mục tiêu khi lột", "8,0–8,3"],
          ["pH có thể cản trở quá trình lột", ">8,5"],
          ["Độ mặn cần kiểm tra nhu cầu K/Mg", "<15 ppt"],
        ],
      },
    },
  ],
  checklist: [
    "Ghi lại thời điểm lột, tình trạng vỏ và thức ăn dư sau mỗi cữ.",
    "Đo pH sáng và chiều, đo DO trước bình minh khi tôm lột đồng loạt.",
    "Kiểm tra độ mặn và hàm lượng khoáng trước khi bổ sung khoáng.",
  ],
  faqs: [
    {
      question: "Tôm có lột xác cùng lúc không?",
      answer: "Không phải lúc nào cũng vậy. Khi nhiều tôm lột cùng lúc, giảm 30–50% thức ăn trong ngày đó và theo dõi nhá trong 3–5 ngày quanh thời điểm lột.",
    },
    {
      question: "Có nên thu hoạch khi tôm đang lột xác không?",
      answer: "Nên hoãn thu hoạch khi tôm lột đồng loạt vì vỏ mềm dễ hư hỏng và giá bán có thể giảm.",
    },
    {
      question: "Dấu hiệu nào cho thấy tôm lột xác thất bại?",
      answer: "Tôm chết còn dính một phần vỏ cũ có thể đã lột xác thất bại. Kiểm tra hàm lượng khoáng và DO để tìm nguyên nhân.",
    },
  ],
  sources: moltingSources,
};
