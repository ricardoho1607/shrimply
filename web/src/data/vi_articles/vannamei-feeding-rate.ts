import type { ResourceArticle } from "../resourceLibrary";
import { feedingRateImage, feedingRateRows, feedingRateSources } from "../vannameiFeedingRateReferences";
import { defaultResourceAuthorVI, defaultNutritionReviewerVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "vannamei-feeding-rate",
  section: "Thức ăn & Kho bãi",
  label: "Tỷ lệ cho ăn",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  reviewer: defaultNutritionReviewerVI,
  title: "Lượng Thức Ăn Tôm Thẻ Chân Trắng Mỗi Ngày",
  seoTitle: "Lượng Thức Ăn Tôm Thẻ Chân Trắng Mỗi Ngày",
  heading: "Tôm thẻ chân trắng cần bao nhiêu thức ăn mỗi ngày?",
  description: "Tôm thẻ 14 g ăn 3,3% sinh khối mỗi ngày, nên 1.000 kg sinh khối cần 33 kg thức ăn mỗi ngày. Dùng bảng theo trọng lượng, công cụ tính và nhá để chỉnh lượng ăn.",
  readTime: "9 phút đọc",
  quickAnswerLabel: "Trả lời nhanh",
  authorBlockLabel: "Tác giả và chuyên gia thẩm định",
  publishedAt: "2026-08-31",
  updatedAt: "2026-12-08",
  image: {
    ...feedingRateImage,
    alt: "Bảng minh họa lượng thức ăn tôm thẻ 14 g với tỷ lệ 3,3% và 33 kg thức ăn mỗi ngày cho 1.000 kg sinh khối",
  },
  imageBeforeQuickAnswer: true,
  tags: [
    "tỷ lệ cho ăn tôm thẻ chân trắng",
    "bảng cho ăn tôm thẻ",
    "bảng định mức thức ăn tôm",
    "lượng thức ăn tôm hàng ngày",
    "tỷ lệ cho ăn theo trọng lượng thân",
    "phần trăm thức ăn tôm",
    "định mức thức ăn tôm thẻ",
    "công thức tính thức ăn tôm",
    "công cụ tính thức ăn tôm",
    "kiểm tra nhá thức ăn",
    "quản lý thức ăn tôm",
    "cữ ăn trong ngày",
  ],
  takeaways: [
    "Tôm thẻ chân trắng 14 g ăn 3,3% sinh khối mỗi ngày, nên 1.000 kg sinh khối cần 33 kg thức ăn mỗi ngày.",
  ],
  keyTakeaways: [
    "Lượng thức ăn tôm thẻ chân trắng mỗi ngày ở cỡ 14 g bắt đầu ở mức 3,3% sinh khối, tức 33 kg thức ăn cho 1.000 kg sinh khối.",
    "Khi tôm đạt khoảng 3,5 g và kết quả kiểm tra nhá ổn định, dùng nhá để chỉnh lượng thức ăn.",
    "Chia 1,2% mỗi cữ vào các nhá và kiểm tra sau 1,5-2,0 giờ ở giữa giai đoạn nuôi lớn.",
    "Dùng trọng lượng mẫu mới nhất và trừ số tôm đã thu tỉa khi tính sinh khối.",
    "Kiểm tra DO và thời tiết trước khi tăng thức ăn.",
  ],
  keyTakeawaysAfterContent: true,
  relatedFeature: { label: "Phần mềm Quản lý Thức ăn & Kho bãi", href: "/vi/features/feed-inventory" },
  sections: [
    {
      heading: "Tôm thẻ chân trắng cần bao nhiêu thức ăn mỗi ngày?",
      body: [
        "Lượng ăn mỗi ngày tính theo phần trăm tổng sinh khối tôm. Tỷ lệ giảm khi tôm lớn, từ 3,3% ở cỡ 14 g xuống 2,7% ở cỡ 25 g.",
        "Tôm lớn có thể ăn nhiều hơn tính theo từng con, nhưng cần ít thức ăn hơn trên mỗi gam thể trọng vì trao đổi chất trên mỗi gam chậm lại. Dùng trọng lượng mẫu cùng với số ngày nuôi (DOC), vì mỗi ao có tốc độ lớn khác nhau. Đối chiếu với [bảng tăng trưởng tôm thẻ](/vi/resources/vannamei-growth-chart).",
        "Bảng cho bạn lượng ăn ban đầu. Chỉnh theo hướng dẫn của hãng thức ăn, loại viên, thức ăn tự nhiên, mật độ, chất lượng nước và kết quả kiểm tra nhá.",
      ],
      table: {
        caption: "Bảng lượng thức ăn tôm thẻ theo trọng lượng",
        compact: true,
        columns: [
          "Trọng lượng trung bình",
          "Lượng ăn ban đầu (% sinh khối mỗi ngày)",
        ],
        rows: feedingRateRows("vi"),
      },
      note: "Dưới 1,65 g, theo lịch của trại giống hoặc hãng thức ăn dựa trên số tôm thả và DOC. Dùng công cụ tính khi trọng lượng nằm giữa hai dòng trong bảng.",
      noteLabel: "Mốc ban đầu",
    },
    {
      heading: "Cho tôm thẻ ăn theo lịch (blind feeding) là gì?",
      body: [
        "Blind feeding là cho ăn theo lịch mà chưa kiểm tra nhá cho tới khi tôm đạt khoảng 3,5 g.",
        "Đầu vụ, tôm của bạn còn nhỏ, ít con tìm được thức ăn trong nhá. Thức ăn thừa ở một chỗ khó phản ánh sức ăn cả ao. Theo lịch của hãng thức ăn dựa trên số tôm thả và DOC.",
        "Khi mẫu đạt khoảng 3,5 g và vài nhá cho kết quả nhất quán, bắt đầu dùng kết quả nhá để chỉnh lượng ăn. Xem thêm [hướng dẫn nuôi tôm thẻ cho người mới](/vi/resources/cara-budidaya-udang-vaname-pemula).",
      ],
    },
    {
      heading: "Khi nào nên tăng hoặc giảm thức ăn cho tôm?",
      body: [
        "Khi tôm qua 3,5 g, bạn chỉnh thức ăn theo nhá. Nếu nhiều nhá hết thức ăn liên tiếp và nước ổn định, bạn có thể tăng nhẹ. Nếu thức ăn liên tục còn dư, giảm cữ tiếp theo.",
        "Chia đều 1,2% mỗi cữ vào các nhá. Giữa giai đoạn nuôi lớn, kiểm tra sau 1,5-2,0 giờ. Giữ vị trí nhá và giờ kiểm tra ổn định. Tránh đặt mọi nhá trong cùng luồng quạt hoặc trên chỗ dồn bùn.",
        "Nếu nhiều nhá dư hơn 10%, giảm cữ kế theo quy trình ao bạn và kiểm tra DO, nhiệt độ, pH, thời tiết và hoạt động của tôm. Nếu nhá chỗ hết chỗ còn, kiểm tra cách rải, dòng nước và giờ nhấc nhá. Vi khuẩn phân hủy thức ăn thừa dùng oxy và giải phóng amoniac, làm DO có thể giảm và amoniac tăng. Để xem giờ kiểm tra và cách chỉnh cữ, đọc [Bạn đọc nhá thức ăn của tôm thẻ chân trắng thế nào?](/vi/resources/feed-tray-observations)",
      ],
    },
    {
      heading: "Tính sinh khối tôm trong ao như thế nào?",
      body: [
        "Sinh khối bằng số tôm sống ước tính nhân với trọng lượng trung bình (ABW) từ lần lấy mẫu gần nhất.",
        "[Lấy mẫu tôm thẻ chân trắng thế nào cho đúng?](/vi/resources/cara-sampling-udang-vaname)",
        "Lấy số tôm thả nhân với tỷ lệ sống (SR) rồi chia 100. Trừ số tôm đã thu tỉa nếu số đó còn nằm trong ước tính. Lấy số tôm còn lại nhân với ABW tính bằng gam rồi chia 1.000 để ra sinh khối theo kg.",
        "Lượng ăn mỗi ngày (kg) = sinh khối (kg) × tỷ lệ cho ăn ÷ 100. Với tôm 14 g, 1.000 kg × 3,3% = 33 kg mỗi ngày.",
        "Ở ABW 12,0 g, công cụ tính lấy tỷ lệ giữa hai điểm trong bảng là 3,47%. Với sinh khối 3.500 kg, 3.500 kg × 3,47% ≈ 121,5 kg mỗi ngày, tức khoảng 30,4 kg mỗi cữ nếu chia 4 cữ.",
        "Ví dụ khác: thả 200.000 con, SR 80% và thu tỉa 20.000 con thì còn 140.000 con. Ở ABW 8,0 g, sinh khối là 1.120 kg. Với tỷ lệ 4,10%, lượng ăn ban đầu là 45,9 kg mỗi ngày.",
        "Nhập sinh khối ao bạn hoặc tính từ số tôm thả, tỷ lệ sống, số đã thu tỉa và ABW mới nhất.",
        "Công cụ dùng cùng đường cong với mô-đun ao của Shrimply và chia lượng ăn theo số cữ và nhá bạn nhập. Đối chiếu mức ban đầu với nước, nhá và tăng trưởng trước khi đổi lượng ăn.",
      ],
      calculator: true,
    },
    {
      heading: "Cần kiểm tra gì về nước và thời tiết trước khi cho ăn?",
      body: [
        "Kiểm tra oxy hòa tan (DO), nhiệt độ, pH, độ mặn và thay đổi thời tiết trước khi rải thức ăn.",
        "Nếu tôm ăn ít đi, bạn hãy kiểm tra nước trước khi đổi khẩu phần. [DO, pH, nhiệt độ và độ mặn ao tôm thẻ bao nhiêu là tốt?](/vi/resources/vannamei-water-quality-parameters)",
        "Nếu DO dưới 4 mg/L, dưới mức an toàn của ao bạn hoặc giảm nhanh, tăng sục khí, hoãn hoặc giảm cữ ăn và đo lại trước khi cho ăn. Chú ý gần sáng và sau thời tiết xấu.",
        "Thay đổi nhiệt độ và lột xác ảnh hưởng sức ăn. Sau mưa lớn hoặc biến động tảo, so pH, độ mặn và kết quả nhá với mức bình thường. Kiểm tra chất lượng và cách bảo quản viên nếu tôm đột ngột ăn ít.",
      ],
    },
    {
      heading: "Dấu hiệu cho tôm ăn dư hoặc thiếu là gì?",
      body: [
        "Nhiều nhá liên tục dư thức ăn có thể báo cho ăn dư. Nhá luôn sạch mà tôm lớn chậm có thể báo thiếu thức ăn.",
        "Thức ăn dư có thể làm đáy ao đen và hôi, hạ DO gần sáng và làm xấu hệ số chuyển đổi thức ăn (FCR). [Bạn tính FCR cho tôm thẻ chân trắng thế nào?](/vi/resources/fcr-shrimp-farming) Dùng hướng dẫn này để so lượng thức ăn với phần sinh khối tăng thêm.",
        "Nếu tôm tìm ăn ở mép ao hoặc kích cỡ ngày càng lệch, kiểm tra cách rải viên, dòng nước, vị trí nhá và cách lấy mẫu. Nếu số liệu thức ăn hoặc sinh khối nhảy đột ngột, kiểm tra nhật ký thức ăn, tôm chết, thu tỉa và lấy mẫu.",
      ],
    },
    {
      heading: "Khi nào bạn nên hỏi chuyên gia?",
      body: [
        "Ngừng tăng thức ăn và liên hệ chuyên gia sức khỏe tôm nếu tôm ăn yếu qua nhiều cữ, vẫn chết hoặc chất lượng nước khó ổn định.",
        "Nhờ hỗ trợ nếu tôm bơi bất thường, có thay đổi về hình dạng hoặc ao chưa cải thiện sau khi chỉnh. Đưa số liệu nước, tôm chết và kết quả nhá để chuyên gia kiểm tra nguyên nhân.",
      ],
    },
    {
      heading: "Shrimply ước tính sinh khối ao bạn thế nào?",
      body: [
        "Shrimply tự động ước tính sinh khối từ số tôm thả, tôm chết, thu tỉa và ABW từ mẫu.",
        "Ghi thức ăn, DO và kết quả lấy mẫu theo từng ao. Orson giúp bạn đọc xu hướng thức ăn và tăng trưởng để kiểm tra khi lượng ăn không còn phù hợp. Thiếu số liệu hoặc ghi chậm có thể làm lệch ước tính, nên kiểm tra thêm tại ao.",
        "Nhật ký cho ăn trừ thức ăn trong kho. Nhật ký lấy mẫu lưu trọng lượng và thông tin cữ ăn mà không trừ kho.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi lượng thức ăn, DO và tăng trưởng của tôm theo từng ao trong Shrimply. Orson giúp bạn đọc xu hướng. Dùng thử miễn phí cho tối đa 10 ao.",
    app: {
      href: "/vi/vannamei-shrimp-farming-app",
      label: "Ứng dụng nuôi tôm Shrimply",
    },
    pricing: {
      href: "/pricing",
      label: "Xem các gói",
    },
  },
  faqs: [
    {
      question: "Tỷ lệ cho ăn khuyến nghị cho tôm thẻ chân trắng là bao nhiêu?",
      answer: "Đường cong giảm từ 6,5% ở ABW 1,65-3,0 g xuống 2,1% trên 33,0 g. Mức ban đầu ở 14 g là 3,3% và ở 25 g là 2,7%. Lượng ăn cuối cùng tùy sinh khối, thức ăn, nhiệt độ, DO và kết quả nhá.",
    },
    {
      question: "Cách tính lượng thức ăn hàng ngày cho tôm thẻ như thế nào?",
      answer: "Lượng ăn mỗi ngày (kg) = sinh khối (kg) × tỷ lệ cho ăn ÷ 100. Ở 14 g và 3,3%, sinh khối 1.000 kg cần 33 kg mỗi ngày và 3.000 kg cần 99 kg mỗi ngày trước khi chỉnh theo nhá.",
    },
    {
      question: "Nên chia bao nhiêu cữ cho tôm thẻ chân trắng ăn mỗi ngày?",
      answer: "Thường là 3-5 cữ mỗi ngày. Chỉnh theo kích cỡ tôm, độ bền viên trong nước, cách cho ăn, nhân công và tình trạng ao.",
    },
    {
      question: "Nên rải bao nhiêu lượng thức ăn vào nhá (vó) kiểm tra?",
      answer: "Chia đều 1,2% mỗi cữ vào các nhá làm mốc. Hướng dẫn có thể dùng 0,8-2,0% theo cỡ tôm, nên theo quy trình ao và giữ cách kiểm tra nhất quán.",
    },
    {
      question: "Thời gian canh nhá (canh vó) kiểm tra thức ăn tôm bao lâu là chuẩn?",
      answer: "Giữa giai đoạn nuôi lớn, kiểm tra sau 1,5-2,0 giờ. Tôm nhỏ hơn có thể cần khoảng 2,5 giờ. Từ 15 g trở lên, kiểm tra sau khoảng 1,0-1,5 giờ. Chỉnh theo độ bền viên và quy trình ao.",
    },
    {
      question: "Nhiệt độ nước và oxy hòa tan (DO) ảnh hưởng thế nào đến tỷ lệ cho tôm ăn?",
      answer: "Nhiệt độ ảnh hưởng trao đổi chất, còn DO thấp làm tôm ăn ít. Nếu DO dưới 4 mg/L, dưới mức an toàn của ao hoặc giảm nhanh, tăng sục khí, hoãn hoặc giảm thức ăn và đo lại.",
    },
    {
      question: "Shrimply có tự động tính toán tỷ lệ cho ăn và sinh khối ao nuôi không?",
      answer: "Có. Shrimply ước tính sinh khối từ số tôm thả, tôm chết, thu tỉa và ABW rồi dùng cùng đường cong cho ăn với công cụ này.",
    },
    {
      question: "Tôm có cần cùng một lượng thức ăn mỗi ngày không?",
      answer: "Lượng ăn có thể đổi theo ABW, kết quả nhá, thời tiết và lột xác.",
    },
    {
      question: "Cho tôm ăn dư có rủi ro gì?",
      answer: "Thức ăn dư phân hủy có thể tăng amoniac và hạ DO. Nước xấu làm tôm căng thẳng và tăng nguy cơ gặp vấn đề sức khỏe. Nếu thấy phân trắng, nhờ chuyên gia kiểm tra nguyên nhân.",
    },
    {
      question: "Cho tôm ăn thiếu có rủi ro gì?",
      answer: "Tôm có thể lớn chậm và kích cỡ lúc thu hoạch kém đồng đều.",
    },
  ],
  sources: feedingRateSources("vi"),
};
