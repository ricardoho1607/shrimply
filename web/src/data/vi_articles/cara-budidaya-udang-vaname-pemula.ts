import type { ResourceArticle } from "../resourceLibrary";
import { vannameiBeginnerGuide, vannameiBeginnerImage } from "../vannameiBeginnerGuide";
import { defaultResourceAuthorVI } from "./metadata";

const title = "Cách Nuôi Tôm Thẻ Chân Trắng Cho Người Mới";
const category = "Chuẩn bị, Thu hoạch và Vốn";
const quickAnswer = "Một vụ nuôi tôm thẻ chân trắng kéo dài 100-110 ngày từ khâu chuẩn bị ao đến thu hoạch.";

export const article: ResourceArticle = {
  ...vannameiBeginnerGuide,
  section: category,
  label: category,
  title,
  seoTitle: title,
  heading: "Người mới nuôi tôm thẻ chân trắng như thế nào?",
  description: "Một vụ nuôi tôm thẻ chân trắng kéo dài 100-110 ngày từ chuẩn bị ao đến thu hoạch. Dùng bảng kiểm theo DOC để theo dõi thức ăn, chất lượng nước và tăng trưởng.",
  intro: "Ở trại của Ricardo, ao 2.000 m² dùng quạt nước 16 HP và thu được 2 tấn tôm. Chia 2.000 kg cho 16 HP thì mỗi 125 kg tôm thu hoạch dùng 1 HP.",
  readTime: "5 phút đọc",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: [quickAnswer],
  tags: ["cách nuôi tôm thẻ chân trắng", "nuôi tôm thẻ chân trắng cho người mới"],
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả và Thẩm định chuyên môn",
  image: { ...vannameiBeginnerImage, alt: "Sơ đồ các giai đoạn nuôi tôm thẻ chân trắng: chuẩn bị ao, thả giống, giai đoạn đầu, tăng trưởng và thu hoạch" },
  relatedFeature: { label: "Ứng dụng nuôi tôm thẻ chân trắng", href: "/vi/vannamei-shrimp-farming-app" },
  sections: [
    {
      heading: "Một vụ nuôi tôm thẻ chân trắng kéo dài bao lâu?",
      body: [
        "Một vụ nuôi thường kéo dài 100-110 ngày từ lúc thả giống đến thu hoạch.",
        "Hướng dẫn này bắt đầu từ khâu chuẩn bị ao. Khi lên lịch, bạn tính 100-110 ngày nuôi kể từ lúc thả giống và dành thời gian chuẩn bị trước DOC 1. Khoảng tuổi thu hoạch là 90-120 ngày. Bạn có thể thu sớm hoặc muộn hơn tùy kích cỡ và độ cứng vỏ tôm.",
        "Bạn có thể tính lịch lấy mẫu từ các số này. Với vụ nuôi 100-110 ngày, 100 ÷ 10 = 10 và 110 ÷ 7 ≈ 16. Lấy mẫu mỗi 7-10 ngày cho ước tính khoảng 10-16 lần mỗi vụ. Số lần thực tế tùy vào lúc bạn có thể lấy mẫu tôm an toàn.",
      ],
      table: {
        compact: true,
        caption: "Các giai đoạn của một vụ nuôi (100-110 ngày)",
        columns: ["Giai đoạn", "Việc chính"],
        rows: [
          ["Chuẩn bị ao", "Phơi đáy, bón vôi và khử trùng tùy điều kiện, rồi cấp nước"],
          ["Thả giống", "Tôm SPF PL10-PL12 và thuần nước"],
          ["Giai đoạn đầu", "Cho ăn theo lịch ban đầu, theo dõi sinh vật phù du"],
          ["Tăng trưởng", "Kiểm tra sàng ăn và nước hằng ngày, lấy mẫu mỗi 7-10 ngày"],
          ["Thu hoạch", "Khoảng 90-120 ngày, kiểm tra vỏ trước"],
        ],
      },
    },
    {
      heading: "Từ chuẩn bị ao đến thu hoạch cần làm những gì?",
      body: [
        "Bạn chuẩn bị ao, chọn giống, thả giống, quản lý thức ăn, kiểm tra nước, phòng bệnh rồi thu hoạch.",
        "Khi lên kế hoạch cho ao, dùng 1 HP cho mỗi 125-250 kg sinh khối cao nhất, tức tổng trọng lượng tôm lúc ao có tải lớn nhất. Mốc cũ 1 HP cho mỗi 400-500 kg cấp quá ít khí cho kế hoạch này vì cả tôm và quá trình phân hủy thức ăn dư đều dùng oxy. Kiểm tra lại qua số đo DO của ao, nhất là trước bình minh.",
      ],
      ordered: true,
      items: [
        "Chuẩn bị ao trước khi chốt ngày thả. [Làm sạch đáy và chuẩn bị nước](/vi/resources/persiapan-tambak-udang-vaname) để bùn sót lại không làm oxy giảm nhanh sau khi cấp nước. Chạy thử quạt nước và nguồn điện dự phòng trước khi thả tôm.",
        "[Chọn tôm giống SPF PL10-PL12](/vi/resources/cara-memilih-benur-vaname) và hỏi trại giống về kết quả xét nghiệm. SPF nghĩa là không mang các mầm bệnh cụ thể thuộc diện kiểm tra. PL cho biết tuổi hậu ấu trùng.",
        "Chọn [mật độ thả phù hợp với sức tải của ao](/vi/resources/vannamei-stocking-density) vì tôm càng lớn càng cần nhiều oxy. Khi thả, điều chỉnh dần nhiệt độ và độ mặn của nước vận chuyển cho gần với nước ao để tôm đỡ sốc.",
        "Lúc đầu, cho ăn theo lịch định sẵn (blind feeding) vì tôm giống còn khó quan sát trên sàng. Khi có thể theo dõi tôm trên sàng, [điều chỉnh khẩu phần](/vi/resources/vannamei-feeding-rate) theo thức ăn còn lại và khối lượng mẫu để tôm đủ ăn và thức ăn thừa không tích tụ.",
        "[Kiểm tra chất lượng nước ao của bạn](/vi/resources/vannamei-water-quality-parameters) hằng ngày. Đo DO (oxy hòa tan) ngay trước bình minh vì tôm và sinh vật phù du tiêu thụ oxy cả đêm. Khi trời tối, tảo phù du ngừng tạo oxy.",
        "Phòng bệnh ngay khi chuẩn bị ao và duy trì đến lúc thu hoạch. Dùng dụng cụ riêng cho mỗi ao hoặc rửa sạch trước khi chuyển ao, vì nước và chất bẩn bám trên dụng cụ có thể mang mầm bệnh. Nếu tôm tiếp tục ăn ít đi hoặc chết nhiều hơn, kiểm tra nước và gọi kỹ thuật viên.",
        "Lấy mẫu để kiểm tra kích cỡ và độ cứng vỏ trước khi [chọn ngày thu hoạch](/vi/resources/kapan-panen-udang-vaname). Vỏ mềm dễ hỏng khi kéo tôm lên. [Ghi khối lượng mỗi lần thu hoạch](/vi/resources/shrimp-harvest-tracking) để đánh giá kết quả cả vụ.",
      ],
    },
    {
      heading: "Người mới cần kiểm tra gì theo từng DOC?",
      body: ["Bảng kiểm theo DOC (ngày nuôi) chia việc theo tuổi tôm: cho ăn theo lịch ban đầu, lấy mẫu mỗi 7-10 ngày và kiểm tra sàng mỗi cữ khi đã quan sát được tôm trên sàng.", "Dùng các khoảng DOC này để lên lịch. Bắt đầu kiểm tra sàng và lấy mẫu khi bạn có thể quan sát kích cỡ và sức ăn của tôm."],
      table: {
        compact: true,
        caption: "Bảng kiểm ao theo DOC",
        columns: ["Khoảng DOC", "Hằng ngày", "Hằng tuần và theo giai đoạn"],
        rows: [
          ["Trước DOC 1", "Theo dõi nước khi chuẩn bị ao", "Chạy thử quạt nước và điện dự phòng, chuẩn bị máy đo"],
          ["DOC 1-30", "Cho ăn theo lịch, ghi lượng thức ăn và DO, theo dõi sinh vật phù du", "Đo amoniac mỗi tuần, xem khi nào có thể dùng sàng"],
          ["DOC 31-89", "Ghi lượng thức ăn và DO, kiểm tra sàng mỗi cữ", "Đo amoniac mỗi tuần, lấy mẫu mỗi 7-10 ngày khi có thể bắt mẫu an toàn"],
          ["DOC 90-120, khoảng tuổi thu hoạch", "Tiếp tục kiểm tra thức ăn, sàng ăn và DO", "Kiểm tra kích cỡ và độ cứng vỏ trước khi thu, rồi ghi khối lượng"],
        ],
      },
      afterTable: "Từ DOC 1, ghi lượng thức ăn, DO và kết quả lấy mẫu khi có cho từng ao trong Shrimply. Orson giúp bạn đọc xu hướng như DO giảm liên tục hoặc tôm lớn chậm lại để bạn kiểm tra ao sớm hơn.",
    },
    {
      heading: "Sai lầm nào khiến người mới tốn kém nhất?",
      body: ["Cho ăn dư và phát hiện nước xấu quá muộn là hai sai lầm tốn kém nhất vì tôm của bạn có thể chết trước khi có dấu hiệu rõ ràng."],
      items: [
        "Cho ăn dư. Vi khuẩn dùng oxy để phân hủy thức ăn thừa, và amoniac có thể tăng. Nếu thức ăn thừa trên sàng tăng, kiểm tra DO và tình trạng tôm trước khi quyết định lượng thức ăn cữ sau.",
        "Kiểm tra nước quá muộn. Nước có thể trông bình thường khi DO đã giảm. Đo vào cùng giờ mỗi ngày, nhất là ngay trước bình minh, để thấy DO đi xuống.",
        "Ghi chép thiếu. Từ DOC 1, ghi giờ, thức ăn, DO, quan sát trên sàng khi đã dùng sàng và kết quả lấy mẫu khi có. Nếu tôm ăn ít đi, bạn xem được thay đổi nào đến trước.",
      ],
    },
  ],
  keyTakeaways: [
    "Cách nuôi tôm thẻ chân trắng cho người mới bắt đầu từ một ao bạn có thể theo dõi mỗi ngày.",
    "Dự trù 100-110 ngày từ lúc thả và kiểm tra kích cỡ, độ cứng vỏ trong khoảng thu hoạch 90-120 ngày.",
    "Lúc đầu cho ăn theo lịch, rồi kiểm tra sàng mỗi cữ khi đã theo dõi được tôm trên sàng.",
    "Ghi thức ăn và DO cho từng ao từ DOC 1.",
    "Dự kiến lấy mẫu mỗi 7-10 ngày, khoảng 10-16 lần nếu tính theo toàn bộ thời gian nuôi.",
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi thức ăn, DO và tăng trưởng của tôm theo từng ao trong Shrimply. Orson giúp bạn đọc xu hướng. Dùng thử miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Xem ứng dụng Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Ao cỡ nào phù hợp với người mới?",
      answer: "Bắt đầu với một ao nhỏ mà bạn có thể theo dõi kỹ mỗi ngày để phát hiện thay đổi sớm trước khi quản lý nhiều ao hơn.",
    },
    {
      question: "Người mới có cần thiết bị đo chất lượng nước không?",
      answer: "Có, DO, pH và nhiệt độ là ba chỉ số tối thiểu bạn cần đo được từ DOC 1.",
    },
    {
      question: "Làm sao biết vụ nuôi đã thành công?",
      answer: "Vụ nuôi thành công khi kết quả thu hoạch đạt mục tiêu SR (tỷ lệ sống) và FCR (lượng thức ăn trên mỗi đơn vị khối lượng tăng thêm) đã đặt lúc đầu. Giữ nhật ký để dùng cho vụ sau.",
    },
    {
      question: "Khi nào tôm thẻ chân trắng sẵn sàng thu hoạch?",
      answer: "Dùng 100-110 ngày từ lúc thả làm mốc cho vụ nuôi điển hình và 90-120 ngày làm khoảng thu hoạch. Kiểm tra kích cỡ và độ cứng vỏ trước khi chọn ngày.",
    },
    {
      question: "Cần lấy mẫu tôm bao nhiêu lần?",
      answer: "Lấy mẫu mỗi 7-10 ngày. Với vụ nuôi 100-110 ngày, ước tính khoảng 10-16 lần nếu tính theo toàn bộ thời gian nuôi. Bắt đầu khi có thể lấy mẫu an toàn.",
    },
  ],
};
