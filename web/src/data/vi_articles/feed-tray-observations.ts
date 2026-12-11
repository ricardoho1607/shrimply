import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "feed-tray-observations",
  section: "Thức ăn & Kho bãi",
  label: "Thức ăn & Kho bãi",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorBlockLabel: "Tác giả và chuyên gia phản biện",
  title: "Cách đọc nhá tôm thẻ chân trắng để chỉnh cữ ăn",
  seoTitle: "Cách đọc nhá tôm thẻ chân trắng để chỉnh cữ ăn",
  description: "Giai đoạn nuôi lớn, kiểm tra nhá sau khi cho ăn 1,5 đến 2 giờ. Nhá hết thì tăng 5 đến 10 phần trăm. Nếu còn trên 50 phần trăm, ngừng cho ăn và kiểm tra nước ao.",
  heading: "Bạn đọc nhá thức ăn của tôm thẻ chân trắng thế nào?",
  quickAnswerLabel: "Trả lời nhanh",
  readTime: "6 phút đọc",
  tags: ["cách đọc nhá", "nhá tôm thẻ chân trắng", "kiểm tra nhá"],
  publishedAt: "2026-06-08",
  updatedAt: "2026-12-10",
  image: {
    src: "/resources/images/vannamei-feed-tray-topic-18.webp",
    alt: "Cách đọc nhá thức ăn tôm thẻ chân trắng, từ nhá hết tới nhá còn trên 50 phần trăm",
    width: 1440,
    height: 810,
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: {
    label: "Phần mềm quản lý thức ăn",
    href: "/vi/features/feed-inventory",
  },
  takeaways: [
    "Ở giai đoạn nuôi lớn, kiểm tra nhá sau khi cho ăn 1,5 đến 2 giờ, tăng 5 đến 10 phần trăm nếu nhá hết và điều kiện nước tốt, còn nếu dư trên 50 phần trăm thì ngừng cho ăn và kiểm tra nước.",
  ],
  keyTakeawaysAfterContent: true,
  sections: [
    {
      heading: "Khi nào bạn nên kiểm tra nhá sau khi cho ăn?",
      body: [
        "Kiểm tra nhá sau khi cho ăn 1 đến 2,5 giờ, tùy giai đoạn của tôm.",
        "DOC là số ngày nuôi kể từ khi thả giống. Tôm nhỏ di chuyển chậm và mất nhiều thời gian hơn để tìm và ăn viên thức ăn. Tôm lớn ăn nhanh hơn, nên bạn kiểm tra sớm trước khi viên mềm và rã. Viên đã rã dễ khiến bạn tưởng tôm ăn hết.",
        "Nhấc nhá chậm và giữ ngang để thức ăn thừa không rơi. Trong cùng giai đoạn, giữ thời gian chờ như nhau ở mỗi cữ.",
      ],
      table: {
        caption: "Thời điểm kiểm tra nhá theo giai đoạn",
        compact: true,
        columns: ["Giai đoạn", "DOC hoặc khối lượng", "Thời gian sau khi cho ăn"],
        rows: [
          ["Tôm giống và tôm nhỏ", "DOC 15 đến 30", "2,0 đến 2,5 giờ"],
          ["Nuôi lớn", "DOC 31 đến 60", "1,5 đến 2 giờ"],
          ["Giai đoạn cuối", "DOC trên 60 hoặc nặng trên 15 g", "1,0 đến 1,5 giờ"],
        ],
      },
    },
    {
      heading: "Nhá hết thức ăn có nghĩa là gì?",
      body: [
        "Nhá hết nghĩa là tôm đã ăn hết phần trong nhá và bạn có thể tăng dần cữ tiếp theo 5 đến 10 phần trăm.",
        "Chỉ tăng khi oxy hòa tan (DO) và nhiệt độ phù hợp. Tổng mức tăng tối đa là 10% mỗi 24 giờ. Tăng quá nhanh dễ để lại viên thừa. Khi phân hủy, chúng tiêu hao oxy và giải phóng amoniac.",
        "Ghi kết quả từng nhá ở mỗi cữ và lấy trung bình trước khi chỉnh thức ăn. Một nhá hết chỉ phản ánh vị trí đó. Dòng quạt, bùn đáy và vùng ít oxy có thể làm kết quả khác nhau giữa các nhá. So sánh mức trung bình với DO, nhiệt độ, pH và thời tiết. Nước lạnh làm tôm chuyển hóa chậm, còn pH dao động mạnh hoặc amoniac hay nitrit cao có thể khiến tôm bị stress và ăn ít.",
        "Dùng [khẩu phần mỗi ngày](/vi/resources/vannamei-feeding-rate) theo sinh khối ước tính làm mức đầu. Dựa vào nhá để chỉnh cữ sau và [tính FCR](/vi/resources/fcr-shrimp-farming) để biết bạn đã dùng bao nhiêu thức ăn cho mỗi kilôgam sinh khối tăng thêm. Lưu các số liệu cùng nhau trong [nhật ký ao Shrimply](/vi/resources/shrimp-farm-record-keeping).",
      ],
    },
    {
      heading: "Nhá còn khoảng một nửa thức ăn có nghĩa là gì?",
      body: [
        "Khi nhá còn 20 đến 50 phần trăm, giảm cữ tiếp theo 20 đến 30 phần trăm.",
        "Để mọi người đọc nhá giống nhau, cân cùng lượng ban đầu rồi ước tính phần còn lại so với lượng đó. Dùng chung các mốc. Hết sạch là 0%, dư ít là dưới 10%, dư vừa là 20 đến 50%, và dư nhiều là trên 50%. Nếu kết quả nằm giữa hai mức, kiểm tra lại lượng ban đầu và so sánh các nhá trước khi chỉnh.",
        "Dư vừa có thể do khẩu phần hơi nhiều hoặc sức ăn giảm khi tôm bắt đầu lột xác hay DO giảm. Đo DO và nhiệt độ ngay, rồi dọn viên đã mềm để lần sau dễ đọc nhá.",
      ],
    },
    {
      heading: "Nhá còn đầy thức ăn có nghĩa là gì?",
      body: [
        "Nếu nhá còn đầy, tạm ngừng hoặc giảm thức ăn 50 đến 100 phần trăm và kiểm tra nước cùng sức khỏe tôm ngay.",
        "Nếu còn trên 50%, hoãn cữ tiếp theo trong lúc kiểm tra nước. Chờ kết quả cải thiện rồi mới tính chuyện tăng thức ăn.",
      ],
      items: [
        "Đo DO ngay. Dưới 3,5 ppm là mức nguy hiểm. Bật toàn bộ quạt nước dự phòng để tăng oxy.",
        "Đo amoniac và nitrit. Tìm tôm chết dưới đáy và ghi vào [nhật ký tôm chết](/vi/resources/shrimp-mortality-tracking).",
        "Tìm vỏ lột và dấu hiệu tôm yếu. Nếu tôm tiếp tục chết nhiều hơn hoặc bỏ ăn, nhờ chuyên gia sức khỏe thủy sản kiểm tra.",
      ],
      table: {
        caption: "Bảng đọc thức ăn thừa trên nhá và chỉnh cữ tiếp theo",
        columns: ["Kết quả nhá", "Tình trạng có thể gặp", "Chỉnh cữ tiếp theo", "Việc cần làm"],
        rows: [
          ["Hết sạch (còn 0%)", "Tôm ăn mạnh, có thể thiếu thức ăn", "Tăng dần 5 đến 10 phần trăm nếu DO và nhiệt độ phù hợp", "Duy trì sục khí và theo dõi amoniac"],
          ["Dư ít (dưới 10%)", "Khẩu phần có thể vừa đủ", "Giữ nguyên khẩu phần", "Duy trì sục khí và kiểm tra nước theo lịch"],
          ["Dư vừa (20 đến 50%)", "Giảm sức ăn, bắt đầu lột xác, dư nhẹ hoặc DO giảm", "Giảm 20 đến 30 phần trăm", "Đo DO và nhiệt độ ngay, rồi vệ sinh nhá"],
          ["Dư nhiều (trên 50% đến còn nguyên)", "Có thể tôm bị stress nặng, DO dưới 3,5 ppm, amoniac hoặc nitrit tăng, hoặc có bệnh", "Tạm ngừng hoặc giảm 50 đến 100 phần trăm", "Bật toàn bộ quạt dự phòng, kiểm tra tôm chết và chất lượng nước"],
        ],
      },
    },
    {
      heading: "Bạn đọc nhá thế nào khi tôm lột xác hoặc có dấu hiệu bệnh?",
      body: [
        "Khi tôm lột xác hoặc có dấu hiệu bệnh, theo sát lượng thức ăn thừa và chờ nhá hết trở lại rồi mới tăng khẩu phần.",
        "Khi [tôm lột xác đồng loạt](/vi/resources/udang-vaname-moulting), sức ăn có thể giảm mạnh trong 24 đến 48 giờ. Giảm thức ăn 30 đến 50% vào ngày lột, và bỏ cữ nếu nhá đã dư nhiều. Vỏ mới còn mềm nên tôm trốn và ít ăn. Viên thừa phân hủy sẽ tiêu hao oxy và giải phóng amoniac.",
        "Nếu nhá vẫn còn thức ăn sau đợt lột hoặc tôm có dấu hiệu bệnh, làm theo các bước kiểm tra khi [tôm bỏ ăn](/vi/resources/udang-vaname-tidak-mau-makan).",
      ],
    },
    {
      heading: "Bạn nên bỏ bao nhiêu thức ăn vào nhá?",
      body: [
        "Dùng 1 đến 2 phần trăm tổng khẩu phần mỗi cữ cho các nhá, thường là 1,2 đến 1,5 phần trăm, rồi chia đều.",
        "Đặt 4 đến 6 nhá cho ao 1.000 đến 3.000 m², cách bờ 2 đến 4 mét. Chọn đáy cứng, sạch bùn đen, nằm trên đường tôm tìm ăn và tránh luồng nước mạnh từ quạt. Nước chảy mạnh có thể cuốn viên đi, làm nhá trông như đã hết.",
        "Cân hoặc dùng cốc đong đã đối chiếu với cân để các cữ có cùng tỷ lệ.",
      ],
    },
    {
      heading: "Ngoài thức ăn thừa, bạn kiểm tra gì khi nhấc nhá?",
      body: [
        "Ngoài thức ăn thừa, hãy kiểm tra ruột, gan tụy, phân và vỏ lột trên nhá.",
        "Quan sát tôm di chuyển và xem vài con dưới ánh sáng tốt. Dùng nhá để kiểm tra sức khỏe hằng ngày và quyết định cần xem kỹ điều gì tiếp theo.",
      ],
      items: [
        "Ruột đầy, đặc và nâu sẫm cho thấy tôm vừa ăn tốt. Ruột rỗng, đứt đoạn hoặc trắng nhợt có thể liên quan đến stress hoặc rối loạn tiêu hóa, kể cả nhiễm trùng.",
        "Gan tụy là cơ quan tiêu hóa ở đầu. Ở tôm khỏe, cơ quan này thường chắc và nâu sẫm. Nếu nhợt, sưng hoặc mềm, kiểm tra kỹ vì nó giúp tiêu hóa và dự trữ dinh dưỡng.",
        "Phân đặc và chìm thường là bình thường. Phân mềm, nhớt hoặc trắng có thể là dấu hiệu sớm của vấn đề như hội chứng phân trắng. Xem dấu hiệu đó có ở nhiều nhá không.",
        "Nếu bạn thấy phân trắng, hãy xem các bước xử lý ban đầu trong bài này. [Bạn xử lý bệnh phân trắng trên tôm thẻ chân trắng thế nào?](/vi/resources/white-feces-disease-shrimp)",
        "Vỏ rụng cho thấy tôm đang lột xác. Nếu nhiều vỏ xuất hiện cùng lúc, kiểm tra xem sức ăn có giảm trước khi đổi khẩu phần.",
      ],
    },
  ],
  intro: "Nếu mỗi cữ bạn cho 20 kg thức ăn và dùng 4 nhá, phần đưa vào nhá là 20 kg × 1,2% = 240 g. Chia đều 240 g cho 4 nhá, mỗi nhá khoảng 60 g.",
  checklist: [
    "Đặt nhá ở các điểm đại diện cho ao bạn, tránh bùn và dòng chảy mạnh.",
    "Cân lượng bỏ nhá và nhấc đúng giờ theo giai đoạn tôm.",
    "Kiểm tra viên thừa, hoạt động của tôm, ruột, gan tụy, phân và vỏ lột.",
    "Lấy trung bình các nhá rồi so với DO, nhiệt độ, pH và thời tiết trước khi chỉnh cữ.",
    "Dọn thức ăn mềm và rong bám trước cữ sau.",
  ],
  keyTakeaways: [
    "Cách đọc nhá bắt đầu bằng việc lấy trung bình kết quả khắp ao bạn.",
    "Ở DOC 31 đến 60, kiểm tra nhá sau khi cho ăn 1,5 đến 2 giờ.",
    "Nếu nhá hết và DO cùng nhiệt độ phù hợp, tăng dần 5 đến 10 phần trăm.",
    "Nếu còn 20 đến 50 phần trăm, giảm cữ sau 20 đến 30 phần trăm.",
    "Nếu còn trên 50 phần trăm, hoãn cho ăn và kiểm tra chất lượng nước.",
  ],
  recordWithShrimply: {
    heading: "Ghi chép với Shrimply",
    body: "Ghi kết quả nhá, DO và tăng trưởng của tôm theo từng ao trong Shrimply để Orson giúp bạn đọc xu hướng. Ghi ở mỗi cữ rồi lấy trung bình tất cả các nhá. So sánh sức ăn với DO và ghi chú lột xác để cân nhắc tăng hay giảm thức ăn. Dùng thử miễn phí cho tối đa 10 ao.",
    app: {
      href: "/vi/vannamei-shrimp-farming-app",
      label: "Ứng dụng nuôi tôm Shrimply",
    },
    pricing: {
      href: "/pricing",
      label: "Xem các gói Shrimply",
    },
  },
  faqs: [
    {
      question: "Bạn nên cho tôm ăn bao nhiêu mỗi ngày?",
      answer: "Dùng tỷ lệ cho ăn theo sinh khối làm mức đầu. Chỉnh dần theo sinh khối ước tính, cân mẫu, kết quả nhá, chất lượng nước, thời tiết và xu hướng tôm chết. Khi nhá hết, chỉ tăng nếu tăng trưởng và nước ao phù hợp.",
    },
    {
      question: "Thức ăn thừa trên nhá tôm thẻ chân trắng có nghĩa là gì?",
      answer: "Có thể do cho ăn dư hoặc tôm ăn ít vì DO thấp, nước xấu, lột xác đồng loạt, thời tiết thay đổi hoặc mới nhiễm bệnh. Kiểm tra nhiều nhá và xem nhật ký nước trước khi đổi khẩu phần nhiều.",
    },
    {
      question: "Tỷ lệ thức ăn cho vào nhá bao nhiêu là phù hợp?",
      answer: "Dùng 1 đến 2 phần trăm tổng khẩu phần mỗi cữ, thường là 1,2 đến 1,5 phần trăm, rồi chia đều. Với cữ 20 kg và 4 nhá, tỷ lệ 1,2 phần trăm cho 240 g tổng cộng, khoảng 60 g mỗi nhá.",
    },
    {
      question: "Bạn nên chờ bao lâu trước khi kiểm tra nhá?",
      answer: "DOC 15 đến 30, chờ 2,0 đến 2,5 giờ. DOC 31 đến 60, chờ 1,5 đến 2 giờ. DOC trên 60 hoặc tôm nặng trên 15 g, chờ 1,0 đến 1,5 giờ.",
    },
    {
      question: "Bạn cần xem những dấu hiệu nào khi nhấc nhá?",
      answer: "Xem hoạt động của tôm, độ đầy của ruột, tình trạng gan tụy, phân và vỏ lột.",
    },
    {
      question: "Bạn chỉnh cữ tiếp theo theo nhá thế nào?",
      answer: "Nhá hết thì tăng dần 5 đến 10 phần trăm, tối đa 10 phần trăm mỗi 24 giờ, nếu DO và nhiệt độ phù hợp. Còn dưới 10 phần trăm thì giữ nguyên. Còn 20 đến 50 phần trăm thì giảm 20 đến 30 phần trăm. Còn trên 50 phần trăm thì tạm ngừng hoặc giảm 50 đến 100 phần trăm, tăng tối đa sục khí và kiểm tra nước cùng sức khỏe tôm.",
    },
  ],
  sources: [
    {
      title: "Cultured Aquatic Species Fact Sheet: Penaeus vannamei",
      publisher: "Food and Agriculture Organization of the United Nations (FAO)",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices for Shrimp Farming",
      publisher: "Marine Products Export Development Authority (MPEDA)",
      url: "https://mpeda.gov.in/?page_id=728",
    },
  ],
};
