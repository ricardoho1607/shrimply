import type { ResourceArticle } from "../resourceLibrary";
import { vannameiSeedSelectionBase } from "../vannameiSeedSelection";
import { defaultResourceAuthorVI } from "./metadata";

const quickAnswer = "Tôm giống thẻ chân trắng tốt là tôm SPF (sạch các mầm bệnh cụ thể) ở giai đoạn PL10-PL12, dài ít nhất 0,8 cm, bơi khỏe và đồng đều.";

export const article: ResourceArticle = {
  ...vannameiSeedSelectionBase("/vi", "Cận cảnh tôm thẻ chân trắng hậu ấu trùng trong hộp lấy mẫu trong suốt"),
  section: "Quản lý trang trại",
  label: "Tôm giống thẻ chân trắng",
  title: "Làm sao chọn tôm giống thẻ chân trắng tốt?",
  seoTitle: "Cách chọn tôm giống thẻ chân trắng: SPF và PL10",
  description: "Chọn tôm giống thẻ chân trắng SPF ở giai đoạn PL10-PL12, dài ít nhất 0,8 cm, bơi khỏe và đồng đều, rồi thuần nhiệt độ và độ mặn từ từ 2-3 giờ trước khi thả.",
  quickAnswer,
  intro: "Trong Shrimply, lưu tên trại giống và giai đoạn PL khi bắt đầu vụ nuôi của ao, rồi ghi chiều dài tôm giống và thời gian thuần nước vào ghi chú vận hành trong nhật ký chất lượng nước. Theo dõi tỷ lệ sống ước tính và tăng trưởng qua lấy mẫu để sớm nhận ra lô giống nào chậm phát triển.",
  readTime: "Đọc trong 3 phút",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả và thẩm định chuyên môn",
  relatedFeature: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm thẻ chân trắng" },
  takeaways: [
    "Hỏi giấy chứng nhận của trại giống và kết quả PCR của đúng lô bạn mua.",
    "Đo nhiệt độ và độ mặn của nước vận chuyển và nước ao trước khi thả.",
  ],
  keyTakeaways: [
    "Khi chọn tôm giống thẻ chân trắng, chọn tôm SPF bơi khỏe, đồng đều, ở giai đoạn PL10–PL12 và dài ít nhất 0,8 cm.",
    "Yêu cầu giấy chứng nhận của trại giống và kết quả PCR đúng lô bạn mua vì tôm trông khỏe vẫn có thể mang mầm bệnh.",
    "Cân bằng dần nhiệt độ và độ mặn trước khi thả. Dự trù 2–3 giờ nếu nước vận chuyển và nước ao chênh lệch ít.",
    "Ghi nguồn giống, giai đoạn PL và thời gian thuần nước cho từng ao trong Shrimply.",
  ],
  sections: [
    {
      heading: "Tôm giống SPF là gì?",
      body: [
        "Tôm giống SPF được sinh ra từ đàn bố mẹ đã được kiểm tra sạch các mầm bệnh cụ thể, và lô giống được xét nghiệm PCR.",
        "Trạng thái SPF cho biết những mầm bệnh nào được theo dõi ở đàn bố mẹ. Tôm giống bán không có giấy tờ có thể trông giống hệt vì bạn không thể nhìn màu sắc hay cách bơi để biết có mầm bệnh hay không. Hỏi giấy chứng nhận của trại giống và phiếu kết quả PCR cho đúng lô bạn định mua. Kiểm tra ngày, mã lô và danh sách mầm bệnh đã xét nghiệm. PCR tìm vật liệu di truyền của mầm bệnh cần kiểm tra, nên kết quả áp dụng cho mẫu và các mầm bệnh đã xét nghiệm.",
        "Kiểm tra phiếu PCR của lô giống có xét nghiệm [vi rút đốm trắng (WSSV)](/vi/resources/white-spot-syndrome-virus-shrimp) hay không.",
        "[Bệnh EHP ở tôm thẻ chân trắng là gì?](/vi/resources/ehp-shrimp-disease)",
        "[Bệnh TDSD ở tôm thẻ chân trắng là gì và phòng bệnh thế nào?](/vi/resources/penyakit-tdsd-udang-vaname)",
      ],
    },
    {
      heading: "Tôm giống cỡ nào thì thả được?",
      body: [
        "Thả tôm giống PL10-PL12 dài ít nhất 0,8 cm.",
        "PL là hậu ấu trùng, giai đoạn sau ấu trùng. Số đi kèm cho biết số ngày từ khi tôm bước vào giai đoạn này. Tôm quá non hoặc quá nhỏ khó giữ cân bằng muối trong cơ thể khi chuyển sang nguồn nước khác. Tôm dễ bị sốc hơn lúc vận chuyển và khi vào ao, nên tỷ lệ sống có thể thấp hơn. Sau khi kiểm tra giai đoạn PL và chiều dài, hãy tính [mật độ thả](/vi/resources/vannamei-stocking-density) phù hợp với sức tải của ao.",
      ],
    },
    {
      heading: "Tôm giống thẻ chân trắng khỏe có dấu hiệu gì?",
      body: [
        "Tôm giống khỏe bơi ngược dòng tích cực, có kích cỡ đồng đều và thân trong, không dị hình.",
        "Lấy mẫu ở trại giống hoặc từ túi khi tôm đến ao. Dùng vật chứa trong suốt để xem các dấu hiệu sau.",
      ],
      items: [
        "Tạo dòng nước nhẹ. Xem tôm có chủ động bơi ngược dòng không.",
        "So chiều dài. Phần lớn tôm trong mẫu nên có kích cỡ gần bằng nhau.",
        "Xem màu thân. Chọn tôm có thân trong, không có vùng trắng đục.",
        "Xem ruột. Ruột nhìn thấy có thức ăn cho biết tôm vừa ăn.",
        "Xem hình dáng. Kiểm tra xem tôm có đuôi cong hoặc dị hình khác không.",
      ],
    },
    {
      heading: "Làm sao thuần nước cho tôm giống trước khi thả?",
      body: [
        "Cân bằng dần nhiệt độ và độ mặn trong 2-3 giờ trước khi thả tôm giống xuống ao.",
        "Thay đổi đột ngột khiến tôm khó giữ cân bằng nước và muối trong cơ thể. Đo [nhiệt độ và độ mặn](/vi/resources/vannamei-water-quality-parameters) của nước ao và nước vận chuyển. Dùng 2-3 giờ để ước tính khi chênh lệch nhỏ. Nếu chênh lệch lớn, thống nhất thời gian thuần lâu hơn với trại giống trước khi vận chuyển.",
      ],
      ordered: true,
      items: [
        "Thả nổi túi còn kín ở chỗ râm đến khi nhiệt độ nước trong túi gần bằng nước ao. Dùng nhiệt kế để kiểm tra.",
        "Chuyển tôm sang vật chứa thuần nước có sục khí. Thêm nước ao từng ít một và đo độ mặn cho đến khi gần bằng nước ao.",
        "Khi nhiệt độ và độ mặn đã gần bằng nước ao và tôm vẫn bơi khỏe, từ từ thả tôm.",
      ],
    },
    {
      heading: "Kiểm tra trước khi mua và thả",
      body: [],
      table: {
        caption: "Bảng tiêu chí tôm giống thẻ chân trắng tốt",
        compact: true,
        columns: ["Tiêu chí", "Điểm cần kiểm tra"],
        rows: [
          ["Tình trạng sức khỏe", "SPF + xét nghiệm PCR"],
          ["Giai đoạn thả", "PL10-PL12"],
          ["Chiều dài tối thiểu", "0,8 cm"],
          ["Ngoại hình", "Bơi khỏe, đồng đều, thân trong, không dị hình"],
          ["Thuần nước", "2-3 giờ (cân bằng dần nhiệt độ và độ mặn)"],
        ],
      },
    },
    {
      heading: "Ghi lại với Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Ghi nguồn giống, giai đoạn PL và thời gian thuần nước cho từng ao trong [Shrimply](/vi/vannamei-shrimp-farming-app), rồi dùng Orson để đọc xu hướng. [Dùng thử miễn phí cho tối đa 10 ao](/pricing).",
      ],
    },
  ],
  faqs: [
    {
      question: "Tôm giống thẻ chân trắng giá bao nhiêu?",
      answer: "Giá thay đổi theo mùa và theo trại giống. Hỏi giá hiện tại trực tiếp tại trại giống vào ngày mua.",
    },
    {
      question: "Có thể thả tôm giống dưới PL10 không?",
      answer: "Tôm giống dưới PL10 dễ bị sốc hơn. PL10-PL12 là giai đoạn nên thả.",
    },
    {
      question: "Cần kiểm tra gì khi tôm giống đến ao?",
      answer: "Kiểm tra tôm có bơi khỏe và đồng đều về kích cỡ không, rồi cân bằng nhiệt độ và độ mặn bằng cách thuần nước trong 2-3 giờ trước khi thả.",
    },
  ],
};
