import type { ResourceArticle } from "../resourceLibrary";
import { dryingDays, firstStockingDate, lastPlannedStockingDate, pondPreparation, preparationDays, waterDays } from "../pondPreparation";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...pondPreparation,
  section: "Chuẩn bị ao, thu hoạch và chi phí",
  label: "Chuẩn bị ao, thu hoạch và chi phí",
  title: "Chuẩn bị ao nuôi tôm thẻ chân trắng trước khi thả giống thế nào?",
  seoTitle: "Chuẩn bị ao nuôi tôm thẻ chân trắng trước khi thả",
  description: `Chuẩn bị ao nuôi tôm thẻ chân trắng: phơi đáy ${dryingDays} ngày, bón vôi dolomite, khử trùng. Nước sẵn sàng thả giống ${waterDays} ngày sau khi cấp. Danh sách kiểm tra đầy đủ.`,
  quickAnswer: `Ao nuôi tôm thẻ chân trắng phải được phơi đáy ${dryingDays} ngày trước khi thả giống, sau đó bón vôi và khử trùng, và nước sẵn sàng để thả giống ${waterDays} ngày sau khi cấp nước.`,
  readTime: "4 phút đọc",
  author: defaultResourceAuthorVI,
  authorHref: "/vi/about",
  relatedFeature: { label: "Theo dõi chất lượng nước", href: "/vi/features/water-quality-monitoring" },
  takeaways: [
    "Vét bùn đen trước khi phơi ao, rồi rải đều dolomite trên đáy ao khô.",
    "Đo nước vào ngày thả và cho tôm giống làm quen dần với nước ao.",
  ],
  keyTakeaways: [
    `Khi chuẩn bị ao nuôi tôm thẻ chân trắng, dự trù ${preparationDays} ngày để phơi đáy và chờ nước đạt yêu cầu, chưa tính thời gian bón vôi, khử trùng và cấp nước.`,
    `Sau khi vét bùn đen dư thừa, phơi đáy ao ${dryingDays} ngày đến khi đất nứt.`,
    "Rải đều vôi dolomite trên đáy ao khô để giúp ổn định pH.",
    `Dự trù ${waterDays} ngày sau khi cấp nước, rồi thả giống khi sinh vật phù du đã phát triển và kết quả đo độ mặn, pH và oxy hòa tan đạt yêu cầu.`,
  ],
  sections: [
    {
      heading: "Phơi đáy ao bao lâu trước khi thả giống?",
      body: [
        `Phơi đáy ao ${dryingDays} ngày đến khi đất nứt để khí độc thoát ra và mầm bệnh trong bùn chết.`,
        "Tháo nước và vét bùn đen dư thừa, nhất là ở rãnh và quanh cống thoát. Phơi những chỗ còn ướt. Nếu cần, xới lớp đất mặt để đất ẩm tiếp xúc với không khí và khô nhanh hơn.",
      ],
    },
    {
      heading: "Bón vôi ao nuôi tôm thế nào cho đúng?",
      body: [
        "Rải đều vôi dolomite trên đáy ao khô để ổn định pH của đất và nước.",
        "Dolomite giúp trung hòa đất chua và tăng khả năng giữ pH ổn định. Dolomite cũng bổ sung canxi (Ca) và magiê (Mg). Bón vôi sau khi phơi đáy và trước khi cấp nước.",
      ],
    },
    {
      heading: "Khử trùng ao nuôi tôm thế nào?",
      body: [
        "Khử trùng sau khi phơi đáy và bón vôi để diệt mầm bệnh và sinh vật gây hại trước khi cấp nước.",
        "Khử trùng đáy và bờ ao. Lọc nước cấp qua ao lắng rồi kiểm tra lưới lọc và rào chắn cua. Cua và cá tạp có thể mang mầm bệnh hoặc ăn tôm giống.",
      ],
    },
    {
      heading: "Khi nào nước ao sẵn sàng để thả tôm giống?",
      body: [
        `Nước sẵn sàng để thả giống ${waterDays} ngày sau khi cấp, khi việc bón phân đã giúp sinh vật phù du phát triển và kết quả đo độ mặn, pH và DO đều ở mức an toàn.`,
        "Sau khi cấp nước, bón phân để sinh vật phù du phát triển. Nước xanh nhạt hoặc nâu nhạt có thể là dấu hiệu sinh vật phù du đang phát triển. Hãy đo oxy hòa tan (dissolved oxygen, DO) vì chỉ nhìn màu nước chưa đủ để biết ao đã sẵn sàng.",
        "Kiểm tra [các chỉ tiêu chất lượng nước](/vi/resources/vannamei-water-quality-parameters) vào ngày thả. So sánh độ mặn, pH và nhiệt độ nước ao với nước từ trại giống, rồi cho tôm giống làm quen dần để tránh sốc. Hoãn thả nếu nước chưa đạt. Khi ao đã sẵn sàng, dùng [công cụ tính mật độ thả](/vi/resources/vannamei-stocking-density) để tính số tôm giống.",
      ],
      table: {
        caption: "Các bước chuẩn bị ao nuôi tôm",
        compact: true,
        columns: ["Bước", "Mốc kiểm tra"],
        rows: [
          ["Phơi đáy ao", `${dryingDays} ngày đến khi đất nứt.`],
          ["Bón vôi", "Rải đều dolomite trên đáy ao khô."],
          ["Khử trùng", "Sau khi bón vôi, trước khi cấp nước."],
          ["Bón phân", "Để sinh vật phù du phát triển."],
          ["Nước sẵn sàng để thả giống", `${waterDays} ngày sau khi cấp nước.`],
          ["Kiểm tra trước khi thả", "Độ mặn, pH, DO."],
        ],
      },
    },
  ],
  checklist: [],
  example: {
    title: "Ví dụ từ Shrimply",
    paragraphs: [
      `Phơi đáy ${dryingDays} ngày cộng ${waterDays} ngày sau khi cấp nước là ${preparationDays} ngày chuẩn bị, chưa tính thời gian bón vôi, khử trùng và cấp nước. Nếu bắt đầu phơi ngày 1, dự kiến thả từ ngày ${firstStockingDate} đến ngày ${lastPlannedStockingDate} trước khi cộng thời gian các bước đó. Hoãn thả nếu nước chưa đạt.`,
      "Ghi ngày bắt đầu phơi đáy, bón vôi, khử trùng, cấp nước và gây màu trong ghi chú ao của Shrimply. Tính ngày thả dự kiến từ ngày cấp nước thực tế. Vào ngày thả, ghi độ mặn, pH và DO rồi so sánh nước ao với nước từ trại giống.",
    ],
  },
  faqs: [
    {
      question: "Chuẩn bị ao mới và ao cũ có giống nhau không?",
      answer: `Ao đất có cùng thứ tự cơ bản: phơi khoảng ${dryingDays} ngày, bón vôi rồi khử trùng. Nếu ao cũ có lớp bùn đen dày, vét bùn trước khi phơi.`,
    },
    {
      question: "Có thể thả tôm giống ngay sau khi cấp nước không?",
      answer: `Dự trù ${waterDays} ngày và chỉ thả khi sinh vật phù du đã phát triển và nước đạt yêu cầu. Hoãn thả nếu nước chưa đạt.`,
    },
    {
      question: "Cần kiểm tra gì trước khi thả tôm giống?",
      answer: "Đo độ mặn, pH và DO trong ao trước khi thả. So sánh độ mặn, pH và nhiệt độ với nước trại giống rồi cho tôm làm quen dần.",
    },
  ],
};
