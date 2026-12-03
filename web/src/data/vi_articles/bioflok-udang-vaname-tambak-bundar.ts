import type { ResourceArticle } from "../resourceLibrary";
import { bioflocRoundTankImage, bioflocRoundTankSlug, bioflocRoundTankSources, bioflocStockingRange } from "../bioflocRoundTank";

const density = `${bioflocStockingRange} con/m³`;
const title = "Biofloc cho tôm thẻ chân trắng trong bể tròn HDPE";

export const article: ResourceArticle = {
  slug: bioflocRoundTankSlug,
  section: "Tăng trưởng & Mật độ thả",
  label: "Tăng trưởng & Mật độ thả",
  title,
  seoTitle: title,
  heading: "Nuôi tôm thẻ chân trắng bằng biofloc trong bể tròn HDPE thế nào?",
  description: `Khi mới nuôi tôm thẻ chân trắng bằng biofloc trong bể tròn HDPE, thả ${density}, sục khí 24 giờ, dùng cống giữa và dùng mật rỉ để giữ tỷ lệ C:N phù hợp.`,
  quickAnswer: `Nếu mới nuôi tôm thẻ chân trắng bằng biofloc trong bể tròn HDPE, bạn có thể lấy ${density} làm mốc ban đầu khi có sục khí mạnh 24 giờ, điện dự phòng và cống giữa.`,
  image: bioflocRoundTankImage,
  imageBeforeQuickAnswer: true,
  readTime: "4 phút đọc",
  publishedAt: "2026-12-03",
  author: {
    type: "Organization",
    name: "Đội ngũ Kỹ thuật Shrimply",
    role: "Vận hành và dữ liệu nuôi trồng thủy sản",
    bio: "Đội ngũ Shrimply viết hướng dẫn thực hành cho người nuôi tôm.",
  },
  authorBlockLabel: "Tác giả và thẩm định chuyên môn",
  relatedFeature: { href: "/vi/resources/vannamei-water-quality-parameters", label: "chỉ tiêu chất lượng nước nuôi tôm thẻ" },
  relatedLinks: [],
  takeaways: [],
  keyTakeaways: [
    "Nếu mới nuôi tôm thẻ chân trắng bằng biofloc, lấy mật độ 100 đến 200 con/m³ làm mốc ban đầu. Bể tròn chứa 100 m³ nước thả được 10.000 con giống ở mật độ 100 con/m³ hoặc 20.000 con ở mật độ 200 con/m³.",
    "Sục khí 24 giờ mỗi ngày và chuẩn bị điện dự phòng. Cần giữ floc lơ lửng vì khi ngừng sục khí, floc có thể lắng, oxy giảm nhanh và amoniac có thể tăng.",
    "Dùng mật rỉ đường để điều chỉnh tỷ lệ carbon trên nitơ (C:N) theo kết quả theo dõi. Floc giúp xử lý amoniac trong bể nên ít phải thay nước.",
    "Dòng nước xoay đều trong bể tròn HDPE đưa chất thải về giữa để dễ xả qua cống giữa.",
  ],
  sections: [
    {
      heading: "Biofloc cho tôm thẻ chân trắng là gì?",
      body: [
        "Biofloc là cách nuôi điều chỉnh tỷ lệ carbon trên nitơ (C:N) để vi khuẩn dùng amoniac tạo thành các cụm vi sinh (floc), nhờ vậy bể của bạn ít phải thay nước.",
        "Mật rỉ cung cấp carbon cho vi khuẩn dị dưỡng, tức vi khuẩn sống nhờ chất hữu cơ. Chúng dùng carbon để lấy năng lượng và nitơ từ amoniac để tạo protein tế bào. Nếu thiếu carbon, quá trình này chậm lại và amoniac có thể tích tụ làm tôm bị stress.",
        "Tôm của bạn có thể ăn một phần floc làm thức ăn bổ sung. Dựa vào kết quả đo amoniac và tình trạng floc để quyết định khi nào thêm mật rỉ, vì vi khuẩn phát triển cũng tiêu thụ oxy.",
      ],
    },
    {
      heading: "Vì sao bể tròn HDPE phù hợp với biofloc?",
      body: [
        "Cống giữa trong bể tròn HDPE giúp bạn xả chất thải đọng dưới đáy, còn lớp bạt HDPE dễ vệ sinh giữa các vụ.",
        "Dòng nước xoay đều đưa chất thải lắng về giữa bể. Thành tròn loại bỏ các góc dễ đọng bùn, nhưng chỗ dòng yếu vẫn có thể tích cặn. Làm đáy dốc về giữa, bố trí các điểm sục khí đều và chuẩn bị máy phát điện dự phòng.",
      ],
    },
    {
      heading: "Người mới nên thả tôm biofloc ở mật độ bao nhiêu?",
      body: [
        `Dùng ${density} làm mốc ban đầu và chọn mức thấp cho vụ đầu sau khi chạy thử sục khí và điện dự phòng.`,
        "Ví dụ với thể tích nước 100 m³: 100 m³ × 100 con/m³ = 10.000 tôm giống, còn 100 m³ × 200 con/m³ = 20.000 tôm giống.",
        "Nếu cỡ tôm, tỷ lệ sống và lượng thức ăn mỗi con như nhau, gấp đôi số tôm có thể khiến lượng oxy tôm dùng và tải amoniac từ tôm cùng thức ăn gần gấp đôi. Floc cũng góp phần vào tổng nhu cầu oxy. Chuẩn bị sục khí và điện dự phòng đủ cho tải cao hơn trước khi tăng số tôm thả.",
        "Mật độ cao làm oxy có thể giảm và amoniac có thể tăng nhanh hơn, nên bạn có ít thời gian xử lý. Đo oxy hòa tan (DO) trước bình minh cùng các [chỉ tiêu chất lượng nước nuôi tôm thẻ](/vi/resources/vannamei-water-quality-parameters). Hướng dẫn [mật độ thả tôm thẻ](/vi/resources/vannamei-stocking-density) giải thích mối liên hệ giữa số tôm giống, sinh khối và khả năng sục khí.",
      ],
    },
    {
      heading: "Điều quan trọng nhất khi sục khí trong hệ biofloc là gì?",
      body: [
        "Sục khí 24 giờ để duy trì oxy và giữ floc lơ lửng, vì khi ngừng sục khí floc có thể lắng, DO có thể giảm nhanh và amoniac có thể tăng.",
        "Tôm của bạn vẫn hô hấp khi mất điện. Vi sinh vật phân hủy bùn lắng cũng dùng oxy, nên oxy cạn nhanh hơn.",
      ],
      items: [
        "Chạy máy thổi khí hoặc máy sục khí liên tục và kiểm tra những chỗ có dòng nước yếu.",
        "Chạy thử máy phát điện và kiểm tra thiết bị sục khí chính có thể bật lại sau khi mất điện.",
        "Dùng phễu Imhoff đo thể tích floc và kiểm tra DO trước bình minh cùng amoniac hằng ngày. Nếu floc tăng hoặc DO tiếp tục giảm, kiểm tra dòng nước và xả cặn thừa qua cống giữa.",
      ],
      table: {
        caption: "Mốc vận hành biofloc trong bể tròn",
        compact: true,
        columns: ["Hạng mục", "Mốc ban đầu"],
        rows: [
          ["Hình dạng bể", "Bể tròn HDPE có cống giữa"],
          ["Mật độ thả ban đầu", density],
          ["Tỷ lệ C:N", "Dùng mật rỉ theo kết quả theo dõi"],
          ["Sục khí", "24 giờ và có điện dự phòng"],
          ["Thay nước", "Ít, vì floc giúp xử lý amoniac trong bể"],
        ],
      },
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi mật độ thả, thể tích floc, DO và amoniac theo từng ao trên Shrimply để Orson giúp bạn đọc xu hướng. Lúc thả, lưu số lượng tôm giống và mật độ theo m³ trong Ghi chú vận hành. Hằng ngày, nhập DO trước bình minh và amoniac trong mục Chất lượng nước, rồi ghi thể tích floc và floc còn lơ lửng hay không vào phần ghi chú. Dùng thử miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  checklist: [],
  faqs: [
    { question: "Nuôi biofloc có cần thay nước không?", answer: "Biofloc được thiết kế để ít thay nước vì floc giúp xử lý amoniac trong bể, nhưng bạn vẫn cần xả bùn thừa và theo dõi chất lượng nước." },
    { question: "Floc khỏe có dấu hiệu gì?", answer: "Floc khỏe thường có màu nâu nhạt và lơ lửng đều. Nếu đáy bể có bùn đen, hãy kiểm tra dòng nước và DO vì chỉ nhìn màu chưa đủ để biết tình trạng floc." },
    { question: "Biofloc có phù hợp với người mới không?", answer: `Biofloc có thể phù hợp với người mới nếu bắt đầu ở ${density}, sục khí 24 giờ và có điện dự phòng, vì oxy có thể giảm nhanh khi ngừng sục khí.` },
  ],
  sources: bioflocRoundTankSources,
};
