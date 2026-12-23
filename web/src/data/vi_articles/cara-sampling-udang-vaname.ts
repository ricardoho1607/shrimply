import type { ResourceArticle } from "../resourceLibrary";
import { vannameiSamplingResource } from "../vannameiSamplingResource";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  ...vannameiSamplingResource,
  section: "Tăng trưởng & Thu mẫu",
  label: "Tăng trưởng & Thu mẫu",
  author: { ...defaultResourceAuthorVI, name: "Tim Operasional Teknis Shrimply", type: "Organization" },
  authorBlockLabel: "Tác giả",
  title: "Lấy mẫu tôm thẻ chân trắng thế nào cho đúng?",
  seoTitle: "Cách lấy mẫu tôm thẻ và tính ABW, ADG, sinh khối",
  description: "Cứ 7-10 ngày, dùng chài lấy 100-200 con tôm thẻ chân trắng ở 3-4 điểm trong ao. Tính ABW, cỡ tôm, ADG và sinh khối để điều chỉnh lượng thức ăn hằng ngày.",
  quickAnswerLabel: "Trả lời nhanh",
  takeaways: ["Cứ 7-10 ngày, bạn dùng chài lấy tổng cộng 100-200 con tôm thẻ chân trắng ở 3-4 điểm trong ao rồi chia tổng trọng lượng mẫu cho số tôm để tính ABW."],
  readTime: "4 phút đọc",
  tags: ["lấy mẫu tôm thẻ", "ABW", "ADG", "sinh khối"],
  image: { ...vannameiSamplingResource.image, alt: "Cách lấy mẫu tôm thẻ (cara sampling udang vaname) mỗi 7-10 ngày tại 3-4 điểm, cân 100-200 con và tính ABW, cỡ tôm" },
  relatedFeature: { label: "Phần mềm Quản lý Tăng trưởng & Lấy mẫu Tôm", href: "/vi/features/growth-sampling" },
  keyTakeaways: [
    "Khi lấy mẫu tôm thẻ chân trắng, cứ 7-10 ngày bạn chài tổng cộng 100-200 con ở cùng 3-4 điểm trong ao.",
    "Lấy tổng trọng lượng mẫu tính bằng gam chia cho số con để có ABW. Cỡ tôm = 1.000 ÷ ABW.",
    "Ở giai đoạn tăng trưởng nhanh DOC 45-80, ADG tham khảo là 0,25-0,35 g/ngày.",
    "Nhân số tôm sống ước tính với ABW để tính sinh khối. Kiểm tra sàng ăn trước khi tăng thức ăn.",
  ],
  sections: [
    {
      heading: "Lấy mẫu tôm thẻ chân trắng là gì và vì sao cần làm?",
      body: [
        "Lấy mẫu là bắt và cân một phần tôm trong ao mỗi 7-10 ngày để theo dõi sức lớn mà không cần tháo cạn ao.",
        "Một lần cân cho bạn biết trọng lượng trung bình mỗi con (ABW). So với lần trước, bạn tính được mức tăng trọng trung bình mỗi ngày (ADG). Nếu ước tính được số tôm còn sống, bạn cũng tính được sinh khối, tức tổng trọng lượng tôm sống trong ao.",
      ],
    },
    {
      heading: "Lấy mẫu tôm thẻ chân trắng thế nào cho đúng?",
      body: [
        "Dùng chài lấy tổng cộng 100-200 con ở 3-4 điểm phân bố đều trong ao.",
      ],
      ordered: true,
      items: [
        "Chọn ngày và giờ lấy mẫu ổn định. Ghi ngày, giờ, số ngày nuôi từ khi thả (DOC) và vị trí chài. Lần sau quay lại đúng các điểm này.",
        "Chuẩn bị chài sạch mắt nhỏ, thau nước ao và cân. Đặt dụng cụ đựng tôm lên cân khi còn trống rồi bấm nút trừ bì để cân về 0.",
        "Lấy tôm ở từng điểm, không lựa theo cỡ. Giữ tôm trong nước ao khi chờ cân.",
        "Để ráo sơ, cân nhanh từng mẻ và đếm số con. Giữ tôm luôn ướt và nhẹ nhàng thả lại ao ngay sau khi cân từng mẻ.",
        "Cộng trọng lượng tôm đã trừ bì và số con của tất cả các mẻ. Dùng hai số tổng này để tính ABW của ao.",
      ],
      noteLabel: "Lưu ý.",
      note: "Đừng chỉ chài gần quạt nước hoặc chỗ cho ăn. Đừng để tôm khô trên bờ. Chỉ đếm số tôm trong chài thì chưa đủ để tính tỷ lệ sống (SR). [Cách tính tỷ lệ sống (SR) của tôm thẻ chân trắng như thế nào?](/vi/resources/survival-rate-sr-udang-vaname)",
    },
    {
      heading: "Tính ABW, ADG và sinh khối từ kết quả lấy mẫu như thế nào?",
      body: [
        "Lấy tổng trọng lượng mẫu chia cho số con để tính ABW, lấy chênh lệch ABW chia cho số ngày giữa hai lần lấy mẫu để tính ADG và nhân số tôm sống ước tính với ABW để tính sinh khối.",
        "Ví dụ tính ABW và cỡ tôm. Nếu 120 con nặng 600 g thì ABW = 600 ÷ 120 = 5 g/con. Cỡ tôm = 1.000 ÷ 5 = 200 con/kg.",
        "Ví dụ tính ADG. ABW tăng từ 8,0 g lên 10,1 g trong 7 ngày. Mức tăng là 10,1 - 8,0 = 2,1 g. ADG = 2,1 ÷ 7 = 0,30 g/ngày, nằm trong khoảng tham khảo 0,25-0,35 g/ngày ở giai đoạn tăng trưởng nhanh DOC 45-80.",
        "Ví dụ tính sinh khối. Nếu ước tính còn 75.000 con sống và ABW là 10 g thì sinh khối = 75.000 × 10 = 750.000 g = 750 kg.",
      ],
      table: {
        compact: true,
        caption: "Bảng công thức lấy mẫu tôm thẻ chân trắng",
        columns: ["Chỉ tiêu", "Mốc tham khảo hoặc công thức"],
        rows: [
          ["Tần suất", "Mỗi 7-10 ngày"],
          ["Vị trí lấy mẫu", "3-4 điểm"],
          ["Tổng số tôm mẫu", "100-200 con"],
          ["ABW (g/con)", "Tổng trọng lượng mẫu (g) ÷ số con"],
          ["Cỡ tôm (con/kg)", "1.000 ÷ ABW"],
          ["ADG (g/ngày)", "(ABW lần này - ABW lần trước) ÷ số ngày giữa hai lần lấy mẫu"],
          ["ADG tham khảo ở DOC 45-80", "0,25-0,35 g/ngày"],
          ["Sinh khối (g)", "Số tôm sống ước tính × ABW (g/con)"],
        ],
      },
      afterTable: "Xem [bảng tăng trưởng theo DOC](/vi/resources/vannamei-growth-chart) để so sánh ADG theo tuổi tôm. Nhiệt độ nước và [mật độ thả](/vi/resources/vannamei-stocking-density) cũng ảnh hưởng đến tốc độ tăng trưởng.",
    },
    {
      heading: "Mỗi lần lấy mẫu cần bắt bao nhiêu con tôm?",
      body: [
        "Lấy tổng cộng 100-200 con từ 3-4 điểm trong một ao.",
        "Tôm lớn có thể đến chỗ cho ăn nhanh hơn. Nếu chỉ chài ở đó hoặc gần quạt nước, mẫu có thể có quá nhiều tôm lớn. ABW cao hơn thực tế khiến bạn ước tính dư sinh khối và cho ăn quá nhiều. Vi khuẩn tiêu thụ oxy khi phân hủy thức ăn thừa.",
        "Chài ở nhiều điểm giúp bạn cân cả những con tôm nhỏ có thể bị bỏ sót ở điểm đầu tiên.",
      ],
    },
    {
      heading: "Có dùng kết quả lấy mẫu để tính lượng thức ăn không?",
      body: [
        "Có. Bạn dùng ABW để tính cỡ tôm và sinh khối, rồi dựa vào sinh khối để tính khẩu phần hằng ngày.",
        "Tra tỷ lệ theo ABW trong [bảng cho ăn](/vi/resources/vannamei-feeding-rate). Nhân sinh khối tính bằng kg với tỷ lệ này để có khẩu phần ban đầu mỗi ngày. Nếu ABW tăng đột ngột mà [sàng ăn vẫn còn thức ăn](/vi/resources/feed-tray-observations), hãy kiểm tra lại điểm lấy mẫu và cân trước khi tăng khẩu phần.",
        "Đối chiếu tổng lượng thức ăn với phần sinh khối tăng thêm khi [tính hệ số chuyển đổi thức ăn (FCR)](/vi/resources/fcr-shrimp-farming).",
      ],
    },
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi ngày lấy mẫu, ABW và lượng thức ăn của từng ao trong Shrimply, rồi so sánh ADG và sinh khối giữa các lần lấy mẫu. Khi hỏi Orson, hãy ghi thêm DOC, giờ, điểm chài, số con và tổng trọng lượng từ sổ theo dõi tại ao. Orson giúp bạn xem xu hướng tăng trưởng và cân nhắc có cần chỉnh khẩu phần không. Miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Ứng dụng nuôi tôm Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    { question: "Bao lâu nên lấy mẫu tôm thẻ một lần?", answer: "Cứ 7-10 ngày lấy mẫu một lần. Giữ nguyên vị trí và giờ chài để dễ so sánh." },
    { question: "Mỗi lần lấy mẫu bao nhiêu con?", answer: "Dùng chài lấy tổng cộng 100-200 con ở 3-4 điểm trong ao." },
    { question: "Có thể dựa vào kết quả lấy mẫu để điều chỉnh thức ăn không?", answer: "Có. Dùng ABW và số tôm sống ước tính để tính sinh khối, rồi kiểm tra sàng ăn trước khi đổi khẩu phần hằng ngày." },
    { question: "Tính ABW và cỡ tôm thế nào?", answer: "ABW = tổng trọng lượng mẫu tính bằng gam ÷ số con. Cỡ tôm = 1.000 ÷ ABW tính bằng gam mỗi con." },
    { question: "Chỉ đếm số tôm trong chài có đủ để tính SR không?", answer: "Không. Diện tích mỗi lần chài có thể khác nhau và một số con có thể thoát ra. SR = số tôm sống ước tính ÷ số tôm đã thả × 100%." },
    { question: "ADG tham khảo ở DOC 45-80 là bao nhiêu?", answer: "Ở giai đoạn tăng trưởng nhanh DOC 45-80, ADG tham khảo là 0,25-0,35 g/ngày. Lấy chênh lệch ABW chia cho số ngày giữa hai lần lấy mẫu." },
  ],
};
