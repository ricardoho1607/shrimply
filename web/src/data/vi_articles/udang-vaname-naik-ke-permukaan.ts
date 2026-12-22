import type { ResourceArticle } from "../resourceLibrary";
import { shrimpSurfacingResource } from "../shrimpSurfacingResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...shrimpSurfacingResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Vì sao tôm thẻ chân trắng nổi lên mặt nước và bơi ven bờ ao vào buổi sáng?",
  seoTitle: "Tôm thẻ nổi đầu vào buổi sáng: Nguyên nhân",
  description: "Tôm thẻ thường nổi đầu khi DO dưới 3 mg/L. Mục tiêu DO trước bình minh trên 5 mg/L. Bật tất cả quạt nước, hoãn cho ăn, kiểm tra amoniac và sàng ăn trong ao.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Tôm thẻ của bạn nổi lên mặt nước vào buổi sáng thường là do DO trước bình minh giảm xuống dưới 3 mg/L, trong khi mục tiêu là trên 5 mg/L, vì vậy hãy bật tất cả quạt nước và tạm hoãn cho ăn."],
  readTime: "5 phút đọc",
  tags: ["tôm thẻ nổi đầu", "DO trước bình minh", "amoniac", "sục khí"],
  image: { ...shrimpSurfacingResource.image, alt: "Tôm thẻ nổi đầu (udang vaname naik ke permukaan) khi DO dưới 3 mg/L, mục tiêu trước bình minh trên 5 mg/L, bật tất cả quạt nước và hoãn cho ăn" },
  relatedFeature: { label: "Phần Mềm Giám Sát Nước", href: "/vi/features/water-quality-monitoring" },
  keyTakeaways: [
    "Tôm thẻ nổi đầu vào buổi sáng thường gặp khi DO dưới 3 mg/L. Mục tiêu DO trước bình minh trên 5 mg/L, theo dõi sát 4-5 mg/L, dưới 4 mg/L là nguy hiểm.",
    "Bật tất cả quạt nước, hoãn tăng thức ăn và kiểm tra DO cùng amoniac. Giữ NH3-N dưới 0,05 mg/L và TAN dưới 0,5 mg/L.",
    "Nếu nguyên nhân là DO thấp, tôm có thể khá hơn sau khi mặt trời mọc 1-2 giờ. Tôm chết từ 10 con trở lên mỗi ngày trong 3 ngày liên tiếp là ví dụ mốc cảnh báo, cần điều chỉnh theo quy mô ao.",
    "Xi phông đáy ao khi bẩn, thay dần khoảng 10-20% nước nếu cần và an toàn, duy trì độ trong Secchi 30-40 cm.",
  ],
  sections: [
    {
      heading: "Vì sao tôm thẻ nổi lên mặt nước vào buổi sáng?",
      body: [
        "Tôm thẻ của bạn có thể nổi lên mặt nước vào buổi sáng để tìm vùng nước giàu oxy hơn.",
        "Ban ngày, thực vật phù du tạo oxy nhờ quang hợp. Ban đêm quá trình này dừng lại, nhưng tôm, sinh vật phù du và vi khuẩn trong nước và bùn đáy vẫn tiêu thụ oxy để hô hấp. Vì vậy oxy hòa tan (DO) thấp nhất ngay trước bình minh. Nước gần mặt ao và quạt nước có thể giàu oxy hơn ở đáy.",
        "Tôm thẻ thường hoạt động ở đáy ao. Nếu nhiều con bơi chậm ven bờ vào buổi sáng, hãy xem đó là dấu hiệu stress và đo DO ngay.",
      ],
      noteLabel: "Ví dụ tính lượng oxy dự trữ.",
      note: "Giả sử ao chứa 1.000 m³ nước. Khi DO là 5 mg/L, lượng oxy hòa tan là 1.000 m³ × 5 g/m³ = 5.000 g = 5 kg. Khi DO là 3 mg/L, còn 1.000 m³ × 3 g/m³ = 3.000 g = 3 kg. Chênh lệch là 5 - 3 = 2 kg. Đây là ví dụ lượng oxy giảm qua đêm do tôm, sinh vật phù du và vi khuẩn trong nước và bùn đáy hô hấp. Lượng dự trữ nhỏ như vậy giải thích vì sao DO có thể giảm mạnh trước bình minh.",
    },
    {
      heading: "Những nguyên nhân nào khiến tôm bơi ven bờ ao?",
      body: [
        "Nguyên nhân thường gặp nhất vào buổi sáng là DO dưới 3 mg/L, nhưng amoniac, khí độc từ đáy, tảo tàn và vấn đề về mang hoặc nhiễm bệnh cũng có thể khiến tôm bơi ven bờ.",
      ],
      items: [
        "DO thấp. Khi lượng oxy cung cấp không đủ cho sinh khối tôm và nhu cầu oxy ở đáy ao, tôm di chuyển về mặt nước và quạt nước.",
        "Amoniac và hydro sulfua (H2S). Thức ăn dư và bùn đen phân hủy trong điều kiện thiếu oxy có thể giải phóng H2S, còn chất thải phân hủy tạo ra amoniac. Giữ amoniac tự do tính theo NH3-N dưới 0,05 mg/L và tổng nitơ amoniac (TAN) dưới 0,5 mg/L. Cảnh giác khi kết quả đạt hoặc vượt các mốc này.",
        "[Tảo tàn](/vi/resources/plankton-drop-tambak-udang-vaname). Khi tảo chết đột ngột, lượng oxy tạo ra giảm và vi khuẩn tiêu thụ oxy để phân hủy tảo chết.",
        "Nhiễm bệnh hoặc vấn đề về mang. Mang bị tổn thương khiến tôm khó hấp thu oxy. Kiểm tra thêm nếu DO đã cải thiện nhưng tôm vẫn bơi bất thường, đổi màu hoặc chết.",
      ],
    },
    {
      heading: "Làm sao phân biệt các nguyên nhân?",
      body: [
        "Kiểm tra DO trước bình minh và amoniac trước, rồi quan sát khi nào tôm trở về đáy, phản ứng ăn, mùi nước và tình trạng bên ngoài.",
        "Nếu DO thấp là nguyên nhân chính, tôm có thể hoạt động lại và ăn trở lại trong 1-2 giờ sau khi mặt trời mọc, khi DO tăng lên. Dùng thời gian này như dấu hiệu tham khảo và đo lại DO. Amoniac cao hoặc đáy bẩn có thể khiến tôm vẫn bơi bất thường đến trưa, nước có mùi, sàng còn thức ăn. Đốm, đổi màu hoặc số tôm chết tăng có thể báo hiệu vấn đề sức khỏe, cần kỹ thuật viên hoặc phòng xét nghiệm kiểm tra.",
        "Đối chiếu với [mốc chất lượng nước](/vi/resources/vannamei-water-quality-parameters). Đo TAN, pH, nhiệt độ và độ mặn trên cùng mẫu và thời điểm để tính NH3-N đúng đơn vị. Ghi lại [số tôm chết mỗi ngày](/vi/resources/shrimp-mortality-tracking).",
      ],
      table: {
        compact: true,
        caption: "Bảng dấu hiệu nguy hiểm khi tôm nổi đầu",
        columns: ["Dấu hiệu hoặc thông số", "Mục tiêu hoặc bình thường", "Cảnh báo và hành động"],
        rows: [
          ["DO trước bình minh", "Trên 5 mg/L", "Theo dõi sát 4-5 mg/L, dưới 4 mg/L nguy hiểm, thường nổi đầu dưới 3 mg/L"],
          ["Amoniac", "NH3-N dưới 0,05 mg/L, TAN dưới 0,5 mg/L", "Cảnh giác khi đạt hoặc vượt các mốc này"],
          ["Hành vi buổi sáng", "Hoạt động ở đáy", "Bơi chậm ven bờ hoặc mặt nước"],
          ["Cải thiện sau khi mặt trời mọc", "Có thể khá hơn trong 1-2 giờ nếu do DO thấp", "Vẫn bơi bất thường đến trưa, kiểm tra amoniac, đáy ao và sức khỏe"],
          ["Tôm chết mỗi ngày", "Theo mức thông thường của ao", "Cảnh giác từ 10 con trở lên mỗi ngày trong 3 ngày liên tiếp, ví dụ mốc tùy quy mô ao"],
          ["Hành động", "Đủ sục khí và theo dõi sàng ăn", "Tăng tối đa sục khí, hoãn cho ăn, kiểm tra DO và amoniac"],
        ],
      },
    },
    {
      heading: "Cần làm gì khi tôm nổi lên mặt nước?",
      body: ["Bật ngay tất cả quạt nước có thể vận hành an toàn, hoãn cho ăn và đo DO cùng amoniac trong ao của bạn."],
      ordered: true,
      items: [
        "Kiểm tra để [tất cả quạt nước](/vi/resources/kincir-air-aerasi-tambak-udang-vaname) hoạt động. Đo lại DO tại nhiều vị trí và độ sâu, kể cả gần đáy.",
        "Hoãn tăng [khẩu phần thức ăn](/vi/resources/vannamei-feeding-rate). Giảm hoặc bỏ cữ sáng đến khi DO hồi phục, tôm hoạt động bình thường và [sàng ăn](/vi/resources/feed-tray-observations) hết thức ăn. Thức ăn dư phân hủy làm tăng nhu cầu oxy.",
        "Kiểm tra DO trước bình minh và amoniac. Nếu đáy ao bẩn, xi phông bùn nhẹ nhàng để tránh khuấy cặn.",
        "Nếu cần và có nguồn nước thay an toàn, đã lọc, có nhiệt độ, pH và độ mặn tương đương, thay dần khoảng 10-20% nước theo kết quả đo. Tránh thay toàn bộ. Nếu nghi nhiễm bệnh, cách ly ao và hỏi kỹ thuật viên trước khi xả nước.",
        "Liên hệ kỹ thuật viên ngay nếu DO vẫn thấp, tôm tiếp tục nổi đầu, có triệu chứng bên ngoài hoặc số tôm chết tăng. Đừng chờ đến mốc chết nêu trên.",
      ],
    },
    {
      heading: "Làm sao ngăn tôm nổi đầu mỗi buổi sáng?",
      body: [
        "Tăng sục khí ban đêm khi tảo dày hoặc trời nhiều mây, mưa, điều chỉnh mật độ thả theo khả năng sục khí và ghi DO trước bình minh mỗi ngày.",
        "Kiểm tra [màu và độ trong của nước](/vi/resources/shrimp-pond-water-colour-algae). Mục tiêu độ trong Secchi 30-40 cm khi nước có màu do tảo; nước đậm màu với Secchi dưới 30 cm có thể cảnh báo tảo nở hoa. Mây làm giảm quang hợp nên lượng oxy dự trữ ban đêm có thể ít hơn.",
        "Dùng mốc vận hành 1 HP sục khí cho mỗi 125-250 kg sinh khối đỉnh, điều chỉnh theo hiệu suất quạt và DO thực đo. Chuẩn bị sục khí dự phòng, xi phông định kỳ, kiểm tra sàng để tránh dư thức ăn và so sánh [xu hướng chất lượng nước](/vi/resources/water-quality-trends) mỗi sáng để phát hiện DO giảm sớm.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi DO trước bình minh, amoniac, quan sát sàng ăn và số tôm chết mỗi ngày theo từng ao trong Shrimply, cùng pH, màu nước và độ trong Secchi. So sánh với 3-5 ngày trước đó. Orson giúp bạn đọc xu hướng để nhận ra DO trước bình minh giảm dần trước khi tôm nổi đầu. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Tôm nổi đầu có phải luôn do DO thấp?", answer: "Không phải lúc nào cũng vậy. Amoniac, H2S, tảo tàn và vấn đề về mang hoặc nhiễm bệnh cũng có thể khiến tôm ven bờ. Kiểm tra DO và amoniac, rồi quan sát phản ứng của tôm." },
    { question: "Khi nào nên bật quạt nước sớm hơn?", answer: "Trước bình minh, đặc biệt vào đêm nhiều mây, mưa hoặc khi tảo dày. Theo dõi DO và tăng sục khí khi cần." },
    { question: "Có thể cho ăn như bình thường không?", answer: "Hoãn tăng thức ăn, giảm hoặc bỏ cữ sáng đến khi DO hồi phục, tôm hoạt động bình thường và sàng ăn hết thức ăn." },
    { question: "Những chỉ số nào là dấu hiệu nguy hiểm?", answer: "DO dưới 4 mg/L đã nguy hiểm và tôm thường nổi đầu dưới 3 mg/L. Cảnh giác khi NH3-N đạt hoặc vượt 0,05 mg/L và TAN đạt hoặc vượt 0,5 mg/L. Tôm chết từ 10 con trở lên mỗi ngày trong 3 ngày liên tiếp là ví dụ mốc cảnh báo, tùy quy mô ao." },
    { question: "Mục tiêu DO trước bình minh là bao nhiêu?", answer: "Mục tiêu DO trước bình minh trên 5 mg/L. Theo dõi sát 4-5 mg/L, dưới 4 mg/L là nguy hiểm, dưới 3 mg/L thường gặp tôm nổi đầu." },
  ],
};
