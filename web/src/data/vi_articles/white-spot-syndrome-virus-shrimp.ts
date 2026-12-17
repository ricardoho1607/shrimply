import type { ResourceArticle } from "../resourceLibrary";
import { whiteSpotImage, whiteSpotSources } from "../whiteSpotResource";
import { defaultResourceAuthorVI } from "./metadata";

const quickAnswer = "Vi rút đốm trắng (WSSV) có thể làm 80-100% tôm thẻ trong ao của bạn chết trong 3-10 ngày, nên hãy cách ly ao và yêu cầu xét nghiệm PCR trước khi thấy đốm trắng 0,5-2 mm.";

export const article: ResourceArticle = {
  slug: "white-spot-syndrome-virus-shrimp",
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Virus đốm trắng (WSSV)",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  title: "Bệnh đốm trắng ở tôm thẻ chân trắng là gì?",
  seoTitle: "Bệnh đốm trắng ở tôm thẻ: Dấu hiệu và cách xử lý",
  description: "Đốm trắng 0,5-2 mm có thể xuất hiện muộn. WSSV có thể làm 80-100% tôm chết trong 3-10 ngày. Hãy cách ly ao và xét nghiệm PCR ngay vì chưa có thuốc chữa.",
  quickAnswerLabel: "Trả lời nhanh",
  quickAnswer,
  readTime: "6 phút đọc",
  tags: ["WSSV", "PCR", "bệnh đốm trắng ở tôm thẻ", "dấu hiệu đốm trắng", "cách ly ao", "thu hoạch khẩn cấp"],
  publishedAt: "2026-06-13",
  updatedAt: "2026-12-13",
  image: { ...whiteSpotImage, alt: "Bệnh đốm trắng ở tôm thẻ, lượng ăn giảm 30-50%, cách ly ao và xét nghiệm PCR" },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Hệ thống cảnh báo dịch bệnh & an toàn sinh học", href: "/vi/features/disease-alerts" },
  takeaways: [quickAnswer],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Bệnh đốm trắng ở tôm thẻ có thể làm 80-100% tôm chết trong 3-10 ngày.",
    "Khi lượng ăn giảm 30-50%, kiểm tra hố xả đáy dù chỉ có 1-2 con chết. Giai đoạn cấp có thể giảm ăn trên 80%.",
    "Cách ly và yêu cầu PCR trước khi thấy đốm 0,5-2 mm.",
    "Khóa cấp thoát nước, ngừng cho ăn hoặc giảm 70-80% và đánh giá thu hoạch ngay trong ngày.",
    "Chưa có thuốc chữa. Hỏi chuyên gia về clo cho đóng ao (30-40 ppm), nước thải thu hoạch (30-50 ppm) và ao lắng (20-30 ppm).",
  ],
  sections: [
    {
      heading: "Bệnh đốm trắng lây nhanh đến mức nào?",
      body: [
        "WSSV rất dễ lây và có thể làm 80-100% tôm của bạn chết trong 3-10 ngày.",
        "Nếu số tôm chết tăng dần và cơ đuôi trắng hoặc đỏ, đọc [Vì sao tôm thẻ chân trắng đỏ thân và bệnh Myo (IMNV) là gì?](/vi/resources/penyakit-myo-imnv-udang-vaname) để biết dấu hiệu và cách kiểm tra Myo.",
        "WSSV là vi rút ADN sợi kép thuộc họ Nimaviridae. WOAH đưa bệnh do WSSV vào danh mục theo dõi. [EHP](/vi/resources/ehp-shrimp-disease) thường làm tôm chậm lớn, phân đàn, còn WSSV có thể làm tôm chết đột ngột. Tôm ăn xác tôm bệnh cũng tiếp xúc với vi rút. Nước, vợt ướt và cua có thể mang mầm bệnh sang ao khác trước khi bạn thấy đốm.",
        "Nếu ao có 100.000 con, 100.000 × 80% là 80.000 con chết. Ở mức 100%, bạn mất cả 100.000 con trong 3-10 ngày. Đây là ví dụ tính rủi ro. Chờ thêm một ngày để thấy đốm có thể khiến bạn lỡ cơ hội thu hoạch.",
      ],
    },
    {
      heading: "Tôm mắc bệnh đốm trắng có dấu hiệu gì?",
      body: [
        "Lượng ăn trên [sàng ăn](/vi/resources/feed-tray-observations) có thể giảm 30-50% trong 24-48 giờ, tôm lờ đờ gần mặt nước hoặc dọc bờ.",
        "Thân tôm có thể đỏ, vỏ lỏng và gan tụy nhợt màu. Đốm canxi 0,5-2 mm bên trong vỏ đầu ngực có thể xuất hiện muộn, mờ hoặc không thấy. [EMS/AHPND](/vi/resources/ems-ahpnd-vibrio-udang-vaname) cũng có thể làm tôm bỏ ăn và chết nhanh. Dùng bảng này để ứng phó trong lúc chờ chẩn đoán.",
      ],
      table: {
        columns: ["Giai đoạn", "Biểu hiện", "Lượng ăn và số chết", "Việc cần làm"],
        rows: [
          ["Sớm", "Bắt mồi chậm", "Ăn giảm 30-50%, có thể chỉ thấy 1-2 con chết ở lưới xả đáy trung tâm", "Khóa nước, đo nhiệt độ và DO, gọi phòng xét nghiệm PCR"],
          ["Cấp tính", "Tôm đỏ thân, lỏng vỏ, tụ ven bờ", "Ăn giảm trên 80%, số chết tăng nhanh", "Cách ly hoàn toàn, giăng lưới chắn chim, kiểm tra cỡ tôm"],
          ["Cuối", "Có thể thấy đốm 0,5-2 mm, tôm hấp hối nổi hoặc nằm đáy", "Có thể chết 80-100% trong 3-10 ngày", "Thu nếu được phép hoặc đóng ao dưới giám sát của cán bộ chuyên môn (clo 30-40 ppm)"],
        ],
      },
    },
    {
      heading: "Điều gì khiến bệnh đốm trắng bùng phát trong ao?",
      body: [
        "Cảnh giác khi nhiệt độ dưới 27°C, nhất là 22-26°C, oxy hòa tan (DO) lúc rạng sáng dưới 4 mg/L và pH sáng chiều lệch trên 0,5.",
        "Mưa có thể làm nhiệt độ và độ mặn giảm đột ngột. Tôm tốn năng lượng để cân bằng muối, còn vi khuẩn phân hủy bùn đen tiêu thụ oxy. Stress làm sức đề kháng giảm và nhiệt độ thuận lợi có thể giúp vi rút sẵn có nhân lên nhanh. So sánh [chất lượng nước](/vi/resources/vannamei-water-quality-parameters) cùng giờ và tìm chỗ cua lọt vào. Các mốc này chỉ để cảnh báo.",
      ],
    },
    {
      heading: "Làm sao biết chắc tôm nhiễm WSSV?",
      body: [
        "Hãy nhờ phòng xét nghiệm làm PCR theo hướng dẫn WOAH vì chỉ nhìn đốm chưa đủ kết luận.",
        "Gọi trước khi lấy mẫu. Chọn tôm còn sống có triệu chứng vì xác cũ đã phân hủy. Bảo quản mẫu bằng cồn 95% hoặc chất khác theo yêu cầu của phòng xét nghiệm. Ghi mã ao, ngày và số ngày nuôi (DOC). Gửi theo quy định địa phương. PCR lồng hoặc PCR thời gian thực giúp phát hiện ADN vi rút.",
      ],
    },
    {
      heading: "Bạn cần làm gì ngay khi nghi có đốm trắng?",
      body: [
        "Cách ly hoàn toàn, khóa đường cấp và thoát nước, ngừng cho ăn hoặc giảm 70-80%, yêu cầu PCR và đánh giá khả năng thu khẩn cấp ngay trong ngày.",
        "Báo quản lý trại và cơ quan thú y thủy sản. Không xả nước nhiễm bệnh hay chuyển tôm, bùn, vợt, xô và lưới sang ao khác. Hạn chế người và xe qua lại, khử trùng ủng và dụng cụ, giăng lưới để chim không mang xác tôm đi.",
        "Vi khuẩn phân hủy thức ăn thừa làm cạn oxy. Duy trì quạt nước và đo lại DO. Trong Shrimply, ghi theo ao thời điểm giảm ăn, [số tôm chết ở hố xả đáy](/vi/resources/shrimp-mortality-tracking), nhiệt độ rạng sáng, DO và pH sáng chiều. Ghi thêm kết quả PCR và việc chuyển dụng cụ. Nhờ Orson so sánh 3-5 ngày gần nhất để thấy thay đổi nào xảy ra trước. Cách ly ngay cả khi chưa ghi đủ.",
      ],
    },
    {
      heading: "Khi nào nên thu khẩn cấp và khi nào nên đóng ao?",
      body: [
        "Cân nhắc [thu khẩn cấp](/vi/resources/shrimp-harvest-tracking) nếu còn đủ tôm sống đạt cỡ bán, chẳng hạn cỡ 100 con/kg hoặc lớn hơn từng con, hay trọng lượng trung bình (MBW) trên khoảng 8-10 g.",
        "Xin phép cơ quan chức năng và kiểm tra an toàn thực phẩm trước. Dùng riêng dụng cụ thu và khử trùng sau đó. Giữ nước thải thu hoạch trong khu xử lý. Mức clo tham khảo riêng cho nước thải này là 30-50 ppm trước khi xả.",
        "Nếu tôm nhỏ và số chết vượt tầm kiểm soát, bàn với cán bộ thú y về đóng ao. Mức clo tham khảo khi đóng ao là 30-40 ppm. Giữ kín nước. Ba khoảng clo trên trang này ứng với ba tình huống khác nhau. Nhờ chuyên gia xác định sản phẩm, liều và thời gian tiếp xúc theo tải hữu cơ và quy định địa phương. Chỉ xả sau khi xử lý, kiểm tra clo dư và được phép.",
      ],
    },
    {
      heading: "Bệnh đốm trắng có chữa được không?",
      body: [
        "Chưa có thuốc chữa WSSV trong ao. Kháng sinh tác động lên vi khuẩn nên không trị được vi rút. Dùng sai có thể gây tồn dư và kháng thuốc.",
        "Vitamin C, khoáng, men vi sinh, thảo dược và beta-glucan cũng không chữa được bệnh. Hãy ưu tiên ngăn lây sang ao khác.",
      ],
    },
    {
      heading: "Làm sao phòng bệnh đốm trắng cho ao của bạn?",
      body: [
        "Chọn [tôm giống SPF](/vi/resources/cara-memilih-benur-vaname) có PCR âm tính với WSSV đúng lô, lọc nước ao lắng qua lưới 200-300 micromét, làm rào chắn cua cao ít nhất 50 cm và dùng riêng dụng cụ từng ao.",
        "SPF nghĩa là sạch một số mầm bệnh cụ thể. Giữ giấy chứng nhận nguồn giống. Để chất rắn lắng xuống. Mức clo tham khảo cho nước ao lắng trước khi thả là 20-30 ppm. Nhờ kỹ thuật viên kiểm tra nước trước khi cấp. Lưới giữ được ấu trùng giáp xác mang bệnh nhưng vi rút tự do có thể lọt qua.",
        "Dùng rào trơn, đánh dấu sàng, lưới và xô theo màu, đặt bể sát trùng ủng và chỗ rửa tay. Xử lý riêng bùn đen. Giữa hai vụ, phơi đáy và hỏi kỹ thuật viên về bón vôi để pH đất đáy trên 11. Mốc này chỉ dành cho đáy ao trống.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi kết quả kiểm tra sàng ăn, số tôm chết, nhiệt độ và DO theo từng ao trong Shrimply. Orson giúp bạn đọc xu hướng. Dùng thử miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Xem ứng dụng Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Dấu hiệu sớm nhất của WSSV là gì?",
      answer: "Lượng ăn có thể giảm 30-50% khi chỉ có 1-2 con chết ở hố xả đáy. Giai đoạn cấp có thể giảm trên 80%.",
    },
    {
      question: "Bạn cần chú ý những chỉ số nước nào?",
      answer: "Chú ý nhiệt độ dưới 27°C, nhất là 22-26°C, DO rạng sáng dưới 4 mg/L, pH lệch trên 0,5 và độ mặn giảm đột ngột.",
    },
    {
      question: "Kháng sinh có trị được WSSV không?",
      answer: "Không. Chưa có thuốc chữa và kháng sinh không tác động lên vi rút.",
    },
    {
      question: "Khi nghi bệnh bạn nên làm gì?",
      answer: "Cách ly, báo thú y, giữ kín nước, ngừng cho ăn hoặc giảm 70-80% và yêu cầu PCR. Tôm có thể chết 80-100% trong 3-10 ngày.",
    },
    {
      question: "Nên thu hay đóng ao?",
      answer: "Xem xét thu nếu được phép khi tôm đạt cỡ 100 con/kg hoặc lớn hơn hay MBW trên 8-10 g. Nếu tôm nhỏ và chết mất kiểm soát, hỏi cán bộ về đóng ao (clo 30-40 ppm). Nước thải thu hoạch có mức riêng 30-50 ppm.",
    },
    {
      question: "Người ăn tôm nhiễm WSSV có an toàn không?",
      answer: "WSSV gây bệnh ở tôm và các loài giáp xác khác, không lây sang người. Không bán tôm chết hàng loạt. Tuân theo chuyên gia và quy định an toàn thực phẩm khi thu.",
    },
    {
      question: "Làm sao phân biệt đốm WSSV với đốm thường?",
      answer: "Đốm 0,5-2 mm bên trong vỏ kèm giảm ăn đột ngột và chết nhanh đáng nghi hơn. Đốm khoáng có thể trông giống vậy. Hãy làm PCR để xác nhận.",
    },
  ],
  sources: whiteSpotSources,
};
