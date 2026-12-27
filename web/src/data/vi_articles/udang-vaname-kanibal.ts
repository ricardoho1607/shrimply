import type { ResourceArticle } from "../resourceLibrary";
import { shrimpCannibalismResource } from "../shrimpCannibalismResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...shrimpCannibalismResource,
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Theo dõi tỷ lệ hao hụt",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả và Người thẩm định",
  title: "Vì sao tôm thẻ chân trắng ăn thịt nhau (ăn đồng loại) và cách khắc phục?",
  seoTitle: "Tôm thẻ ăn thịt nhau: Nguyên nhân, dấu hiệu & cách xử lý",
  description: "Tôm thẻ ăn thịt nhau tăng mạnh khi lột xác và thiếu thức ăn. Xem dấu hiệu, nguyên nhân, dữ liệu tryptophan Undip 2021 (13,33%) và cách kiểm soát tại ao.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: [
    "Tôm thẻ chân trắng trong ao của bạn dễ ăn thịt nhau nhất khi lột xác và khi thiếu thức ăn, và trong nghiên cứu Undip 2021 mức tryptophan 2,25% mỗi kg thức ăn cho tỷ lệ ăn thịt nhau 13,33%, nên hãy chỉnh thức ăn, độ đồng đều cỡ tôm và sục khí trước khi nghĩ đến bất kỳ chất bổ sung nào.",
  ],
  readTime: "6 phút đọc",
  tags: ["tôm thẻ ăn thịt nhau", "udang vaname kanibal", "tôm ăn đồng loại", "tryptophan thức ăn tôm", "tôm lột xác bị ăn"],
  image: {
    ...shrimpCannibalismResource.image,
    alt: "Đồ họa tôm thẻ ăn thịt nhau (udang vaname kanibal): giảm 30-50% thức ăn ngày lột xác, kiểm tra nhá mỗi cữ, thu mẫu 7-10 ngày, vớt tôm chết hằng ngày và dữ liệu Undip 2021",
  },
  relatedFeature: { label: "Hệ thống cảnh báo dịch bệnh & an toàn sinh học", href: "/vi/features/disease-alerts" },
  keyTakeaways: [
    "Tôm thẻ ăn thịt nhau (udang vaname kanibal) là tập tính tự nhiên tăng mạnh khi tôm lột xác đồng loạt, thiếu thức ăn hoặc kích cỡ tôm trong ao ngày càng chênh lệch.",
    "Trong nghiên cứu phòng thí nghiệm Undip 2021 (tôm thử nghiệm trung bình 0,81 g/con, thức ăn 38% đạm), mức tryptophan 2,25%/kg thức ăn cho tỷ lệ ăn thịt nhau 13,33%, không phải mức giảm 13,33% và không phải liều trộn tại ao thương phẩm.",
    "Kiểm tra nhá mỗi cữ ăn, thu mẫu định kỳ 7-10 ngày một lần và vớt sạch tôm chết mỗi ngày để xác tôm không kích thích tấn công hoặc lây bệnh.",
    "Vào ngày lột xác đồng loạt, áp dụng mốc giảm 30-50% thức ăn kết hợp canh nhá trong 3-5 ngày giảm ăn, rải đều thức ăn không để điểm đói và chạy quạt tối đa giữ DO trước bình minh trên 5 mg/L.",
  ],
  sections: [
    {
      heading: "Tập tính ăn thịt nhau ở tôm thẻ chân trắng là gì?",
      body: [
        "Tập tính ăn thịt nhau ở tôm thẻ chân trắng là bản năng tự nhiên khi tôm khỏe tấn công và ăn những con yếu, nhỏ hơn, đã chết hoặc vừa lột xác.",
        "Hầu hết các loài tôm nuôi đều có tập tính này nên không có loại thuốc nào chữa dứt điểm. Điều bạn kiểm soát được là tác nhân kích hoạt. Khi tôm đói, chật chội hoặc gặp con khác không thể tự vệ, hành vi cắn ăn bùng lên rất nhanh. Tôm vừa lột xác có vỏ mềm và bơi chậm nên trở thành mục tiêu dễ dàng nhất.",
        "Điều đáng ngại là xác tôm bị ăn hết chỉ trong vài giờ nên bạn rất khó thấy xác nổi trên mặt nước hay ở rốn xi-phông. Quần đàn trong ao hao hụt âm thầm trong khi lượng thức ăn vẫn tính theo số con cũ, làm sụt giảm [tỷ lệ sống (SR) tôm thẻ chân trắng](/vi/resources/survival-rate-sr-udang-vaname).",
      ],
    },
    {
      heading: "Dấu hiệu nào cho thấy tôm thẻ chân trắng đang ăn thịt nhau?",
      body: [
        "Dấu hiệu rõ nhất khi tôm ăn thịt nhau là tôm bị thiếu chân, cụt đuôi hoặc đứt râu khi kiểm tra nhá, chài thu mẫu hoặc xi-phông đáy, đi kèm tỷ lệ sống SR tụt dần.",
        "Vì xác tôm biến mất nhanh dưới đáy ao, bạn không nên chờ đến lúc thấy nhiều tôm chết nổi mới xử lý. Hãy kết hợp quan sát thân tôm với nhật ký nhá và [theo dõi tỷ lệ hao hụt tôm](/vi/resources/shrimp-mortality-tracking) mỗi ngày để phát hiện hao hụt ẩn sớm.",
      ],
      items: [
        "Tôm mất chân bò, chân bơi, sứt đuôi hoặc cụt râu khi nhấc nhá kiểm tra hay rà đáy xi-phông.",
        "Xuất hiện mảnh vỏ mềm bị xé rách hoặc đầu tôm rời thân tại hố xi-phông, nhất là sau đêm tôm lột đồng loạt.",
        "Kích cỡ tôm trong mẻ chài thu mẫu chênh lệch ngày càng rõ do tôm lớn giành hết thức ăn rồi quay sang tấn công tôm nhỏ.",
        "Tỷ lệ sống SR ước tính tụt dần và FCR nhích lên dù số xác tôm chết đếm được hằng ngày trông rất ít.",
      ],
    },
    {
      heading: "Vì sao tôm thẻ chân trắng ăn thịt nhau?",
      body: [
        "Tôm thẻ trong ao của bạn ăn thịt nhau vì bốn nguyên nhân chính: lột xác không đồng loạt, thiếu hoặc rải thức ăn không đều, tôm phân cỡ mạnh, và mật độ cao kèm nước xấu làm tôm yếu đi.",
        "Cơ chế xảy ra như sau. Thứ nhất, tôm vừa lột xác có lớp vỏ mới còn mềm và không thể chống cự; nếu ao lột rải rác, những con vỏ cứng sẽ dễ dàng tấn công con vỏ mềm. Thứ hai, khi thức ăn thiếu hoặc dồn về một góc ao, mức cạnh tranh tăng vọt: tôm nhỏ thua cuộc, yếu dần rồi thành nguồn mồi dễ ăn cho tôm lớn.",
        "Thứ ba, mật độ thả cao làm tăng tần suất chạm mặt và cắn nhau. Thứ tư, tôm yếu do thiếu oxy hoặc sốc nước không kịp tránh né. Tôm khỏe ăn phải tôm bệnh hoặc xác chết còn có nguy cơ nhiễm bệnh theo, dù riêng việc ăn thịt nhau chưa đủ kết luận một bệnh cụ thể nếu không xét nghiệm. Vì vậy, giữ các mốc chất lượng nước chuẩn: DO trước bình minh trên 5 mg/L (theo dõi ở 4-5 mg/L, nguy hiểm dưới 4 mg/L), pH 7,5-8,5, độ mặn 10-25 ppt, TAN dưới 0,5 mg/L và NH3-N dưới 0,05 mg/L.",
      ],
    },
    {
      heading: "Làm sao khắc phục tình trạng tôm thẻ chân trắng ăn thịt nhau?",
      body: [
        "Để giảm tôm ăn thịt nhau, hãy kiểm tra nhá mỗi cữ, rải đều thức ăn, thu mẫu mỗi 7-10 ngày để theo dõi độ đồng đều cỡ tôm, vớt tôm chết hằng ngày và chạy sục khí tối đa khi lột xác đồng loạt.",
        "Luôn xử lý các khâu vận hành cơ bản trước khi nghĩ đến chất bổ sung. Trong ngày [tôm thẻ lột xác](/vi/resources/udang-vaname-moulting) đồng loạt, vẫn giữ mốc giảm 30-50% lượng thức ăn vì tôm ăn ít trong 3-5 ngày quanh kỳ lột. Tuy nhiên, không cắt cạn thức ăn khiến số tôm không lột bị đói và tranh giành. Hãy căn chỉnh theo [cách đọc nhá ăn](/vi/resources/feed-tray-observations) và [lượng thức ăn tôm thẻ mỗi ngày](/vi/resources/vannamei-feeding-rate) để không xuất hiện điểm đói trong ao.",
      ],
      ordered: true,
      items: [
        "Kiểm tra nhá sau mỗi cữ ăn và rải thức ăn đều khắp vùng cho ăn để tôm nhỏ không rơi vào góc thiếu thức ăn.",
        "Áp dụng mốc ngày lột xác đồng loạt: giảm 30-50% thức ăn kết hợp canh nhá suốt 3-5 ngày sức ăn giảm, rồi tăng dần trở lại khi nhá hết sạch.",
        "Chạy quạt sục khí tối đa vào đêm lột xác đồng loạt và giữ DO trước bình minh trên 5 mg/L giúp vỏ nhanh cứng và tôm không bị đuối sức.",
        "Thực hiện [thu mẫu tôm thẻ](/vi/resources/cara-sampling-udang-vaname) mỗi 7-10 ngày để phát hiện sớm tình trạng phân cỡ; khi cỡ tôm lệch nhiều và có kế hoạch tách cỡ hoặc thu bán, áp dụng quy trình [phân loại cỡ tôm thẻ chân trắng](/vi/resources/sortir-grading-udang-vaname).",
        "Vớt bỏ tôm chết hằng ngày qua xi-phông và rà bờ ao để ngăn tôm khỏe ăn xác tôm bệnh và hạn chế lây lan mầm bệnh.",
      ],
    },
    {
      heading: "Bổ sung tryptophan vào thức ăn có giảm tình trạng tôm thẻ ăn thịt nhau không?",
      body: [
        "Trong nghiên cứu phòng thí nghiệm của Undip năm 2021 trên tôm thẻ nhỏ trung bình 0,81 g/con dùng thức ăn thử nghiệm 38% đạm, bổ sung 2,25% tryptophan mỗi kg thức ăn cho tỷ lệ ăn thịt nhau 13,33%.",
        "Vì sao tryptophan được nghiên cứu? Đây là axit amin thiết yếu tham gia tổng hợp serotonin, giúp giảm mức độ hung hăng ở tôm. Trong bài báo của Rachmawati trên Jurnal Kelautan Tropis tập 24 số 3 (2021), nhóm nghiên cứu thử bốn mức 0%, 0,75%, 1,5% và 2,25% mỗi kg thức ăn 38% đạm trên tôm nặng trung bình 0,81 g/con. Mức tốt nhất trong thí nghiệm là 2,25%/kg thức ăn với tỷ lệ ăn thịt nhau 13,33%. Cần hiểu đúng con số này: 13,33% là tỷ lệ ăn thịt nhau ghi nhận được ở nghiệm thức tốt nhất, không phải mức giảm được 13,33%.",
        "Không tự ý trộn bột tryptophan vào thức ăn thương phẩm tại ao theo liều phòng thí nghiệm 2,25% đó. Đây là kết quả thử nghiệm quy mô nhỏ trên tôm 0,81 g, không phải phác đồ dùng ngoài trang trại. Hãy tuân thủ nhãn thức ăn và hướng dẫn của nhà sản xuất, đồng thời ưu tiên chỉnh lượng thức ăn, độ đồng đều cỡ tôm, chất lượng nước và bảo vệ giai đoạn lột xác trước.",
      ],
      table: {
        caption: "Tác nhân và mốc kiểm soát tôm thẻ ăn thịt nhau",
        columns: ["Tác nhân hoặc mốc kiểm soát", "Con số tham chiếu", "Bối cảnh và lưu ý tại ao"],
        rows: [
          ["Liều tryptophan tốt nhất (Undip 2021)", "2,25% mỗi kg thức ăn", "Thử nghiệm lab 4 mức (0; 0,75; 1,5; 2,25%/kg), không phải liều tự trộn tại ao"],
          ["Tỷ lệ ăn thịt nhau đạt được (Undip 2021)", "13,33%", "Tỷ lệ ăn thịt nhau ghi nhận ở mức 2,25%, không phải mức giảm 13,33%"],
          ["Trọng lượng tôm thử nghiệm (Undip 2021)", "0,81 g/con", "Tôm cỡ nhỏ trong thí nghiệm tại Jurnal Kelautan Tropis 24(3)"],
          ["Đạm thức ăn thử nghiệm (Undip 2021)", "38%", "Thức ăn thí nghiệm trong nghiên cứu 2021; tại ao làm theo nhãn nhà sản xuất"],
          ["Lịch thu mẫu độ đồng đều cỡ tôm", "Mỗi 7-10 ngày", "Phát hiện sớm chênh lệch cỡ tôm và tính phương án phân cỡ khi cần"],
          ["Giảm thức ăn ngày lột xác đồng loạt", "30-50%", "Canh theo nhá trong 3-5 ngày giảm ăn; tránh để trống thức ăn gây tranh giành"],
          ["Vớt tôm chết & kiểm tra nhá", "Vớt mỗi ngày; kiểm tra nhá mỗi cữ", "Giảm nguy cơ lây bệnh từ xác tôm và ngăn điểm đói trong ao"],
        ],
      },
      afterTable: "Mốc chất lượng nước hỗ trợ tại ao: DO trước bình minh trên 5 mg/L (theo dõi ở 4-5 mg/L, nguy hiểm dưới 4 mg/L), pH 7,5-8,5, độ mặn 10-25 ppt, TAN dưới 0,5 mg/L và NH3-N dưới 0,05 mg/L.",
    },
  ],
  example: {
    title: "Ví dụ tính toán (chỉ minh họa, không phải ca thực tế hay dự báo cho ao của bạn)",
    paragraphs: [
      "Giả sử một ao ví dụ có 100.000 con tôm và lấy con số tỷ lệ ăn thịt nhau 13,33% từ nghiên cứu phòng thí nghiệm Undip 2021 chỉ để hình dung quy mô phần trăm. Phép tính là: 100.000 con × 13,33% = 100.000 × 0,1333 = 13.330 con.",
      "Như vậy, 13,33% tương đương khoảng 13.330 con trên 100.000 con trong điều kiện thí nghiệm đó. Cần nhấn mạnh đây không phải dự báo hao hụt cho ao nuôi của bạn vì nghiên cứu Undip 2021 làm trong phòng thí nghiệm trên tôm nhỏ 0,81 g ăn cám 38% đạm, nên không thể áp thẳng sang ao nuôi thương phẩm.",
    ],
  },
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi kết quả kiểm tra nhá mỗi cữ, lượng tôm chết hằng ngày, dữ liệu thu mẫu 7-10 ngày và độ đồng đều cỡ tôm theo từng ao trong Shrimply. Nhờ Orson đọc xu hướng để nhận ra sớm dấu hiệu ăn thịt nhau qua SR tụt dần và cỡ tôm ngày càng lệch. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Tôm thẻ chân trắng có bản tính ăn thịt nhau không?",
      answer: "Có. Ăn thịt nhau là tập tính tự nhiên của tôm thẻ chân trắng và không có thuốc chữa, nhưng bạn có thể hạn chế mạnh bằng cách rải đều thức ăn, giữ cỡ tôm đồng đều, chạy đủ quạt và quản lý tốt lúc lột xác.",
    },
    {
      question: "Tôm ăn thịt nhau có làm lây lan dịch bệnh không?",
      answer: "Có thể. Tôm khỏe ăn tôm bệnh hoặc xác chết dưới đáy ao có nguy cơ bị lây nhiễm, nên cần vớt tôm chết hằng ngày. Tuy nhiên, riêng dấu hiệu ăn thịt nhau không chứng minh một bệnh cụ thể nào nếu chưa kiểm tra thêm.",
    },
    {
      question: "Tryptophan trong thức ăn có làm giảm tôm ăn thịt nhau không?",
      answer: "Trong nghiên cứu phòng thí nghiệm Undip 2021 (Jurnal Kelautan Tropis 24(3)) trên tôm nhỏ 0,81 g ăn cám 38% đạm, mức tối ưu 2,25% tryptophan/kg thức ăn cho tỷ lệ ăn thịt nhau 13,33% (không phải mức giảm 13,33%). Đây là kết quả lab trên tôm nhỏ, không phải liều tự trộn ngoài ao, nên hãy theo hướng dẫn hãng cám và ưu tiên chỉnh thức ăn, độ đồng đều cỡ và bảo vệ khi lột xác trước.",
    },
    {
      question: "Tôm thẻ chân trắng ăn thịt nhau nhiều nhất vào lúc nào?",
      answer: "Tình trạng này tăng mạnh nhất khi tôm lột xác do vỏ mềm không tự vệ được, cùng lúc thiếu thức ăn, rải thức ăn không đều, cỡ tôm chênh lệch lớn hoặc thả nuôi mật độ cao.",
    },
    {
      question: "Cần làm gì khi tôm lột xác đồng loạt để hạn chế ăn thịt nhau?",
      answer: "Chạy sục khí tối đa giữ DO trước bình minh trên 5 mg/L, giảm 30-50% thức ăn trong ngày lột xác đồng loạt kết hợp kiểm tra nhá mỗi cữ suốt 3-5 ngày giảm ăn, rải đều thức ăn không để điểm đói và vớt tôm chết hằng ngày.",
    },
  ],
};
