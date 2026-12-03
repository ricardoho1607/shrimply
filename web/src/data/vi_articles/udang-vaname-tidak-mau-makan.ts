import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "udang-vaname-tidak-mau-makan",
  section: "Thức ăn & Kho bãi",
  label: "Quản lý thức ăn",
  title: "Vì sao tôm thẻ chân trắng bỏ ăn?",
  seoTitle: "Tôm thẻ chân trắng bỏ ăn: Nguyên nhân và cách xử lý",
  description: "Tôm thẻ chân trắng bỏ ăn? Thức ăn còn trong nhá sau 2 giờ cho thấy tôm ăn ít đi. Kiểm tra DO trên 4 mg/L, pH từ 7,5 đến 8,5 và nhiệt độ từ 28 đến 32°C.",
  quickAnswer: "Nếu thức ăn vẫn còn trong nhá sau 2 giờ, tôm thẻ chân trắng đang bỏ ăn và nguyên nhân thường gặp nhất là chất lượng nước kém.",
  author: defaultResourceAuthorVI,
  reviewer: {
    name: "M. S. Arifin, M.Sc.",
    role: "Chuyên gia dinh dưỡng tôm và quản lý thức ăn",
    credentials: "Thạc sĩ dinh dưỡng động vật thủy sản, hơn 14 năm kinh nghiệm xây dựng công thức thức ăn thương phẩm cho tôm thẻ chân trắng và tối ưu tỷ lệ cho ăn.",
  },
  readTime: "4 phút đọc",
  publishedAt: "2026-11-25",
  updatedAt: "2026-11-25",
  image: {
    src: "/resources/images/shrimp-feed-tray-observation-vannamei-pond.png",
    alt: "Người nuôi kiểm tra thức ăn còn lại trong nhá ở ao tôm thẻ chân trắng",
    width: 1448,
    height: 1086,
  },
  relatedFeature: { label: "Phần mềm quản lý thức ăn", href: "/vi/features/feed-inventory" },
  relatedArticleSlugs: ["vannamei-feeding-rate", "feed-tray-observations"],
  tags: ["tôm thẻ chân trắng bỏ ăn", "sức ăn của tôm", "thức ăn thừa trong nhá"],
  takeaways: [
    "Kiểm tra thức ăn còn lại trong nhá sau 2 giờ.",
    "Đo oxy hòa tan (DO), pH, nhiệt độ và amoniac.",
    "Giảm lượng thức ăn từ 30 đến 50 phần trăm và tăng sục khí tối đa.",
  ],
  keyTakeaways: [
    "Nếu tôm thẻ chân trắng bỏ ăn, kiểm tra vài nhá sau khi cho ăn 2 giờ để xem thức ăn còn dư không.",
    "Đo oxy hòa tan (DO), pH, nhiệt độ và amoniac vì chất lượng nước kém có thể làm tôm ăn ít đi.",
    "Giảm 30–50% lượng thức ăn khi tôm ăn ít đi để thức ăn thừa không tích tụ dưới đáy ao.",
    "Chờ đến khi nhá sạch trở lại và chất lượng nước ổn định rồi mới tăng khẩu phần.",
  ],
  sections: [
    {
      heading: "Trả lời nhanh",
      body: [
        "Thức ăn còn trong nhá sau 2 giờ cho thấy tôm thẻ chân trắng ăn ít đi, và chất lượng nước là điều cần kiểm tra đầu tiên.",
      ],
    },
    {
      heading: "Vì sao tôm thẻ chân trắng bỏ ăn?",
      body: [
        "Nguyên nhân thường gặp nhất là chất lượng nước kém, chẳng hạn DO dưới 4 mg/L, pH ngoài khoảng 7,5 đến 8,5 hoặc nhiệt độ ngoài khoảng 28 đến 32°C.",
      ],
      ordered: true,
      items: [
        "Chất lượng nước. Đo DO, pH, nhiệt độ và amoniac. Đối chiếu kết quả với [cẩm nang chất lượng nước ao tôm thẻ chân trắng](/vi/resources/vannamei-water-quality-parameters) và sổ theo dõi ao trước đó.",
        "Tôm bị stress và thời tiết thay đổi đột ngột. Kiểm tra xem tôm có ăn ít đi sau mưa lớn hoặc khi nhiệt độ hay độ mặn thay đổi nhanh hay không.",
        "Bệnh. Quan sát các dấu hiệu khác như tôm lờ đờ, phân trắng hoặc số tôm chết tăng. Cân nhắc EMS/AHPND, bệnh phân trắng (WFD) và bệnh đốm trắng (WSSV).",
        "Chất lượng thức ăn. Kiểm tra xem viên thức ăn có bị ôi, ẩm hoặc hư hỏng không và bảo đảm cỡ viên phù hợp với cỡ tôm.",
      ],
    },
    {
      heading: "Làm sao biết tôm có ăn hay không?",
      body: [
        "Kiểm tra nhá 2 giờ sau khi cho ăn. Nhá sạch cho thấy tôm ăn bình thường, còn thức ăn thừa cho thấy sức ăn giảm.",
        "So sánh nhiều nhá trong ao với cùng lượng thức ăn và cùng thời điểm kiểm tra để đối chiếu kết quả giữa các cữ.",
      ],
      ordered: true,
      items: [
        "Nâng nhá từ từ để viên thức ăn còn lại không rơi ra.",
        "Ghi nhận nhá đã hết thức ăn, còn ít hay còn nhiều.",
        "Ghi lại kết quả ở mỗi cữ ăn. Dùng [cẩm nang kiểm tra nhá](/vi/resources/feed-tray-observations) để so sánh giữa các vị trí hoặc cữ ăn.",
      ],
    },
    {
      heading: "Nên làm gì khi tôm bỏ ăn?",
      body: [
        "Giảm lượng thức ăn từ 30 đến 50 phần trăm, tăng sục khí tối đa và chỉ tăng lại lượng thức ăn khi nhá đã sạch.",
      ],
      ordered: true,
      items: [
        "Đo DO, pH và nhiệt độ. Điều chỉnh dần về khoảng tham chiếu và đo lại sau khi xử lý.",
        "Xi phông thức ăn thừa và chất lắng ở đáy ao.",
        "Nếu amoniac cao, cân nhắc thay một phần nước theo quy trình của trang trại. Dùng nước đã kiểm tra và tránh thay đổi đột ngột về nhiệt độ hoặc độ mặn.",
        "Giữ nguyên mức thức ăn đã giảm cho đến khi nhá sạch và chất lượng nước ổn định. Tham khảo [bảng cho ăn tôm thẻ chân trắng](/vi/resources/vannamei-feeding-rate) khi điều chỉnh lại khẩu phần.",
        "Theo dõi nhá ở mỗi cữ ăn để xem sức ăn của tôm có phục hồi không.",
      ],
    },
    {
      heading: "Khi nào tôm bỏ ăn là dấu hiệu của bệnh?",
      body: [
        "Nghi ngờ EMS/AHPND, bệnh phân trắng hoặc bệnh đốm trắng nếu tôm bỏ ăn hơn 2 ngày kèm theo lờ đờ hoặc có tôm chết.",
        "Đối chiếu các dấu hiệu với cẩm nang về [EMS/AHPND](/vi/resources/shrimp-disease-alerts), [bệnh phân trắng](/vi/resources/white-feces-disease-shrimp) và [bệnh đốm trắng](/vi/resources/white-spot-syndrome-virus-shrimp). Liên hệ chuyên gia sức khỏe động vật thủy sản hoặc phòng xét nghiệm để xác định nguyên nhân. Nếu số tôm chết tăng đột ngột, hãy tìm hỗ trợ ngay.",
        "Ghi số tôm chết hằng ngày theo từng ao, cùng với kết quả kiểm tra nhá và chất lượng nước. Dùng [cẩm nang theo dõi hao hụt tôm](/vi/resources/shrimp-mortality-tracking) để xem xu hướng.",
      ],
    },
    {
      heading: "Bảng kiểm tra nhanh khi tôm bỏ ăn",
      body: [
        "Dùng các số liệu này làm mốc kiểm tra nhanh cho ao nuôi thương phẩm và đối chiếu với điều kiện bình thường của ao.",
        "Với amoniac, hãy kiểm tra xem kết quả có đo amoniac tự do (NH₃) không. Nếu dụng cụ đo tổng nitơ amoniac (TAN), hãy dùng pH, nhiệt độ và độ mặn để diễn giải kết quả.",
      ],
      table: {
        columns: ["Chỉ tiêu cần kiểm tra", "Mốc tham chiếu nhanh"],
        rows: [
          ["Oxy hòa tan (DO)", "Trên 4 mg/L, lý tưởng là từ 5 mg/L trở lên"],
          ["pH", "7,5 đến 8,5"],
          ["Nhiệt độ", "28 đến 32°C"],
          ["Amoniac tự do (NH₃)", "Dưới 0,05 mg/L, mốc tham chiếu thận trọng"],
          ["Thức ăn còn trong nhá sau 2 giờ", "0 (hết thức ăn)"],
        ],
      },
    },
  ],
  checklist: [
    "Ghi giờ cho ăn, lượng thức ăn đã cho và kết quả kiểm tra nhá theo từng ao.",
    "Đo lại chất lượng nước sau khi xử lý.",
    "Ghi số tôm chết hằng ngày và so sánh với kết quả kiểm tra nhá.",
  ],
  faqs: [
    {
      question: "Tôm thẻ chân trắng có thể nhịn ăn bao lâu?",
      answer: "Tôm thẻ chân trắng khỏe mạnh ở giai đoạn nuôi thương phẩm thường có thể nhịn ăn từ 1 đến 2 ngày. Tìm nguyên nhân ngay khi tôm ăn ít đi, nhất là nếu tình trạng kéo dài hơn 2 ngày.",
    },
    {
      question: "Tôm có bỏ ăn khi lột xác không?",
      answer: "Có, tôm ăn ít hơn trong khoảng 3 đến 5 ngày quanh lúc lột xác, gồm cả thời gian trước và sau khi lột.",
    },
    {
      question: "Có cần ngừng cho ăn hoàn toàn khi tôm bỏ ăn không?",
      answer: "Trước tiên, giảm lượng thức ăn từ 30 đến 50 phần trăm. Tạm ngừng cho ăn nếu toàn bộ thức ăn vẫn còn trong nhá khi kiểm tra sau 2 giờ, ở 2 cữ liên tiếp. Kiểm tra điều kiện ao ngay.",
    },
  ],
  sources: [
    {
      title: "Hồ sơ loài Penaeus vannamei và hướng dẫn nuôi",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Sổ tay nuôi tôm, quản lý thức ăn và kiểm tra nhá",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2022/12/Final-Training-Manual-shrimp-culture-and-disease-managment_c.pdf",
    },
    {
      title: "Sổ ghi chép ao tôm và thông số tham chiếu chất lượng nước",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2024/11/Shrimp-crop-insurance-Farm-Record-Book.pdf",
    },
    {
      title: "Hướng dẫn thực địa nhận biết dấu hiệu bệnh ở tôm và cá nước lợ",
      publisher: "ICAR-CIBA",
      url: "https://www.ciba.res.in/wp-content/uploads/2019/04/2017-Field-guide-for-diagnosis-prevention-and-control-of-diseases-of-shrimp-and-finfish-in-brackishwater-aquaculture.pdf",
    },
    {
      title: "Nghiên cứu hành vi ăn của tôm thẻ chân trắng sau khi nhịn ăn ngắn ngày và quanh thời điểm lột xác",
      publisher: "Bardera và cộng sự, Aquaculture",
      url: "https://research-portal.uws.ac.uk/en/publications/the-effect-of-short-term-feed-deprivation-and-moult-status-on-fee/",
    },
  ],
};
