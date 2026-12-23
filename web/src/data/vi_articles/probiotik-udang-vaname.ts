import type { ResourceArticle } from "../resourceLibrary";
import { vannameiProbioticsBase } from "../vannameiProbiotics";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...vannameiProbioticsBase("/vi", "Người nuôi đổ hỗn hợp men vi sinh màu nâu từ xô ở bờ ao tôm"),
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  title: "Dùng men vi sinh cho tôm thẻ chân trắng thế nào?",
  seoTitle: "Men vi sinh cho tôm thẻ chân trắng: Cách dùng và liều",
  description: "Men vi sinh cho tôm thẻ chân trắng có thể ủ với mật rỉ đường trong 24 giờ nếu nhãn hướng dẫn. Tìm hiểu về Bacillus, Lactobacillus và cách đọc liều trên nhãn.",
  quickAnswer: "Men vi sinh Bacillus và Lactobacillus dùng cho nước ao tôm thẻ chân trắng được ủ với mật rỉ đường trong 24 giờ trước khi tạt nếu nhãn sản phẩm hướng dẫn như vậy.",
  intro: "Mỗi lần dùng men vi sinh, hãy ghi tên sản phẩm, liều theo nhãn, thời gian ủ và ngày sử dụng vào phần ghi chú vận hành trong nhật ký chất lượng nước ao của bạn trên Shrimply. Đo oxy hòa tan (dissolved oxygen, DO) và amoniac trước và sau khi dùng, vào cùng giờ trong ngày. So sánh số đo của từng ao để xem DO có tăng hoặc amoniac có giảm không. Ghi cả thay đổi về lượng thức ăn, sục khí hoặc thay nước vì chúng cũng ảnh hưởng đến kết quả.",
  readTime: "4 phút đọc",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả và thẩm định chuyên môn",
  relatedFeature: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm thẻ chân trắng" },
  takeaways: [
    "Xem mục đích sử dụng, loại vi khuẩn và mật độ trên nhãn.",
    "So sánh DO và amoniac trước và sau khi dùng.",
  ],
  keyTakeaways: [
    "Bacillus và Lactobacillus là men vi sinh thường dùng cho tôm thẻ chân trắng. Với sản phẩm dùng cho nước, ủ với mật rỉ đường 24 giờ trước khi tạt nếu nhãn yêu cầu.",
    "Dùng đúng liều trên nhãn vì mật độ vi khuẩn khác nhau giữa các sản phẩm.",
    "Men vi sinh phù hợp có thể giúp hạn chế Vibrio, phân hủy thức ăn thừa và kiểm soát amoniac để giữ chất lượng nước ao.",
    "Nuôi cấy Bacillus cho ao có độ mặn bằng nước biển sạch không có clo hoạt tính, độ mặn gần ao, mật rỉ đường và sục khí mạnh khoảng 24 giờ theo nhãn.",
    "Men vi sinh được dùng để phòng ngừa và không thay thế kháng sinh khi cần dùng để điều trị.",
  ],
  sections: [
    {
      heading: "Men vi sinh có tác dụng gì với tôm thẻ chân trắng?",
      body: [
        "Men vi sinh phù hợp có thể giúp hạn chế Vibrio có hại, phân hủy thức ăn thừa và duy trì chất lượng nước ao.",
        "Men vi sinh dùng cho nước hoạt động trong ao. Vi khuẩn có lợi cạnh tranh chỗ sống và thức ăn với Vibrio. Một số giúp phân hủy chất hữu cơ, một số giúp kiểm soát amoniac. Thức ăn thừa khi phân hủy cũng có thể sinh amoniac, nên bạn vẫn cần theo dõi [các chỉ tiêu chất lượng nước](/vi/resources/vannamei-water-quality-parameters), đặc biệt là DO và amoniac.",
        "Men vi sinh trộn vào thức ăn đi vào cơ thể tôm khi ăn và hỗ trợ sức khỏe đường ruột. Cả hai loại đều dùng để phòng ngừa và chăm sóc ao thường xuyên.",
      ],
    },
    {
      heading: "Ao tôm thường dùng loại men vi sinh nào?",
      body: [
        "Bacillus và Lactobacillus là hai nhóm vi khuẩn thường dùng làm men vi sinh cho tôm thẻ chân trắng.",
        "Một số loại Bacillus tạo enzyme giúp phân hủy chất hữu cơ. Lactobacillus tạo axit lactic và thường dùng để hỗ trợ đường ruột. Mỗi loại có thể có tác dụng khác nhau, nên hãy xem mục đích sử dụng trên nhãn.",
        "Tìm tên vi khuẩn và số CFU (colony-forming units, đơn vị hình thành khuẩn lạc) trên mỗi gam hoặc mililít. CFU ước tính số vi khuẩn sống có thể tạo khuẩn lạc và cho biết mật độ vi khuẩn trong sản phẩm. Xem phần hướng dẫn để tìm liều dùng.",
      ],
    },
    {
      heading: "Ủ men vi sinh cho ao tôm thế nào cho đúng?",
      body: [
        "Ủ men vi sinh dùng cho nước với mật rỉ đường trong 24 giờ trước khi tạt nếu nhãn yêu cầu cách này.",
        "Đường trong mật rỉ cung cấp năng lượng cho vi khuẩn. Thời gian ủ giúp vi khuẩn hoạt động và sinh sôi. Nếu nhãn ghi dùng trực tiếp, hãy tạt theo hướng dẫn.",
      ],
      ordered: true,
      items: [
        "Trộn men vi sinh, mật rỉ đường và nước sạch theo lượng ghi trên nhãn.",
        "Đậy thùng và sục khí theo hướng dẫn trên nhãn.",
        "Để hỗn hợp trong 24 giờ nếu nhãn ghi thời gian đó.",
        "Tạt đều khắp ao theo hướng dẫn.",
      ],
    },
    {
      heading: "Nuôi cấy Bacillus bằng nước biển thế nào cho đúng?",
      body: [
        "Có thể nuôi cấy Bacillus bằng nước biển cho ao của bạn, miễn là sản phẩm thương mại đó được hướng dẫn nuôi cấy và nhãn cho phép cách này. Bacillus chịu được độ mặn từ 0 đến 35 ppt, nên điểm quan trọng không chỉ là nước biển hay nước ngọt, mà là độ mặn của nước nuôi cấy phải gần với độ mặn của ao sẽ tạt xuống.",
        "Vi khuẩn nuôi cấy trong nước ngọt rồi tạt thẳng xuống ao có độ mặn cao có thể bị sốc thẩm thấu, tức là bị stress đột ngột do chênh lệch độ mặn lớn. Với ao nước lợ hoặc nước biển, hãy nuôi cấy ngay từ đầu bằng nước biển sạch có độ mặn gần với ao của bạn, thay vì nuôi trong nước ngọt rồi chuyển đột ngột.",
        "Nước nuôi cấy phải sạch và không có clo hoạt tính, vì clo có thể giết vi khuẩn bạn đang nuôi. Không dùng nước máy có clo. Mật rỉ đường là nguồn cacbon, tức là thức ăn, cho vi khuẩn trong lúc nuôi cấy, và sục khí mạnh suốt quá trình giúp Bacillus luôn có oxy.",
      ],
      ordered: true,
      items: [
        "Chuẩn bị thùng sạch và nước biển sạch không có clo hoạt tính, với độ mặn gần độ mặn ao của bạn.",
        "Cho men vi sinh Bacillus thương mại đúng liều trên nhãn và mật rỉ đường đúng lượng trên nhãn. Không tự đoán liều, vì mật độ vi khuẩn khác nhau giữa các sản phẩm.",
        "Sục khí mạnh và liên tục trong suốt quá trình nuôi cấy, đậy thùng lỏng và để ở nơi có bóng mát.",
        "Nuôi cấy khoảng 24 giờ, hoặc theo thời gian ghi trên nhãn sản phẩm của bạn.",
        "Khi nuôi cấy xong, tạt đều khắp ao ngay theo hướng dẫn trên nhãn. Không để hỗn hợp đã nuôi cấy quá lâu, vì vi khuẩn hoạt động và chất lượng hỗn hợp có thể giảm.",
        "Đo DO của ao trước và sau khi dùng vào cùng giờ trong ngày, rồi ghi lại kết quả.",
      ],
    },
    {
      heading: "Ao tôm dùng men vi sinh với liều bao nhiêu?",
      body: [
        "Dùng liều ghi trên nhãn vì mật độ vi khuẩn khác nhau giữa các sản phẩm.",
        "Nếu nhãn ghi liều theo mét khối nước, hãy tính theo thể tích nước trong ao của bạn. Nếu ghi theo kilôgam thức ăn, hãy dùng khối lượng thức ăn sẽ trộn.",
        "Khi vụ nuôi kéo dài, thức ăn thừa và chất thải có thể tích tụ, làm tăng lượng chất hữu cơ. Kiểm tra [khẩu phần thức ăn hằng ngày](/vi/resources/vannamei-feeding-rate) và số đo nước trước khi xem lại lịch dùng men. Luôn dùng đúng liều trên nhãn.",
      ],
      table: {
        caption: "Bảng hướng dẫn dùng men vi sinh cho tôm thẻ chân trắng",
        compact: true,
        columns: ["Mục", "Hướng dẫn"],
        rows: [
          ["Loại vi khuẩn", "Bacillus, Lactobacillus"],
          ["Ủ men", "Với mật rỉ đường, 24 giờ trước khi dùng nếu nhãn hướng dẫn"],
          ["Liều", "Theo nhãn vì mật độ vi khuẩn khác nhau giữa các sản phẩm"],
          ["Mục đích", "Phòng ngừa và chăm sóc thường xuyên"],
          ["Kháng sinh", "Tránh sản phẩm bị cấm và tuân thủ giới hạn dư lượng của thị trường nhập khẩu"],
        ],
      },
    },
    {
      heading: "Men vi sinh có thay được kháng sinh không?",
      body: [
        "Men vi sinh giúp phòng ngừa, nhưng không thay thế việc điều trị khi tôm bị bệnh và cần dùng thuốc.",
        "Lô tôm xuất khẩu có thể bị từ chối nếu có dư lượng thuốc bị cấm hoặc vượt giới hạn của thị trường nhập khẩu. Nếu tôm bị bệnh hoặc chết nhiều hơn, hãy nhờ cán bộ thú y thủy sản tìm nguyên nhân và kiểm tra quy định của thị trường nhập khẩu trước khi dùng thuốc.",
      ],
    },
    {
      heading: "Ghi chép với Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Ghi từng lần dùng men vi sinh, liều và kết quả đo DO, amoniac của từng ao trong [Shrimply](/vi/vannamei-shrimp-farming-app), và Orson giúp bạn đọc xu hướng. [Dùng thử miễn phí cho tối đa 10 ao](/pricing).",
      ],
    },
  ],
  faqs: [
    {
      question: "Bao lâu thì dùng men vi sinh cho ao tôm một lần?",
      answer: "Dùng theo lịch trên nhãn trong suốt vụ nuôi. Sau khi thay nước hoặc khi thức ăn thừa và chất thải tích tụ, hãy kiểm tra chất lượng nước và hướng dẫn sản phẩm trước khi dùng thêm.",
    },
    {
      question: "Có thể trộn men vi sinh vào thức ăn tôm không?",
      answer: "Có, nếu nhãn cho phép trộn vào thức ăn. Tạt xuống nước hoặc trộn thức ăn theo nhãn. Với sản phẩm dùng cho nước cần ủ bằng mật rỉ đường, hãy ủ 24 giờ nếu nhãn ghi thời gian đó.",
    },
    {
      question: "Men vi sinh có an toàn cho tôm thẻ chân trắng không?",
      answer: "Có thể dùng sản phẩm Bacillus hoặc Lactobacillus dành cho tôm thẻ chân trắng để phòng ngừa nếu làm đúng theo nhãn. Đo DO và amoniac sau khi dùng để xem ao phản ứng thế nào.",
    },
    {
      question: "Có thể nuôi cấy Bacillus bằng nước biển không?",
      answer: "Có, nếu sản phẩm thương mại được hướng dẫn nuôi cấy và nhãn cho phép. Dùng nước biển sạch không có clo hoạt tính với độ mặn gần ao của bạn, thêm mật rỉ đường theo nhãn, sục khí mạnh khoảng 24 giờ, rồi tạt đều ngay. Tránh nuôi cấy trong nước ngọt rồi tạt thẳng xuống ao có độ mặn cao vì vi khuẩn có thể bị sốc thẩm thấu.",
    },
  ],
};
