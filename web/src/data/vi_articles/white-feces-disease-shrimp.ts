import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI, defaultTechnicalReviewerVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "white-feces-disease-shrimp",
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Bệnh phân trắng (WFD)",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  reviewer: defaultTechnicalReviewerVI,
  title: "Cách xử lý bệnh phân trắng trên tôm thẻ chân trắng",
  seoTitle: "Cách xử lý bệnh phân trắng trên tôm thẻ chân trắng",
  heading: "Bạn xử lý bệnh phân trắng trên tôm thẻ chân trắng thế nào?",
  description: "Tôm thẻ bị phân trắng? Giảm 30 đến 50% thức ăn, giữ DO trên 5 mg/L, nâng độ kiềm lên 120 đến 150 ppm và tránh tự ý dùng kháng sinh khi thiếu kết quả xét nghiệm.",
  quickAnswerLabel: "Trả lời nhanh",
  quickAnswer: "Bước đầu khi tôm thẻ bị phân trắng là giảm 30 đến 50% thức ăn, giữ DO trên 5 mg/L và nâng dần độ kiềm lên 120 đến 150 ppm trong khi xi phông đáy ao.",
  authorBlockLabel: "Tác giả và chuyên gia thẩm định",
  readTime: "6 phút đọc",
  tags: [
    "bệnh phân trắng tôm thẻ",
    "bệnh phân trắng",
    "WFD",
    "WFS",
    "phân trắng nổi mặt nước",
    "vi bào tử trùng EHP",
    "vi khuẩn Vibrio",
    "men vi sinh Bacillus",
    "vi sinh xử lý nước ao tôm",
    "sức khỏe đường ruột tôm",
  ],
  publishedAt: "2026-06-12",
  updatedAt: "2026-12-12",
  image: {
    src: "/resources/images/white-feces-protocol-topic-20.webp",
    alt: "Bảng xử lý phân trắng ở tôm thẻ: giảm 30 đến 50% thức ăn, giữ DO trên 5 mg/L, nâng độ kiềm lên 120 đến 150 ppm, xi phông đáy, tách dụng cụ và tránh tự ý dùng kháng sinh.",
    width: 1440,
    height: 810,
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Hệ thống cảnh báo dịch bệnh & an toàn sinh học", href: "/vi/features/disease-alerts" },
  takeaways: [
    "Bước đầu khi tôm thẻ bị phân trắng là giảm 30 đến 50% thức ăn, giữ DO trên 5 mg/L và nâng dần độ kiềm lên 120 đến 150 ppm trong khi xi phông đáy ao.",
  ],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Bước đầu xử lý phân trắng ở tôm thẻ là giảm 30 đến 50% thức ăn để bớt thức ăn thừa ở đáy.",
    "Giữ DO trên 5 mg/L để tôm của bạn có đủ oxy.",
    "Nâng dần độ kiềm lên 120 đến 150 ppm để pH ổn định hơn.",
    "Xi phông đáy cẩn thận để loại bỏ bùn, phân và tôm chết.",
    "Tách dụng cụ của ao có dấu hiệu bệnh để chất thải bám trên đó không theo sang ao khác.",
  ],
  sections: [
    {
      heading: "Vì sao tôm thẻ bị phân trắng?",
      body: [
        "Bệnh phân trắng có thể xảy ra khi nhiều yếu tố cùng xuất hiện, như EHP, Vibrio gây bệnh, đáy ao bẩn và chất lượng nước giảm.",
        "[EHP](/vi/resources/ehp-shrimp-disease) làm tổn thương gan tụy, cơ quan giúp tôm tiêu hóa thức ăn. Gan tụy bị tổn thương thì tiêu hóa và sức khỏe đường ruột cũng giảm. Vibrio có thể tận dụng lúc tôm yếu. Một nghiên cứu trên PLOS ONE ghi nhận phân trắng ở tôm đã nhiễm EHP khi tiếp xúc với một chủng Vibrio parahaemolyticus cụ thể.",
        "Khi thành phần và số lượng vi khuẩn đường ruột thay đổi, hệ vi khuẩn có thể mất cân bằng. Thức ăn thừa và chất thải tích lại tạo điều kiện cho Vibrio phát triển. Vi khuẩn phân hủy cũng tiêu thụ oxy khi chất thải phân rã.",
        "Kiểm tra [chất lượng nước ao của bạn](/vi/resources/vannamei-water-quality-parameters) nếu DO (oxy hòa tan) dưới 3,0 mg/L, độ kiềm dưới 80 ppm hoặc pH dao động hơn 0,5 trong ngày. DO thấp khiến tôm khó lấy đủ oxy, còn độ kiềm thấp làm pH dễ thay đổi. Nghiên cứu trên Scientific Reports cũng ghi nhận khác biệt về nước và hệ vi khuẩn giữa ao khỏe và ao có dấu hiệu bệnh.",
      ],
    },
    {
      heading: "Làm sao biết tôm bị phân trắng?",
      body: [
        "Dấu hiệu là sợi phân trắng nhạt nổi trên nước hoặc đọng trong nhá ăn, và tôm có thể giảm ăn 2 đến 3 ngày trước đó.",
        "Kiểm tra các góc nước ít lưu thông, nơi dòng quạt nước đẩy chất thải tới và tất cả nhá ăn. Xem [ghi chép kiểm tra nhá ăn](/vi/resources/feed-tray-observations) để biết tôm của bạn bắt đầu bỏ thừa thức ăn lúc nào.",
        "Khi lấy mẫu, xem ruột có rỗng hoặc trắng ngả vàng, gan tụy có nhỏ và nhạt màu, vỏ có mềm và kích cỡ có ngày càng không đều hay không. Xem mức tăng trọng mỗi ngày (ADG) có chậm đi, hệ số chuyển đổi thức ăn (FCR) có tăng hay tôm có chết rải rác kéo dài không. Các dấu hiệu này giúp bạn chọn mẫu để kiểm tra.",
      ],
    },
    {
      heading: "Phân trắng và ruột trắng khác nhau thế nào?",
      body: [
        "Phân trắng là phân màu trắng nổi trên nước hoặc nằm trong nhá ăn, còn ruột trắng là ruột tôm nhạt màu hoặc trắng khi bạn lấy mẫu, và hai dấu hiệu thường xuất hiện cùng nhau.",
        "Ruột có thể trắng khi rỗng hoặc bị tổn thương. Dấu hiệu này có thể đi cùng phân trắng, EHP hoặc vấn đề liên quan đến Vibrio. Chỉ nhìn màu ruột thì chưa biết được nguyên nhân.",
        "Nếu ruột tôm của bạn trắng trước khi thấy phân trắng, hãy kiểm tra ao ngay. Giảm thức ăn, đo DO, kiểm tra đáy và lấy mẫu tôm. Nếu có phòng xét nghiệm, hãy yêu cầu PCR tìm EHP và đếm Vibrio.",
      ],
    },
    {
      heading: "Bạn xử lý thế nào khi tôm bị phân trắng?",
      body: [
        "Giảm 30 đến 50% thức ăn hoặc ngưng cho ăn một lúc nếu nhá còn dư, giữ DO trên 5 mg/L, xi phông đáy và nâng dần độ kiềm lên 120 đến 150 ppm.",
        "Trước tiên, kiểm tra dấu hiệu xuất hiện ở những chỗ nào. So lượng thức ăn tôm tiêu thụ với ghi chép 3 đến 5 ngày trước và theo dõi tôm chết mỗi ngày. Lấy mẫu tôm. Nếu có phòng xét nghiệm, yêu cầu PCR tìm EHP và đếm Vibrio bằng môi trường TCBS.",
        "Thức ăn thừa phân hủy dưới đáy, nuôi Vibrio và làm hao oxy. Điều chỉnh [lượng thức ăn mỗi ngày](/vi/resources/vannamei-feeding-rate) theo kết quả kiểm tra nhá. Đo lại DO, amoniac và nitrit sau khi xử lý. Độ kiềm giúp pH ít dao động, nên nâng từ từ và đo lại pH để tôm của bạn ít bị sốc.",
        "Tách dụng cụ và chặn nước xả chảy sang ao khác vì cả hai có thể mang mầm bệnh. Tránh tùy tiện dùng chất sát trùng mạnh trong ao đang nuôi vì có thể làm tôm căng thẳng và ảnh hưởng đến vi khuẩn phân hủy chất thải. Nếu tôm chết ngày càng nhiều, hãy liên hệ chuyên gia sức khỏe thủy sản.",
      ],
      table: {
        caption: "Bảng xử lý bệnh phân trắng",
        compact: true,
        columns: [
          "Mục kiểm tra",
          "Việc cần làm",
        ],
        rows: [
          [
            "Thức ăn",
            "Giảm 30 đến 50% hoặc ngưng cho ăn một lúc nếu nhá còn dư.",
          ],
          [
            "DO",
            "Giữ trên 5 mg/L bằng cách chạy tối đa hệ thống sục khí.",
          ],
          [
            "Độ kiềm",
            "Nâng dần lên 120 đến 150 ppm.",
          ],
          [
            "Xi phông đáy",
            "Xi phông kỹ và cẩn thận để loại bỏ bùn, phân và tôm chết.",
          ],
          [
            "Dụng cụ",
            "Tách riêng dụng cụ từng ao. Khử trùng lưới, nhá ăn, xô và ống.",
          ],
          [
            "Kháng sinh",
            "Tránh tự ý dùng. Điều trị cần chẩn đoán từ phòng xét nghiệm và chuyên gia có thẩm quyền.",
          ],
        ],
      },
      afterTable: "Nếu ao của bạn dùng 100 kg thức ăn mỗi ngày, giảm 30 đến 50% thì còn 50 đến 70 kg mỗi ngày. Như vậy, 30 đến 50 kg thức ăn mỗi ngày sẽ không vào ao, nơi phần dư có thể phân hủy dưới đáy và nuôi Vibrio.",
    },
    {
      heading: "Bạn có nên dùng kháng sinh khi tôm bị phân trắng?",
      body: [
        "Tránh tự ý dùng kháng sinh vì phân trắng liên quan đến nhiều yếu tố và không do một loại vi khuẩn duy nhất.",
        "Dùng sai kháng sinh có thể diệt vi khuẩn có ích trong ruột, làm tăng vi khuẩn kháng thuốc và để lại dư lượng khi thu hoạch. Chỉ cân nhắc điều trị sau khi có chẩn đoán từ phòng xét nghiệm và có bác sĩ thú y hoặc chuyên gia có thẩm quyền giám sát.",
        "Nếu dùng chất bổ sung hoặc [men vi sinh Bacillus](/vi/resources/probiotik-udang-vaname), hãy theo hướng dẫn trên nhãn và của chuyên gia. Kết quả phụ thuộc vào chủng và số bào tử còn sống khi dùng. Nghiên cứu trên npj Biofilms and Microbiomes năm 2024 thử một hỗn hợp cụ thể chứa Bacillus subtilis. Kết quả áp dụng cho hỗn hợp đã thử.",
      ],
    },
    {
      heading: "Bạn phòng phân trắng cho vụ sau thế nào?",
      body: [
        "Hãy làm sạch đáy ao trước khi thả, chọn tôm giống SPF có kết quả PCR âm tính với EHP và kiểm tra nhá ăn mỗi ngày sau khi thả.",
        "Dọn bùn, phơi khô và sát trùng đáy khi ao trống rồi lọc nước cấp. Việc này giảm chất thải tồn đọng và mầm bệnh theo nước vào ao. SPF nghĩa là sạch các mầm bệnh cụ thể, nên bạn cần xem kết quả PCR EHP của lô giống nhận được.",
        "Đừng tăng thức ăn khi nhá còn dư. Mỗi tuần kiểm tra nhá ăn, phân trắng, màu ruột, ADG, FCR, DO, pH, độ kiềm, amoniac, nitrit và [ghi chép tôm chết](/vi/resources/shrimp-mortality-tracking). So các ghi chép để thấy những thay đổi xảy ra cùng lúc.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Ghi lại với Shrimply",
    body: "Ghi kết quả kiểm tra nhá ăn, phân trắng, DO và tôm chết theo từng ao trong Shrimply để Orson giúp bạn đọc xu hướng. Dùng thử miễn phí cho tối đa 10 ao. Ghi thêm pH, độ kiềm, amoniac, nitrit và việc dùng men vi sinh theo ao mỗi ngày. So với ghi chép 3 đến 5 ngày trước để phát hiện tôm giảm ăn 2 đến 3 ngày trước khi thấy phân trắng.",
    app: {
      href: "/vi/vannamei-shrimp-farming-app",
      label: "Ứng dụng nuôi tôm Shrimply",
    },
    pricing: {
      href: "/pricing",
      label: "Xem các gói Shrimply",
    },
  },
  faqs: [
    {
      question: "Tôm thẻ có dấu hiệu sớm nào khi bị phân trắng?",
      answer: "Tôm có thể giảm ăn ở nhá 2 đến 3 ngày trước khi sợi phân trắng nổi trên mặt nước hoặc đọng trong nhá ăn.",
    },
    {
      question: "Bệnh phân trắng có do một vi sinh vật duy nhất không?",
      answer: "Phân trắng có thể do EHP, Vibrio và điều kiện ao cùng tác động. DO dưới 3,0 mg/L và độ kiềm dưới 80 ppm có thể khiến tôm của bạn căng thẳng hơn.",
    },
    {
      question: "Bạn nên làm gì ngay khi thấy phân trắng?",
      answer: "Giảm 30 đến 50% thức ăn, giữ DO trên 5 mg/L, nâng dần độ kiềm lên 120 đến 150 ppm, xi phông đáy và tách riêng dụng cụ.",
    },
    {
      question: "Phân trắng và ruột trắng khác nhau ở điểm nào?",
      answer: "Phân trắng là phân màu trắng nhìn thấy được, còn ruột trắng là ruột nhạt hoặc trắng khi lấy mẫu. Hai dấu hiệu thường đi cùng nhau và cần kiểm tra ao theo cùng các bước ban đầu.",
    },
    {
      question: "Phân trắng có lây sang ao khác không?",
      answer: "Mầm bệnh liên quan có thể theo nước và dụng cụ sang ao khác. Tách riêng và khử trùng dụng cụ của ao có dấu hiệu bệnh.",
    },
    {
      question: "Tôm bị phân trắng có còn thu hoạch được không?",
      answer: "Bạn vẫn có thể thu hoạch nếu tôm đạt cỡ bán mong muốn, dù tôm thường lớn chậm hơn. Hãy quyết định dựa vào tình trạng tôm và ý kiến chuyên gia.",
    },
  ],
  sources: [
    {
      title: "White Feces Syndrome, A Multifactorial Syndrome of Cultured Shrimp: A Mini Review",
      publisher: "Fishes",
      url: "https://www.mdpi.com/2410-3888/7/6/339",
    },
    {
      title: "Experimental Reproduction of White Feces Syndrome in Whiteleg Shrimp, Penaeus vannamei",
      publisher: "PLOS ONE",
      url: "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0261289",
    },
    {
      title: "Structure and Co-Occurrence Patterns of Bacterial Communities Associated with White Faeces Disease Outbreaks in Pacific White-Leg Shrimp",
      publisher: "Scientific Reports",
      url: "https://www.nature.com/articles/s41598-020-68891-6",
    },
    {
      title: "Rationally Designed Probiotics Prevent Shrimp White Feces Syndrome via the Probiotics-Gut Microbiome-Immunity Axis",
      publisher: "npj Biofilms and Microbiomes",
      url: "https://www.nature.com/articles/s41522-024-00509-5",
    },
    {
      title: "Effects of Probiotics on Ammonia Degradation in Vitro and in Pacific White Shrimp Ponds",
      publisher: "Responsible Seafood Advocate",
      url: "https://www.globalseafood.org/advocate/effects-of-probiotics-on-ammonia-degradation-in-vitro-and-in-pacific-white-shrimp-ponds/",
    },
    {
      title: "The Role of Probiotics in Vannamei Shrimp Aquaculture Performance",
      publisher: "Veterinary World",
      url: "https://www.veterinaryworld.org/Vol.16/March-2023/26.html",
    },
    { title: "Penaeus vannamei species fact sheet", publisher: "FAO", url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm" },
  ],
};
