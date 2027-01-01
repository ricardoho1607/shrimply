import type { ResourceArticle } from "../resourceLibrary";
import { powerOutageResource } from "../powerOutageResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...powerOutageResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả và Người thẩm định",
  authorHref: "/vi/about",
  title: "Tôi nên làm gì khi ao nuôi tôm bị mất điện?",
  seoTitle: "Mất điện ở ao nuôi tôm: Cần làm gì trước?",
  description: "Khi ao nuôi tôm mất điện, hãy bật máy phát và chạy quạt nước ngay. Theo dõi sát khi DO ở mức 4-5 mg/L và ngừng cho ăn đến khi quạt chạy ổn định và DO phục hồi.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Theo Cổng thông tin kiến thức nông nghiệp Đài Loan được YenProtek trích dẫn, trong tình huống xấu nhất, mất điện ban đêm có thể khiến cá măng nuôi thâm canh chết trong 1-2 giờ, nên bạn cần bật máy phát điện và chạy quạt nước ngay để oxy hòa tan (DO) không xuống dưới 4 mg/L."],
  readTime: "4 phút đọc",
  tags: ["mất điện ao tôm", "máy phát điện", "oxy hòa tan"],
  image: { ...powerOutageResource.image, src: "/resources/images/listrik-padam-tambak-udang-vaname-pondlight-vi.jpg", alt: "Mất điện ở ao tôm thẻ (listrik padam tambak udang vaname), bật máy phát và quạt nước, đo DO và tạm ngừng cho ăn." },
  relatedFeature: { label: "Theo dõi chất lượng nước", href: "/vi/features/water-quality-monitoring" },
  keyTakeaways: [
    "Khi ao tôm thẻ chân trắng mất điện, hãy bật máy phát và chạy quạt nước trước máy bơm.",
    "Mốc 1-2 giờ là cảnh báo trong điều kiện xấu nhất ở ao cá măng thâm canh tại Đài Loan. Không có khoảng thời gian chờ an toàn cho tôm thẻ.",
    "Giữ DO lúc rạng sáng trên 5 mg/L. Theo dõi sát ở mức 4-5 mg/L. Dưới 4 mg/L là nguy hiểm.",
    "Tạm ngừng cho ăn đến khi quạt chạy bình thường và DO phục hồi. Chạy thử máy phát mỗi tuần.",
  ],
  sections: [
    {
      heading: "Vì sao mất điện gây nguy hiểm cho ao tôm?",
      body: [
        "Khi quạt nước dừng, lượng oxy vào nước giảm nhưng tôm vẫn phải thở.",
        "Ban đêm, tảo ngừng tạo oxy qua quang hợp. Tôm, tảo và vi khuẩn trong nước và bùn vẫn tiêu thụ oxy hòa tan (DO). Càng nhiều thức ăn thừa, vi khuẩn càng dùng nhiều oxy để phân hủy.",
        "Ban ngày, DO có thể giảm chậm hơn vì thực vật phù du vẫn tạo oxy. Ao vẫn dễ thiếu oxy khi sinh khối lớn, màu nước đậm, nhiệt độ cao hoặc đáy tích tụ [bùn đen](/vi/resources/lumpur-hitam-h2s-tambak-udang-vaname).",
      ],
    },
    {
      heading: "Tôm sống được bao lâu khi mất điện?",
      body: [
        "Chỉ dựa vào thời gian mất điện thì bạn không thể biết tôm sẽ sống được bao lâu.",
        "YenProtek dẫn thông tin từ Cổng thông tin kiến thức nông nghiệp Đài Loan về ao cá măng thâm canh. Khi không có quạt nước vào đêm nóng, áp suất khí quyển thấp và màu nước đậm, cá có thể chết trong 1-2 giờ. Sinh khối lớn và đáy bẩn càng làm tăng rủi ro.",
        "Đây là tình huống xấu nhất ở ao cá măng tại Đài Loan. Con số này không đo thời gian sống của tôm thẻ ở Indonesia. Nếu DO đã thấp lúc mất điện, bạn càng phải hành động nhanh.",
      ],
    },
    {
      heading: "Việc đầu tiên cần làm khi mất điện là gì?",
      body: [
        "Bật ngay máy phát điện đã được lắp đặt an toàn và chạy quạt nước trước máy bơm.",
      ],
      ordered: true,
      items: [
        "Kiểm tra cánh quạt có quay và tạo dòng nước không. Nếu máy phát không khởi động được, dùng thiết bị sục khí dự phòng và gọi kỹ thuật viên ngay.",
        "Đo DO gần đáy ở nhiều vị trí, kể cả xa quạt. Đo lại đến khi ổn định. Tăng cường sục khí ngay nếu DO tiếp tục giảm hoặc xuống dưới 4 mg/L.",
        "Quan sát xem tôm có dạt bờ hay [nổi đầu](/vi/resources/udang-vaname-naik-ke-permukaan) không. Đừng chờ thấy dấu hiệu này mới xử lý.",
        "Ngừng cho ăn đến khi quạt chạy bình thường và DO phục hồi. Vi khuẩn tiêu thụ thêm oxy khi phân hủy thức ăn thừa.",
      ],
    },
    {
      heading: "Làm sao để chuẩn bị cho ao tôm khi mất điện?",
      body: [
        "Chuẩn bị máy phát, đủ nhiên liệu và bộ báo mất điện có pin riêng để bạn vẫn nhận được cảnh báo khi mất điện lưới.",
        "Chạy thử máy phát mỗi tuần theo hướng dẫn của nhà sản xuất là thói quen nên có, không phải quy định bắt buộc. Kiểm tra chuông báo và hướng dẫn người trực đêm thứ tự bật thiết bị.",
        "Tính [công suất quạt nước](/vi/resources/kincir-air-aerasi-tambak-udang-vaname) theo sinh khối cao nhất, tức tổng khối lượng tôm sống lớn nhất trong vụ. Shrimply gợi ý 1 HP cho mỗi 125-250 kg. Điều chỉnh theo DO lúc rạng sáng ở ao của bạn.",
        "Chạy máy phát ngoài trời, hướng khí thải ra xa người và nhà cửa. Không để điện phát ngược lên lưới. Chỉ giao cho thợ điện đủ chuyên môn lắp máy phát, bộ chuyển nguồn tự động (ATS) và làm việc trên tủ điện.",
      ],
      table: {
        caption: "Các mốc cần nhớ khi ao mất điện",
        columns: ["Nội dung", "Mốc tham khảo"],
        rows: [
          ["Không sục khí trong điều kiện xấu nhất", "Cá măng nuôi thâm canh ở Đài Loan có thể chết trong 1-2 giờ. Đây không phải thời gian an toàn cho tôm thẻ."],
          ["DO lúc rạng sáng", "Trên 5 mg/L"],
          ["Theo dõi sát", "4-5 mg/L"],
          ["Nguy hiểm", "Dưới 4 mg/L"],
          ["Công suất quạt dự phòng", "1 HP cho mỗi 125-250 kg sinh khối cao nhất"],
          ["Ví dụ với 2.000 kg", "8-16 HP cho quạt nước"],
          ["Việc đầu tiên", "Bật máy phát và quạt nước"],
          ["Cho ăn", "Tạm ngừng đến khi quạt chạy bình thường và DO phục hồi"],
          ["Chạy thử máy phát", "Nên thử mỗi tuần"],
        ],
      },
    },
  ],
  example: {
    title: "Ví dụ tính từ số liệu ao nuôi thực tế",
    paragraphs: [
      "Ao của Ricardo rộng 2.000 m², dùng quạt nước tổng công suất 16 HP và thu hoạch 2 tấn, tức 2.000 kg tôm. Ta có 2.000 kg ÷ 16 HP = 125 kg cho mỗi HP.",
      "Mức thấp là 2.000 ÷ 250 = 8 HP. Mức cao là 2.000 ÷ 125 = 16 HP.",
      "Chuẩn bị máy phát và quạt dự phòng đáp ứng tải thực tế trong khoảng 8-16 HP. Để chạy toàn bộ quạt của ao này cần 16 HP. Máy phát chỉ đủ thắp đèn và chạy máy bơm nhỏ sẽ không đủ tải.",
    ],
  },
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi sinh khối và DO lúc rạng sáng của từng ao trong Shrimply. Ghi thêm giờ mất điện và giờ máy phát khởi động vào nhật ký ao. Nhờ Orson xem xu hướng để ưu tiên ao có sinh khối lớn nhất trong khi kiểm tra DO. Miễn phí đến 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Ao tôm thâm canh có bắt buộc phải có máy phát điện không?",
      answer: "Nếu ao phụ thuộc vào quạt nước chạy điện, bạn cần nguồn điện dự phòng sẵn sàng hoạt động. Máy phát là một lựa chọn thực tế. Hãy xem quy định tại địa phương về yêu cầu bắt buộc.",
    },
    {
      question: "Tôi cần máy phát điện công suất bao nhiêu?",
      answer: "Tính tải quạt theo mức 1 HP cho mỗi 125-250 kg sinh khối cao nhất, tức 8-16 HP cho 2.000 kg. Không đổi thẳng HP sang kVA. Nhờ thợ điện có chuyên môn kiểm tra nhãn từng động cơ, dòng khởi động và các tải khác để chọn máy.",
    },
    {
      question: "Có cứu được tôm nếu mất điện suốt đêm không?",
      answer: "Có thể nếu sục khí dự phòng giữ được DO, nhưng không thể đảm bảo. Chạy quạt suốt đêm và tiếp tục đo DO đến khi ổn định sau khi có điện trở lại.",
    },
    {
      question: "Có cần bộ báo mất điện không?",
      answer: "Có, nhất là khi bạn không có mặt ở ao. Chọn thiết bị có pin riêng và kiểm tra xem người trực đêm có nhận được cảnh báo không.",
    },
  ],
};
