import { ehpImage, ehpSources } from "../ehpResource";
import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI, defaultTechnicalReviewerVI } from "./metadata";

const quickAnswer = "EHP (Enterocytozoon hepatopenaei) có thể khiến ADG của tôm thẻ chững dưới 0,10 g mỗi ngày sau DOC 35, tôm phân đàn và FCR tăng, nên bạn cần gửi mẫu xét nghiệm PCR để xác nhận.";

export const article: ResourceArticle = {
  slug: "ehp-shrimp-disease",
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Vi bào tử trùng (EHP)",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  reviewer: defaultTechnicalReviewerVI,
  authorBlockLabel: "Tác giả và chuyên gia thẩm định",
  title: "Bệnh EHP ở tôm thẻ chân trắng là gì?",
  seoTitle: "Bệnh EHP ở tôm thẻ: Dấu hiệu, xét nghiệm PCR và phòng bệnh",
  description: "Nhận biết EHP khi tôm thẻ có ADG dưới 0,10 g mỗi ngày sau DOC 35, phân đàn và FCR tăng. Tìm hiểu cách xác nhận bằng PCR và chọn tôm giống SPF trước khi thả.",
  quickAnswerLabel: "Trả lời nhanh",
  quickAnswer,
  readTime: "9 phút đọc",
  tags: [
    "vi bào tử trùng EHP",
    "Enterocytozoon hepatopenaei",
    "tôm còi cọc chậm lớn",
    "tôm phân đàn",
    "xét nghiệm PCR tôm giống",
    "tế bào ống gan tụy tôm",
    "bào tử EHP đáy ao",
    "xử lý vôi nóng CaO",
    "cải tạo ao tôm",
    "men vi sinh Bacillus",
    "an toàn sinh học nuôi tôm",
    "hệ thống cảnh báo bệnh tôm",
  ],
  publishedAt: "2026-06-13",
  updatedAt: "2026-12-14",
  image: { ...ehpImage, alt: "Bệnh EHP ở tôm thẻ vẫn ăn nhưng chậm lớn, theo dõi ADG và xác nhận bằng PCR" },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Hệ thống cảnh báo dịch bệnh & an toàn sinh học", href: "/vi/features/disease-alerts" },
  takeaways: [quickAnswer],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Bệnh EHP ở tôm thẻ có thể khiến ADG dưới 0,10 g mỗi ngày sau DOC 35.",
    "Nếu sàng hết thức ăn mà tôm phân đàn và FCR tăng, hãy kiểm tra nước và thức ăn.",
    "Gửi mẫu làm PCR ngay cả khi không có phân trắng.",
    "Cách ly ao và cho ăn theo sinh khối thực tế. Chưa có thuốc chữa trong ao.",
    "Chọn giống SPF đã xét nghiệm PCR và vệ sinh đáy giữa các vụ.",
  ],
  sections: [
    {
      heading: "Bệnh EHP ở tôm thẻ chân trắng là gì?",
      body: [
        "EHP là vi bào tử trùng làm tổn thương gan tụy, khiến tôm của bạn vẫn ăn nhưng hấp thu kém và chậm lớn.",
        "Nếu [tôm chết rải rác mỗi ngày](/vi/resources/udang-vaname-mati-lambat), hãy kiểm tra cả chất lượng nước và bệnh khác.",
        "Ký sinh trùng sống trong tế bào ống gan tụy. Cơ quan này tiết men tiêu hóa, hấp thu dưỡng chất, dự trữ chất béo và glycogen, đồng thời giúp khử độc.",
        "Bạn dễ bỏ sót EHP vì tôm thường không chết hàng loạt đột ngột như khi mắc WSSV hay AHPND. Tôm phân đàn, sinh khối thu hoạch giảm và hệ số chuyển đổi thức ăn (FCR) tăng vì mỗi gam tăng trọng cần nhiều thức ăn hơn.",
        "Nước xấu không sinh ra EHP. Thiếu oxy gần sáng và đáy bẩn khiến tôm bị stress, dễ nhiễm bệnh thứ phát.",
      ],
    },
    {
      heading: "Tôm thẻ nhiễm EHP có dấu hiệu gì?",
      body: [
        "Tăng trọng trung bình ngày (ADG) có thể chững dưới 0,10 g mỗi ngày sau DOC 35 (ngày nuôi thứ 35), tôm phân đàn rõ và [FCR](/vi/resources/fcr-shrimp-farming) tăng dù nước bình thường và [sàng ăn](/vi/resources/feed-tray-observations) sạch.",
        "Dù tăng khẩu phần, trọng lượng trung bình (MBW) vẫn tăng chậm. Cùng một mẻ chài có cả tôm còi 4 gam và tôm 12 gam. Theo WOAH, đôi khi bạn chỉ thấy tôm chậm lớn kéo dài.",
        "Có lúc sàng còn thức ăn, ruột nhạt màu hoặc rỗng, vỏ mềm hay cơ co rút. [Phân trắng](/vi/resources/white-feces-disease-shrimp) có thể xuất hiện ở một số ca đồng nhiễm Vibrio. Nhìn vậy chưa thể kết luận.",
        "Kiểm tra chất lượng và lượng thức ăn. So sánh [chỉ số nước](/vi/resources/vannamei-water-quality-parameters) sáng và chiều gồm DO, pH, nhiệt độ, độ mặn, amoniac và nitrit. Nếu [tôm vẫn chậm lớn](/vi/resources/slow-shrimp-growth-adg-troubleshooting), dùng các mốc sau để quyết định khi nào xét nghiệm, không dùng để chẩn đoán.",
        "0,10 g mỗi ngày × 30 ngày = 3 gam mỗi con. Nếu ADG liên tục thấp hơn sau DOC 35, chờ thêm một tháng mà chưa làm PCR có thể tốn cả tháng thức ăn cho mức tăng dưới 3 gam mỗi con.",
      ],
      table: {
        columns: ["Theo dõi", "Dấu hiệu trong ao", "Việc cần làm"],
        rows: [
          ["ADG", "Dưới 0,10 g mỗi ngày sau DOC 35", "Kiểm tra nước, sàng, cỡ tôm và FCR"],
          ["Rất đáng nghi", "Nước bình thường, sàng sạch, ADG dưới khoảng 0,10 đến 0,15 g mỗi ngày sau DOC 35 đến 45 qua 2 đến 3 lần lấy mẫu liên tiếp", "Gửi mẫu làm PCR"],
          ["Phòng bệnh", "Trước khi thả", "Giống SPF đã xét nghiệm PCR và khử trùng đáy"],
        ],
      },
    },
    {
      heading: "EHP lây trong trại tôm như thế nào?",
      body: [
        "Bào tử bền ngoài môi trường có thể theo tôm giống mang mầm bệnh, xác tôm bệnh bị tôm khỏe ăn, phân, bùn đáy và dụng cụ dùng chung.",
        "Khi ăn xác tôm bệnh, tôm nuốt cả bào tử. Hút xác ở hố xi phông giữa ao mỗi ngày và giữ oxy hòa tan (DO) trên 5 mg/L để giảm stress.",
      ],
      table: {
        columns: ["Con đường lây truyền", "Cơ chế xâm nhập", "Mức độ rủi ro", "Giải pháp kiểm soát bắt buộc"],
        rows: [
          ["Tôm giống Post-larvae (PL)", "Tôm giống nhiễm EHP mang bào tử từ trại giống", "Cực kỳ nguy hiểm / Rất cao", "Bắt buộc xét nghiệm PCR (nested PCR hoặc Real-time qPCR) âm tính trước khi xuất bán và thả ao."],
          ["Tập tính ăn thịt đồng loại (Cannibalism)", "Tôm khỏe ăn xác tôm bệnh chết dưới đáy ao", "Rất cao trong ao nuôi", "Xi-phông đáy ao thường xuyên, nhặt sạch xác tôm, duy trì DO > 5 mg/L và không để tôm thiếu ăn."],
          ["Phân tôm và bùn đáy ao nhiễm bệnh", "Bào tử đào thải qua phân tích tụ dày đặc trong lớp bùn đen đáy ao", "Cao", "Hút bùn hằng ngày và xử lý đáy giữa các vụ"],
          ["Dụng cụ dùng chung giữa các ao", "Bào tử bám dính vào chài lưới, nhá ăn, vợt vớt, dây xi-phông, ủng bảo hộ", "Cao", "Tách dụng cụ từng ao"],
          ["Thức ăn tươi sống cho tôm bố mẹ", "Tôm bố mẹ ăn rươi tươi, giun biển hoặc sò huyết chứa bào tử EHP", "Rất cao tại trại giống", "Chọn thức ăn sạch mầm bệnh đã thanh trùng hoặc chiếu xạ"],
        ],
      },
    },
    {
      heading: "Làm sao biết chắc tôm nhiễm EHP?",
      body: [
        "Bạn hãy gửi mẫu tôm hoặc gan tụy đến phòng xét nghiệm làm PCR vì nhìn bằng mắt không đủ để kết luận.",
        "Phòng xét nghiệm có thể dùng nested PCR để tìm lượng nhỏ ADN, qPCR TaqMan để định lượng ADN, LAMP để phát hiện ADN ở nhiệt độ cố định hoặc mô bệnh học để kiểm tra mô gan tụy.",
        "Cách ly ao trong lúc chờ. Không chuyển tôm, nước hay bùn. Dùng riêng chài, sàng, vợt, ủng và ống. Phân công người riêng và ghi lại ai vào ao.",
      ],
    },
    {
      heading: "Bạn quản lý ao nhiễm EHP giữa vụ thế nào?",
      body: [
        "Chưa thể chữa sạch EHP trong ao, nên bạn cần cách ly ao, tính thức ăn theo sinh khối lấy mẫu, bảo vệ ao khác và lên kế hoạch khử trùng giữa các vụ.",
        "Trước tiên, tách riêng nước, dụng cụ và nhân sự. Hút xác mỗi ngày, vệ sinh đáy và giữ DO trên 5 mg/L.",
        "Ước tính sinh khối từ MBW mới nhất và số tôm còn sống. Chỉnh khẩu phần theo ADG thực tế và sàng ăn. Thức ăn thừa phân hủy làm tăng tải hữu cơ và FCR mà không tăng sản lượng.",
        "So chi phí thức ăn với phần tăng trọng trước khi đổi [lịch thu hoạch](/vi/resources/shrimp-harvest-tracking). Tránh kháng sinh. Men vi sinh chỉ hỗ trợ.",
        "Trên Shrimply, ghi trại giống, mã lô, ngày thả, lịch sử ao, thức ăn hằng ngày, sàng, DO, pH, MBW, ADG, FCR, chênh lệch cỡ, [tôm chết](/vi/resources/shrimp-mortality-tracking) và PCR từng ao. So sánh 3 đến 5 lần lấy mẫu gần nhất. Orson giúp bạn thấy lúc nào tăng thức ăn mà tôm không tăng cân tương ứng.",
      ],
    },
    {
      heading: "Có chữa được EHP không?",
      body: [
        "Chưa có hóa chất nào được chứng minh an toàn và hiệu quả để diệt sạch bào tử trong gan tụy tôm sống ở ao, và kháng sinh không trị được EHP.",
        "EHP là ký sinh trùng nội bào, không phải vi khuẩn. Kháng sinh có thể gây kháng thuốc (AMR) và để lại dư lượng. Bacillus, nấm men và phụ gia chỉ hỗ trợ đường ruột hoặc môi trường nước.",
      ],
    },
    {
      heading: "Làm sao phòng bệnh EHP?",
      body: [
        "Chọn [giống SPF](/vi/resources/cara-memilih-benur-vaname) đã xét nghiệm PCR, xử lý bào tử ở đáy khi [chuẩn bị ao](/vi/resources/persiapan-tambak-udang-vaname) và giữ an toàn sinh học từng ao mỗi ngày.",
        "SPF nghĩa là sạch một số mầm bệnh cụ thể. Kiểm tra phiếu PCR âm tính với EHP có đúng lô bạn mua và lưu cùng thông tin trại giống.",
        "Khi ao trống, vét bùn đen. Trao đổi với kỹ thuật viên về khoảng 4 đến 6 tấn vôi sống (CaO) mỗi ha. NACA nêu mức 6 tấn mỗi ha cho đất khô rồi làm ẩm, mục tiêu pH đáy trên 12 trong vài ngày. Dự kiến phơi đáy 10 đến 14 ngày. Với bạt HDPE, hỏi kỹ thuật viên về độ tương thích trước khi quét vôi đặc.",
        "Lọc và khử trùng nước ao lắng. Mức tham khảo chung 20 đến 30 ppm canxi hypoclorit hoặc 2 đến 5 ppm thuốc tím (KMnO4) không đảm bảo diệt hết bào tử. Nhờ chuyên gia địa phương kiểm tra sản phẩm, liều và thời gian tiếp xúc theo nhãn và quy định. Không trộn hóa chất hay dùng trong ao có tôm. Đảm bảo hết clo dư trước khi cấp nước.",
        "Dùng dụng cụ riêng, bố trí bể nhúng ủng và dung dịch sát khuẩn tay phù hợp, căng lưới chắn chim và rào ngăn cua.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi kết quả lấy mẫu, ADG, thức ăn và PCR từng ao trên Shrimply. Orson giúp bạn đọc xu hướng. Dùng thử miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Xem ứng dụng Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "EHP là gì và có dấu hiệu nào?",
      answer: "EHP là ký sinh trùng ở gan tụy. ADG có thể dưới 0,10 g mỗi ngày sau DOC 35, tôm phân đàn, FCR tăng và ruột rỗng. Một số ca đồng nhiễm có phân trắng. Hãy làm PCR.",
    },
    {
      question: "Vì sao kháng sinh không trị được EHP?",
      answer: "EHP là ký sinh trùng, không phải vi khuẩn. Kháng sinh có nguy cơ gây kháng thuốc (AMR) và để lại dư lượng.",
    },
    {
      question: "Làm sao xử lý bào tử ở đáy ao?",
      answer: "Vét bùn khi ao trống và hỏi kỹ thuật viên về CaO 4 đến 6 tấn mỗi ha, pH đáy trên 12 và phơi 10 đến 14 ngày. Ở ao lắng, canxi hypoclorit 20 đến 30 ppm hoặc KMnO4 2 đến 5 ppm không đảm bảo diệt hết bào tử.",
    },
    {
      question: "Khi nào nên nghi EHP thay vì thức ăn hay nước?",
      answer: "Nghi EHP khi nước bình thường, sàng sạch và ADG dưới khoảng 0,10 đến 0,15 g mỗi ngày sau DOC 35 đến 45. Nếu tôm 4 đến 6 gam lẫn với tôm 10 đến 12 gam và tình trạng lặp lại qua 2 đến 3 lần lấy mẫu liên tiếp, gửi mẫu làm PCR.",
    },
    {
      question: "EHP có liên quan đến phân trắng không?",
      answer: "Có, EHP cùng Vibrio có thể gây phân trắng trong một số trường hợp. Không thấy phân trắng vẫn chưa loại trừ EHP. Hãy xác nhận bằng PCR.",
    },
    {
      question: "Có nên thả giống chưa xét nghiệm PCR không?",
      answer: "Không nên. Chọn giống SPF và xét nghiệm PCR từng lô vì rất khó loại bỏ bào tử đã vào ao giữa vụ.",
    },
  ],
  sources: ehpSources,
};
