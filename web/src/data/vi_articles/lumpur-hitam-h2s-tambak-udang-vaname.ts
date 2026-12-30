import type { ResourceArticle } from "../resourceLibrary";
import { blackSludgeResource } from "../blackSludgeResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...blackSludgeResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả và Người thẩm định",
  authorHref: "/vi/about",
  title: "Vì sao đáy ao tôm có bùn đen và mùi trứng thối (H2S)?",
  seoTitle: "Bùn đen đáy ao tôm: Nguy cơ H2S và cách xử lý",
  description: "Bùn đen đáy ao tôm có mùi trứng thối do H2S. FAO ghi nhận 10 ppm trong nước kẽ bùn ở độ sâu 2 cm dưới đáy ao. Xem cách xi phông nhẹ để tránh khuấy bùn.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Bùn đen đáy ao có thể giải phóng H2S có mùi trứng thối, và theo FAO, ấu trùng Penaeus japonicus mất thăng bằng ở mức 0,1 đến 2,0 ppm H2S và chết ngay ở mức 4 ppm, vì vậy bạn nên tăng tối đa sục khí và xi phông nhẹ để tránh khuấy đáy."],
  readTime: "4 phút đọc",
  tags: ["bùn đen đáy ao tôm", "khí H2S", "xi phông"],
  image: { ...blackSludgeResource.image, alt: "Bùn đen và H2S trong ao tôm thẻ (lumpur hitam H2S tambak udang vaname), chạy quạt, xi phông nhẹ và phơi đáy" },
  relatedFeature: { label: "Theo dõi chất lượng nước", href: "/vi/features/water-quality-monitoring" },
  keyTakeaways: [
    "Bùn đen ở vùng nước ít lưu thông trong ao tôm thẻ có thể giải phóng H2S. Mùi không cho biết nồng độ.",
    "Theo FAO, ấu trùng Penaeus japonicus mất thăng bằng ở mức 0,1 đến 2,0 ppm và chết ngay ở mức 4 ppm. Không dùng các mức này làm ngưỡng an toàn cho tôm thẻ.",
    "Trong một trường hợp FAO ghi nhận, nước kẽ bùn ở độ sâu 2 cm dưới đáy có 10 ppm H2S trong khi nước ao chỉ có 0,037 đến 0,093 ppm.",
    "Tăng sục khí ban đêm. Xi phông nhẹ khi có cặn, có thể vào khoảng DOC 20, rồi lặp lại theo lượng bùn.",
  ],
  sections: [
    {
      heading: "Bùn đen dưới đáy ao tôm là gì?",
      body: [
        "Bùn đen là lớp thức ăn thừa, phân tôm và xác tảo phân hủy ở nơi thiếu oxy.",
        "Bạn hãy kiểm tra giữa ao và phía sau quạt nước. Cặn dễ lắng ở chỗ dòng chảy yếu. Lớp bùn càng dày, oxy càng khó đi sâu vào các khe bùn.",
      ],
    },
    {
      heading: "Vì sao bùn đen có mùi trứng thối?",
      body: [
        "Mùi này đến từ khí hydro sulfua (H2S) do vi khuẩn phân giải hợp chất chứa lưu huỳnh khi không còn oxy.",
        "Vi khuẩn tiêu thụ oxy nhanh hơn lượng được bổ sung khiến đáy ao trở nên yếm khí. Quá trình phân hủy còn có thể sinh ra khí mê tan và [amoniac](/vi/resources/cara-menurunkan-amonia-tambak-udang). Bạn cần kiểm tra riêng từng chất.",
      ],
    },
    {
      heading: "H2S nguy hiểm thế nào với tôm thẻ chân trắng?",
      body: [
        "H2S thoát ra đột ngột có thể làm tôm chết, nhất là khi oxy thấp.",
        "Tôm kiếm ăn sát đáy nên dễ tiếp xúc trước. Tôm có thể khó hô hấp qua mang, ăn yếu và mất thăng bằng. Nếu [tôm chết rải rác](/vi/resources/udang-vaname-mati-lambat), bạn cần kiểm tra thêm nguyên nhân khác.",
        "Số liệu về ấu trùng trong bảng do Shigueno (1975) quan sát và được FAO trích dẫn. Không dùng chúng làm ngưỡng an toàn cho ao nuôi tôm thẻ thương phẩm ở Indonesia.",
      ],
    },
    {
      heading: "Bạn kiểm tra bùn đen trong ao thế nào?",
      body: [
        "Mỗi lần kiểm tra sàng ăn, hãy so màu và độ dày của bùn ở cùng các vị trí.",
        "Đứng ở vị trí an toàn trên bờ, chạm nhẹ đầu sào xuống đáy và xem có bùn đen bám vào không. Dừng lại nếu thấy bọt khí có mùi trứng thối. Tránh khuấy bùn hay cúi sát để ngửi. Dùng bộ thử H2S để đo nồng độ theo ppm.",
        "Nếu sàng còn thức ăn hoặc [tôm nổi đầu](/vi/resources/udang-vaname-naik-ke-permukaan) hay dạt bờ sáng sớm, đo ngay oxy hòa tan (DO) gần đáy và gần mặt nước.",
      ],
    },
    {
      heading: "Xử lý bùn đen và H2S thế nào?",
      body: [
        "Tăng tối đa sục khí trước, sau đó xi phông từng vùng nhỏ để nước trong kẽ bùn không thoát ra cùng lúc.",
      ],
      ordered: true,
      items: [
        "Chạy hết công suất [quạt nước](/vi/resources/kincir-air-aerasi-tambak-udang-vaname), nhất là ban đêm khi tảo ngừng tạo oxy. Tránh để dòng nước xới tung đáy ao.",
        "Xi phông khi cặn bắt đầu xuất hiện. Khoảng DOC 20, tức ngày thứ 20 sau thả, chỉ là mốc tham khảo. Có cặn sớm thì làm sớm và lặp lại định kỳ.",
        "Kiểm tra sàng trước khi cho ăn thêm. Điều chỉnh khẩu phần nếu thường xuyên dư thức ăn để giảm cặn.",
        "Nếu cần, thay từ từ 10 đến 20 phần trăm lượng nước để tránh gây sốc, chỉ khi nước ao lắng an toàn và phù hợp với nước ao nuôi.",
        "Khi [chuẩn bị ao cho vụ sau](/vi/resources/persiapan-tambak-udang-vaname), vét bùn dư rồi phơi đáy đất 7 đến 14 ngày đến khi đất nứt.",
      ],
      table: {
        caption: "Các mốc tham khảo về bùn đen và H2S",
        columns: ["Nội dung", "Mức hoặc dấu hiệu", "Bối cảnh"],
        rows: [
          ["H2S khi ấu trùng mất thăng bằng", "0,1 đến 2,0 ppm", "Ấu trùng Penaeus japonicus (FAO)"],
          ["H2S khi ấu trùng chết ngay", "4 ppm", "Ấu trùng Penaeus japonicus (FAO)"],
          ["H2S trong nước kẽ bùn", "10 ppm", "Sâu 2 cm dưới đáy ao có tôm chết (FAO)"],
          ["H2S trong nước ao", "0,037 đến 0,093 ppm", "Cùng trường hợp trên (FAO)"],
          ["Bùn yếm khí", "Đáy đen sẫm", "Bọt khí có mùi hôi khi bùn bị xáo trộn"],
          ["Bắt đầu xi phông", "Khoảng DOC 20", "Khi có cặn, sau đó làm định kỳ"],
          ["Thay nước", "10 đến 20 phần trăm", "Thay từ từ khi nước ao lắng an toàn"],
          ["Phơi đáy đất", "7 đến 14 ngày", "Đến khi đất nứt trước vụ sau"],
        ],
      },
    },
  ],
  example: {
    title: "Ví dụ tính từ số liệu FAO",
    paragraphs: [
      "10 ppm ÷ 4 ppm = 2,5 lần nồng độ khiến ấu trùng Penaeus japonicus chết ngay.",
      "10 ppm ÷ 0,1 ppm = 100 lần mức thấp nhất ghi nhận ấu trùng mất thăng bằng.",
      "Nước kẽ bùn có thể chứa H2S đậm đặc hơn nhiều so với nước phía trên. Khuấy cả đáy ao có thể giải phóng khí vào vùng tôm sống. Các tỷ lệ này không dự báo được nồng độ sau khi nước trộn lẫn trong ao của bạn.",
    ],
  },
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi lịch xi phông, thức ăn dư trên sàng, DO lúc rạng sáng, màu, mùi và độ dày bùn từng ao trong Shrimply. Nhờ Orson xem xu hướng để phát hiện bùn dày lên trước khi tôm dạt bờ. Miễn phí cho tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Bùn đen có luôn nguy hiểm không?",
      answer: "Chỉ nhìn màu không thể biết nồng độ H2S có nguy hiểm không. Đo DO và thử H2S, nhất là khi tôm giảm ăn.",
    },
    {
      question: "Kiểm tra bùn đen bằng cách nào?",
      answer: "So sánh cặn ở vùng nước lặng và gần quạt. Kiểm tra sàng ăn và DO lúc rạng sáng. Mùi không cho biết nồng độ theo ppm.",
    },
    {
      question: "Vôi có xử lý được H2S không?",
      answer: "Vôi giúp ổn định pH nhưng không loại bỏ bùn. Hãy xi phông nhẹ để hút bùn ra.",
    },
    {
      question: "Khi nào cần hút bùn?",
      answer: "Bắt đầu khi thấy cặn, có thể vào khoảng DOC 20. Lặp lại tùy tốc độ tích tụ.",
    },
    {
      question: "Vì sao không nên khuấy toàn bộ bùn đen cùng lúc?",
      answer: "H2S có thể thoát ra đột ngột. FAO ghi nhận 10 ppm trong nước kẽ bùn sâu 2 cm dưới đáy trong khi nước ao chỉ có 0,037 đến 0,093 ppm.",
    },
  ],
};
