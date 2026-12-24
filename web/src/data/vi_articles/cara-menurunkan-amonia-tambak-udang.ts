import type { ResourceArticle } from "../resourceLibrary";
import { ammoniaResourceBase } from "../shrimpPondAmmonia";

export const article: ResourceArticle = {
  ...ammoniaResourceBase("/vi", "Minh họa lấy mẫu nước và chạy quạt nước để kiểm soát amoniac trong ao tôm"),
  title: "Làm sao để giảm amoniac trong ao nuôi tôm?",
  seoTitle: "Cách giảm amoniac trong ao tôm thẻ nhanh chóng",
  description: "Cách giảm amoniac trong ao tôm: giữ NH3 dưới 0,05 mg/L và nitrit dưới 1 mg/L, giảm thức ăn, tăng sục khí tối đa, hút bùn đáy và thay 10–20% nước từng đợt.",
  quickAnswer: "Amoniac (NH3) trong ao nuôi tôm phải dưới 0,05 mg/L và nitrit dưới 1 mg/L, nếu vượt ngưỡng thì giảm thức ăn và tăng sục khí tối đa ngay hôm nay.",
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  readTime: "4 phút đọc",
  relatedFeature: { label: "Theo dõi chất lượng nước", href: "/vi/features/water-quality-monitoring" },
  tags: ["cách giảm amoniac trong ao tôm", "amoniac cao", "nitrit cao"],
  takeaways: [
    "So sánh kết quả đo với ngưỡng của đúng dạng hóa chất.",
    "Giảm thức ăn và tăng sục khí tối đa ngay khi một trong hai chỉ số chạm ngưỡng.",
    "Đo amoniac, pH và nhiệt độ cùng lúc để so sánh kết quả giữa các ngày.",
  ],
  keyTakeaways: [
    "Để hạ amoniac trong ao nuôi tôm, trước tiên giảm hoặc tạm ngừng cho ăn để bớt chất hữu cơ đi vào ao.",
    "Lấy mức amoniac tự do (NH₃) dưới 0,05 mg/L làm mốc cho ao của bạn.",
    "Lấy mức nitrit dưới 1 mg/L làm mốc cho ao của bạn.",
    "Khi amoniac tăng cao, tăng sục khí tối đa trong mức an toàn để cấp oxy cho tôm và giúp vi khuẩn phân hủy chất thải.",
    "Thay 10–20% nước từng đợt nếu nước cấp đạt yêu cầu để pha loãng amoniac mà không làm chất lượng nước thay đổi đột ngột.",
  ],
  sections: [
    {
      heading: "Amoniac và nitrit trong ao tôm bao nhiêu là an toàn?",
      body: [
        "Amoniac (NH3) an toàn ở mức dưới 0,05 mg/L và nitrit an toàn ở mức dưới 1 mg/L.",
        "Nồng độ cao có thể khiến tôm bị stress, bỏ ăn hoặc chết đột ngột.",
      ],
      table: {
        compact: true,
        caption: "Ngưỡng amoniac, nitrit và cách xử lý",
        columns: ["Chỉ số hoặc việc cần làm", "Giá trị"],
        rows: [
          ["Mục tiêu amoniac tự do (NH₃)", "<0,05 mg/L"],
          ["Mục tiêu nitrit (NO₂)", "<1 mg/L"],
          ["Thay nước khi amoniac cao", "10–20% từng đợt nếu nước cấp đạt yêu cầu"],
          ["Việc cần làm trước", "Giảm hoặc tạm ngừng cho ăn và tăng sục khí tối đa"],
          ["Biện pháp hỗ trợ", "Hút bùn, men vi sinh, mật rỉ đường (C:N)"],
        ],
      },
    },
    {
      heading: "Vì sao amoniac trong ao tôm tăng cao?",
      body: [
        "Amoniac tăng vì thức ăn thừa, chất thải của tôm và chất bẩn ở đáy ao tích tụ nhanh hơn khả năng phân hủy của vi khuẩn.",
      ],
      ordered: true,
      items: [
        "Cho ăn quá nhiều. Thức ăn dư phân hủy và giải phóng amoniac. Kiểm tra vài sàng ăn và dùng [hướng dẫn cho tôm thẻ ăn](/vi/resources/vannamei-feeding-rate) để chỉnh khẩu phần.",
        "Bùn đáy dày. Chất thải và thức ăn thừa lắng xuống rồi tiếp tục giải phóng amoniac khi phân hủy.",
        "Sinh vật phù du chết hàng loạt. Khi nước đổi màu đột ngột, đo amoniac và oxy vì xác sinh vật phân hủy làm tăng chất hữu cơ và tiêu thụ oxy.",
        "Sục khí thiếu. Oxy thấp làm tôm dễ bị stress và làm chậm hoạt động của vi khuẩn xử lý amoniac và nitrit.",
      ],
    },
    {
      heading: "Làm sao để giảm amoniac trong ao tôm nhanh?",
      body: [
        "Giảm hoặc tạm ngừng cho ăn, tăng sục khí tối đa, hút bùn đáy và thay 10–20% nước.",
        "Đo lại amoniac và nitrit sau khi xử lý.",
        "Nếu mang tôm cũng sẫm màu, bạn nên kiểm tra nguyên nhân. [Làm sao để xử lý bệnh đen mang ở tôm thẻ chân trắng?](/vi/resources/penyakit-insang-hitam-udang-vaname)",
      ],
      ordered: true,
      items: [
        "Giảm hoặc tạm ngừng cho ăn để giảm chất hữu cơ mới vào ao. Tăng dần khẩu phần khi nước đã ổn định và tôm ăn trở lại trên sàng.",
        "Tăng sục khí tối đa trong mức an toàn. Chạy các giàn quạt sẵn sàng hoạt động và đo oxy hòa tan (DO). Oxy giúp tôm hô hấp và hỗ trợ vi khuẩn xử lý chất thải.",
        "Hút bùn đáy. Hút cặn và thức ăn thừa ở chỗ tập trung để bùn không bị khuấy lan ra khắp ao.",
        "Thay 10–20% nước từng đợt theo quy trình trại. Kiểm tra nước cấp có amoniac và nitrit thấp hơn, với pH, nhiệt độ và độ mặn gần với nước ao. Nước cấp này giúp pha loãng amoniac.",
        "Cân nhắc dùng men vi sinh phù hợp với hệ thống ao. Làm theo hướng dẫn sản phẩm và theo dõi chất lượng nước sau khi dùng.",
        "Chỉ cân nhắc dùng mật rỉ đường để điều chỉnh tỷ lệ cacbon trên nitơ (C:N) khi hệ thống phù hợp và đủ oxy, vì vi khuẩn phát triển cũng tiêu thụ oxy.",
      ],
    },
    {
      heading: "Men vi sinh và mật rỉ đường có giảm được amoniac không?",
      body: [
        "Có, men vi sinh và mật rỉ đường (giúp điều chỉnh tỷ lệ C:N) giúp vi khuẩn có lợi chuyển amoniac thành sinh khối an toàn cho tôm.",
        "Mật rỉ đường cung cấp cacbon cho vi khuẩn dị dưỡng. Khi đủ cacbon và oxy, vi khuẩn dùng nitơ từ amoniac để phát triển. Hiệu quả men vi sinh tùy loại vi khuẩn và điều kiện nước. Vi khuẩn cần thời gian phát triển, nên vẫn phải giảm thức ăn và hút bùn khi amoniac cao.",
      ],
    },
    {
      heading: "Vì sao pH và nhiệt độ ảnh hưởng đến độc tính của amoniac?",
      body: [
        "pH và nhiệt độ nước càng cao thì phần amoniac tổng chuyển thành NH3 độc càng lớn.",
        "Đo amoniac, pH và nhiệt độ cùng lần lấy mẫu, ghi cả độ mặn, rồi so sánh [xu hướng chất lượng nước](/vi/resources/water-quality-trends) ở cùng giờ mỗi ngày.",
        "So sánh thêm oxy và độ mặn của ao với [hướng dẫn chất lượng nước cho tôm thẻ](/vi/resources/vannamei-water-quality-parameters) trước khi chỉnh thức ăn hoặc thay nước.",
      ],
    },
  ],
  checklist: [],
  example: {
    title: "Ví dụ tính nhanh từ Shrimply",
    paragraphs: [
      "Trong ví dụ này, NH₃ ở mức 0,10 mg/L, gấp đôi ngưỡng xử lý 0,05 mg/L. Ngay trong ngày, giảm hoặc tạm ngừng cho ăn, tăng sục khí tối đa, hút bùn và thay 10–20% nước nếu nước cấp đạt yêu cầu. Đo lại amoniac cùng pH và nhiệt độ vào cùng giờ.",
      "Ghi amoniac, pH và nhiệt độ trong Shrimply vào cùng giờ mỗi ngày. Nếu amoniac tăng 3 ngày liên tiếp dù còn dưới ngưỡng, hãy kiểm tra thức ăn thừa và bùn tích tụ, rồi xử lý nguyên nhân trước khi tôm bỏ ăn.",
    ],
  },
  faqs: [
    {
      question: "Amoniac cao có làm tôm chết không?",
      answer: "Có, amoniac cao có thể khiến tôm bị stress, bỏ ăn hoặc chết đột ngột. Với ao nuôi thương phẩm, lấy NH₃ dưới 0,05 mg/L và nitrit dưới 1 mg/L làm mốc để xử lý.",
    },
    {
      question: "Amoniac cao có cần thay toàn bộ nước ao không?",
      answer: "Không, thay 10–20% nước từng đợt nếu nước cấp đạt yêu cầu để pH, nhiệt độ và độ mặn không thay đổi đột ngột.",
    },
    {
      question: "Khi nào cần đo amoniac trong ao tôm?",
      answer: "Đo amoniac ít nhất mỗi tuần khi ao ổn định và đo ngay nếu tôm bỏ ăn hoặc nước đổi màu. Khi chỉ số tăng hoặc đang xử lý, đo mỗi ngày vào cùng giờ.",
    },
  ],
};
