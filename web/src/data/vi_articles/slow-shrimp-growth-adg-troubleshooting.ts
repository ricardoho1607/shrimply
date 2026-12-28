import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "slow-shrimp-growth-adg-troubleshooting",
  section: "Tăng trưởng & Thu mẫu",
  label: "Xử lý chậm lớn & ADG",
  author: defaultResourceAuthorVI,
  title: "Tôm thẻ chân trắng chậm lớn: Nguyên nhân và cách xử lý",
  seoTitle: "Tôm thẻ chân trắng chậm lớn: Nguyên nhân và cách xử lý",
  heading: "Vì sao tôm thẻ chân trắng của bạn chậm lớn và còi?",
  description: "Tôm thẻ chậm lớn? So sánh với mốc 10-12 gam ở DOC 60 và 18-22 gam ở DOC 90. Kiểm tra DO, FCR, chất lượng thức ăn, mật độ và EHP, rồi tính ADG để theo dõi ao.",
  quickAnswer: "Tôm thẻ chân trắng khỏe mạnh đạt 10-12 gam ở DOC 60 và 18-22 gam ở DOC 90. Nếu thấp hơn các mốc này, hãy kiểm tra điều gì đang kìm hãm tăng trưởng.",
  imageBeforeQuickAnswer: true,
  readTime: "8 phút đọc",
  tags: [
    "tôm chậm lớn",
    "xử lý tôm chậm lớn",
    "suy giảm ADG",
    "tốc độ tăng trưởng bình quân ngày",
    "trọng lượng bình quân MBW",
    "sinh khối ao tôm",
    "tỷ lệ sống của tôm",
    "tăng trưởng tôm thẻ chân trắng",
    "tôm phân đàn lệch size",
    "thu mẫu tôm",
    "kiểm tra nhá cho ăn",
    "vi bào tử trùng EHP",
  ],
  publishedAt: "2026-07-10",
  image: {
    src: "/resources/images/slow-shrimp-growth-adg-troubleshooting-vannamei.png",
    alt: "Infographic kiểm tra tôm thẻ chậm lớn qua lấy mẫu, thức ăn, chất lượng nước và sức khỏe",
    width: 1672,
    height: 941,
  },
  updatedAt: "2026-11-29",
  relatedFeature: { label: "Phần Mềm Quản Lý Tăng Trưởng & Thu Mẫu", href: "/vi/features/growth-sampling" },
  takeaways: ["Các yếu tố chính gồm EHP, FCR xấu đi, DO thấp, thức ăn kém chất lượng và mật độ thả quá cao.", "Kiểm tra DO và chất lượng nước, xem lại FCR và xét nghiệm PCR tìm EHP nếu tôm không đồng đều về kích cỡ."],
  keyTakeaways: [
    "Nếu tôm thẻ chân trắng chậm lớn, tính mức tăng trọng bình quân ngày (ADG). Ví dụ, trọng lượng trung bình tăng từ 5 lên 10 gam trong 20 ngày thì ADG là 0,25 gam mỗi ngày.",
    "Lấy 10–12 gam ở DOC 60 và 18–22 gam ở DOC 90 làm mốc trọng lượng ban đầu.",
    "Lấy mẫu mỗi 7–10 ngày theo cùng một cách để có thể so sánh kết quả.",
    "Kiểm tra oxy hòa tan, nhất là gần sáng, vì oxy thấp có thể làm tôm ăn ít đi.",
    "Nếu tôm vẫn chậm lớn và kích cỡ ngày càng chênh lệch, nhờ phòng xét nghiệm kiểm tra EHP bằng PCR.",
  ],
  faqs: [
    {
      question: "Tôm còi có thể bắt kịp đà tăng trưởng không?",
      answer: "Tôm bị EHP kìm hãm khó bắt kịp. Tôm có thể lớn tốt hơn sau khi bạn khắc phục vấn đề về nước hoặc thức ăn."
    },
    {
      question: "Bao lâu nên lấy mẫu tăng trưởng tôm một lần?",
      answer: "Mỗi 7-10 ngày. Dùng cùng một cách lấy mẫu để so sánh kết quả từ ao của bạn."
    },
    {
      question: "ABW và ADG khác nhau thế nào?",
      answer: "ABW là trọng lượng trung bình mỗi con. ADG là phần trọng lượng tăng mỗi ngày tính từ lần lấy mẫu trước."
    },
    {
      question: "Cách tính ADG của tôm thế nào?",
      answer: "ADG = (MBW hiện tại trừ MBW lần trước) chia cho số ngày giữa hai lần lấy mẫu. Tăng từ 5 gam lên 10 gam trong 20 ngày thì ADG = 0,25 gam mỗi ngày."
    },
    {
      question: "Nhá sạch mà MBW không tăng có ý nghĩa gì?",
      answer: "Thức ăn có thể đã được tôm ăn hoặc bị dòng nước cuốn đi. Kiểm tra SR, sinh khối, độ rải đều, vị trí nhá, độ đầy ruột và chất lượng nước trước khi tăng thức ăn."
    },
    {
      question: "Tôm thẻ nên nặng bao nhiêu ở DOC 60 và DOC 90?",
      answer: "Dùng 10-12 gam ở DOC 60 và 18-22 gam ở DOC 90 làm mốc ban đầu, rồi theo dõi xu hướng trong ao của bạn."
    }
  ],
  sections: [
    {
      heading: "Tôm thẻ chân trắng nên nặng bao nhiêu ở DOC 60 và DOC 90?",
      body: [
        "Trọng lượng tham chiếu của tôm thẻ chân trắng là 10-12 gam ở DOC 60 và 18-22 gam ở DOC 90."
      ],
      table: {
        caption: "Bảng mục tiêu tăng trưởng tôm thẻ chân trắng",
        compact: true,
        columns: [
          "Chỉ tiêu",
          "Mục tiêu hoặc ghi chép"
        ],
        rows: [
          [
            "DOC 60",
            "10-12 gam"
          ],
          [
            "DOC 90",
            "18-22 gam"
          ],
          [
            "Tần suất lấy mẫu",
            "Mỗi 7-10 ngày"
          ],
          [
            "Chỉ số cần ghi",
            "ABW, ADG, SR"
          ]
        ]
      },
      noteLabel: "Công thức tính ADG tôm và ví dụ",
      note: "ADG = (MBW hiện tại trừ MBW lần trước) chia cho số ngày giữa hai lần lấy mẫu. Nếu MBW tăng từ 5 gam lên 10 gam trong 20 ngày, ADG = 0,25 gam mỗi ngày. Mục tiêu DOC 60 là 10-12 gam. Nếu tôm của bạn nặng 8 gam ở DOC 60, tôm còn thiếu 2-4 gam so với mục tiêu. Ghi ABW hằng tuần trong Shrimply và xem xu hướng có tiến gần mục tiêu trước khi tăng thức ăn.",
      afterTable: "DOC là số ngày nuôi. Dùng các khoảng này làm mốc ban đầu. Mật độ thả, mùa vụ, độ mặn, thức ăn và khả năng sục khí ảnh hưởng đến tăng trưởng, nên mỗi ao có mục tiêu ADG riêng. [Cách đọc bảng tăng trưởng tôm thế nào?](/vi/resources/vannamei-growth-chart)"
    },
    {
      heading: "Vì sao tôm thẻ chân trắng chậm lớn?",
      body: [
        "Các yếu tố chính gồm EHP, FCR xấu đi, DO thấp, thức ăn kém chất lượng và mật độ thả quá cao.",
        "Bắt đầu với những kiểm tra ít tốn kém nhất. FCR là hệ số chuyển đổi thức ăn và DO là oxy hòa tan."
      ],
      ordered: true,
      items: [
        "Kiểm tra DO và chất lượng nước. DO thấp làm tôm giảm ăn. Xem xu hướng DO, nhất là lúc gần sáng, cùng pH sáng và chiều, nhiệt độ, độ mặn, amoniac và nitrit. Kiểm tra quạt nước, vùng nước ít lưu thông và cặn hữu cơ. [Cần kiểm tra những chỉ số chất lượng nước nào?](/vi/resources/vannamei-water-quality-parameters)",
        "Xem lại số liệu FCR. Nếu lượng thức ăn tăng mà sinh khối gần như đứng yên, đối chiếu nhật ký thức ăn, mẫu tăng trưởng và ước tính SR (tỷ lệ sống). Ước tính sai số lượng tôm có thể làm lệch FCR.",
        "Kiểm tra chất lượng và lượng thức ăn. Xem tình trạng thức ăn, độ rải đều, vị trí nhá và độ đầy ruột tôm. Thức ăn hỏng hoặc rải không đều có thể làm tôm ăn ít đi. Nhá sạch chỉ cho biết thức ăn đã biến mất ở điểm đó. Nếu còn thức ăn thừa hoặc tôm giảm ăn, hoãn tăng khẩu phần và làm theo quy trình ao của bạn. [Nên cho tôm ăn bao nhiêu?](/vi/resources/vannamei-feeding-rate)",
        "Kiểm tra lại mật độ thực tế. Ước tính lại số tôm và sinh khối từ lấy mẫu và ghi chép tôm chết. Tỷ lệ sống cao hơn dự kiến làm tăng cạnh tranh thức ăn và nhu cầu oxy. Bỏ sót tôm chết có thể khiến bạn cho ăn theo mức sinh khối đã giảm.",
        "Kiểm tra EHP (Enterocytozoon hepatopenaei) bằng xét nghiệm PCR tại phòng xét nghiệm nếu tôm tiếp tục chậm lớn và kích cỡ càng chênh lệch. Ghi nhận theo ao và DOC. Hạn chế chuyển chài, nhá và nước từ ao nghi nhiễm. EHP có thể cản trở quá trình hấp thu dinh dưỡng. Chỉ dựa vào chậm lớn thì chưa thể xác nhận EHP. Nếu tôm còi còn kèm chủy cong hoặc râu nhăn, kiểm tra thêm khả năng [bệnh IHHNV trên tôm thẻ chân trắng](/vi/resources/penyakit-ihhnv-udang-vaname-kerdil).",
        "[Bệnh EHP ở tôm thẻ chân trắng là gì?](/vi/resources/ehp-shrimp-disease)",
      ]
    },
    {
      heading: "Lấy mẫu để tính ABW và ADG của tôm thế nào?",
      body: [
        "Lấy mẫu hằng tuần để tính trọng lượng trung bình (ABW) và tăng trọng mỗi ngày (ADG), rồi đối chiếu với bảng tăng trưởng.",
        "ABW và MBW đều là trọng lượng trung bình mỗi con. Cân mẫu đại diện lấy từ nhiều điểm trong ao và chia tổng trọng lượng cho số con. Giữ cách làm và giờ lấy mẫu nhất quán mỗi 7-10 ngày để kết quả phản ánh tăng trưởng. Ghi DOC, điểm lấy mẫu, số con, ABW, ADG, SR và chênh lệch cỡ theo ao. Lấy mẫu lại nếu kết quả đáng ngờ trước khi đổi lượng thức ăn hoặc kế hoạch thu hoạch."
      ]
    },
    {
      heading: "Làm gì khi tôm nằm dưới đường tăng trưởng?",
      body: [
        "Kiểm tra DO và chất lượng nước, xem lại FCR và xét nghiệm PCR tìm EHP nếu tôm không đồng đều về kích cỡ.",
        "Làm theo danh sách kiểm tra trong 48 giờ. Chưa tăng thức ăn vì phần thừa làm tăng tải hữu cơ khi nước chưa ổn định hoặc tôm còn giảm ăn."
      ],
      items: [
        "Ngày đầu. Kiểm tra lại MBW, ADG, cách lấy mẫu và số con. Xem nhá, hoạt động của tôm, tôm chết và quạt nước. Ghi chất lượng nước và thời tiết.",
        "Ngày thứ hai. Đối chiếu số liệu lấy mẫu, chất lượng nước, phản ứng ăn trên nhá, thức ăn và số tôm chết. Khắc phục dần vấn đề rõ nhất và ghi lại việc bạn đã làm.",
        "Lần lấy mẫu tiếp theo. Tính lại ABW, ADG, SR, sinh khối và FCR. Theo dõi sức ăn, độ ổn định của nước và tăng trọng. Liên hệ phòng xét nghiệm nếu tôm vẫn không tăng trọng hoặc có thêm dấu hiệu sức khỏe bất thường."
      ]
    },
    {
      heading: "Ghi chép với Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Ghi thức ăn, DO và tăng trưởng của tôm theo từng ao trong [Shrimply](https://www.shrimplytech.com/vi/vannamei-shrimp-farming-app), và Orson giúp bạn đọc xu hướng. [Dùng thử miễn phí cho tối đa 10 ao](https://www.shrimplytech.com/pricing)."
      ]
    }
  ],
  checklist: [],
  sources: [
    {
      title: "Cultured Aquatic Species Information Programme: Penaeus vannamei",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm"
    },
    {
      title: "Shrimp Feed Management: Issues and Perspectives",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/T583/root/18.pdf"
    },
    {
      title: "Best Management Practices for a Mangrove-Friendly Shrimp Farming",
      publisher: "SEAFDEC Aquaculture Department",
      url: "https://repository.seafdec.org/handle/20.500.12066/1947"
    },
    {
      title: "Training Manual on Shrimp Culture and Disease Management in Inland Saline Areas",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2022/12/Final-Training-Manual-shrimp-culture-and-disease-managment_c.pdf"
    },
    {
      title: "Enterocytozoon hepatopenaei Infection in Shrimp: Diagnosis, Interventions, and Food Safety Guidelines",
      publisher: "Microorganisms (MDPI)",
      url: "https://www.mdpi.com/2076-2607/12/1/21"
    }
  ],
};
