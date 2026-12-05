import type { ResourceArticle } from "../resourceLibrary";
import { vannameiCycleBudget, vannameiCycleBudgetImage } from "../vannameiCycleBudget";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...vannameiCycleBudget,
  section: "Chuẩn bị, Thu hoạch và Vốn",
  label: "Vốn nuôi tôm",
  title: "Nuôi tôm thẻ chân trắng cần bao nhiêu vốn và lời bao nhiêu?",
  seoTitle: "Chi phí và lợi nhuận nuôi tôm thẻ chân trắng",
  description: "Thức ăn chiếm 55-60% chi phí trong ví dụ ao tôm thẻ 500 m2, mật độ 14 con/m2, SR 75% và FCR 1,4. Xem cách tính vốn, lượng thức ăn và giá hòa vốn cho vụ nuôi.",
  quickAnswer: "Trong ví dụ này, thức ăn chiếm 55-60% tổng chi phí nuôi tôm thẻ chân trắng, nên FCR ảnh hưởng lớn đến vốn và lợi nhuận mỗi vụ.",
  intro: "Ví dụ ao 500 m2 trên trang này cho sản lượng dự kiến 84-105 kg và cần 117,6-147 kg thức ăn.",
  readTime: "4 phút đọc",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả và Thẩm định chuyên môn",
  tags: ["giá thức ăn tôm thẻ chân trắng", "vốn nuôi tôm thẻ chân trắng", "lợi nhuận nuôi tôm"],
  image: { ...vannameiCycleBudgetImage, alt: "Minh họa tôm thẻ chân trắng, thức ăn viên, sổ ghi chép và máy tính chi phí vụ nuôi" },
  relatedFeature: { label: "Theo dõi chi phí vụ nuôi", href: "/vi/features/shrimp-farm-finance" },
  sections: [
    {
      heading: "Tiền thức ăn chiếm bao nhiêu phần trăm chi phí nuôi tôm?",
      body: [
        "Trong ví dụ này, thức ăn chiếm 55-60% tổng chi phí nuôi tôm thẻ chân trắng.",
        "FCR là hệ số chuyển đổi thức ăn, cho biết bạn dùng bao nhiêu kg thức ăn để tôm tăng 1 kg trọng lượng. FCR càng cao, bạn càng tốn tiền thức ăn cho cùng sản lượng. Dùng [hướng dẫn cho tôm thẻ ăn](/vi/resources/vannamei-feeding-rate) để chỉnh khẩu phần theo trọng lượng và sức ăn của tôm trong ao bạn.",
        "Ngoài thức ăn, hãy tính tiền tôm giống, điện chạy quạt nước, vôi và men vi sinh đã dùng, nhân công và chi phí thu hoạch. Nếu mới bắt đầu, bạn cũng nên ghi chi phí xây ao và mua thiết bị. Xem [hướng dẫn tính giá thành nuôi tôm](/vi/resources/shrimp-farm-cogs) để xem chi tiết các khoản chi cho một vụ.",
      ],
    },
    {
      heading: "Tính vốn cho ao tôm 500 m2 như thế nào?",
      body: [
        "Ví dụ dùng ao 500 m2, mật độ thả 14 con/m2, tỷ lệ sống (SR) 75% và FCR 1,4. Bảng ghi rõ từng giả định.",
        "SR là tỷ lệ tôm thả sống đến lúc thu hoạch. Xem [hướng dẫn mật độ thả](/vi/resources/vannamei-stocking-density) trước khi dùng mật độ này cho ao của bạn. Ví dụ lấy trọng lượng thu hoạch giả định 16-20 g mỗi con từ [hướng dẫn chọn thời điểm thu hoạch](/vi/resources/kapan-panen-udang-vaname).",
      ],
      table: {
        compact: true,
        caption: "Bảng giả định cho ví dụ ao 500 m2",
        columns: ["Giả định", "Giá trị"],
        rows: [
          ["Diện tích ao", "500 m2"],
          ["Mật độ thả", "14 con/m2"],
          ["SR (tỷ lệ sống)", "75%"],
          ["FCR", "1,4"],
          ["Trọng lượng khi thu", "16-20 g mỗi con"],
          ["Tỷ trọng chi phí thức ăn", "55-60% tổng chi phí"],
          ["Giá hòa vốn", "Tổng chi phí chia cho số kg tôm thu hoạch"],
        ],
      },
      afterTable: "Số tôm thả = 500 m2 × 14 con/m2 = 7.000 con giống. Số tôm thu = 7.000 × 75% = 5.250 con. Sản lượng thu = 5.250 × 16-20 g = 84-105 kg. Thức ăn ước tính = 84-105 kg × 1,4 = 117,6-147 kg.",
    },
    {
      heading: "Tính giá hòa vốn khi nuôi tôm thẻ chân trắng thế nào?",
      body: [
        "Bạn hòa vốn (BEP) khi tổng tiền bán tôm bằng tổng chi phí. Giá hòa vốn = tổng chi phí ÷ số kg tôm thu hoạch.",
        "Hỏi giá thức ăn mỗi bao và giá bán tôm mỗi kg ở chỗ bạn vì cả hai có thể thay đổi mỗi ngày. Giá thức ăn mỗi kg = giá mỗi bao ÷ số kg mỗi bao. Nhân giá mỗi kg với lượng thức ăn ước tính rồi cộng các khoản chi khác để ra tổng chi phí vụ nuôi.",
        "Nếu thu 84 kg, giá hòa vốn = tổng chi phí ví dụ ÷ 84 kg. Nếu thu 105 kg, lấy tổng chi phí của trường hợp đó chia cho 105 kg. Thay bằng chi phí và sản lượng ao của bạn. Doanh thu = số kg bán × giá bán mỗi kg. Lợi nhuận vụ nuôi = tổng tiền bán tôm trừ tổng chi phí.",
        "Tính cả những lần thu tỉa và lần thu hết ao. Dùng [hướng dẫn ghi chép thu hoạch](/vi/resources/shrimp-harvest-tracking) để ghi trọng lượng và tiền bán mỗi lần thu.",
      ],
    },
    {
      heading: "Vì sao một vụ nuôi tôm thẻ chân trắng bị lỗ?",
      body: [
        "FCR vượt mục tiêu, tỷ lệ sống thấp do bệnh và giá bán giảm đều có thể làm vụ nuôi bị lỗ.",
        "FCR cao làm tăng tiền thức ăn trên mỗi kg tôm. Nếu tôm chết nhiều, chẳng hạn khi có [EMS/AHPND](/vi/resources/ems-ahpnd-vibrio-udang-vaname), bạn thu được ít tôm hơn nhưng vẫn phải bù tiền giống và thức ăn đã chi. Nếu giá bán thấp hơn giá hòa vốn, tiền thu không đủ trả chi phí.",
        "Ghi thức ăn, chi phí và sản lượng theo ao và vụ. Xem [hướng dẫn tính FCR](/vi/resources/fcr-shrimp-farming) để kiểm tra lượng thức ăn đã dùng và [hướng dẫn dòng tiền trại tôm](/vi/resources/shrimp-farm-cash-flow) để biết lúc nào cần tiền trả các khoản trước khi thu hoạch.",
      ],
    },
  ],
  keyTakeaways: [
    "Trong ví dụ tính vốn nuôi tôm thẻ chân trắng này, thức ăn chiếm 55-60% tổng chi phí.",
    "Ao ví dụ 500 m2 với SR 75% cho sản lượng 84-105 kg.",
    "Với FCR 1,4, ví dụ này cần 117,6-147 kg thức ăn.",
    "Chia tổng chi phí cho số kg tôm thu hoạch để biết giá bán hòa vốn.",
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi thức ăn, oxy hòa tan (DO) và mức tăng trưởng của tôm theo từng ao trong Shrimply, rồi dùng Orson để đọc xu hướng. Dùng thử miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "FCR bao nhiêu thì nuôi tôm có lời?",
      answer: "FCR 1,4 là mốc hợp lý để tính trước. FCR trên 1,6 có thể làm mất phần lãi mỏng vì tốn thêm tiền thức ăn. Trong ví dụ này, thức ăn chiếm 55-60% tổng chi phí.",
    },
    {
      question: "SR 75% có thực tế với ao nuôi truyền thống không?",
      answer: "SR 75% là mức giả định trung bình cho ao nuôi truyền thống đến bán thâm canh được quản lý tốt. Nếu có số liệu của ao mình, bạn hãy dùng số đó.",
    },
    {
      question: "Cần bao nhiêu vốn cho mỗi vụ nuôi tôm thẻ chân trắng?",
      answer: "Vốn tùy diện tích, cách nuôi và giá thức ăn tại chỗ. Dùng bảng này với giá thức ăn ở khu vực của bạn vào ngày bạn tính.",
    },
  ],
};
