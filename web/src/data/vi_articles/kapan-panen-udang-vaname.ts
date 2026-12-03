import type { ResourceArticle } from "../resourceLibrary";
import { harvestImage, harvestSources } from "../vannameiHarvestReferences";
import { defaultResourceAuthorVI } from "./metadata";

const quickAnswer = "Tôm thẻ chân trắng được thu hoạch sau 90-120 ngày nuôi, khi đạt trung bình 16-20 gram mỗi con, tùy cỡ bạn nhắm tới.";

export const article: ResourceArticle = {
  slug: "kapan-panen-udang-vaname",
  section: "Thu hoạch & Tài chính",
  label: "Thu hoạch & Tài chính",
  title: "Khi nào thu tôm thẻ? Cỡ tôm và cách thu",
  seoTitle: "Khi nào thu tôm thẻ? Cỡ tôm và cách thu",
  heading: "Khi nào thu hoạch tôm thẻ chân trắng và nên thu cỡ nào?",
  description: "Khi nào thu tôm thẻ chân trắng? Tham khảo 90-120 ngày và 16-20 gram mỗi con. So sánh thu tỉa với thu toàn bộ, kiểm tra vỏ và tránh lúc tôm lột xác đồng loạt.",
  readTime: "3 phút đọc",
  quickAnswerLabel: "Trả lời nhanh",
  tags: [
    "khi nào thu hoạch tôm thẻ chân trắng",
    "cỡ tôm thu hoạch",
    "cách thu hoạch tôm thẻ"
  ],
  relatedFeature: {
    label: "Ghi chép thu tỉa và thu toàn bộ thế nào?",
    href: "/vi/resources/shrimp-harvest-tracking"
  },
  relatedLinks: [
    {
      href: "/vi/resources/shrimp-harvest-tracking",
      label: "Ghi chép thu tỉa và thu toàn bộ thế nào?",
      description: "Ghi khối lượng và cỡ tôm thực tế của từng lần thu."
    },
    {
      href: "/vi/resources/vannamei-growth-chart",
      label: "Đọc xu hướng khối lượng tôm thế nào?",
      description: "So sánh số liệu lấy mẫu từng tuần trước khi chốt ngày thu."
    },
    {
      href: "/vi/resources/vannamei-stocking-density",
      label: "Mật độ thả nào hợp với ao của bạn?",
      description: "Xem mật độ và sinh khối ảnh hưởng ra sao đến oxy trong ao."
    }
  ],
  takeaways: [quickAnswer],
  keyTakeaways: [
    "Để biết khi nào thu hoạch tôm thẻ chân trắng, kiểm tra cỡ tôm từ trọng lượng mẫu. Ví dụ, tôm 20 g là cỡ 50 vì lấy 1.000 g chia cho 20 g được 50 con/kg.",
    "Lấy mốc 90–120 ngày nuôi và trọng lượng trung bình 16–20 g mỗi con để chọn ngày thu hoạch.",
    "Chọn thu tỉa nếu một phần tôm đã đạt cỡ mục tiêu và cần giảm mật độ.",
    "Hoãn thu hoạch khi tôm lột xác đồng loạt vì vỏ còn mềm và dễ hư hỏng.",
  ],
  sections: [
    {
      heading: "Khi nào tôm thẻ chân trắng sẵn sàng thu hoạch?",
      body: [
        "Tôm thẻ chân trắng sẵn sàng thu sau 90-120 ngày nuôi khi đạt trung bình 16-20 gram mỗi con hoặc đạt cỡ bạn nhắm tới.",
        "Trước khi chốt ngày, bạn lấy mẫu ở vài chỗ trong ao. Chia tổng khối lượng mẫu cho số con để tính khối lượng trung bình (ABW). Tính số ngày nuôi từ lúc thả giống. Hai ao cùng ngày thả có thể lớn nhanh chậm khác nhau vì thức ăn và điều kiện nước khác nhau. So ABW và độ đồng đều của mẫu với cỡ bên mua yêu cầu."
      ]
    },
    {
      heading: "Thu tỉa khác gì thu toàn bộ?",
      body: [
        "Thu tỉa bắt bớt tôm lớn để giảm mật độ, còn thu toàn bộ là bắt hết tôm trong ao vào cuối vụ.",
        "Bạn có thể thu tỉa khi một phần tôm đã đạt cỡ, nhất là khi tôm lớn không đều hoặc sinh khối gây áp lực lên oxy hòa tan (DO). Khi bớt sinh khối, số tôm dùng oxy cũng giảm. Đo lại DO và chỉnh lượng thức ăn theo sinh khối còn trong ao. Thu toàn bộ khi mẫu từ nhiều điểm trong ao cho thấy tôm đã đạt cỡ cần bán."
      ]
    },
    {
      heading: "Có nên thu hoạch khi tôm đang lột xác?",
      body: [
        "Không nên thu lúc tôm lột xác đồng loạt vì vỏ mới còn mềm và dễ hư hỏng.",
        "Vỏ mới cần thời gian để cứng lại sau khi lột. Lấy mẫu kiểm tra độ cứng trước khi đặt lịch thu. Nếu nhiều con còn mềm vỏ, đợi 1-2 ngày rồi kiểm tra lại trước khi chốt lịch."
      ]
    },
    {
      heading: "Thu hoạch tôm thẻ chân trắng thế nào cho đúng?",
      body: [
        "Hạ mực nước từ từ, bắt tôm, rồi phân cỡ, rửa và đóng gói nhanh.",
        "Chuẩn bị lưới, thùng sạch và đá trước. Khi thu toàn bộ, hạ nước từ từ để tôm không dồn đột ngột vào vùng nước nông. Khi thu tỉa, chỉ bắt lượng dự kiến, giữ nước và sục khí cho tôm còn lại. Phân cỡ, rửa bằng nước sạch, rồi làm lạnh và đóng gói ngay để giữ tôm lạnh và làm chậm quá trình giảm chất lượng."
      ]
    },
    {
      heading: "Mốc tham khảo khi thu hoạch tôm thẻ chân trắng",
      body: [
        "Dùng mốc 90-120 ngày nuôi và khối lượng trung bình 16-20 gram mỗi con khi kiểm tra tôm trong ao."
      ],
      table: {
        compact: true,
        caption: "Mốc tham khảo khi thu hoạch tôm thẻ chân trắng",
        columns: [
          "Nội dung kiểm tra",
          "Mốc tham khảo"
        ],
        rows: [
          [
            "Tuổi thu hoạch",
            "90-120 ngày"
          ],
          [
            "Khối lượng trung bình",
            "16-20 gram mỗi con"
          ],
          [
            "Kiểm tra trước khi thu",
            "Độ cứng của vỏ qua lấy mẫu"
          ],
          [
            "Tránh",
            "Ngày tôm lột xác đồng loạt"
          ],
          [
            "Rút nước",
            "Từ từ"
          ]
        ]
      },
      noteLabel: "Ví dụ tính cỡ từ Shrimply",
      note: "Cỡ tôm là số con trên một kilogram. Chia 1.000 gram cho khối lượng mỗi con. Tôm 20 gram là cỡ 50. Tôm 16 gram là khoảng cỡ 62 (tính ra 62,5 con/kg). Vậy 16-20 gram tương ứng khoảng cỡ 50-62. Ghi ABW từ mẫu vào Shrimply mỗi tuần và theo dõi xem ABW đã gần 16-20 gram chưa trước khi chốt ngày thu."
    }
  ],
  checklist: [],
  faqs: [
    {
      question: "Tôm thẻ bao nhiêu ngày và bao nhiêu gram thì thu?",
      answer: quickAnswer
    },
    {
      question: "Cần kiểm tra gì trước khi thu tôm?",
      answer: "Kiểm tra độ cứng của vỏ, xem tôm có đang lột xác đồng loạt không, rồi cân mẫu trước khi thu."
    },
    {
      question: "Khi nào nên thu tỉa?",
      answer: "Khi một phần tôm trong ao đã đạt cỡ và bạn cần giảm mật độ."
    },
    {
      question: "Vì sao không nên rút nước đột ngột?",
      answer: "Rút nước từ từ giúp giảm stress khi tôm tụ vào vùng nước nông. Phân cỡ, rửa và làm lạnh ngay để giữ chất lượng thịt."
    }
  ],
  author: defaultResourceAuthorVI,
  image: {
    ...harvestImage,
    alt: "Minh họa cách thu hoạch tôm thẻ chân trắng bằng lưới và giỏ ở bờ ao",
  },
  sources: harvestSources,
};
