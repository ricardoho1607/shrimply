import type { ResourceArticle } from "../resourceLibrary";
import { partialHarvestResource } from "../partialHarvestResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...partialHarvestResource,
  section: "Thu hoạch & Tài chính",
  label: "Theo dõi thu hoạch",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Khi nào nên thu tỉa tôm thẻ chân trắng và mỗi lần thu bao nhiêu?",
  seoTitle: "Thu tỉa tôm thẻ chân trắng: Khi nào, bao nhiêu?",
  description: "Thu tỉa tôm thẻ chân trắng khi tôm đạt 10-13 g/con. Mỗi lần thu 20-30% sinh khối ao, thu 1-3 lần mỗi vụ, cách nhau 7-14 ngày. Cách tính sinh khối còn lại.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Bạn có thể bắt đầu thu tỉa khi tôm đạt 10-13 g/con (cỡ 100 con/kg ở mức 10 g/con), mỗi lần thu 20-30% sinh khối ao, tổng cộng 1-3 lần mỗi vụ, cách nhau 7-14 ngày."],
  readTime: "4 phút đọc",
  tags: ["thu tỉa", "tôm thẻ chân trắng", "sinh khối", "cỡ tôm"],
  image: { ...partialHarvestResource.image, alt: "Thu tỉa tôm thẻ chân trắng (panen parsial udang vaname) từ 10-13 g/con, thu 20-30% sinh khối, 1-3 lần mỗi vụ, cách nhau 7-14 ngày" },
  relatedFeature: { label: "Phần mềm ghi chép & theo dõi thu hoạch tôm", href: "/vi/features/shrimp-harvest-tracking" },
  keyTakeaways: [
    "Có thể thu tỉa tôm thẻ chân trắng từ 10-13 g/con. Cỡ 100 con/kg tương ứng với 10 g/con.",
    "Mỗi lần thu 20-30% sinh khối hiện có trong ao. Thu 1-3 lần mỗi vụ, cách nhau 7-14 ngày.",
    "Dùng chài và giữ nguyên mực nước. Hoãn thu khi tôm lột xác đồng loạt.",
    "Tính lại sinh khối còn trong ao, giảm khoảng 20-35% lượng thức ăn hằng ngày rồi kiểm tra sàng ăn.",
  ],
  sections: [
    {
      heading: "Thu tỉa tôm thẻ chân trắng là gì?",
      body: [
        "Thu tỉa là bắt một phần tôm trong ao và nuôi tiếp số còn lại để tôm đạt cỡ lớn hơn.",
        "Dù [mật độ thả](/vi/resources/vannamei-stocking-density) ban đầu như nhau, sinh khối, tức tổng trọng lượng tôm sống trong ao, vẫn tăng khi tôm lớn. Khi bạn khó duy trì đủ oxy, thu bớt tôm giúp ao không bị quá tải. Tôm còn lại có thêm không gian và ít phải tranh nhau oxy, thức ăn.",
      ],
    },
    {
      heading: "Khi nào nên thu tỉa lần đầu?",
      body: [
        "Bạn có thể bắt đầu khi mẫu tôm đạt trung bình 10-13 g/con và người mua chấp nhận cỡ này.",
        "[Hướng dẫn ghi chép thu hoạch](/vi/resources/shrimp-harvest-tracking) lấy mốc DOC 60-80, tức 60-80 ngày sau khi thả giống, ở cỡ 100-80 con/kg. Cỡ 100 con/kg tương ứng 10 g/con, còn cỡ 80 con/kg là 12,5 g/con. Cả hai đều nằm trong khoảng JALA gợi ý cho lần đầu. Hãy xem [biểu đồ tăng trưởng](/vi/resources/vannamei-growth-chart) và kiểm tra ao trước khi chốt ngày thu.",
        "Trong nghiên cứu của Undip năm 2016, nhóm nghiên cứu thu tỉa ao 2B vào ngày nuôi thứ 65. Đến ngày thứ 80, họ thu hết tôm còn lại ở ao 2B và toàn bộ tôm ở ao 2A. Đây là lịch thu của riêng hai ao nghiên cứu.",
      ],
    },
    {
      heading: "Mỗi lần thu tỉa nên lấy bao nhiêu tôm?",
      body: [
        "Mỗi lần nên thu 20-30% sinh khối ước tính tại thời điểm đó. JALA gợi ý thu 1-3 lần mỗi vụ, cách nhau 7-14 ngày. Tôm còn lại vẫn lớn nên bạn cần tính lại sinh khối trước mỗi lần thu.",
        "Nếu sinh khối là 1.000 kg, lượng cần thu là 1.000 × 20-30% = 200-300 kg. Thu 200 kg thì còn 1.000 - 200 = 800 kg. Thu 300 kg thì còn 700 kg. Vậy bạn còn 700-800 kg tôm để nuôi tiếp.",
        "Nếu sinh khối là 2.000 kg, lượng cần thu là 2.000 × 20-30% = 400-600 kg. Thu nhiều nhất thì còn 2.000 - 600 = 1.400 kg, thu ít nhất thì còn 2.000 - 400 = 1.600 kg. Sinh khối còn lại là 1.400-1.600 kg.",
      ],
      table: {
        compact: true,
        caption: "Các mốc chính khi thu tỉa tôm thẻ chân trắng",
        columns: ["Nội dung", "Mốc tham khảo hoặc kết quả nghiên cứu"],
        rows: [
          ["Lần thu tỉa đầu tiên", "10-13 g/con (cỡ 100 con/kg ở mức 10 g/con)"],
          ["Lượng thu mỗi lần", "20-30% sinh khối"],
          ["Số lần thu", "1-3 lần mỗi vụ"],
          ["Khoảng cách giữa các lần thu", "7-14 ngày"],
          ["Amoniac cuối vụ trong nghiên cứu Undip năm 2016", "0,050 mg/L ở ao có thu tỉa so với 0,120 mg/L ở ao chỉ thu cuối vụ"],
        ],
      },
    },
    {
      heading: "Thu tỉa thế nào để an toàn cho tôm còn lại?",
      body: [
        "Dùng chài và giữ nguyên mực nước để tôm còn lại trong ao ít bị căng thẳng.",
      ],
      items: [
        "Tính sinh khối và đặt mục tiêu theo kg trước khi thu. Nếu dụng cụ cho phép, bắt tôm lớn nhất trước. Cân từng mẻ để tránh thu quá nhiều khiến ao còn quá ít tôm.",
        "Đừng tháo nước ao. [Hoãn thu khi tôm lột xác đồng loạt](/vi/resources/kapan-panen-udang-vaname) vì vỏ mềm dễ bị tổn thương. Nếu tôm bị bệnh, hãy tạm hoãn kế hoạch thu tỉa và hỏi cán bộ thú y thủy sản.",
        "Ghi kết quả từng ao. Lấy sinh khối trước khi thu trừ đi số kg thực cân trước khi tính [khẩu phần tiếp theo](/vi/resources/vannamei-feeding-rate). Ban đầu giảm 20-35% lượng thức ăn hằng ngày, sau đó điều chỉnh theo sinh khối còn lại và thức ăn thừa trên sàng.",
      ],
    },
    {
      heading: "Thu tỉa có lãi hơn không?",
      body: [
        "Trong nghiên cứu của Undip năm 2016, ao có thu tỉa lãi nhiều hơn ao chỉ thu cuối vụ 9.063.000 Rp mỗi ao mỗi vụ. Kết quả ở ao của bạn có thể khác.",
        "Theo tính toán của Undip năm 2016, giá trị hiện tại ròng (NPV) của phương án thu tỉa là 426,6 triệu Rp so với 88,4 triệu Rp khi chỉ thu cuối vụ. Tỷ suất hoàn vốn nội bộ (IRR) lần lượt là 69,02% và 27,09%. Nồng độ amoniac cuối vụ lần lượt là 0,050 mg/L và 0,120 mg/L.",
        "Ít tôm hơn thì cần ít thức ăn hơn. Khi lượng thức ăn thừa bị phân hủy giảm, lượng amoniac sinh ra cũng có thể giảm. Kiểm tra [chất lượng nước](/vi/resources/vannamei-water-quality-parameters) và cộng sản lượng của mọi lần thu khi [tính hệ số chuyển đổi thức ăn (FCR)](/vi/resources/fcr-shrimp-farming) để đánh giá cả vụ.",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi từng lần thu tỉa, sinh khối ước tính còn lại, lượng thức ăn và tăng trưởng của từng ao trong Shrimply. Lưu ngày thu, số kg và cỡ tôm đã thu, sau đó ghi kết quả kiểm tra sàng ăn và trọng lượng mẫu mới. Nhờ Orson so sánh mức tăng trọng mỗi ngày trước và sau khi thu để xem tôm còn lại có lớn nhanh hơn không. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Có cần tháo nước ao khi thu tỉa không?", answer: "Không. Giữ nguyên mực nước để tôm còn lại ít bị căng thẳng." },
    { question: "Dùng dụng cụ gì để thu tỉa?", answer: "Dùng chài để bắt một phần tôm mà không cần hạ mực nước." },
    { question: "Vì sao tôm còn lại có thể lớn nhanh hơn sau khi thu tỉa?", answer: "Tôm có thêm không gian và ít phải tranh nhau oxy, thức ăn." },
    { question: "Mỗi lần thu tỉa nên lấy bao nhiêu?", answer: "Thu 20-30% sinh khối ao theo ước tính mới nhất." },
    { question: "Khi nào có thể thu tỉa lần đầu?", answer: "Khi tôm đạt 10-13 g/con. Cỡ 100 con/kg tương ứng với 10 g/con." },
    { question: "Mỗi vụ có thể thu tỉa mấy lần?", answer: "Có thể thu 1-3 lần mỗi vụ, cách nhau 7-14 ngày." },
  ],
};
