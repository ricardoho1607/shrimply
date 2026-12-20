import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI, defaultTechnicalReviewerVI } from "./metadata";
import { growthChartImage, growthChartSources } from "../vannameiGrowthChartReferences";

export const article: ResourceArticle = {
  slug: "vannamei-growth-chart",
  section: "Tăng trưởng & Thu mẫu",
  label: "Biểu đồ tăng trưởng",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  reviewer: defaultTechnicalReviewerVI,
  title: "Bảng tăng trưởng tôm thẻ ở DOC 60 và DOC 90",
  seoTitle: "Bảng tăng trưởng tôm thẻ ở DOC 60 và DOC 90",
  heading: "Tôm thẻ nặng bao nhiêu ở DOC 60 và DOC 90?",
  description: "Tôm thẻ nặng 10,5 đến 12,5 g ở DOC 60 và 18,5 đến 22,0 g ở DOC 90. Xem bảng tăng trưởng, lấy mẫu mỗi 7 đến 10 ngày và dùng công thức ABW, ADG, SR để theo dõi.",
  readTime: "7 phút đọc",
  quickAnswerLabel: "Trả lời nhanh",
  authorBlockLabel: "Tác giả và chuyên gia thẩm định",
  publishedAt: "2026-08-29",
  updatedAt: "2026-12-15",
  image: { ...growthChartImage, alt: "Bảng tăng trưởng tôm thẻ từ DOC 30 đến 120, lịch lấy mẫu và dấu hiệu cảnh báo ADG" },
  imageBeforeQuickAnswer: true,
  keyTakeawaysAfterContent: true,
  relatedFeature: { label: "Phần mềm Quản lý Tăng trưởng & Lấy mẫu Tôm", href: "/vi/features/growth-sampling" },
  relatedArticleSlugs: ["kapan-panen-udang-vaname"],
  tags: [
    "biểu đồ tăng trưởng tôm thẻ chân trắng",
    "tốc độ tăng trưởng tôm thẻ",
    "tăng trưởng tôm theo DOC",
    "trọng lượng tôm thẻ theo ngày tuổi",
    "ADG tôm thẻ chân trắng",
    "tăng trọng bình quân ngày của tôm",
    "ABW tôm thẻ",
    "MBW tôm thẻ chân trắng",
    "bảng kích cỡ tôm thẻ",
    "trọng lượng tôm thẻ 30 ngày",
    "trọng lượng tôm thẻ 60 ngày",
    "trọng lượng tôm thẻ 90 ngày",
  ],
  takeaways: [
    "Tôm thẻ của bạn thường nặng 10,5 đến 12,5 gam ở DOC 60 và 18,5 đến 22,0 gam ở DOC 90, với lịch lấy mẫu mỗi 7 đến 10 ngày để đối chiếu ABW và ADG của ao với bảng tăng trưởng.",
  ],
  keyTakeaways: [
    "Dùng bảng tăng trưởng tôm thẻ để đối chiếu trọng lượng: 10,5 đến 12,5 gam ở DOC 60 và 18,5 đến 22,0 gam ở DOC 90.",
    "Lấy mẫu ở vài điểm trong ao mỗi 7 đến 10 ngày rồi tính ABW và ADG.",
    "Nếu ADG dưới 0,18 g/ngày sau DOC 45 hoặc giảm hơn 25 phần trăm, kiểm tra DO lúc rạng sáng và nhá.",
    "Giữ DO đáy trên 4,0 mg/L trước khi mặt trời mọc. Giảm khẩu phần ngày 15 đến 20 phần trăm nếu nhá còn thức ăn.",
    "Theo dõi xu hướng của ao để ước tính cỡ thu và xem tôm có lớn đúng mục tiêu không.",
  ],
  sections: [
    {
      heading: "Tôm thẻ nặng bao nhiêu ở DOC 60 và DOC 90?",
      body: [
        "Tôm thẻ của bạn thường nặng 10,5 đến 12,5 gam ở DOC 60 và 18,5 đến 22,0 gam ở DOC 90.",
        "DOC là số ngày kể từ khi thả giống. Bảng áp dụng cho mật độ 60 đến 120 PL (tôm giống) mỗi m², nhiệt độ 28 đến 32 °C, độ mặn 15 đến 25 ppt và thức ăn có 35 đến 38 phần trăm đạm. Khoảng độ mặn trong [hướng dẫn chất lượng nước nuôi tôm thẻ](/vi/resources/vannamei-water-quality-parameters) rộng hơn, từ 10 đến 25 ppt.",
      ],
      afterTable: "Đường tăng trưởng lúc đầu thoải vì tôm nhỏ ăn ít tính theo từng con. Sau DOC 40, tôm ăn được nhiều hơn và tăng cân nhanh hơn. Khi tổng trọng lượng tôm gần chạm sức tải của ao, nhu cầu oxy tăng và tôm lên cân chậm lại.",
      table: {
        columns: ["Ngày nuôi (DOC)", "Trọng lượng trung bình, ABW (g)", "ADG (g/ngày)", "Cỡ (con/kg)", "Giai đoạn nuôi"],
        rows: [
          ["DOC 30", "3,2 – 4,5 g", "0,10 – 0,15 g/ngày", "220 – 310 con/kg", "Chuyển giao từ thức ăn ương vèo sang thức ăn viên tôm nhỏ; đợt chài mẫu kiểm tra đầu tiên."],
          ["DOC 45", "6,5 – 8,2 g", "0,20 – 0,26 g/ngày", "120 – 155 con/kg", "Bắt đầu giai đoạn tăng trưởng nhanh; việc canh nhá và điều chỉnh thức ăn trở nên đặc biệt quan trọng."],
          ["DOC 60", "10,5 – 12,5 g", "0,25 – 0,32 g/ngày", "80 – 95 con/kg", "Mốc giữa vụ nuôi; sinh khối ao tăng vọt, nhu cầu tiêu thụ oxy hòa tan gia tăng nhanh chóng."],
          ["DOC 75", "14,5 – 17,0 g", "0,28 – 0,35 g/ngày", "58 – 70 con/kg", "Giai đoạn tăng trọng hàng ngày đạt đỉnh (đỉnh ADG); theo dõi sát sao hiện tượng tụt oxy ban đêm."],
          ["DOC 90", "18,5 – 22,0 g", "0,25 – 0,33 g/ngày", "45 – 55 con/kg", "Kích cỡ thu hoạch thương phẩm tiêu chuẩn (size 50 con/kg); cân nhắc phương án thu tỉa (sang thưa)."],
          ["DOC 105", "22,5 – 26,0 g", "0,22 – 0,30 g/ngày", "38 – 45 con/kg", "Tốc độ lớn giảm dần tự nhiên; hiệu quả chuyển đổi thức ăn bắt đầu giảm khi sinh khối đạt đỉnh."],
          ["DOC 120", "26,0 – 30,5 g", "0,18 – 0,26 g/ngày", "32 – 38 con/kg", "Kích cỡ tôm lớn thương phẩm (về size 30 con/kg); giai đoạn rủi ro cao đối với chất lượng nước và đáy ao."],
        ],
      },
    },
    {
      heading: "Lấy mẫu tôm thế nào cho đúng?",
      body: [
        "Bạn lấy mẫu mỗi 7 đến 10 ngày theo lịch và giờ nhất quán, lấy ở vài điểm trong ao, rồi cân, tính ABW và nhẹ nhàng thả tôm lại.",
      ],
      items: [
        "Chọn lịch dễ lặp lại. Chuẩn bị chài mắt nhỏ sạch, thùng nước ao và cân. Ghi DOC, ngày và giờ lấy mẫu.",
        "Chài ở cùng một nhóm điểm mỗi lần. Nếu chỉ chài gần chỗ cho ăn, tôm lớn đến trước có thể chiếm nhiều trong mẫu và làm ABW cao hơn thực tế.",
        "Đếm và cân tôm từ tất cả các điểm. Trừ trọng lượng thùng và nước, rồi lấy tổng trọng lượng tôm chia cho tổng số con.",
        "Giữ tôm ướt, cân nhanh và nhẹ nhàng thả ngay về ao.",
      ],
      ordered: true,
      afterTable: "[Lấy mẫu tôm thẻ chân trắng thế nào cho đúng?](/vi/resources/cara-sampling-udang-vaname) Dùng trọng lượng mẫu để chỉnh [lượng thức ăn mỗi ngày](/vi/resources/vannamei-feeding-rate) cho ao của bạn.",
    },
    {
      heading: "Tính ABW, ADG và SR của tôm như thế nào?",
      body: [
        "ABW là tổng trọng lượng mẫu chia cho số con, ADG là phần ABW tăng thêm chia cho số ngày giữa hai lần lấy mẫu, còn SR là số tôm còn sống chia cho số tôm đã thả rồi nhân 100 phần trăm.",
        "ABW (g/con) = tổng trọng lượng mẫu (g) ÷ số tôm trong mẫu.",
        "ADG (g/ngày) = (ABW lần này − ABW lần trước) ÷ số ngày giữa hai lần lấy mẫu.",
        "SR (%) = (số tôm còn sống ước tính ÷ số tôm giống đã thả) × 100. Chỉ đếm tôm trong một mẻ chài chưa đủ để tính SR của ao.",
        "Ví dụ ADG. ABW tăng từ 5,4 gam ở DOC 48 lên 7,2 gam ở DOC 55. Lấy 1,8 gam chia 7 ngày được khoảng 0,26 g/ngày. Nếu giữ tốc độ này, ABW ở DOC 62 sẽ khoảng 9,0 gam.",
        "Cỡ (con/kg) = 1.000 ÷ ABW tính bằng gam. Nếu ABW là 11,5 gam thì khoảng 87 con/kg, tức cỡ 87.",
        "Ví dụ tính SR. Thả 100.000 con giống, ước tính còn sống 75.000 con, vậy SR là 75 phần trăm.",
      ],
    },
    {
      heading: "Vì sao tôm chậm lớn dù thức ăn trên nhá đã hết?",
      body: [
        "Nhá sạch chỉ cho thấy thức ăn trên nhá đã hết. Tôm vẫn có thể chậm lớn vì SR cao hơn dự tính, thức ăn rải không đều, DO lúc rạng sáng thấp hoặc nhiễm EHP.",
      ],
      items: [
        "Nhá hết trong 45 phút nhưng tôm chênh cỡ nhiều? Kiểm tra lượng và cách rải thức ăn. Nếu tôm sống nhiều hơn dự tính, mỗi con nhận được ít thức ăn hơn. Tôm lớn cũng có thể ăn trước.",
        "Thức ăn còn sau 2 đến 2,5 giờ hoặc ruột rỗng, trong hay đứt đoạn vào giờ ăn có thể báo hiệu tôm giảm ăn. So sánh [kết quả kiểm tra nhá](/vi/resources/feed-tray-observations) ở vài điểm trong ao.",
        "ADG dưới 0,18 g/ngày sau DOC 45 hoặc giảm hơn 25 phần trăm so với tuần trước là dấu hiệu cảnh báo. Kiểm tra DO lúc rạng sáng và nhá. DO ban đêm dưới 3,8 mg/L có thể làm tôm ngừng lớn vì tôm phải dùng năng lượng để sống sót.",
        "Độ kiềm dưới 100 mg/L tính theo CaCO₃ khiến vỏ khó cứng lại sau khi lột. Nếu nhiều con vẫn mềm vỏ, kiểm tra [vấn đề khi lột xác](/vi/resources/udang-vaname-moulting).",
        "ADG dậm chân dưới 0,12 g/ngày dù nhá sạch cần được kiểm tra, nhất là khi tôm phân đàn hoặc có phân trắng. [EHP](/vi/resources/ehp-shrimp-disease) có thể làm tôm kém hấp thu dinh dưỡng. Các dấu hiệu này chưa đủ để xác định nguyên nhân.",
      ],
      ordered: false,
      afterTable: "Số liệu của Ricardo. Ao 2.000 m² dùng 16 HP sục khí, thu 2 tấn. Tính ra 2.000 kg ÷ 16 HP = 125 kg mỗi HP. Dùng 1 HP cho 125 đến 250 kg sinh khối đỉnh làm khoảng tham khảo vận hành, rồi đo DO đáy ao của bạn. Tảo hô hấp vào ban đêm, còn vi khuẩn liên tục phân hủy thức ăn thừa và bùn. Các quá trình này có thể tiêu thụ phần lớn oxy của ao, nên chỉ dựa vào khối lượng tôm sẽ khó tính đủ lượng sục khí.",
    },
    {
      heading: "Làm gì khi trọng lượng tôm thấp hơn đường tăng trưởng?",
      body: [
        "Trước hết kiểm tra DO lúc rạng sáng, nhá, độ kiềm và FCR. Gửi mẫu xét nghiệm PCR nếu ADG chững lại hơn 14 ngày liên tiếp và khoan tăng thức ăn.",
      ],
      items: [
        "Đo DO (oxy hòa tan) gần đáy ao từ 04:00 đến 06:00. Giữ DO đáy trên 4,0 mg/L trước khi mặt trời mọc.",
        "Kiểm tra nhá. Nếu còn thức ăn, giảm khẩu phần ngày 15 đến 20 phần trăm rồi kiểm tra lại. Thức ăn chiếm 50 đến 60 phần trăm chi phí vận hành. Thức ăn dư phân hủy, làm tăng nhu cầu oxy và có thể khiến amoniac và nitrit tăng vọt.",
        "Đo độ kiềm và giữ ở 120 đến 160 mg/L tính theo CaCO₃ để ổn định pH và giúp tôm lột xác.",
        "Kiểm tra [hệ số chuyển đổi thức ăn (FCR)](/vi/resources/fcr-shrimp-farming). Nếu tốn nhiều thức ăn hơn cho cùng mức tăng cân, đối chiếu sổ thức ăn, lượng thừa trên nhá và số liệu mẫu.",
        "Nếu tôm ngừng lớn hơn 14 ngày liên tiếp, liên hệ phòng xét nghiệm thủy sản để làm PCR. Trong lúc chờ, làm theo [các bước kiểm tra khi tôm chậm lớn](/vi/resources/slow-shrimp-growth-adg-troubleshooting).",
      ],
      ordered: true,
    },
    {
      heading: "Tôm thẻ mất bao lâu để đạt cỡ thu hoạch?",
      body: [
        "Tôm thẻ thường đạt cỡ 50 (20 gam) trong 85 đến 100 ngày và cỡ 30 đến 35 (28 đến 32 gam) trong 115 đến 130 ngày.",
        "Khi thả trên 120 đến 150 con mỗi m², tốc độ lớn của từng con có thể giảm 15 đến 25 phần trăm vì tôm cạnh tranh thức ăn và oxy nhiều hơn. Dùng [hướng dẫn mật độ thả](/vi/resources/vannamei-stocking-density) để đánh giá tải ao.",
        "Khi ABW gần đạt cỡ người mua cần, kiểm tra độ cứng của vỏ và [ghi lại các lần thu tỉa](/vi/resources/shrimp-harvest-tracking) để cập nhật sinh khối dùng tính thức ăn và sục khí.",
        "[Khi nào nên thu tỉa tôm thẻ chân trắng và mỗi lần thu bao nhiêu?](/vi/resources/panen-parsial-udang-vaname)",
        "Ghi ABW, ADG, thức ăn, nhá, DO và số tôm chết theo ao mỗi 7 đến 10 ngày. So đường tăng trưởng của ao với mục tiêu theo DOC. Orson giúp bạn đọc xu hướng và ước tính cỡ thu hoạch.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi lại bằng Shrimply",
    body: "Ghi kết quả lấy mẫu, ABW, ADG, thức ăn và DO theo từng ao trên Shrimply. Orson giúp bạn đọc xu hướng tăng trưởng của tôm. Dùng miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm thẻ" },
    pricing: { href: "/pricing", label: "Xem giá" },
  },
  faqs: [
    {
      question: "Trọng lượng trung bình của tôm thẻ ở DOC 30, 60 và 90 là bao nhiêu?",
      answer: "Mốc ABW là 3,2 đến 4,5 g ở DOC 30, 10,5 đến 12,5 g ở DOC 60 và 18,5 đến 22,0 g ở DOC 90.",
    },
    {
      question: "ADG bao nhiêu là tốt cho tôm thẻ?",
      answer: "ADG tham khảo là 0,10 đến 0,15 g/ngày từ DOC 1 đến 30, 0,25 đến 0,35 g/ngày từ DOC 45 đến 80 và giảm dần về 0,20 đến 0,26 g/ngày sau DOC 90. Xem dòng đúng DOC trong bảng khi đối chiếu mẫu.",
    },
    {
      question: "Tôm thẻ mất bao lâu để đạt cỡ thu hoạch?",
      answer: "Cỡ 50 (20 gam) thường mất 85 đến 100 ngày và cỡ 30 đến 35 (28 đến 32 gam) mất 115 đến 130 ngày.",
    },
    {
      question: "Vì sao tôm chậm lớn dù thức ăn trên nhá đã hết?",
      answer: "Nhá sạch chỉ cho thấy thức ăn trên nhá đã hết. Kiểm tra xem SR có cao hơn dự tính, thức ăn rải không đều, DO lúc rạng sáng thấp hay tôm nhiễm EHP.",
    },
    {
      question: "Đổi ABW sang số con trên mỗi kg thế nào?",
      answer: "Lấy 1.000 chia cho ABW tính bằng gam. ABW 11,5 gam cho khoảng 87 con/kg, tức cỡ 87.",
    },
    {
      question: "Mật độ thả cao có làm tôm lớn chậm hơn không?",
      answer: "Có. Trên 120 đến 150 con mỗi m², tốc độ lớn của từng con có thể giảm 15 đến 25 phần trăm do cạnh tranh thức ăn và oxy nhiều hơn.",
    },
    {
      question: "Bao lâu nên lấy mẫu tôm một lần?",
      answer: "Lấy mẫu mỗi 7 đến 10 ngày theo lịch và giờ nhất quán để so sánh ABW và ADG của ao.",
    },
    {
      question: "Lấy mẫu thế nào để tôm ít bị stress?",
      answer: "Dùng chài mắt nhỏ sạch, giữ tôm ướt, cân nhanh rồi nhẹ nhàng thả tôm về ao ngay.",
    },
  ],
  checklist: [
    "Giữ lịch lấy mẫu đều và quay lại các điểm cũ.",
    "So sánh ABW và ADG giữa các lần lấy mẫu.",
    "Kiểm tra DO đáy lúc rạng sáng và thức ăn thừa trên nhá.",
  ],
  sources: growthChartSources,
};
