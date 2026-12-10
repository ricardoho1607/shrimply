import type { ResourceArticle } from "../resourceLibrary";
import { fcrShrimpFarmingSources } from "../fcrShrimpFarmingSources";
import { defaultResourceAuthorVI, defaultNutritionReviewerVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "fcr-shrimp-farming",
  section: "Thức ăn & Kho bãi",
  label: "Hệ số thức ăn (FCR)",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  reviewer: defaultNutritionReviewerVI,
  readTime: "7 phút đọc",
  publishedAt: "2026-06-08",
  relatedFeature: { label: "Phần mềm Quản lý Kho Thức ăn", href: "/vi/features/feed-inventory" },
  title: "Cách tính FCR tôm thẻ chân trắng và mức theo giai đoạn",
  seoTitle: "Cách tính FCR tôm thẻ chân trắng và mức theo giai đoạn",
  description: "FCR bằng tổng thức ăn chia cho sinh khối tăng thêm. Mốc 1,1-1,3 ở giai đoạn đầu, 1,2-1,4 ở giai đoạn giữa và 1,3-1,5 ở giai đoạn cuối. Trên 1,6 cần xem lại.",
  heading: "Bạn tính FCR cho tôm thẻ chân trắng thế nào?",
  authorBlockLabel: "Tác giả và chuyên gia thẩm định",
  quickAnswerLabel: "Trả lời nhanh",
  updatedAt: "2026-12-09",
  tags: [
    "FCR",
    "cải thiện FCR",
    "hệ số chuyển đổi thức ăn",
    "FCR kinh tế",
    "FCR sinh học",
    "thất thoát thức ăn",
    "sinh khối tôm",
    "thu tỉa",
    "kiểm tra nhá",
    "tối ưu chi phí thức ăn",
  ],
  image: {
    src: "/resources/images/vannamei-fcr-topic-17.webp",
    alt: "Công thức tính FCR tôm thẻ chân trắng và mục tiêu theo giai đoạn",
    width: 1440,
    height: 810,
  },
  imageBeforeQuickAnswer: true,
  keyTakeawaysAfterContent: true,
  takeaways: ["FCR tôm thẻ chân trắng bằng tổng thức ăn chia cho sinh khối tăng thêm, với mục tiêu 1,1–1,3 ở giai đoạn đầu, 1,2–1,4 ở giai đoạn giữa và 1,3–1,5 ở giai đoạn cuối, còn trên 1,6 là dấu hiệu cần kiểm tra."],
  keyTakeaways: [
    "Cách tính FCR tôm thẻ chân trắng là chia lượng thức ăn đã cho cho sinh khối tăng thêm trong cùng kỳ.",
    "Cộng mọi đợt thu tỉa và trừ sinh khối đầu kỳ khi tính sinh khối tăng thêm.",
    "Dùng mốc 1,1–1,3 ở giai đoạn đầu, 1,2–1,4 ở giai đoạn giữa và 1,3–1,5 ở giai đoạn cuối.",
    "Khi FCR trên 1,6, xem nhá, nhật ký tôm chết, sinh khối và chất lượng nước.",
  ],
  sections: [
    {
      heading: "Công thức tính FCR cho tôm thẻ chân trắng là gì?",
      body: [
        "Lấy tổng thức ăn đã cho chia cho sinh khối tăng thêm, tức sinh khối tôm còn trong ao cuối kỳ cộng toàn bộ lượng tôm thu hoạch rồi trừ sinh khối đầu kỳ.",
        "FCR cho bạn biết đã dùng bao nhiêu kilôgam thức ăn để tăng một kilôgam sinh khối tôm. Dùng số liệu thức ăn và sinh khối của cùng ao, cùng kỳ.",
        "Sinh khối tăng thêm = sinh khối còn trong ao cuối kỳ + tổng sinh khối thu hoạch − sinh khối đầu kỳ.",
        "Ví dụ, một ao đã dùng 10.000 kg thức ăn và tăng 8.000 kg sinh khối tôm, nên FCR = 10.000 ÷ 8.000 = 1,25.",
        "Cộng mọi đợt thu tỉa vì tôm đã ra khỏi ao vẫn là sản lượng của kỳ đó. Trừ sinh khối đầu kỳ vì số tôm đó đã có sẵn. Phép tính dùng sinh khối trong ao và sản lượng đã ghi, không cộng lại sinh khối tôm chết.",
        "Thức ăn có thể chiếm 50–70% chi phí vận hành. FCR thấp hơn thường nghĩa là bạn dùng ít thức ăn hơn cho mỗi kilôgam tôm tăng thêm. Xem thêm tăng trưởng và tỷ lệ sống để biết ao của bạn có đạt mục tiêu thu hoạch không.",
        "FAO ghi nhận các cụm vi sinh trong hệ biofloc có thể bổ sung thức ăn cho tôm. So FCR giữa các hệ nuôi tương tự vì thức ăn tự nhiên và chất lượng nước cũng ảnh hưởng đến kết quả.",
      ],
    },
    {
      heading: "FCR tôm thẻ chân trắng bao nhiêu là tốt ở từng giai đoạn?",
      body: [
        "Mục tiêu là 1,1–1,3 ở giai đoạn đầu (DOC 1–30), 1,2–1,4 ở giai đoạn giữa (DOC 31–70) và 1,3–1,5 ở giai đoạn cuối (DOC 71 đến thu hoạch).",
        "DOC là số ngày nuôi tính từ khi thả giống. Khi tôm lớn hơn, phần năng lượng dùng để duy trì cơ thể có thể tăng và phần dành cho tăng trưởng giảm đi. Vì vậy, ao có thể cần nhiều thức ăn hơn để tăng thêm một kilôgam tôm. Dùng các mức này làm mốc theo dõi cùng với xu hướng của ao bạn.",
      ],
      table: {
        caption: "Bảng mục tiêu FCR tôm thẻ chân trắng theo giai đoạn",
        compact: true,
        columns: ["Giai đoạn", "DOC", "FCR mục tiêu"],
        rows: [
          ["Đầu", "1–30", "1,1–1,3"],
          ["Giữa", "31–70", "1,2–1,4"],
          ["Cuối", "71–thu hoạch", "1,3–1,5"],
          ["Cần kiểm tra", "-", "Trên 1,6"],
        ],
      },
    },
    {
      heading: "Vì sao FCR tôm có thể vượt 1,6?",
      body: [
        "FCR trên 1,6 thường liên quan đến cho ăn dư, tôm chết không được ghi nhận hoặc chất lượng nước kém.",
        "Đối chiếu lượng thức ăn thực tế xuống ao với thức ăn thừa trên nhá và sổ xuất nhập kho. Cho ăn dư làm tăng tử số FCR, còn chênh lệch tồn kho có thể làm sai lượng thức ăn ghi nhận.",
        "Xem sổ tôm chết, oxy hòa tan (DO) gần sáng, amoniac, nitrit và số liệu cân mẫu gần nhất. Tôm chết dưới đáy dễ bị bỏ sót, còn ước tính sinh khối quá cao có thể làm FCR trông đẹp hơn thực tế.",
        "Đối chiếu mọi [ghi chép thu tỉa](/vi/resources/shrimp-harvest-tracking) với đúng ao và đúng kỳ. Bỏ sót một đợt thu hoạch làm sinh khối tăng thêm bị ghi thấp và FCR trông cao hơn.",
        "Xem FCR cùng trọng lượng trung bình (MBW), tăng trọng hằng ngày (ADG), tỷ lệ sống và chất lượng nước. FCR có thể thấp khi tôm ăn ít mà vẫn lớn quá chậm để đạt cỡ thu hoạch.",
      ],
    },
    {
      heading: "Làm sao để giảm FCR cho tôm thẻ chân trắng?",
      body: [
        "Kiểm tra nhá mỗi cữ cho ăn, ghi số tôm chết hằng ngày và giữ oxy hòa tan trên 5 mg/L làm mục tiêu vận hành.",
        "Nếu tôm ăn ít đi, bạn hãy kiểm tra nước trước khi đổi khẩu phần. [DO, pH, nhiệt độ và độ mặn ao tôm thẻ bao nhiêu là tốt?](/vi/resources/vannamei-water-quality-parameters)",
        "Bạn cũng có thể ghi tôm chết, lấy mẫu và thu hoạch từng ao trong [nhật ký trại tôm Shrimply](/vi/shrimp-farm-management-software). Orson giúp bạn xem FCR có tăng cùng lúc với cho ăn dư, thiếu nhật ký tôm chết hoặc DO giảm hay không.",
      ],
      ordered: true,
      items: [
        "Dùng [khẩu phần hằng ngày](/vi/resources/vannamei-feeding-rate) làm mức ban đầu và kiểm tra nhá mỗi cữ. Chỉnh lượng cho cữ sau theo sức ăn và thức ăn thừa để bớt lãng phí. Để xem giờ kiểm tra và cách chỉnh cữ, đọc [Bạn đọc nhá thức ăn của tôm thẻ chân trắng thế nào?](/vi/resources/feed-tray-observations)",
        "[Ghi số tôm chết](/vi/resources/shrimp-mortality-tracking) mỗi ngày. Nếu bạn ước tính số tôm sống quá cao, lượng thức ăn có thể vượt sức ăn thực tế của ao.",
        "Giữ DO trên 5 mg/L, nhất là gần sáng, và theo dõi amoniac. Oxy thấp và amoniac cao có thể khiến tôm giảm ăn, chậm lớn, để thừa nhiều thức ăn hơn hoặc cần nhiều thức ăn hơn cho cùng mức tăng trọng.",
        "Bắt mẫu ở vài vị trí để tính trọng lượng trung bình. Mẫu đại diện giúp bạn chỉnh khẩu phần và tránh FCR thấp giả do ước tính sinh khối quá cao.",
        "Kiểm tra FCR mỗi tuần bằng số liệu thức ăn và sinh khối cùng kỳ. Nếu FCR tăng, xem nhá, tôm chết, nước và lấy mẫu trước khi chỉnh khẩu phần. Nếu giảm đột ngột, kiểm tra lại trọng lượng và sổ thu hoạch trước khi kết luận ao tốt lên.",
      ],
    },
    {
      heading: "Chọn thức ăn thế nào để FCR thấp?",
      body: [
        "Chọn hàm lượng đạm và chất lượng viên phù hợp từng giai đoạn, rồi đánh giá thức ăn qua FCR đo được ở ao của bạn thay vì lời quảng cáo trên bao.",
        "Dùng viên giữ được hình dạng đủ lâu cho tôm ăn. Viên rã nhanh có thể mất chất dinh dưỡng vào nước và làm bạn khó đọc lượng dư trên nhá. Chọn mức đạm phù hợp từng giai đoạn và theo dõi sức ăn, tăng trưởng.",
        "Khi so hai loại thức ăn, ghi lượng đã cho, sinh khối đầu kỳ và cuối kỳ, cùng mọi đợt thu hoạch của từng ao. So ao có giai đoạn nuôi, chất lượng nước và mật độ tương tự. Xem cả tăng trưởng và tỷ lệ sống vì điều kiện ao cũng ảnh hưởng đến kết quả.",
      ],
    },
  ],
  checklist: [
    "Dùng lượng thức ăn thật sự xuống ao và đối chiếu với sổ kho.",
    "Ghi số tôm chết hằng ngày và cân mọi đợt thu tỉa.",
    "Xem FCR cùng trọng lượng trung bình, tăng trọng hằng ngày, tỷ lệ sống và chất lượng nước.",
    "Kiểm tra lại sổ khi FCR tăng hoặc giảm đột ngột.",
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi lượng thức ăn, DO và tăng trưởng của tôm theo từng ao trong Shrimply, rồi dùng Orson để đọc xu hướng. Dùng thử miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói" },
  },
  faqs: [
    {
      question: "Công thức tính hệ số FCR trong nuôi tôm như thế nào?",
      answer: "Chia tổng thức ăn đã cho cho sinh khối tăng thêm cùng kỳ. Cộng sinh khối còn trong ao cuối kỳ và tất cả đợt thu hoạch, kể cả thu tỉa, rồi trừ sinh khối đầu kỳ.",
    },
    {
      question: "Tại sao hệ số FCR trong ao tôm của tôi bị tăng cao bất thường?",
      answer: "FCR trên 1,6 là dấu hiệu cần kiểm tra việc cho ăn dư, tôm giảm ăn, ước tính sai sinh khối, bỏ sót tôm chết hoặc thu tỉa, chất lượng nước và chênh lệch tồn kho. Xem nhá, DO, amoniac, nitrit, số liệu lấy mẫu và nhật ký tôm chết trước khi chỉnh khẩu phần.",
    },
    {
      question: "Khi nào nên tính FCR của tôm?",
      answer: "Tính FCR cuối vụ khi thu hoạch. Khi cần tính giữa vụ, dùng lượng thức ăn lũy kế và sinh khối ước tính lúc lấy mẫu, tính cả mọi đợt thu hoạch trong cùng kỳ.",
    },
    {
      question: "FCR có thể thấp hơn 1 không?",
      answer: "Rất hiếm trong ao nuôi. Khoảng tham chiếu tốt là 1,1–1,5 tùy giai đoạn.",
    },
    {
      question: "FCR có giống nhau ở mọi trại tôm không?",
      answer: "Không. Chất lượng con giống, thức ăn, nước và cách quản lý nhá ảnh hưởng đến FCR từng ao.",
    },
    {
      question: "FCR tôm thẻ chân trắng bao nhiêu là tốt ở từng giai đoạn?",
      answer: "Mục tiêu là 1,1–1,3 ở giai đoạn đầu (DOC 1–30), 1,2–1,4 ở giai đoạn giữa (DOC 31–70) và 1,3–1,5 ở giai đoạn cuối (DOC 71 đến thu hoạch). FCR trên 1,6 là dấu hiệu cần kiểm tra.",
    },
  ],
  sources: fcrShrimpFarmingSources,
};
