import type { ResourceArticle } from "../resourceLibrary";
import { emsResource } from "../emsResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...emsResource,
  image: {
    ...emsResource.image,
    alt: "Đồ họa EMS/AHPND ở tôm thẻ chân trắng với tỷ lệ chết tới 100 phần trăm trong vòng 30 đến 35 ngày sau khi thả, dấu hiệu sớm, độc tố Vibrio, giống SPF đã xét nghiệm PCR và an toàn sinh học",
  },
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Rủi ro dịch bệnh",
  title: "Bệnh EMS/AHPND là gì và vì sao tôm chết đột ngột?",
  seoTitle: "EMS/AHPND ở tôm thẻ: Dấu hiệu và cách phòng",
  description: "EMS/AHPND có thể làm tôm thẻ chết sớm khi độc tố Vibrio phá hủy gan tụy. Xem dấu hiệu trong ao và cách giảm rủi ro bằng giống SPF và an toàn sinh học.",
  quickAnswer: "EMS/AHPND có thể làm chết tới 100 phần trăm tôm thẻ chân trắng non trong vòng 30 đến 35 ngày sau khi thả do độc tố Vibrio phá hủy gan tụy, và giống SPF cùng an toàn sinh học giúp phòng bệnh.",
  readTime: "4 phút đọc",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả và thẩm định chuyên môn",
  tags: ["bệnh EMS ở tôm", "AHPND", "Vibrio ở tôm", "tôm chết đột ngột"],
  relatedFeature: { label: "Cảnh báo dịch bệnh ở tôm", href: "/vi/features/disease-alerts" },
  keyTakeaways: [
    "EMS/AHPND có thể làm tôm chết tới 100 phần trăm trong vòng 30 đến 35 ngày sau khi thả.",
    "Chưa có thuốc nào được chứng minh chữa khỏi EMS/AHPND.",
    "Dùng giống SPF đã xét nghiệm PCR và thực hiện an toàn sinh học trước khi thả.",
    "Ghi số tôm chết hằng ngày theo từng ao để phát hiện khi số chết tăng vọt.",
  ],
  sections: [
    {
      heading: "EMS / AHPND ở tôm thẻ chân trắng là gì?",
      body: [
        "EMS/AHPND (hội chứng chết sớm / bệnh hoại tử gan tụy cấp tính) là bệnh do một số chủng Vibrio làm tổn thương gan tụy và gây chết hàng loạt đầu vụ.",
        "Độc tố của vi khuẩn phá hủy tế bào gan tụy, cơ quan giúp tôm tiêu hóa thức ăn và hấp thu chất dinh dưỡng. Gan tụy bị tổn thương khiến tôm trong ao của bạn bỏ ăn, khó hấp thu chất dinh dưỡng và có thể chết nhanh. Tôm giống có thể tiếp xúc với vi khuẩn ngay lúc thả qua nước hoặc đáy ao nhiễm mầm bệnh.",
        "Con số trên nói về những đợt bùng phát nặng đầu vụ. Tôm có thể chết sớm hơn và bạn cần xác minh nguyên nhân. EMS là cách gọi hiện tượng chết sớm, còn AHPND là một bệnh cụ thể. Chưa có thuốc được chứng minh chữa khỏi AHPND.",
      ],
    },
    {
      heading: "Tôm thẻ nhiễm Vibrio có dấu hiệu gì?",
      body: [
        "Tôm nhiễm Vibrio gây AHPND có thể yếu, bỏ ăn, gan tụy nhạt màu và teo lại, rồi chết đột ngột đầu vụ.",
        "Nếu [thân tôm phát sáng vào ban đêm](/vi/resources/vibrio-harveyi-udang-bercahaya), bạn cũng nên kiểm tra khả năng tôm mắc bệnh phát sáng.",
        "Nếu tôm chết nhiều nhất trước bình minh, đo ngay oxy hòa tan (DO), nhất là gần đáy ao của bạn. Ban đêm, tôm và vi sinh vật vẫn dùng oxy còn tảo ngừng tạo oxy khi thiếu ánh sáng. So sánh số đo với [hướng dẫn chất lượng nước ao tôm thẻ](/vi/resources/vannamei-water-quality-parameters).",
        "Tôm chết đầu vụ kèm bỏ ăn và gan tụy nhạt màu là lý do để kiểm tra AHPND. Giờ tôm chết chỉ là một dấu hiệu. Gửi mẫu tôm đến phòng xét nghiệm để tìm nguyên nhân.",
        "Nếu tôm giảm ăn đột ngột và chết nhiều hơn, nhờ phòng xét nghiệm kiểm tra cả [bệnh đốm trắng](/vi/resources/white-spot-syndrome-virus-shrimp).",
        "[Bệnh TDSD ở tôm thẻ chân trắng là gì và phòng bệnh thế nào?](/vi/resources/penyakit-tdsd-udang-vaname)",
      ],
      items: [
        "Kiểm tra vài sàng ăn xem thức ăn thừa có nhiều hơn bình thường không.",
        "Quan sát tôm sống nhưng yếu xem ruột có rỗng và gan tụy có nhạt màu hay teo lại không.",
        "Ghi giờ số tôm chết tăng vọt, số tôm chết và DO theo [hướng dẫn theo dõi tôm chết](/vi/resources/shrimp-mortality-tracking).",
      ],
    },
    {
      heading: "Bạn có thể phòng EMS ở tôm thẻ bằng cách nào?",
      body: [
        "Để phòng EMS, dùng giống SPF đã xét nghiệm PCR, chuẩn bị ao đúng cách, giữ an toàn sinh học và tránh cho ăn dư.",
        "SPF nghĩa là sạch các mầm bệnh cụ thể trong danh sách kiểm tra của cơ sở giống. Xem danh sách và xin kết quả PCR AHPND của lô bạn định thả. Tôm giống vẫn có thể nhiễm bệnh sau khi thả, nên hãy kiểm soát nước và dụng cụ vào ao.",
      ],
      ordered: true,
      items: [
        "Phơi khô và dọn ao trước khi thả. Bón vôi tùy tình trạng đáy ao và khử trùng theo quy trình của trại để giảm mầm bệnh còn sót từ vụ trước.",
        "Lọc nước cấp để chặn động vật có thể mang mầm bệnh. Xử lý nước riêng trước khi đưa vào ao nuôi.",
        "Dùng vợt, xô và ống riêng cho từng ao để tránh mang nước hoặc bùn sang ao khác.",
        "Xem lượng thức ăn còn trong sàng khi [điều chỉnh khẩu phần](/vi/resources/vannamei-feeding-rate). Thức ăn dư làm tăng chất hữu cơ mà vi khuẩn có thể dùng để phát triển.",
        "Vớt tôm chết ngay để tôm khác không ăn phải. Xử lý xa kênh nước theo quy trình của trại và ghi số tôm chết mỗi ngày.",
      ],
      table: {
        compact: true,
        caption: "Bảng phòng EMS / AHPND",
        columns: ["Mục", "Việc cần làm hoặc rủi ro"],
        rows: [
          ["Tôm chết", "Tới 100 phần trăm trong vòng 30 đến 35 ngày sau khi thả"],
          ["Con giống", "Giống SPF và xét nghiệm PCR"],
          ["Chuẩn bị ao", "Phơi khô, bón vôi và khử trùng toàn bộ"],
          ["An toàn sinh học", "Lọc nước cấp và dùng dụng cụ riêng cho từng ao"],
          ["Thức ăn", "Tránh cho ăn dư, theo dõi sàng ăn"],
          ["Tôm chết trong ao", "Vớt ngay và ghi số chết hằng ngày"],
        ],
      },
    },
    {
      heading: "EMS có chữa được không?",
      body: [
        "Chưa có thuốc được chứng minh chữa khỏi EMS/AHPND, vì vậy hãy ngăn lây lan, vớt tôm chết và tăng cường an toàn sinh học.",
        "Nếu nghi có dịch, dừng chuyển nước, tôm và dụng cụ giữa các ao. Không xả nước ao nghi nhiễm thẳng ra kênh chung vì nước có thể mang vi khuẩn sang ao khác.",
        "Nhờ chuyên gia sức khỏe tôm hoặc phòng xét nghiệm kiểm tra mẫu. Trao đổi với chuyên gia về thu hoạch sớm sau khi xem cỡ tôm và nguy cơ lây lan. Khi kết thúc vụ, vệ sinh và khử trùng toàn bộ trước khi thả lại.",
        "Trong Shrimply, ghi số tôm chết hằng ngày theo từng ao và so sánh xu hướng Orson giúp bạn đọc với giờ tôm chết và số đo DO. Số chết tăng vọt trong 30 ngày đầu sau khi thả là lý do để kiểm tra AHPND. Số chết tăng trước bình minh khi DO đo được thấp gợi ý thiếu oxy. Xét nghiệm giúp xác nhận nghi ngờ AHPND.",
      ],
    },
  ],
  example: {
    title: "Ví dụ tính với 100.000 con giống",
    paragraphs: [
      "Nếu bạn thả 100.000 con và EMS/AHPND làm chết 100 phần trăm trong vòng 30 đến 35 ngày sau khi thả, 100.000 × 100 phần trăm = mất 100.000 con. Lô đó không còn tôm để thu hoạch bù chi phí giống và thức ăn đầu vụ.",
      "Kiểm tra sàng ăn và ghi số tôm chết từ tuần đầu. Nếu tôm ăn ít đi hoặc số chết tăng, bạn có thể cách ly ao và gửi mẫu kiểm tra sớm hơn, trước khi thiệt hại tăng.",
    ],
  },
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi số tôm chết hằng ngày, DO và tốc độ tăng trưởng của tôm theo từng ao trong Shrimply, Orson sẽ giúp bạn đọc xu hướng. Dùng thử miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Tôm chết đột ngột đầu vụ có thể do bệnh gì?",
      answer: "Tôm chết đột ngột đầu vụ là lý do để kiểm tra EMS/AHPND. Xem gan tụy, đo DO, dừng chuyển nước và dụng cụ sang ao khác rồi gửi mẫu xét nghiệm.",
    },
    {
      question: "EMS/AHPND có thể làm chết bao nhiêu phần trăm tôm?",
      answer: "EMS/AHPND có thể làm chết tới 100 phần trăm tôm trong vòng 30 đến 35 ngày sau khi thả, vì vậy hãy kiểm tra ngay nếu tôm chết đột ngột đầu vụ.",
    },
    {
      question: "Có phải mọi loại Vibrio đều hại tôm không?",
      answer: "Một số Vibrio vô hại. AHPND do những chủng tiết độc tố đặc hiệu gây ra. Tổng lượng Vibrio cao trong nước hoặc bùn đáy là lý do để kiểm tra ao, nhưng chưa đủ để xác nhận AHPND hoặc bệnh phân trắng.",
    },
    {
      question: "Có thể thả giống ở ao bên cạnh khi có EMS không?",
      answer: "Hoãn thả giống cho đến khi làm rõ nguồn lây, xử lý ao có bệnh, rồi chuẩn bị và khử trùng lại toàn bộ ao.",
    },
  ],
  sources: [
    { ...emsResource.sources[0], title: "Thông tin loài tôm thẻ chân trắng (Penaeus vannamei)" },
    { ...emsResource.sources[1], title: "Hướng dẫn ứng phó AHPND, thời điểm và tỷ lệ chết" },
    { ...emsResource.sources[2], title: "Sổ tay bệnh tôm nuôi số 16, ấn bản thứ ba" },
    { ...emsResource.sources[3], title: "Nghiên cứu Vibrio liên quan đến EMS và AHPND" },
    { ...emsResource.sources[4], title: "Ấn phẩm về sức khỏe thủy sản và bệnh tôm thẻ chân trắng" },
  ],
};
