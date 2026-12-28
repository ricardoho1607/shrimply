import type { ResourceArticle } from "../resourceLibrary";
import { ihhnvResource } from "../ihhnvResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...ihhnvResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Rủi ro dịch bệnh",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả và Người thẩm định",
  title: "Vì sao tôm thẻ chân trắng còi cọc và lớn không đều (IHHNV)?",
  seoTitle: "Tôm thẻ còi cọc (IHHNV): Dấu hiệu, xét nghiệm PCR, phòng",
  description: "IHHNV làm tôm thẻ còi cọc với hệ số biến thiên CV trên 30% và chủy cong 45-90 độ. Xem đặc điểm virus 20-22 nm, xét nghiệm PCR tại phòng lab và giống SPF.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: [
    "Ở tôm thẻ chân trắng, IHHNV thường không gây chết hàng loạt nhưng làm tôm của bạn còi cọc và không đều cỡ, với hệ số biến thiên kích cỡ CV trên 30% ở đàn mắc hội chứng còi biến dạng theo WOAH, nên hãy xác nhận bằng xét nghiệm PCR tại phòng lab và phòng từ giống SPF.",
  ],
  readTime: "7 phút đọc",
  tags: ["tôm thẻ còi cọc", "bệnh IHHNV tôm thẻ", "udang vaname kerdil", "hội chứng RDS tôm thẻ", "xét nghiệm PCR IHHNV"],
  image: {
    ...ihhnvResource.image,
    alt: "Đồ họa tôm thẻ còi cọc IHHNV (udang vaname kerdil IHHNV): độ phân cỡ RDS CV trên 30%, chủy cong 45-90 độ, virus 20-22 nm, ủ bệnh 3-5 tuần, xét nghiệm PCR và phòng bằng giống SPF",
  },
  relatedFeature: { label: "Hệ thống cảnh báo dịch bệnh & an toàn sinh học", href: "/vi/features/disease-alerts" },
  keyTakeaways: [
    "Tôm thẻ còi cọc (udang vaname kerdil) do IHHNV bắt nguồn từ virus DNA siêu nhỏ kích thước 20-22 nm, thời gian ủ bệnh 3-5 tuần, gây hội chứng còi biến dạng (RDS) mạn tính chứ không gây chết hàng loạt đột ngột.",
    "Theo WOAH, đàn tôm thẻ mắc RDS có hệ số biến thiên kích cỡ (CV) trên 30% (có thể gần tới 90%), kèm chủy cong 45-90 độ sang trái hoặc phải, đốt bụng thứ sáu biến dạng, râu nhăn và vỏ sần sùi.",
    "Riêng tôm còi chưa đủ kết luận IHHNV vì EHP, thiếu thức ăn, mật độ thả cao và nước xấu cũng làm tôm chậm lớn, nên cần xác nhận bằng xét nghiệm PCR tại phòng lab.",
    "Chưa có thuốc chữa IHHNV và kháng sinh không diệt được virus; biện pháp phòng chính là chọn giống SPF có chứng từ SPF kèm kết quả PCR của đúng lô giống đó, giữ an toàn sinh học chặt và cách ly ao nếu đã nhiễm.",
  ],
  sections: [
    {
      heading: "Bệnh IHHNV trên tôm thẻ chân trắng là gì?",
      body: [
        "IHHNV (Infectious Hypodermal and Haematopoietic Necrosis Virus) là virus DNA kích thước 20-22 nm gây nhiễm mạn tính ở tôm thẻ chân trắng, làm tôm trong ao của bạn còi cọc và chênh lệch kích cỡ rõ rệt.",
        "Theo sổ tay WOAH, IHHNV là virus nhỏ nhất từng ghi nhận trên tôm họ Penaeidae, không có vỏ bọc, thuộc họ Parvoviridae (Decapod penstylhamaparvovirus 1). Virus có thể nhiễm ở mọi giai đoạn từ trứng, ấu trùng, hậu ấu trùng (PL), tôm giống đến tôm trưởng thành, với thời gian ủ bệnh khoảng 3-5 tuần trước khi biểu hiện lâm sàng xuất hiện trên tôm giai đoạn giống non.",
        "Vì sao virus này làm tôm còi cọc thay vì gây chết đồng loạt? Trên tôm thẻ chân trắng (Penaeus vannamei), chưa có bằng chứng IHHNV gây chết hàng loạt như thể cấp tính ở tôm xanh (Penaeus stylirostris). Tuy vậy, virus tấn công trực tiếp các mô đang tăng trưởng như mang, tế bào máu, cơ quan tạo máu, mô liên kết và lớp hạ bì tạo vỏ. Năng lượng từ thức ăn thay vì tạo thịt lại bị tiêu hao để chống nhiễm virus và phục hồi mô tổn thương. Hậu quả là tôm tăng trưởng chậm, cỡ thu hoạch nhỏ, độ phân cỡ rộng và FCR tăng.",
      ],
    },
    {
      heading: "Dấu hiệu bệnh IHHNV và hội chứng RDS trên tôm thẻ chân trắng là gì?",
      body: [
        "Dấu hiệu đặc trưng của IHHNV trên tôm thẻ chân trắng là hội chứng còi biến dạng (RDS), với kích cỡ tôm phân hóa mạnh có hệ số biến thiên (CV) trên 30% kèm dị dạng vỏ và chủy theo WOAH.",
        "Ở đàn tôm thẻ khỏe mạnh không nhiễm RDS, chỉ số CV kích cỡ thường nằm trong khoảng 10-30%. Khi RDS xuất hiện trong ao, CV kích cỡ thường vượt quá 30% và có thể tiến gần 90% vì nhiều con còi nhỏ trong khi một số con khác vẫn lớn bình thường. Các biến dạng hình thể hình thành do virus làm rối loạn mô tạo vỏ trong quá trình tôm lớn và lột xác.",
        "Tuy nhiên, không phải mọi con tôm nhiễm IHHNV đều lộ rõ dị dạng bên ngoài. Mỗi lần [thu mẫu tôm thẻ chân trắng](/vi/resources/cara-sampling-udang-vaname), hãy kiểm tra cả độ chênh lệch trọng lượng lẫn hình dạng thân tôm.",
      ],
      items: [
        "Chủy (mũi kiếm) cong 45-90 độ sang trái hoặc sang phải, ngắn lại hoặc biến dạng.",
        "Đốt bụng thứ sáu bị méo, cong hoặc biến dạng bất thường.",
        "Râu tôm (roi râu) nhăn nheo, xoăn hoặc không thẳng.",
        "Bề mặt vỏ (lớp biểu bì) thô ráp, sần sùi.",
        "Đầu tôm phồng bất thường (bubble-heads) hoặc xuất hiện các dị tật lớp vỏ khác.",
        "Kích cỡ trong cùng một mẻ chài chênh lệch lớn với nhiều con còi (runted), đẩy hệ số CV kích cỡ lên trên 30%.",
      ],
    },
    {
      heading: "Vì sao tôm thẻ chân trắng còi cọc chưa chắc đã mắc IHHNV?",
      body: [
        "Tôm thẻ còi cọc và không đều cỡ trong ao của bạn chưa chắc do IHHNV, vì ký sinh trùng EHP, thiếu thức ăn, mật độ thả dày và chất lượng nước kém đều có thể làm tôm chậm lớn.",
        "Nếu kết luận vội theo cảm quan mà bỏ qua sổ sách ao, bạn rất dễ xử lý sai hướng. Hãy rà soát trước thức ăn, mật độ thực tế và các mốc nước theo hướng dẫn [xử lý tôm thẻ chậm lớn và ADG thấp](/vi/resources/slow-shrimp-growth-adg-troubleshooting), duy trì DO trước bình minh trên 5 mg/L (theo dõi ở 4-5 mg/L, nguy hiểm dưới 4 mg/L), pH 7,5-8,5, độ mặn 10-25 ppt và nhiệt độ 28-32 C.",
        "Về nhóm bệnh lý, [bệnh EHP trên tôm thẻ](/vi/resources/ehp-shrimp-disease) cũng rất thường làm tôm còi cọc, phân cỡ mạnh và tăng FCR mà không chết hàng loạt. Điểm khác là EHP phá hủy gan tụy gây kém hấp thu dinh dưỡng nhưng không tạo dấu hiệu chủy cong 45-90 độ. Khi tôm vừa còi vừa có nhiều con cong chủy, méo đốt bụng thứ sáu và râu nhăn, hướng nghi ngờ nghiêng rõ hơn về RDS do IHHNV, nhưng vẫn phải xét nghiệm PCR tại phòng lab mới có thể kết luận.",
      ],
    },
    {
      heading: "Làm sao chẩn đoán IHHNV bằng xét nghiệm PCR?",
      body: [
        "Cách chắc chắn để xác nhận IHHNV trong ao là gửi mẫu tôm tới phòng thí nghiệm làm xét nghiệm PCR (real-time PCR hoặc PCR thông thường) và tuân theo kết luận diễn giải của phòng lab.",
        "Vì sao quan sát bằng mắt hay soi kính hiển vi thông thường là chưa đủ? Theo sổ tay WOAH, soi tươi (wet mount) không phát hiện được IHHNV đáng tin cậy, và nhiều đàn nhiễm mạn tính không có dấu hiệu dị dạng rõ ràng. Xét nghiệm PCR tìm trực tiếp đoạn DNA của virus IHHNV trong mô đích nên có độ chính xác cao.",
        "Khi lấy mẫu gửi PCR, chọn tôm sống hoặc mẫu tươi (trong giai đoạn nuôi thương phẩm nên chọn các con nhỏ, còi hoặc có dấu hiệu biến dạng) theo hướng dẫn của phòng lab. Theo WOAH, mô phù hợp là mang, chân bơi (pleopod), máu tôm (hemolymph) hoặc nguyên con PL ở giai đoạn giống. Không dùng gan tụy, ruột giữa hay mắt tôm vì mô tiêu hóa không phải mô đích của IHHNV còn mắt tôm chứa chất ức chế phản ứng PCR. Luôn tuân theo cách đọc kết quả của phòng lab để xác định đúng virus IHHNV gây bệnh.",
      ],
    },
    {
      heading: "Làm sao phòng ngừa bệnh IHHNV trong ao nuôi tôm thẻ chân trắng?",
      body: [
        "Chưa có thuốc chữa bệnh IHHNV, nên giải pháp cốt lõi là chặn mầm bệnh ngay từ đầu bằng giống SPF có kết quả PCR của đúng lô giống và quy trình an toàn sinh học nghiêm ngặt.",
        "Vì sao không thể dùng thuốc chữa? IHHNV là virus DNA nhân lên trong tế bào tôm nên kháng sinh hoàn toàn không diệt được virus. Không dùng thuốc, liều chất sát trùng hay vitamin nào với kỳ vọng chữa khỏi IHHNV; WOAH cũng xác nhận chưa có vắc-xin hay hóa chất điều trị hiệu quả. Do IHHNV lây theo cả chiều dọc từ tôm bố mẹ sang trứng lẫn chiều ngang qua nước nhiễm mầm bệnh, dụng cụ dùng chung và hành vi ăn thịt nhau, khâu phòng từ đầu vụ quyết định kết quả.",
        "Áp dụng các bước phòng ngừa sau trước khi thả và kết hợp với hướng dẫn [cách chọn tôm giống thẻ chân trắng](/vi/resources/cara-memilih-benur-vaname):",
      ],
      ordered: true,
      items: [
        "Chọn tôm giống SPF (Specific Pathogen Free) từ trại giống uy tín, kiểm tra đầy đủ hồ sơ SPF kèm kết quả xét nghiệm PCR của đúng lô giống chuẩn bị thả.",
        "Với chuẩn thả phổ biến (như cỡ PL8 tại Indonesia), kiểm tra độ đồng đều kích cỡ và thử sốc (stress test) đạt yêu cầu trước khi vận chuyển và thả ao.",
        "Thuần hóa (tập quen nước) tôm giống từ từ trong 2-3 giờ khi thả để tránh sốc nhiệt độ và độ mặn.",
        "Giữ an toàn sinh học chặt giữa các ao: tuyệt đối không chuyển nước, chài thu mẫu, nhá ăn, vợt, xô hoặc tôm từ ao này sang ao khác.",
        "Nếu phát hiện ao nghi nhiễm hoặc dương tính IHHNV, cách ly ngay ao đó, ngừng hoàn toàn việc di chuyển dụng cụ, tôm và nước sang ao khác, và không xả nước ao ra ngoài khi chưa xử lý.",
        "Trường hợp ao đã nhiễm giữa vụ, giữ chất lượng nước thật ổn định (DO trước bình minh trên 5 mg/L, theo dõi 4-5 mg/L, nguy hiểm dưới 4 mg/L; pH 7,5-8,5; độ mặn 10-25 ppt; nhiệt độ 28-32 C), ghi nhận đều đặn kết quả thu mẫu và độ phân cỡ, làm việc cùng kỹ thuật viên và phòng lab, tham khảo quy trình [phân loại cỡ tôm thẻ chân trắng](/vi/resources/sortir-grading-udang-vaname) nếu cần tách cỡ khi thu, và quyết định thời điểm thu hoạch cùng kỹ thuật viên dựa trên cỡ tôm thực tế cùng bài toán kinh tế của ao.",
      ],
      table: {
        caption: "Mốc tham chiếu bệnh IHHNV và hội chứng RDS",
        columns: ["Thông số hoặc mốc kiểm tra", "Con số hoặc trạng thái chuẩn", "Bối cảnh và nguồn xác minh"],
        rows: [
          ["Kích thước virus IHHNV", "20-22 nm", "Virus DNA sợi đơn không vỏ bọc nhỏ nhất trên tôm he (WOAH, Genics, DFO Canada)"],
          ["Thời gian ủ bệnh", "3-5 tuần", "Dấu hiệu lâm sàng ở tôm giống non thường xuất hiện sau 3-5 tuần (Genics), khớp mốc khoảng 35 ngày của WOAH"],
          ["Hệ số biến thiên (CV) cỡ tôm RDS", "Trên 30%", "Có thể gần 90% ở đàn mắc RDS; đàn sạch RDS thường có CV 10-30% (WOAH)"],
          ["Biến dạng chủy ở RDS", "Cong 45-90 độ", "Cong trái hoặc phải, thường kèm méo đốt bụng thứ 6, râu nhăn, vỏ thô ráp hoặc đầu phồng (WOAH)"],
          ["Chết hàng loạt ở tôm thẻ", "Chưa có bằng chứng chết hàng loạt", "Gây bệnh mạn tính RDS làm giảm tốc độ lớn, hạ cỡ thu, nới độ phân cỡ và tăng FCR (WOAH, Genics)"],
          ["Chẩn đoán xác định", "Xét nghiệm PCR tại phòng lab", "Real-time PCR hoặc PCR thông thường theo sổ tay WOAH; tuân theo diễn giải của phòng lab"],
          ["Phòng ngừa chính", "Giống SPF và an toàn sinh học", "Hồ sơ SPF kèm PCR từng lô, PL8 chuẩn, thử sốc, thuần hóa 2-3 giờ, tách biệt dụng cụ và nước; chưa có thuốc chữa"],
        ],
      },
      afterTable: "Mốc chất lượng nước hỗ trợ giúp giảm sốc trong ao: DO trước bình minh trên 5 mg/L (theo dõi 4-5 mg/L, nguy hiểm dưới 4 mg/L), pH 7,5-8,5, độ mặn 10-25 ppt và nhiệt độ 28-32 C.",
    },
  ],
  example: {
    title: "Ví dụ tính toán CV kích cỡ (chỉ minh họa, không phải ca ao thực tế hay chẩn đoán IHHNV)",
    paragraphs: [
      "Công thức hệ số biến thiên kích cỡ là: CV = (độ lệch chuẩn chia cho trọng lượng trung bình) nhân 100%. Giả sử trong một ví dụ tính toán mẫu, trọng lượng trung bình tôm là 10 g và độ lệch chuẩn là 3,5 g. Phép tính là: CV = (3,5 / 10) x 100% = 0,35 x 100% = 35%.",
      "Mức 35% cao hơn ngưỡng 30% của WOAH đối với đàn mắc hội chứng RDS. Đây chỉ là ví dụ minh họa, không phải số liệu trang trại thật và tự nó chưa chứng minh ao nhiễm IHHNV, mà là tín hiệu để bạn kiểm tra hình dạng chủy, đốt bụng thứ sáu, râu tôm và gửi mẫu xét nghiệm PCR tại phòng lab. Khi bạn ghi đều dữ liệu thu mẫu ABW và độ phân cỡ từng ao trên Shrimply, Orson sẽ đọc xu hướng CV đang nới rộng trước khi tới kỳ thu hoạch.",
    ],
  },
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi dữ liệu thu mẫu ABW, độ phân cỡ từng ao, hồ sơ lô giống SPF và kết quả xét nghiệm PCR trong Shrimply. Nhờ Orson đọc sớm xu hướng CV kích cỡ nới rộng trước khi thu hoạch để bạn và kỹ thuật viên kiểm tra hình thể và đặt lịch PCR kịp thời. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "IHHNV có làm chết tôm thẻ chân trắng không?",
      answer: "Trên tôm thẻ chân trắng, chưa có bằng chứng IHHNV gây chết hàng loạt đột ngột như ở tôm xanh P. stylirostris. Tác hại chính là bệnh mạn tính RDS khiến tôm còi cọc, kích cỡ không đều với CV trên 30%, giảm cỡ thu hoạch và làm xấu FCR.",
    },
    {
      question: "Tôm thẻ còi cọc có chắc chắn bị IHHNV không?",
      answer: "Không. Tôm còi cọc còn có thể do EHP, thiếu thức ăn, thả quá dày hoặc nước kém. Các dấu hiệu như chủy cong 45-90 độ, đốt bụng thứ sáu biến dạng và râu nhăn gợi ý rõ hơn về RDS do IHHNV, nhưng vẫn phải làm xét nghiệm PCR tại phòng lab để xác nhận.",
    },
    {
      question: "Bệnh IHHNV trên tôm thẻ chân trắng có chữa khỏi được không?",
      answer: "Không. Chưa có thuốc, vắc-xin, liều sát trùng hay vitamin nào chữa khỏi IHHNV, và kháng sinh không diệt được virus. Khi ao đã nhiễm, hãy cách ly ao, ngừng chuyển dụng cụ, tôm và nước, giữ nước ổn định, ghi chép thu mẫu và độ phân cỡ, rồi bàn quyết định thu hoạch cùng kỹ thuật viên và phòng lab.",
    },
    {
      question: "IHHNV có lây sang các ao khác không?",
      answer: "Có. IHHNV lây dọc từ tôm bố mẹ sang trứng và lây ngang qua nước nhiễm virus, dụng cụ dùng chung như chài hoặc nhá, và tập tính ăn thịt nhau. Hãy tách riêng dụng cụ từng ao, cách ly ao nhiễm và không xả nước chưa xử lý.",
    },
    {
      question: "Khi nào nên xét nghiệm PCR IHHNV cho tôm giống?",
      answer: "Hãy kiểm tra trước khi thả bằng cách yêu cầu hồ sơ giống SPF và kết quả PCR của đúng lô giống định mua (phổ biến quanh cỡ PL8 tại Indonesia), kết hợp kiểm tra độ đồng đều, thử sốc và thuần hóa 2-3 giờ. Trong quá trình nuôi, gửi mẫu xét nghiệm PCR nếu CV kích cỡ vượt 30% hoặc xuất hiện dị dạng RDS.",
    },
  ],
};
