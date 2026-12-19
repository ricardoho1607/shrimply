import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI, defaultOperationsReviewerVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "shrimp-harvest-tracking",
  section: "Thu hoạch & Tài chính",
  label: "Theo dõi thu hoạch",
  author: defaultResourceAuthorVI,
  reviewer: defaultOperationsReviewerVI,
  title: "Ghi Chép & Theo Dõi Thu Hoạch Tôm: Những Điều Cần Lưu Ý Trước, Trong và Sau Thu Hoạch (Thu Tỉa & Thu Dứt Điểm)",
  description: "Xem khi nào nên thu tỉa hoặc thu dứt điểm, cần ghi gì lúc cân và cách đối chiếu sản lượng với nhật ký ao.",
  readTime: "7 phút đọc",
  tags: [
    "ghi chép thu hoạch tôm",
    "thu hoạch tôm thẻ chân trắng",
    "thu tỉa tôm (Partial harvest)",
    "thu dứt điểm ao tôm (Final harvest)",
    "kích cỡ tôm (con/kg)",
    "hao hụt trọng lượng tôm (Shrinkage)",
    "thương lái và nhà máy chế biến",
    "giá tôm thương phẩm",
    "đối soát vụ nuôi (Cycle reconciliation)",
  ],
  publishedAt: "2026-06-08",
  updatedAt: "2026-12-10",
  image: {
    src: "/resources/images/shrimp-harvest-tracking-partial-final-harvest.jpg",
    alt: "Đồ họa hướng dẫn ghi chép và theo dõi thu hoạch tôm thẻ chân trắng, minh họa quy trình thu tỉa, thu dứt điểm, cân trọng lượng bờ ao, phân cỡ kích thước, giá bán và đối soát vụ nuôi",
    width: 1672,
    height: 941,
  },
  relatedFeature: { label: "Phần mềm ghi chép & theo dõi thu hoạch tôm", href: "/vi/features/shrimp-harvest-tracking" },
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: [
    "Mốc thu tỉa là DOC 60–80, cỡ 100–80. Mốc thu dứt điểm là DOC 90–100, cỡ 50–40. Nếu nhắm đến cỡ 30, hãy dự kiến DOC 100–120. DOC là số ngày kể từ khi thả giống, còn cỡ là số con trên mỗi kg. Tôm càng lớn thì mỗi kg càng ít con. Trước khi chốt ngày thu, hãy xem cỡ tôm qua mẫu, tình trạng ao và lịch của người mua.",
  ],
  keyTakeaways: [
    "Ghi riêng các đợt thu tỉa và đợt thu dứt điểm để dễ đối chiếu từng đợt.",
    "Ghi trọng lượng cân, cỡ tôm, người mua, giá và tôm bị loại.",
    "Sau khi thu tỉa, tính lại số con và tổng trọng lượng tôm còn trong ao, rồi giảm 20–35% lượng thức ăn hằng ngày.",
    "Đối chiếu tất cả các đợt thu với nhật ký thức ăn, lấy mẫu và số tôm chết để tính FCR và SR cuối vụ.",
  ],
  faqs: [
    {
      question: "Khi nào nên thu tỉa hoặc thu dứt điểm?",
      answer: "Mốc thu tỉa là DOC 60–80, cỡ 100–80. Mốc thu dứt điểm là DOC 90–100, cỡ 50–40. Nếu nhắm đến cỡ 30, hãy dự kiến DOC 100–120. Đối chiếu các mốc trên với cỡ tôm qua mẫu, lượng oxy trong ao và lịch của người mua. Nếu khó duy trì oxy trong ao, đừng chờ tôm lớn hơn chỉ để đủ DOC.",
    },
    {
      question: "Cần ghi gì khi thu tỉa?",
      answer: "Ghi mã ao, ngày giờ, loại thu hoạch, trọng lượng cả bì, trừ bì, trọng lượng tịnh, cỡ, người mua, giá và tôm bị loại. Cập nhật số con và sinh khối còn lại, rồi giảm 20–35% lượng thức ăn hằng ngày.",
    },
    {
      question: "Kiểm tra hao hụt trọng lượng thế nào?",
      answer: "Để ráo mỗi rổ theo cùng một cách trong 30–60 giây để nước đọng không bị tính vào trọng lượng tôm. Cùng người mua dùng quả cân chuẩn để kiểm tra cân đã hiệu chuẩn. Mức hao hụt bình thường giữa cân tại ao và cân tại nơi nhận là 1–2%. Nếu hao hụt trên 3%, hãy kiểm tra thời gian đi từ ao đến nơi nhận.",
    },
    {
      question: "Vì sao cần cho tôm nhịn ăn trước khi thu?",
      answer: "Cho tôm nhịn ăn ít nhất 4–8 giờ trước khi thu. Khi ruột tôm ít thức ăn hơn, chất trong ruột ít bị rò ra trong lúc xử lý. Chất rò ra có thể làm tôm nhanh hỏng hơn.",
    },
    {
      question: "Bạn nên làm gì khi nhiều tôm đang lột xác?",
      answer: "Tuyệt đối không thu khi tôm lột xác hàng loạt. Lấy mẫu để kiểm tra vỏ. Vỏ tôm mới lột còn mềm, dễ bị hư hại khi kéo lưới hoặc cân.",
    },
    {
      question: "Tính FCR và SR cuối vụ thế nào?",
      answer: "Gộp sổ các đợt thu tỉa và đợt thu dứt điểm. Để tính FCR, đối chiếu lượng thức ăn đã dùng với mức tăng sinh khối. Để tính SR, so số con ước tính đã thu với số giống đã thả.",
    },
  ],
  sections: [
    {
      heading: "Bạn cần ghi những gì?",
      body: [
        "Bắt đầu từ nhật ký ao. Ghi mã ao, ngày giờ, DOC, loại thu hoạch, cách thu và số mẻ lưới hoặc số rổ.",
        "Ghi trọng lượng cả bì, trọng lượng rổ rỗng, trọng lượng tôm bán được, cỡ tôm và trọng lượng thân trung bình qua lấy mẫu (MBW). Ghi tên người mua, giá mỗi kg theo cỡ, trọng lượng và tỷ lệ tôm bị loại, cùng số tiền đã nhận.",
        "Phiếu cân và chứng từ của người mua giúp bạn đối chiếu từng đợt thu và biết doanh thu đến từ ao nào. Bạn có thể lưu các dữ liệu đó trong [Theo dõi thu hoạch tôm](/vi/features/shrimp-harvest-tracking).",
      ],
    },
    {
      heading: "Thu tỉa hay thu dứt điểm?",
      body: [
        "Thu tỉa giúp giảm số tôm trong ao. Tôm còn lại ít phải tranh nhau oxy và chỗ sống hơn. Thu dứt điểm kết thúc vụ để bạn chuẩn bị ao cho đợt thả giống sau.",
        "[Khi nào nên thu tỉa tôm thẻ chân trắng và mỗi lần thu bao nhiêu?](/vi/resources/panen-parsial-udang-vaname)",
      ],
      table: {
        columns: ["Nội dung", "Thu tỉa", "Thu dứt điểm"],
        rows: [
          [
            "Mục đích",
            "Giảm mật độ và có tiền bán tôm sớm hơn.",
            "Bán hết tôm còn lại và kết thúc vụ.",
          ],
          [
            "Thời điểm (DOC)",
            "Mốc thu tỉa là DOC 60–80, cỡ 100–80.",
            "Mốc thu dứt điểm là DOC 90–100, cỡ 50–40. Nếu nhắm đến cỡ 30, hãy dự kiến DOC 100–120.",
          ],
          [
            "Cách thu",
            "Dùng chài hoặc lưới kéo và giữ nước cho tôm còn trong ao.",
            "Hạ mực nước từ từ rồi dùng lưới hoặc máy bơm thu số tôm còn lại.",
          ],
          [
            "Ảnh hưởng đến ao",
            "Kéo lưới có thể khuấy bùn và làm tôm còn lại bị căng thẳng. Kiểm tra nước và hệ thống cấp oxy.",
            "Khi ao đã cạn, bạn có thể dọn đáy và chuẩn bị cho vụ sau.",
          ],
          [
            "Sau khi thu",
            "Cập nhật số con và sinh khối còn lại. Giảm 20–35% lượng thức ăn hằng ngày từ cữ tiếp theo.",
            "Gộp sổ của tất cả các đợt thu để tính FCR, SR và lợi nhuận ròng.",
          ],
          [
            "Ghi thêm",
            "Ghi trọng lượng và cỡ tôm vừa thu, số con và sinh khối còn lại, cùng khẩu phần mới.",
            "Ghi trọng lượng và cỡ đợt thu cuối, tổng trọng lượng các đợt thu, tổng tôm bị loại và lượng thức ăn đã dùng.",
          ],
        ],
      },
    },
    {
      heading: "Hai bước chuẩn bị và cân tôm",
      body: [],
      items: [
        "Cho tôm nhịn ăn ít nhất 4–8 giờ trước khi thu. Khi ruột tôm ít thức ăn hơn, chất trong ruột ít bị rò ra trong lúc xử lý. Chất rò ra có thể làm tôm nhanh hỏng hơn. Tuyệt đối không thu khi tôm đang lột xác hàng loạt vì vỏ mềm rất dễ bị hư hại khi thao tác.",
        "Để ráo mỗi rổ theo cùng một cách trong 30–60 giây để nước đọng không bị tính vào trọng lượng tôm. Cùng người mua dùng quả cân chuẩn để kiểm tra cân đã hiệu chuẩn. Mức hao hụt bình thường giữa cân tại ao và cân tại nơi nhận là 1–2%. Nếu hao hụt trên 3%, hãy kiểm tra thời gian đi từ ao đến nơi nhận.",
      ],
    },
    {
      heading: "Ghi chép trước, trong và sau khi thu",
      body: [],
      items: [
        "Trước khi thu, lấy mẫu để kiểm tra cỡ, độ đồng đều và tình trạng vỏ. Thống nhất giá theo cỡ, trọng lượng trừ bì và lịch xe với người mua. Ngừng cho ăn ít nhất 4–8 giờ trước khi thu.",
        "Khi thu, ghi trọng lượng cả bì, trừ bì và trọng lượng tịnh của từng rổ. Kiểm tra cỡ qua mẫu cùng người mua. Phân riêng và cân tôm bị loại, rồi đối chiếu và ký phiếu cân với người mua.",
        "Sau khi thu tỉa, ước tính số con đã thu bằng cách nhân trọng lượng thu tính bằng kg với cỡ tôm. Trừ số đó khỏi số con ước tính trước thu. Tính lại sinh khối, tức tổng trọng lượng tôm còn trong ao, và giảm 20–35% lượng thức ăn hằng ngày. Số tôm ăn ít đi nên khẩu phần cũ có thể để lại thức ăn thừa dưới đáy và làm xấu chất lượng nước. Sau khi thu dứt điểm, gom tất cả phiếu cân và chứng từ thanh toán.",
      ],
    },
    {
      heading: "Đối chiếu sản lượng với nhật ký cả vụ",
      body: [
        "Để tính tỷ lệ sống (SR), cộng số con ước tính từ tất cả đợt thu tỉa và đợt thu dứt điểm. Chia cho số tôm giống đã thả, rồi nhân với 100.",
        "Đối chiếu tổng lượng thức ăn đã dùng với mức tăng sinh khối cả vụ. Tính cả các đợt thu tỉa và đợt thu dứt điểm. Xem [cách tính FCR cho tôm thẻ chân trắng](/vi/resources/fcr-shrimp-farming) để tính hệ số chuyển đổi thức ăn.",
        "Lấy tổng doanh thu trừ toàn bộ chi phí vụ nuôi để tính lợi nhuận. Chia tổng chi phí cho số kg bán được để tính giá vốn (COGS) mỗi kg. So sánh cỡ tôm trong lần lấy mẫu cuối với cỡ lúc cân để kiểm tra độ chính xác khi lấy mẫu.",
      ],
    },
  ],
  checklist: [
    "Ghi riêng thu tỉa và thu dứt điểm.",
    "Ghi ao, ngày, loại thu, trọng lượng, cỡ, người mua, giá và tôm bị loại.",
    "Cho tôm nhịn ăn ít nhất 4–8 giờ trước khi thu. Tuyệt đối không thu khi tôm lột xác hàng loạt.",
    "Để ráo mỗi rổ 30–60 giây và kiểm tra hiệu chuẩn cân trước khi cân.",
    "Sau khi thu tỉa, cập nhật số con và sinh khối còn lại, rồi giảm 20–35% lượng thức ăn hằng ngày.",
    "Đối chiếu tất cả đợt thu với nhật ký thức ăn, lấy mẫu và số tôm chết để tính FCR và SR cuối vụ.",
  ],
  sources: [
    {
      title: "Partial Harvesting: A Smart Strategy for Shrimp Farmers",
      publisher: "Responsible Seafood Advocate",
      url: "https://www.globalseafood.org/advocate/partial-harvesting-a-smart-strategy-for-shrimp-farmers/",
    },
    {
      title: "Cultured Aquatic Species Information Programme: Penaeus vannamei",
      publisher: "Food and Agriculture Organization of the United Nations (FAO)",
      url: "https://www.fao.org/fishery/docs/DOCUMENT/aquaculture/CulturedSpecies/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Comparative Analysis of Profitability and Resource Use Efficiency Between Penaeus monodon and Litopenaeus vannamei in India",
      publisher: "Aquaculture Reports",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8096089/",
    },
  ],
};
