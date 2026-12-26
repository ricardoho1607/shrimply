import type { ResourceArticle } from "../resourceLibrary";
import { shrimpGradingResource } from "../shrimpGradingResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...shrimpGradingResource,
  section: "Thu hoạch & Tài chính",
  label: "Theo dõi thu hoạch",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả và Người thẩm định",
  title: "Làm sao phân loại và chia cỡ tôm thẻ chân trắng để bán được giá cao hơn?",
  seoTitle: "Phân loại cỡ tôm thẻ chân trắng: Bảng U20-U70 & cách lọc",
  description: "Phân loại cỡ tôm thẻ tính theo số con mỗi kg. Cỡ U30 gồm 21-30 con/kg (trung bình 33 g). Xem bảng U20-U70, cách giữ lạnh 0-4°C và quy tắc tránh rớt giá.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: [
    "Phân loại cỡ tôm thẻ chân trắng được tính theo số con trên mỗi kg, trong đó U30 là 21-30 con/kg với trọng lượng trung bình 33 g/con ở mức 30 con/kg, và phân loại chuẩn có thể giúp giá bán tăng theo mức ví dụ Rp5.000-Rp15.000/kg tùy người mua và ngày bán.",
  ],
  readTime: "5 phút đọc",
  tags: ["phân loại cỡ tôm thẻ chân trắng", "cỡ tôm U20 U30 U40", "sortir grading udang vaname", "số con mỗi kg"],
  image: {
    ...shrimpGradingResource.image,
    alt: "Đồ họa phân loại cỡ tôm thẻ chân trắng (sortir grading udang vaname) từ U20 đến U70+ con/kg kèm công thức tính ABW từ mẫu 1 kg",
  },
  relatedFeature: { label: "Phần mềm ghi chép & theo dõi thu hoạch tôm", href: "/vi/features/shrimp-harvest-tracking" },
  keyTakeaways: [
    "Phân loại cỡ tôm thẻ chân trắng (sortir grading udang vaname) chia tôm theo số con mỗi kg, trong đó U30 gồm 21-30 con/kg với trọng lượng trung bình 33 g/con ở mức 30 con/kg.",
    "Mức ví dụ từ tài liệu thị trường Indonesia cho thấy phân loại chuẩn có thể tăng giá Rp5.000-Rp15.000/kg, bán lẫn cỡ có nguy cơ mất Rp15.000-Rp20.000/kg và chênh lệch giữa các cỡ có thể đạt Rp20.000-Rp50.000/kg, thay đổi theo người mua và ngày bán.",
    "Làm lạnh nhanh ở 0-4°C trong 5-10 phút, cân mẫu 1 kg bằng cân điện tử độ chính xác 1 g và hoàn tất phân loại trong 15-20 phút cho mỗi thùng 50-100 kg.",
    "Giữ sai số trong mức dung sai người mua 2-3 con/kg và lọc lại nếu tỷ lệ tôm lẫn cỡ khác vượt quá 30%.",
  ],
  sections: [
    {
      heading: "Phân loại cỡ tôm thẻ chân trắng là gì?",
      body: [
        "Phân loại cỡ là tách tôm theo số con trên mỗi kg, nên số con mỗi kg càng ít thì tôm trong ao của bạn càng lớn và giá bán càng cao.",
        "Trong thương mại tôm, chữ U trước con số (như U20 hay U30) là viết tắt của under, nghĩa là dưới một mốc số con nhất định. Tại trại nuôi Indonesia, cách tính phổ biến là đếm số con mỗi kg cho tôm nguyên con còn đầu, trong khi một số đơn vị xuất khẩu tính theo pound (1 pound khoảng 0,45 kg), nhất là với tôm bỏ đầu. Vì vậy, bạn luôn cần xác nhận trước với người mua là họ tính theo kg hay pound, nguyên đầu hay bỏ đầu và ranh giới từng cỡ ra sao.",
        "Vì sao phân loại quyết định trực tiếp tiền bán tôm? Người mua trả giá theo từng nhóm cỡ. Nếu bạn trộn tôm lớn với tôm nhỏ trong cùng một thùng, người mua thường áp giá của cỡ nhỏ nhất cho cả thùng. Xem trước [biểu đồ tăng trưởng tôm thẻ](/vi/resources/vannamei-growth-chart) trước ngày thu giúp bạn ước lượng ao đang tiến tới cỡ nào.",
      ],
    },
    {
      heading: "Tiêu chuẩn cỡ tôm thẻ chân trắng trên thị trường Indonesia là bao nhiêu?",
      body: [
        "Cỡ tôm thẻ chân trắng trên thị trường Indonesia thường chia từ U20 (từ 20 con/kg trở xuống) đến U70+ (trên 60 con/kg), trong đó U30 gồm 21-30 con/kg và đạt trung bình 33 g/con ở mức 30 con/kg.",
        "Để không có mức đếm nào rơi vào khoảng trống, mốc đúng 20 con/kg được xếp vào nhóm U20 (20 con/kg trở xuống) trước khi U30 bắt đầu từ 21-30 con/kg. Lưu ý rằng tiêu chuẩn SNI 2728:2018 quy định về độ tươi, vệ sinh và chuỗi lạnh cho tôm tươi chứ không ấn định cứng một bảng cỡ duy nhất, và mỗi người mua có thể có khung cỡ riêng nên bạn cần đối chiếu trước khi thu.",
        "Về đầu ra, nhà xuất khẩu thường mua cỡ 30-50 với trọng tâm là cỡ 30 và 40, cùng U20 cho phân khúc xuất khẩu cao cấp. Kênh nội địa như nhà hàng, khách sạn và siêu thị tiêu thụ nhiều cỡ 50 và 60, còn cỡ 70 và 80 chủ yếu đi chợ địa phương và cơ sở chế biến.",
      ],
      table: {
        caption: "Bảng tiêu chuẩn cỡ tôm thẻ chân trắng theo kg",
        columns: ["Nhóm cỡ", "Số con mỗi kg", "Trọng lượng trung bình / mức ví dụ", "Kênh tiêu thụ phổ biến"],
        rows: [
          ["U20", "Từ 20 con/kg trở xuống", "Từ 50 g trở lên (ở mức 20 con/kg)", "Xuất khẩu cao cấp và khách chuyên biệt"],
          ["U30", "21-30 con/kg", "33 g/con (ở mức 30 con/kg)", "Xuất khẩu chính (trong nhóm xuất khẩu cỡ 30-50)"],
          ["U40", "31-40 con/kg", "25 g/con (ở mức 40 con/kg)", "Xuất khẩu chính (trong nhóm xuất khẩu cỡ 30-50)"],
          ["U50", "41-50 con/kg", "20 g/con (ở mức 50 con/kg)", "Xuất khẩu (cỡ 30-50) và nội địa (nhà hàng, khách sạn, siêu thị)"],
          ["U60", "51-60 con/kg", "17 g/con (ở mức 60 con/kg)", "Nội địa (nhà hàng, khách sạn, siêu thị)"],
          ["U70+", "Trên 60 con/kg", "Từ 14 g trở xuống (ở mức 70+ con/kg)", "Chợ địa phương và chế biến (cỡ 70 và 80)"],
          ["Mức ví dụ tăng giá (không cam kết)", "Phân loại chuẩn", "Rp5.000-Rp15.000/kg", "Mức tham khảo ví dụ, thay đổi theo người mua và ngày"],
          ["Mức ví dụ hụt giá & chênh cỡ (không cam kết)", "Bán lẫn cỡ / lệch nhóm", "Hụt Rp15.000-Rp20.000/kg; chênh giữa các cỡ Rp20.000-Rp50.000/kg", "Mức tham khảo ví dụ, thay đổi theo người mua và ngày"],
        ],
      },
      afterTable: "Mọi con số bằng Rp trong bảng chỉ là mức ví dụ từ nguồn tham khảo thị trường Indonesia, thay đổi theo người mua, khu vực và ngày thu hoạch, không phải mức giá cam kết.",
    },
    {
      heading: "Quy trình phân loại cỡ tôm thẻ chân trắng từng bước ra sao?",
      body: [
        "Hãy làm lạnh nhanh tôm trong nước đá 0-4°C suốt 5-10 phút, tách tôm chết hoặc dập, trải một lớp trên bàn phân loại, đếm mẫu 1 kg và hoàn tất mỗi thùng 50-100 kg trong 15-20 phút.",
        "Tốc độ và nhiệt độ lạnh quan trọng ngang với cỡ tôm. Nếu để tôm lâu ở nhiệt độ thường, enzyme phân hủy hoạt động nhanh khiến vỏ xỉn màu, thịt mềm và bị hạ hạng dù tôm to. Kết hợp quy trình này với việc cân và ghi phiếu bán rõ ràng trong [hướng dẫn theo dõi thu hoạch tôm](/vi/resources/shrimp-harvest-tracking).",
      ],
      ordered: true,
      items: [
        "Làm lạnh nhanh (pre-cooling) bằng đá vảy hoặc nước đá 0-4°C trong 5-10 phút để làm chậm quá trình thâm đen và giữ thịt tôm săn chắc.",
        "Tách riêng tôm chết, vỡ vỏ, long đầu hoặc mềm thịt ngay từ đầu để không kéo chất lượng cả thùng đi xuống.",
        "Trải tôm thành một lớp mỏng trên bàn phân loại sạch, thoát nước tốt, đặt trong bóng mát và đeo găng tay sạch. Trải một lớp giúp nhìn rõ chênh lệch kích cỡ và tránh đọng nước bẩn.",
        "Cân mẫu 1 kg bằng cân điện tử độ chính xác 1 g, rồi đếm từng con để xác định đúng nhóm cỡ trước khi dán nhãn.",
        "Chia tôm vào thùng cách nhiệt theo đúng cỡ và chất lượng vỏ. Giữ thời gian phân loại 15-20 phút cho mỗi thùng 50-100 kg để tôm không bị tăng nhiệt.",
        "Đóng gói từng cỡ kèm đá vảy, ghi nhãn rõ cỡ tôm, khối lượng tịnh, ngày thu và mã ao rồi đưa ngay vào bảo quản lạnh 0-4°C.",
      ],
      noteLabel: "Ví dụ tính toán",
      note: "Công thức: ABW (g) = 1.000 chia cho số con trong mẫu 1 kg. Ví dụ: mẫu 1 kg có 30 con thì ABW = 1.000 / 30 = 33 g/con (làm tròn), thuộc nhóm U30 (21-30 con/kg). Nếu có 40 con thì 1.000 / 40 = 25 g/con, thuộc U40 (31-40 con/kg). Nếu có 50 con thì 1.000 / 50 = 20 g/con, thuộc U50 (41-50 con/kg). Hãy kiểm tra mẫu 1 kg này trước khi dán nhãn cả thùng 50-100 kg để số đếm của người mua nằm trong dung sai 2-3 con/kg.",
    },
    {
      heading: "Bán tôm thẻ chân trắng không phân loại có thể lỗ bao nhiêu?",
      body: [
        "Bán tôm lẫn cỡ không phân loại có nguy cơ hụt giá theo mức ví dụ Rp15.000-Rp20.000/kg, còn mức chênh lệch ví dụ giữa các nhóm cỡ có thể lên tới Rp20.000-Rp50.000/kg tùy người mua và ngày bán.",
        "Vì sao mức trừ giá lại lớn như vậy? Nhà máy và thương lái phải tốn thêm công lọc lại và chịu rủi ro thành phẩm không đồng đều. Khi thấy thùng bị lẫn cỡ, họ tự bảo vệ bằng cách áp giá của cỡ nhỏ nhất trong thùng. Các mức Rp nêu trên là khoảng ví dụ từ tài liệu ngành tại Indonesia và luôn thay đổi theo người mua, chất lượng vỏ và ngày giao dịch, không phải mức cam kết.",
        "Hãy nhớ hai mốc thực tế khi giao tôm. Thứ nhất, dung sai phổ biến của người mua là 2-3 con/kg so với nhãn cỡ, nên cần đếm mẫu 1 kg trước khi đóng thùng. Thứ hai, nếu một lô hàng có tỷ lệ lẫn cỡ khác vượt quá 30%, hãy phân loại lại trước khi bán để tôm lớn giữ đúng mức giá của nó. Để tôm đồng đều cỡ hơn ngay từ trong ao, bạn có thể tham khảo thêm [thu tỉa tôm thẻ chân trắng](/vi/resources/panen-parsial-udang-vaname).",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi số con trên mẫu 1 kg, cỡ tôm thu hoạch, khối lượng tịnh, phân loại chất lượng và giá bán theo từng ao trong Shrimply. Nhờ Orson đọc xu hướng cỡ tôm và giá qua từng vụ để lên kế hoạch phân loại tốt hơn. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Cỡ 30 nghĩa là bao nhiêu con mỗi kg?",
      answer: "Cỡ 30 hay U30 nghĩa là 21-30 con/kg, với trọng lượng trung bình 33 g/con ở mức 30 con/kg.",
    },
    {
      question: "Nhà xuất khẩu thường nhận tôm cỡ nào?",
      answer: "Nhà xuất khẩu thường nhận cỡ 30-50 với nhu cầu chính ở cỡ 30 và 40, còn U20 (từ 20 con/kg trở xuống) đi phân khúc xuất khẩu cao cấp tùy quy cách người mua.",
    },
    {
      question: "Dung sai người mua cho nhãn cỡ tôm là bao nhiêu?",
      answer: "Dung sai phổ biến của người mua là 2-3 con/kg so với nhãn cỡ. Nếu tỷ lệ tôm lẫn cỡ khác vượt quá 30% trong một lô, hãy lọc lại trước khi bán.",
    },
    {
      question: "Thời gian phân loại chuẩn cho mỗi thùng là bao lâu?",
      answer: "Nên hoàn tất trong 15-20 phút cho mỗi thùng 50-100 kg sau khi làm lạnh nhanh 0-4°C trong 5-10 phút, rồi đưa ngay vào bảo quản lạnh 0-4°C.",
    },
  ],
};
