import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI } from "./metadata";
import { defaultResourceAuthorID } from "../id_articles/metadata";

export const article: ResourceArticle = {
  slug: "vannamei-stocking-density",
  section: "Quản lý trang trại",
  label: "Mật độ thả giống",
  author: { ...defaultResourceAuthorVI, name: defaultResourceAuthorID.name, type: "Organization" },
  authorHref: "/vi/about",
  title: "Nên thả bao nhiêu tôm thẻ chân trắng mỗi m² và m³?",
  seoTitle: "Mật độ thả tôm thẻ chân trắng theo m² và m³",
  description: "Tính mật độ thả tôm thẻ chân trắng theo m² và m³ cho ao của bạn. Dùng công cụ tính số giống cần đặt, dự phòng 5%, sinh khối thu hoạch và công suất quạt nước.",
  quickAnswerLabel: "Trả lời nhanh",
  readTime: "8 phút đọc",
  tags: [
    "mật độ thả tôm thẻ chân trắng per m2",
    "mật độ thả tôm thẻ",
    "mật độ thả giống tôm",
    "số lượng tôm trên mét vuông",
    "PL trên m2",
    "mật độ nuôi tôm thâm canh",
    "mật độ nuôi bán thâm canh",
    "mật độ nuôi tôm siêu thâm canh",
    "thả bao nhiêu con tôm một mét vuông",
    "công cụ tính mật độ thả tôm thẻ",
  ],
  publishedAt: "2026-08-29",
  updatedAt: "2026-12-16",
  image: {
    src: "/resources/images/vannamei-density-pondlight.jpg",
    alt: "Mật độ của bốn mô hình và công thức tính PL theo m² và m³",
    width: 1672,
    height: 941,
  },
  relatedFeature: { label: "Phần mềm Quản lý Tăng trưởng & Lấy mẫu Tôm", href: "/vi/features/growth-sampling" },
  relatedLinks: [],
  takeaways: [
    "Mật độ thả tôm thẻ chân trắng từ 5-15 PL/m² ở ao quảng canh đến 150-300+ PL/m² ở bể siêu thâm canh, với giới hạn phụ thuộc vào khả năng cấp khí, khoảng 1 HP cho 125-250 kg sinh khối tối đa.",
  ],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Chọn mật độ thả tôm thẻ theo mô hình và dự trù khoảng 1 HP cho 125-250 kg sinh khối tối đa.",
    "Chỉ cộng 5% khi đặt giống. Dùng SR để dự tính thu hoạch.",
    "Lấy mật độ (PL/m²) chia cho độ sâu trung bình của nước (m) để ra PL/m³. Ví dụ, 100 PL/m² ÷ 1,2 m ≈ 83 PL/m³.",
    "Khi DO gần sáng dưới 4,0 mg/L, tăng cấp khí và giảm 15-25% thức ăn.",
  ],
  sections: [
    {
      heading: "Mỗi mô hình nên thả bao nhiêu tôm?",
      body: [
        "Ao quảng canh thả 5-15 PL/m², bán thâm canh 20-50 PL/m², thâm canh 60-150 PL/m² và siêu thâm canh 150-300+ PL/m².",
        "PL là tôm giống ở giai đoạn hậu ấu trùng. Bạn chọn dòng phù hợp với thiết bị có thể chạy suốt đêm. Năng suất chỉ để tham khảo. Tính riêng lượng oxy tinh khiết cần bổ sung ngoài công suất quạt nước.",
      ],
      table: {
        columns: ["Mô hình nuôi", "Mật độ thả (PL/m²)", "Hạ tầng ao & Công suất quạt khí", "Sinh khối mục tiêu (kg/m²)", "Năng suất thu hoạch phổ biến"],
        rows: [
          ["Quảng canh cải tiến", "5-15 PL/m²", "Ao đất lớn/rừng ngập mặn. thay nước tự nhiên theo thủy triều. sục khí 0-2 HP", "0,1-0,4 kg/m²", "1,0-3,5 tấn / ha"],
          ["Bán thâm canh", "20-50 PL/m²", "Ao đất đầm nén kỹ. quạt nước cơ học (20-96 HP/ha). thức ăn công nghiệp hoàn toàn", "0,5-1,2 kg/m²", "5,0-11,0 tấn / ha"],
          ["Thâm canh (Intensive)", "60-150 PL/m²", "Lót bạt nhựa HDPE toàn phần. hố xi-phông đáy rốn ao. quạt nước chuyên dụng (48-200 HP/ha)", "1,2-2,5 kg/m²", "12,0-25,0 tấn / ha"],
          ["Siêu thâm canh (Super-intensive)", "150-300+ PL/m²", "Bể tròn lót bạt HDPE/bê tông. sục khí oxy tinh khiết + đĩa sục khí micro-pore. xi-phông rốn ao xả đáy hàng ngày. Mức tham chiếu cho sục khí cơ học: 120-640+ HP/ha", "3,0-8,0+ kg/m²", "30,0-80,0+ tấn / ha"],
        ],
      },
    },
    {
      heading: "Tính số tôm giống cần thả thế nào?",
      body: [
        "Số giống thả (PL) = diện tích mặt nước (m²) × mật độ thả (PL/m²).",
        "Ví dụ, 2.500 m² × 100 PL/m² = 250.000 PL. Chỉ cộng 5% dự phòng hao hụt khi vận chuyển và thuần giống, tức đặt 262.500 PL. Mục tiêu thả vẫn là 250.000 PL.",
        "Đừng chia số giống thả cho tỷ lệ sống (SR). Bạn sẽ thả quá dày ngay từ đầu để bù cho hao hụt có thể không xảy ra. Chỉ dùng SR để dự tính thu hoạch.",
        "Với SR 75%, 250.000 × 75% = 187.500 con khi thu. Nếu khối lượng trung bình (ABW) là 20 g, sinh khối = 187.500 × 20 g ÷ 1.000 = 3.750 kg. Dự trù 15-30 HP.",
      ],
      calculator: true,
    },
    {
      heading: "Tính mật độ thả theo m³ cho bể tròn thế nào?",
      body: [
        "Lấy mật độ (PL/m²) chia cho độ sâu trung bình của nước (m) để ra PL/m³. Ví dụ, 100 PL/m² ÷ 1,2 m ≈ 83 PL/m³.",
        "Đo mực nước thực tế, đừng lấy chiều cao thành bể. Thể tích nước bể tròn đáy phẳng (m³) = π × bán kính (m) × bán kính (m) × độ sâu nước (m). Nước càng sâu thì cùng số tôm càng có nhiều nước hơn.",
        "Riêng [bể tròn biofloc](/vi/resources/bioflok-udang-vaname-tambak-bundar) có mức tham khảo 100-200 PL/m³. Số giống thả = thể tích nước (m³) × mật độ (PL/m³). Ví dụ, 100 m³ × 100 PL/m³ = 10.000 PL. Cộng 5% khi đặt mua thành 10.500 PL.",
      ],
    },
    {
      heading: "Điều gì giới hạn mật độ thả?",
      body: [
        "Khả năng cấp khí và loại bỏ bùn quyết định sức tải của ao, tức tổng khối lượng tôm mà ao nuôi được trong khi vẫn giữ chất lượng nước và tốc độ tăng trưởng.",
        "Ban đêm tảo ngừng tạo oxy nhưng tôm, tảo và vi khuẩn vẫn hô hấp. Phân và thức ăn thừa lắng thành bùn. Vi khuẩn phân hủy chất thải, tiêu thụ oxy và giải phóng amoniac. Kiểm tra [chất lượng nước](/vi/resources/vannamei-water-quality-parameters) sát đáy trước bình minh khi oxy hòa tan (DO) thường thấp nhất.",
        "Ao 2.000 m² của Ricardo dùng 16 HP và thu 2 tấn, tương đương 1 kg/m², 80 HP/ha và 1 HP cho 125 kg. Lấy sinh khối tối đa (kg) lần lượt chia cho 250 và 125 để ước tính khoảng công suất.",
        "[Ao nuôi tôm thẻ chân trắng cần bao nhiêu máy quạt nước?](/vi/resources/kincir-air-aerasi-tambak-udang-vaname)",
        "So sánh hai phép tính. Với 100 PL/m² × 50% SR × 15 g bạn có 0,75 kg/m². Với 80 PL/m² × 85% SR × 25 g bạn có 1,70 kg/m². Thả ít hơn vẫn có thể tạo sinh khối cao hơn gấp đôi nếu nhiều tôm sống và lớn hơn.",
      ],
      table: {
        columns: ["Tổng sinh khối tôm (kg)", "Mật độ sinh khối (Ao 2.500 m²)", "Công suất quạt tối thiểu (1 HP / 250 kg)", "Công suất quạt khuyến nghị (1 HP / 125 kg)", "Kiểm soát bùn đáy & Quy trình vận hành"],
        rows: [
          ["1.000 kg", "0,40 kg/m²", "4 HP", "8 HP", "Đáy ao sạch. quá trình khoáng hóa tự nhiên diễn ra tốt. quạt nước chạy ngắt quãng."],
          ["2.000 kg", "0,80 kg/m²", "8 HP", "16 HP", "Bắt đầu tích tụ chất thải hữu cơ ở tâm ao. quạt nước vận hành xuyên suốt đêm."],
          ["3.500 kg", "1,40 kg/m²", "14 HP", "28 HP", "Tải lượng hữu cơ cao. bắt buộc xả hố xi-phông định kỳ. quạt nước chạy 100% công suất từ nửa đêm."],
          ["5.000 kg", "2,00 kg/m²", "20 HP", "40 HP", "Tiệm cận giới hạn sức tải ao thâm canh. bắt buộc lót bạt HDPE và hút xi-phông đáy hàng ngày."],
          ["7.500 kg+", "3,00+ kg/m²", "30+ HP", "60+ HP", "Tải lượng siêu thâm canh. bắt buộc cấp oxy tinh khiết/ống sục venturi và hệ thống máy phát điện dự phòng tự động."],
        ],
      },
    },
    {
      heading: "Người mới nên thả mật độ bao nhiêu?",
      body: [
        "Hãy bắt đầu ở mức thấp nhất của mô hình, chẳng hạn 20 PL/m² cho ao bán thâm canh. Mức 14 PL/m² trong [ví dụ tính vốn](/vi/resources/modal-budidaya-udang-vaname) chỉ là giả định cho ao 500 m², không phải quy tắc cho người mới.",
        "Xem [hướng dẫn vụ đầu](/vi/resources/cara-budidaya-udang-vaname-pemula) và chạy thử quạt, máy phát dự phòng cùng hệ thống xả khi [chuẩn bị ao](/vi/resources/persiapan-tambak-udang-vaname). Trước khi đặt, [kiểm tra tôm giống](/vi/resources/cara-memilih-benur-vaname), giấy chứng nhận SPF và kết quả thử sức chịu đựng tại trại giống.",
      ],
    },
    {
      heading: "Dấu hiệu nào cho thấy thả quá dày và cần làm gì?",
      body: [
        "Nếu DO gần sáng dưới 4,0 mg/L, tăng cấp khí ngay, đo lại DO và giảm 15-25% thức ăn. Tôm thiếu oxy ăn ít, thức ăn dư làm tăng lượng chất hữu cơ vi khuẩn phải phân hủy.",
        "Đo DO sát đáy hằng ngày lúc 04:00-05:30 rồi so với buổi chiều. Tôm tụ gần quạt, bọt nâu lâu tan, mang bẩn hay vỏ mềm đều cần kiểm tra thêm trước khi kết luận ao quá tải.",
        "Mỗi tuần lấy mẫu xem độ phân đàn và [tăng trưởng](/vi/resources/vannamei-growth-chart). Chú ý nếu tăng trọng bình quân ngày (ADG) dưới 0,15 g/ngày sau ngày 50 dù sàng hết thức ăn. Ước tính SR quá cao dễ dẫn đến cho ăn dư. Kiểm tra số tôm trong chài và thức ăn thừa.",
        "Đo tổng nitơ amoni (TAN) và nitrit nếu bùn đen hôi lan ra vùng cho ăn. Đánh giá TAN trên 1,0 mg/L cùng pH và nhiệt độ. Giảm 15-25% thức ăn nếu nitrit (NO₂-N) trên 0,5 mg/L. Chỉnh dòng nước gom bùn về hố giữa ao và hút bùn.",
        "Ngay ngày 30 hãy tính tải cho ngày 80. Nếu vượt 250 kg/HP, xử lý trước khi DO giảm. Nếu tôm phân đàn ngay trong 14 ngày đầu, kiểm tra thêm chất lượng giống và nhật ký thuần giống.",
        "Khi đạt gần 85% sức tải theo công suất cấp khí, lên kế hoạch [thu tỉa](/vi/resources/kapan-panen-udang-vaname) 20-35% sinh khối, đợi DO ổn định trở lại rồi bắt tôm lớn trước. Cách này giảm nhu cầu oxy và thức ăn. Đừng thả bù, tăng thức ăn hay bón phân đạm để chạy theo mục tiêu. Gọi kỹ thuật viên nếu DO vẫn thấp hoặc tôm tiếp tục chết.",
      ],
    },
    {
      heading: "Chuẩn bị vụ sau thế nào?",
      body: [
        "So sánh sinh khối tối đa và DO gần sáng giữa các vụ trước khi tăng mật độ. Cân nhắc giảm 20-30% mật độ khi trời mưa lạnh làm giảm ánh sáng và nước phân tầng. Ương PL10-PL12 trong bể sục khí 18-25 ngày đến 0,5-1,0 g có thể rút ngắn thời gian nuôi thương phẩm.",
      ],
    },
  ],
  checklist: [],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi mật độ thả, kết quả lấy mẫu, DO gần sáng và sinh khối từng ao trong Shrimply. Orson giúp bạn đọc xu hướng khi sinh khối tăng và DO giảm. Miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Mỗi mô hình nên thả bao nhiêu tôm?",
      answer: "Ao quảng canh thả 5-15 PL/m², bán thâm canh 20-50 PL/m², thâm canh 60-150 PL/m² và siêu thâm canh 150-300+ PL/m².",
    },
    {
      question: "Ao thâm canh nên thả bao nhiêu PL/m²?",
      answer: "Khoảng thâm canh là 60-150 PL/m². Nếu hạn chế cấp khí, cân nhắc phần thấp của khoảng này, 60-100 PL/m².",
    },
    {
      question: "Tính số tôm giống cần thả thế nào?",
      answer: "Ví dụ, 2.500 m² × 100 PL/m² = 250.000 PL. Chỉ cộng 5% dự phòng hao hụt khi vận chuyển và thuần giống, tức đặt 262.500 PL. Mục tiêu thả vẫn là 250.000 PL.",
    },
    {
      question: "Tính mật độ thả theo m³ cho bể tròn thế nào?",
      answer: "Lấy mật độ (PL/m²) chia cho độ sâu trung bình của nước (m) để ra PL/m³. Ví dụ, 100 PL/m² ÷ 1,2 m ≈ 83 PL/m³.",
    },
    {
      question: "Điều gì giới hạn mật độ thả?",
      answer: "Khả năng cấp khí và loại bỏ bùn quyết định sức tải của ao, tức tổng khối lượng tôm mà ao nuôi được trong khi vẫn giữ chất lượng nước và tốc độ tăng trưởng.",
    },
    {
      question: "Cần bao nhiêu công suất quạt nước?",
      answer: "Dự trù 1 HP cho 125-250 kg sinh khối tối đa. Với 4.000 kg cần 16-32 HP, với 2.000 kg cần 8-16 HP.",
    },
    {
      question: "Thả dày có làm tôm chậm lớn không?",
      answer: "Có thể vì tôm cạnh tranh thức ăn. Ở 100-120 PL/m², kiểm tra xem ADG có giảm 15-25% so với vụ tương tự trước khi nhắm cỡ 30 con/kg. Mức giảm không cố định.",
    },
    {
      question: "Ao đất khác ao lót HDPE thế nào?",
      answer: "Ví dụ, so sánh 30-50 PL/m² ở ao đất bán thâm canh với 80-150 PL/m² ở ao HDPE thâm canh. Hố xả giữa ao giúp gom bùn nhưng vẫn cần kiểm tra công suất cấp khí.",
    },
    {
      question: "Khi nào nên thu tỉa?",
      answer: "Cân nhắc thu 20-35% sinh khối khi gần 85% sức tải cấp khí hoặc DO gần sáng dưới 4,0 mg/L sau ngày 65. Luôn khôi phục DO trước khi thu ở mọi giai đoạn.",
    },
  ],
  sources: [
    {
      title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices for Vannamei and Tiger Shrimp",
      publisher: "MPEDA",
      url: "https://mpeda.gov.in/?page_id=728",
    },
  ],
};
