import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "shrimp-pond-water-colour-algae",
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  authorHref: "/vi/about",
  authorBlockLabel: "Tác giả và Chuyên gia bình duyệt",
  title: "Màu Nước Ao Tôm Thẻ: Nước Xanh, Nâu và Đục",
  seoTitle: "Màu Nước Ao Tôm Thẻ: Nước Xanh, Nâu và Đục",
  heading: "Nước ao nuôi tôm có màu gì là tốt?",
  description: "Nước ao tôm tốt có màu xanh do tảo và độ trong 30-40 cm. Nước đỏ hoặc đen là dấu hiệu cảnh báo. Xem ý nghĩa từng màu và cách xử lý an toàn cho ao của bạn.",
  quickAnswer: "Nước ao nuôi tôm tốt có màu xanh do thực vật phù du với độ trong 30-40 cm.",
  readTime: "13 phút đọc",
  tags: [
    "màu nước ao tôm",
    "thực vật phù du ao tôm",
    "tảo trong ao nuôi tôm",
    "vi khuẩn lam tảo lam",
    "sụp tảo rớt tảo",
    "oxy hòa tan",
  ],
  publishedAt: "2026-08-28",
  image: {
    src: "/resources/images/shrimp-pond-water-colour-algae-infographic.jpg",
    alt: "Infographic Shrimply so sánh các màu nước ao tôm: xanh lục, nâu vàng, xanh lam và xanh đen cùng hướng dẫn giám sát chất lượng nước",
    width: 1672,
    height: 941,
  },
  updatedAt: "2026-11-30",
  relatedFeature: { label: "Phần mềm Quản lý Chất lượng Nước", href: "/vi/features/water-quality-monitoring" },
  takeaways: [
    "Màu nước chỉ là dấu hiệu nhận biết ban đầu, không phải là kết luận định danh chính xác loài tảo hay chẩn đoán tuyệt đối về tình trạng ao nuôi.",
    "Màu nước biến đổi nhanh chóng là tín hiệu cảnh báo cần kiểm tra khẩn cấp oxy hòa tan (DO), pH, độ trong đĩa Secchi, khí độc amonia (NH3/TAN) và nitrit (NO2).",
    "Luôn soi mẫu dưới kính hiển vi để xác định nhóm sinh vật phù du chiếm ưu thế trước khi quyết định tạt bất kỳ loại hóa chất hay chế phẩm xử lý nào.",
  ],
  keyTakeaways: [
    "Màu nước ao tôm tốt là màu xanh ổn định do thực vật phù du, với độ trong Secchi 30–40 cm khi oxy hòa tan (DO) và pH ổn định.",
    "Đo độ trong ở cùng một điểm mỗi sáng để có thể so sánh kết quả trong ao.",
    "Nếu màu nước đổi nhanh, kiểm tra ngay DO, pH, độ trong Secchi, amoniac và nitrit.",
    "Soi mẫu dưới kính hiển vi trước khi cân nhắc dùng hóa chất vì cùng một màu nước có thể do nhiều nguyên nhân.",
  ],
  sections: [
    {
      heading: "Màu nước nào tốt cho tôm thẻ chân trắng?",
      body: [
        "Nước có màu xanh do thực vật phù du và độ trong 30-40 cm là điều kiện tốt cho tôm thẻ chân trắng.",
        "Thả đĩa Secchi từ từ xuống ao của bạn đến khi vừa không còn nhìn thấy đĩa. Đọc độ sâu trên dây tính từ mặt nước. Đo vào buổi sáng ở cùng một vị trí và trong điều kiện ánh sáng tương tự.",
        "Khi màu nước chủ yếu do tảo, hãy đọc kết quả như sau. Dưới 30 cm, tảo có thể quá dày. Đo oxy hòa tan (DO) trước bình minh và pH buổi chiều, chạy tối đa hệ thống sục khí nếu DO giảm và giảm thức ăn nếu còn dư trên nhá. Ở 30-40 cm, giữ cách quản lý hiện tại nếu màu nước, DO và sức ăn ổn định. Trên 40 cm, tảo có thể quá thưa. Nếu nước trong đột ngột, đo DO, amoniac và nitrit để kiểm tra khả năng tảo tàn. Nếu nước trong dần và tôm vẫn bình thường, theo dõi xu hướng mỗi ngày và cho ăn theo sức ăn của tôm.",
        "Thực vật phù du là các loài tảo nhỏ lơ lửng trong nước. Ban ngày, tảo quang hợp, tạo oxy và hấp thụ carbon dioxide, làm DO và pH tăng. Mật độ tảo ổn định giúp hạn chế dao động lớn ban ngày. Tảo còn là thức ăn tự nhiên cho tôm nhỏ và che bớt ánh sáng xuống đáy, giúp hạn chế rong đáy. Ban đêm tảo cũng dùng oxy, nên đo DO trước bình minh, lúc DO thường thấp nhất. So sánh số đo với [các chỉ tiêu chất lượng nước cho tôm thẻ](/vi/resources/vannamei-water-quality-parameters).",
      ],
    },
    {
      heading: "Nước ao tôm màu nâu trà có nghĩa là gì?",
      body: [
        "Nước màu nâu trà thường do tảo khuê và nhìn chung vẫn an toàn nếu độ trong giữ ở 30-40 cm.",
        "Tảo khuê, còn gọi là tảo silic, có thể làm thức ăn tự nhiên. Màu nâu trà đều và ổn định có thể do tảo khuê. Nếu cần xác định loại tảo, hãy soi mẫu bằng kính hiển vi vì các loại tảo khác cũng có thể làm nước chuyển nâu.",
        "Nếu ao chuyển nâu sau khi mưa làm xói bờ hoặc dòng quạt khuấy đáy, xem hạt đất có lắng xuống trong mẫu nước hay không. Sửa chỗ xói lở và chỉnh hướng dòng chảy để tránh khuấy đáy ao. Nếu tảo khuê ổn định, tiếp tục theo dõi DO, pH và độ trong.",
      ],
    },
    {
      heading: "Nước ao tôm chuyển đỏ hoặc đen có nguy hiểm không?",
      body: [
        "Có, nước đỏ hoặc đen là dấu hiệu cần xử lý ngay vì thường liên quan đến tảo tàn hàng loạt hoặc chất hữu cơ dư thừa.",
        "Giảm thức ăn, chạy tối đa hệ thống sục khí và xi phông cặn nhẹ nhàng để tránh khuấy đáy. Thay một phần nước nếu cần và chỉ dùng nước cấp an toàn. Đo DO ngay và kiểm tra lại trước bình minh. Vi khuẩn dùng oxy để phân hủy tảo chết, trong khi ao mất nguồn oxy từ quang hợp.",
        "Nước đỏ hoặc nâu đỏ cũng có thể do tảo có sắc tố như tảo giáp. Xem tôm có dấu hiệu bất thường không, kiểm tra mùi, váng và tốc độ đổi màu. Soi mẫu hoặc nhờ phòng xét nghiệm nếu tôm bị stress hoặc chết nhiều hơn.",
      ],
    },
    {
      heading: "Nước ao tôm bị đục thì nên làm gì?",
      body: [
        "Kiểm tra xem nước đục do bùn bị khuấy, tảo chết hay thức ăn dư, rồi chọn xi phông, thay một phần nước hoặc giảm thức ăn tùy nguyên nhân.",
        "Ghi màu nước, độ trong và các thay đổi mỗi ngày để [đọc xu hướng chất lượng nước](/vi/resources/water-quality-trends) cùng với DO, pH và lượng thức ăn. Chọn cách xử lý theo dấu hiệu bạn quan sát được.",
        "[Xử lý thế nào khi tảo tàn trong ao nuôi tôm?](/vi/resources/plankton-drop-tambak-udang-vaname)",
      ],
      items: [
        "Bùn bị khuấy. Kiểm tra sau mưa, tìm bờ bị xói hoặc dòng quạt chạm đáy. Chỉnh hướng dòng chảy, giữ sục khí và xi phông cặn nếu có thể làm an toàn.",
        "Tảo tàn. Nếu nước đang đậm màu bỗng trong hoặc đục như sữa, đo DO, amoniac và nitrit. Tăng sục khí tối đa, xi phông chất hữu cơ và cân nhắc thay một phần nước nếu nguồn cấp an toàn.",
        "Thức ăn dư. Kiểm tra thức ăn còn trên nhá và bùn ở hố thu. Giảm khẩu phần theo sức ăn và sinh khối hiện tại. Xi phông thức ăn lắng để nó không tiếp tục tiêu hao oxy khi phân hủy.",
      ],
    },
    {
      heading: "Mỗi màu nước ao tôm nói lên điều gì?",
      body: [
        "Dùng màu nước để chọn yếu tố cần kiểm tra tiếp, vì cùng một màu có thể do nhiều nguyên nhân.",
      ],
      table: {
        columns: ["Màu nước", "Dấu hiệu chỉ điểm khả dĩ", "Lợi ích tiềm năng hoặc rủi ro", "Hành động kiểm tra tiếp theo"],
        rows: [
          ["Xanh ổn định", "Tảo lục hoặc hỗn hợp thực vật phù du", "Tốt khi độ trong 30-40 cm và DO, pH ổn định", "Kiểm tra DO trước bình minh, pH buổi chiều và độ trong Secchi"],
          ["Xanh nâu", "Tảo hỗn hợp hoặc đất lơ lửng", "Có thể xuất hiện trong ao ổn định", "Kiểm tra DO trước bình minh, pH sáng và chiều, cùng xu hướng độ trong"],
          ["Xanh vàng (vàng lục)", "Hỗn hợp tảo lục, vi khuẩn lam hoặc vật chất hữu cơ lơ lửng", "Có thể là trạng thái sinh học bình thường hoặc dấu hiệu cảnh báo sự chuyển giao loài tảo ưu thế", "So sánh màu nước liên tục qua nhiều ngày và soi mẫu kiểm tra dưới kính hiển vi"],
          ["Nâu trà", "Có thể do tảo khuê hoặc đất lơ lửng", "Thường an toàn nếu do tảo khuê, độ trong 30-40 cm và nước ổn định", "Kiểm tra cặn lắng và soi mẫu khi cần"],
          ["Nâu đậm (màu trà đậm / nâu cánh gián)", "Có thể do tảo silic, tảo giáp (Dinoflagellates) hoặc hỗn hợp nhiều nhóm tảo", "Có thể mang lại lợi ích hoặc gây hại nghiêm trọng tùy thuộc vào loài vi tảo ưu thế và mật độ tế bào", "Soi kính hiển vi định danh sinh vật, theo dõi sát dao động nồng độ oxy hòa tan (DO) và pH"],
          ["Xanh lam (xanh ngọc / xanh mực)", "Nhiều khả năng do vi khuẩn lam (tảo lam / Cyanobacteria)", "Một số loài tiết độc tố sinh học, gây mùi hôi tanh bùn đất (geosmin), làm suy thoái chất lượng nước và tổn thương gan tụy tôm", "Quan sát váng bọt nhớt nổi trên mặt nước, tổ chức soi kính hiển vi hoặc gửi mẫu phòng xét nghiệm chuyên sâu"],
          ["Xanh đậm (xanh rêu đặc quánh)", "Hiện tượng tảo nở hoa quá mức (mật độ tảo cực dày)", "Nguy cơ rất cao: pH vọt cao buổi chiều, DO tụt dốc nguy cấp lúc rạng sáng và dễ sụp tảo hàng loạt", "Đo DO trước khi mặt trời mọc, đo pH lúc sáng sớm và chiều muộn, kiểm tra độ trong đĩa Secchi"],
          ["Đỏ hoặc nâu đỏ (nước màu bã trầu)", "Các loài vi tảo có sắc tố đỏ, bao gồm cả tảo giáp (Dinoflagellates)", "Một số loài có thể tiết độc tố sinh học, bám dính gây tổn thương hoặc tắc nghẽn mang tôm", "Soi kính hiển vi định danh chính xác loài sinh vật trước khi đưa ra bất kỳ giải pháp xử lý nào"],
          ["Đen", "Có thể do dư chất hữu cơ hoặc bùn đáy phân hủy", "Quá trình phân hủy tiêu hao oxy và có thể làm tôm bị stress", "Đo DO ngay, kiểm tra bùn và làm theo các bước xử lý khẩn cấp"],
          ["Nước trong (nước trơ / mất màu)", "Mật độ tảo quá nghèo nàn, vừa xảy ra hiện tượng sụp tảo hoặc quá trình keo tụ lắng đọng mạnh", "Suy giảm năng suất tự nhiên; hiện tượng nước trong đột ngột thường báo trước khủng hoảng thiếu oxy hoặc bùng nổ khí độc", "Đo khẩn cấp nồng độ oxy hòa tan, khí độc amonia, nitrit và kiểm tra lại lịch sử màu nước những ngày gần nhất"],
          ["Đục như sữa hoặc trắng đục vo gạo", "Xác tảo tàn phân hủy, bùng phát vi khuẩn, hạt sét mịn lơ lửng hoặc tích tụ mùn bã hữu cơ", "Dấu hiệu của quá trình phân hủy hữu cơ kịch liệt tiêu hao lượng lớn oxy hòa tan", "Kiểm tra oxy hòa tan, amonia, mùi hôi của nước, tình trạng bùn hố xiphông đáy và soi tươi dưới kính hiển vi"],
          ["Độ trong Secchi lý tưởng", "30-40 cm", "Mục tiêu thực hành khi màu nước chủ yếu do tảo", "Tìm nguyên nhân nước đục trước khi suy ra mật độ tảo"],
        ],
      },
    },
    {
      heading: "Bạn cần kiểm tra những chỉ tiêu nước nào?",
      body: [
        "Dùng độ trong 30-40 cm làm mục tiêu thực hành và kiểm tra DO, pH để xem ao có ổn định không.",
      ],
      table: {
        columns: ["Chỉ tiêu đo đạc", "Ngưỡng tham chiếu thực tế", "Dấu hiệu cảnh báo nguy hiểm", "Bối cảnh kỹ thuật quan trọng"],
        rows: [
          ["Oxy hòa tan (DO)", "Trên 4 mg/L", "DO trước bình minh giảm hoặc tôm bị stress", "Nhu cầu oxy thay đổi theo sinh khối, nhiệt độ và độ mặn"],
          ["pH", "7,5-8,5, dao động trong ngày dưới 0,5", "pH buổi chiều gần 9,0 hoặc vượt 9,5", "So sánh số đo buổi sáng và buổi chiều"],
          ["Độ trong Secchi", "30-40 cm", "Dưới 30 cm có thể là tảo quá dày. Trên 40 cm có thể là tảo quá thưa.", "Diễn giải như vậy khi màu nước chủ yếu do tảo, vì bùn cũng làm giảm độ trong"],
          ["Màu nước", "Ổn định qua từng ngày", "Đổi màu đột ngột, nước trong nhanh hoặc nổi váng", "Kiểm tra cùng một vị trí và thời điểm mỗi ngày"],
        ],
      },
    },
    {
      heading: "Nước xanh lam có váng báo hiệu điều gì?",
      body: [
        "Nước xanh lam, váng mặt ao hoặc mùi đất có thể liên quan đến vi khuẩn lam, còn gọi là tảo lam. Nước ấm, nắng mạnh, dòng chảy yếu và dinh dưỡng mất cân đối có thể làm chúng phát triển.",
        "Nhiều loài vi khuẩn lam có khả năng tiết ra độc tố sinh học (như microcystin) gây teo gan tụy, viêm ruột và hoại tử đường tiêu hóa của tôm, nhưng việc chỉ nhìn màu nước không thể khẳng định nồng độ độc tố cụ thể. Hãy nhanh chóng lấy mẫu soi kính hiển vi hoặc gửi mẫu đến phòng xét nghiệm chuyên môn nếu tôm có biểu hiện bỏ ăn, ruột đứt khúc hoặc xuất hiện hao hụt bất thường.",
      ],
    },
    {
      heading: "Dấu hiệu nào cho thấy nước ao đang xấu đi?",
      body: [
        "Để ý màu nước đổi đột ngột, mùi hôi, DO trước bình minh giảm dần hoặc tôm nổi đầu.",
      ],
      items: [
        "Màu nước ao thay đổi quá nhanh, nước đột ngột trong veo hoặc bề mặt hình thành lớp váng bọt, màng sơn dính nhớt.",
        "Nước ao bốc mùi tanh hôi nồng nặc, mùi trứng thối (H2S) hoặc mùi ẩm mốc khó chịu.",
        "Độ trong Secchi giảm nhanh hoặc xuống dưới 30 cm, hoặc pH buổi sáng và buổi chiều chênh nhau hơn 0,5.",
        "Nồng độ oxy hòa tan (DO) đo lúc rạng sáng (trước bình minh) liên tục giảm dần qua từng ngày.",
        "Tôm ăn chậm hoặc bỏ ăn trên nhá (sàn ăn), tôm bơi lờ đờ tập trung dày đặc gần dàn quạt nước hoặc dạt vào mé ao.",
        "Tôm nổi đầu, bơi sát mặt nước vào ban ngày hoặc bắt đầu ghi nhận hiện tượng tôm rớt đáy tích tụ ở hố xiphông.",
        "Tảo có dấu hiệu tàn, nước đổi màu hoặc sụp tảo sau chuỗi ngày thời tiết âm u, mưa dầm thiếu nắng.",
      ],
    },
    {
      heading: "Cần kiểm tra gì khi nước ao đổi màu?",
      body: [
        "Xem lại thức ăn, bùn đáy, dòng chảy, thời tiết và nước cấp để tìm thay đổi trước lúc nước đổi màu.",
      ],
      ordered: true,
      items: [
        "Dư thừa thức ăn và tích tụ mùn bã hữu cơ: Kiểm tra lượng thức ăn thừa trên nhá, rà soát lại bảng tính sinh khối đàn tôm, đo độ dày lớp bùn đáy ở khu vực gom tụ và điều chỉnh khẩu phần cho ăn hợp lý.",
        "Hàm lượng dinh dưỡng hòa tan quá cao: Đo nồng độ amonia (TAN/NH3), nitrit (NO2) và photphat, đồng thời kiểm tra lại nhật ký cho ăn cũng như việc sử dụng các loại phân bón vi lượng, chế phẩm sinh học gần đây.",
        "Mất cân bằng tỷ lệ dinh dưỡng (N:P): Dựa vào kết quả định danh mẫu tảo qua kính hiển vi và tư vấn từ chuyên gia kỹ thuật thủy sản có chuyên môn, thay vì cứng nhắc áp dụng một tỷ lệ N:P lý thuyết chung chung.",
        "Tích tụ bùn đáy hữu cơ (chất thải đáy ao): Kiểm tra hố xiphông trung tâm và ngửi mùi trầm tích đáy; bùn màu đen kịt hoặc bốc mùi trứng thối (khí độc H2S) cho thấy đáy ao đang bị yếm khí nghiêm trọng.",
        "Sự lưu chuyển dòng nước và sục khí yếu: Kiểm tra các góc chết trong ao nơi dòng chảy từ quạt nước không tới được, khu vực dồn ứ váng bọt và hiện tượng màu nước không đồng nhất giữa các vị trí.",
        "Thời tiết nắng nóng gay gắt kéo dài: So sánh diễn biến màu nước, xu hướng tăng vọt của pH buổi chiều và biến động oxy hòa tan liên tục qua nhiều ngày nắng to.",
        "Nguồn nước cấp (nước từ kênh/sông) chưa đảm bảo an toàn: Kiểm tra kỹ nước trong ao lắng/ao sẵn sàng về mật độ tảo tạp, hàm lượng hạt phù sa lơ lửng và rủi ro mầm bệnh trước khi cấp bổ sung vào ao nuôi.",
        "Mưa lớn làm xáo trộn tầng nước hoặc giảm độ mặn đột ngột: Đo độ mặn và nồng độ oxy ở nhiều tầng nước khác nhau (tầng mặt và tầng đáy), bởi nước mưa ngọt nhẹ hơn sẽ tạo thành một lớp phân tầng trên bề mặt gây sốc môi trường và làm sụp tảo.",
      ],
    },
    {
      heading: "Cần làm gì khi nước ao xấu đi nhanh?",
      body: [
        "Ưu tiên giữ đủ oxy, rồi kiểm tra nguyên nhân trong khi tiếp tục theo dõi tôm.",
      ],
      ordered: true,
      items: [
        "Đo nồng độ oxy hòa tan (DO) trước bình minh. Bật tối đa tất cả các dàn quạt nước và hệ thống sục khí oxy đáy nếu DO giảm hoặc tôm có dấu hiệu nổi đầu, stress; duy trì đo lặp lại liên tục cho đến khi chỉ số DO và hành vi của tôm ổn định trở lại.",
        "Đo pH vào sáng sớm và chiều muộn. Nước ao xanh đặc kèm theo pH buổi chiều tăng vọt cảnh báo quá trình quang hợp diễn ra dữ dội; nếu chênh lệch pH ngày đêm tăng lên, đó là tín hiệu đỏ cho thấy hệ đệm của ao đang bị mất kiểm soát.",
        "Kiểm tra nhá ăn (sàn ăn) và rà soát sinh khối thực tế. Ngay lập tức cắt giảm 30-50% lượng thức ăn hoặc ngừng cữ cho ăn tiếp theo nếu tôm bỏ mồi, tôm yếu hoặc nước ao biến động; tuyệt đối không ép ăn dựa trên định mức số liệu đã lên lịch từ trước.",
        "Kiểm tra đáy ao và gom xả xác tảo tàn. Tiến hành xiphông đáy nhẹ nhàng để loại bỏ xác tảo chết tích tụ ở hố gom chất thải (nếu thiết kế ao có hệ thống xiphông), tránh khuấy động mạnh làm phân tán bùn đen độc hại ngược vào cột nước.",
        "Xác định loài thực vật phù du ưu thế bằng kính hiển vi hoặc gửi mẫu khẩn cấp đến phòng lab uy tín khi màu nước biến động nhanh, xuất hiện váng bọt nhớt hoặc sức khỏe tôm suy giảm rõ rệt.",
        "Đánh giá chất lượng nước cấp thay thế. Chỉ tiến hành thay nước hoặc cấp bù khi nguồn nước từ ao lắng đã qua xử lý triệt để, được lọc qua túi lọc mịn và đảm bảo an toàn sinh học tuyệt đối; kiểm soát để việc cấp nước không làm xáo trộn đột ngột nhiệt độ, độ mặn hoặc pH.",
        "Liên hệ ngay với bác sĩ thú y thủy sản hoặc chuyên gia bệnh học tôm giàu kinh nghiệm nếu hiện tượng tôm rớt đáy kéo dài, tôm stress không hồi phục hoặc có dấu hiệu nghi ngờ nhiễm mầm bệnh truyền nhiễm cấp tính.",
      ],
      note: "Tuyệt đối không tùy tiện tạt hóa chất diệt tảo (như đồng sunfat CuSO4, BKC, formaline), thuốc sát trùng, khoáng chất hay men vi sinh chỉ vì nhìn thấy màu nước khác lạ. Việc bức tử một đợt nở hoa của tảo quá nhanh sẽ gây sốc môi trường tàn khốc, làm cạn kiệt sạch oxy hòa tan và giải phóng độc tố ồ ạt khiến tôm chết hàng loạt.",
    },
    {
      heading: "Làm sao để nước ao có màu xanh nâu ổn định?",
      body: [
        "Cho ăn theo sinh khối hiện tại và kết quả kiểm tra nhá, duy trì đủ sục khí, xi phông bùn và theo dõi độ trong tiến về 30-40 cm mỗi ngày.",
        "Cho ăn vừa sức ăn giúp lượng dinh dưỡng vào ao ổn định hơn. Thức ăn dư và bùn tiêu hao oxy khi phân hủy và giải phóng chất dinh dưỡng có thể làm tảo phát triển quá nhanh. Sục khí bổ sung oxy ban đêm và giúp gom chất thải về điểm xi phông.",
        "Chỉ thay một phần nước khi cần và dùng nguồn cấp đã lọc, an toàn. Kiểm tra nhiệt độ, độ mặn và pH trước khi thay để tránh làm tôm bị stress hoặc tảo tàn vì thay đổi đột ngột. Theo dõi độ ổn định của màu nước, độ trong và DO qua từng ngày.",
      ],
    },
    {
      heading: "Làm sao giữ tảo ổn định suốt vụ nuôi?",
      body: [
        "Quản lý thức ăn, sục khí, bùn đáy và nước cấp thường xuyên để giữ oxy và chất dinh dưỡng ổn định hơn.",
      ],
      items: [
        "Điều chỉnh khẩu phần ăn khớp chính xác với tốc độ tăng trưởng sinh khối thực tế và kết quả kiểm tra nhá thức ăn.",
        "Bố trí công suất quạt nước và sục khí đáy tương xứng với tải lượng sinh khối tôm ngày càng tăng trong ao.",
        "Thường xuyên xiphông hút sạch mùn bã đáy ao trong suốt vụ nuôi và cải tạo, xử lý triệt để đáy ao giữa các vụ mùa.",
        "Theo dõi định kỳ xu hướng tích lũy các hợp chất nitơ vô cơ (TAN, NH3, NO2) và hàm lượng chất hữu cơ lơ lửng.",
        "Bảo vệ nguồn nước cấp qua hệ thống ao lắng lắng lọc nhiều cấp, lưới lọc mịn và khử trùng an toàn sinh học trước khi đưa vào ao nuôi.",
        "Duy trì độ kiềm (Alkalinity) ổn định từ 120-160 mg/L CaCO3 để giữ ổn định hệ đệm pH, bổ sung vôi và khoáng tạt định kỳ theo đặc thù nguồn nước trang trại.",
        "So sánh và đối chiếu các thông số vận hành hiện tại với dữ liệu của những vụ nuôi thành công trước đó để nhận diện sớm rủi ro.",
        "Sử dụng kính hiển vi định kỳ để kiểm tra biến động của các dòng tảo và mật độ khuẩn trong ao.",
        "Ghi chép tỉ mỉ diễn biến thời tiết, lượng mưa, các đợt cấp thay nước và biểu hiện thay đổi màu nước vào nhật ký điện tử.",
      ],
    },
    {
      heading: "Khi nào cần kiểm tra màu và chất lượng nước?",
      body: [
        "Kiểm tra màu và độ trong mỗi sáng ở cùng một vị trí, rồi tăng tần suất nếu nước đổi nhanh hoặc tôm có dấu hiệu stress.",
      ],
      table: {
        columns: ["Chỉ tiêu giám sát", "Thời điểm đo đạc đề xuất", "Trường hợp cần tăng tần suất kiểm tra"],
        rows: [
          ["Oxy hòa tan (DO)", "Trước bình minh và chiều muộn, mỗi ngày", "Tảo nở hoa dày, trời âm u kéo dài, tăng khẩu phần thức ăn hoặc tôm có biểu hiện mệt mỏi"],
          ["Độ pH", "Lúc mặt trời mọc và chiều muộn, mỗi ngày", "Màu nước đổi màu nhanh hoặc biên độ dao động pH ngày đêm vượt quá 0,5"],
          ["Màu nước", "Mỗi sáng tại cùng một vị trí", "Màu đổi đột ngột"],
          ["Độ trong Secchi", "Mỗi sáng dưới ánh sáng tương tự", "Nước đậm màu hơn hoặc DO trước bình minh giảm"],
          ["Sức ăn trên nhá (sàn ăn)", "Kiểm tra tại tất cả các cữ kiểm tra nhá theo quy trình", "Tôm ăn chậm, thừa thức ăn hoặc môi trường nước có biến động"],
          ["Tỷ lệ hao hụt & hành vi tôm", "Quan sát tối thiểu mỗi ngày một lần và khi xiphông", "Xuất hiện dấu hiệu stress, tôm bơi lờ đờ, tôm tấp mé hoặc nghi ngờ nhiễm bệnh"],
          ["Độ kiềm (Alkalinity)", "Theo lịch kiểm tra chất lượng nước định kỳ của trang trại", "Sau các cơn mưa lớn hoặc khi chỉ số pH dao động thất thường"],
          ["Khí độc Amonia và Nitrit", "Theo quy trình kiểm tra định kỳ", "Xảy ra hiện tượng sụp tảo, dư thừa nhiều thức ăn hoặc tôm rớt đáy gia tăng"],
          ["Định danh thực vật phù du (soi kính)", "Định kỳ nếu có kính hiển vi", "Xuất hiện váng bọt nhớt, nước có mùi lạ, màu nước thay đổi nhanh hoặc ao bất ổn kéo dài"],
        ],
      },
    },
    {
      heading: "Khi nào cần gọi chuyên gia hoặc phòng xét nghiệm?",
      body: [
        "Gọi chuyên gia nếu tôm tiếp tục chết, vẫn nổi đầu dù đã chạy tối đa sục khí, hoặc nước tiếp tục xấu đi. Chuẩn bị số đo nước, nhật ký thức ăn, số tôm chết và thời tiết, rồi lấy mẫu theo hướng dẫn của phòng xét nghiệm.",
      ],
      items: [
        "Hiện tượng tôm chết rớt đáy tiếp diễn hoặc tỷ lệ hao hụt tăng vọt từng ngày.",
        "Tôm vẫn tiếp tục nổi đầu, tấp mé hoặc bơi lờ đờ gần mặt nước dù đã tăng cường toàn bộ quạt oxy.",
        "Hệ tảo lam (xanh ngọc), tảo giáp đỏ hoặc màu nước dị thường kéo dài dai dẳng không thể khống chế bằng các biện pháp sinh học.",
        "Váng nhớt, màng bọt đặc quánh hình thành trên bề mặt diện rộng hoặc ao bốc mùi hôi thối nồng nặc.",
        "Ao nuôi liên tục bị sụp tảo nhiều lần hoặc các chỉ số chất lượng nước không có dấu hiệu cải thiện.",
        "Nghi ngờ tôm bị nhiễm độc tố sinh học từ tảo hoặc bùng phát dịch bệnh truyền nhiễm nguy hiểm (AHPND/EMS, WSSV, EHP).",
      ],
    },
    {
      heading: "Ghi lại bằng Shrimply",
      keyTakeawaysBefore: true,
      body: [
        "Ghi màu nước, độ trong Secchi, thức ăn và DO của từng ao trong [Shrimply](https://www.shrimplytech.com/vi/vannamei-shrimp-farming-app), và Orson giúp bạn đọc xu hướng. [Dùng thử miễn phí cho tối đa 10 ao](https://www.shrimplytech.com/pricing).",
      ],
    },
  ],
  checklist: [],
  faqs: [
    {
      question: "Màu nước nào lý tưởng cho ao tôm?",
      answer: "Nước xanh do thực vật phù du với độ trong 30-40 cm là mục tiêu tốt. Nước nâu trà do tảo khuê cũng thường an toàn ở 30-40 cm nếu DO và pH ổn định.",
    },
    {
      question: "Nước ao tôm xanh đậm có tốt không?",
      answer: "Không. Nước quá xanh đậm có thể làm DO giảm trước bình minh vì tảo cũng dùng oxy vào ban đêm.",
    },
    {
      question: "Đo độ trong của nước ao tôm như thế nào?",
      answer: "Thả đĩa Secchi đến khi vừa không còn nhìn thấy đĩa, rồi ghi lại độ sâu tính từ mặt nước. Mục tiêu là 30-40 cm.",
    },
    {
      question: "Nguyên nhân nào dẫn đến sự xuất hiện của tảo lam trong ao tôm?",
      answer: "Nhiệt độ nước cao, cường độ ánh sáng mạnh, tích tụ dư thừa muối dinh dưỡng hòa tan và sự luân chuyển nước kém trong ao là điều kiện thuận lợi cho vi khuẩn lam (tảo lam) phát triển chiếm ưu thế. Thành phần loài cụ thể và điều kiện thực tế của ao nuôi sẽ quyết định mức độ rủi ro độc tố sinh học.",
    },
    {
      question: "Làm thế nào để người nuôi kiểm soát hiện tượng tảo nở hoa một cách an toàn?",
      answer: "Hãy bắt đầu bằng việc bảo vệ oxy hòa tan, tăng cường chạy quạt khí, theo dõi pH, giảm ngay lượng thức ăn, xiphông hút bỏ mùn bã đáy ao và soi kính hiển vi định danh sinh vật. Chỉ nên xem xét cấp thay nước hoặc các biện pháp xử lý khác sau khi đã đánh giá kỹ lưỡng mức độ an toàn sinh học, thể trạng tôm và có hướng dẫn từ cán bộ kỹ thuật giàu kinh nghiệm.",
    },
    {
      question: "Điều gì sẽ xảy ra khi tảo trong ao tôm bất ngờ chết hàng loạt (sụp tảo)?",
      answer: "Nước ao có thể nhanh chóng trở nên trong suốt hoặc chuyển sang màu trắng đục như nước vo gạo. Quá trình phân hủy xác tảo chết của vi khuẩn sẽ ngốn sạch oxy hòa tan trong ao và làm bùng phát nồng độ khí độc amonia cũng như chất hữu cơ độc hại.",
    },
    {
      question: "Hiện tượng sụp tảo (rớt tảo) ảnh hưởng đến oxy hòa tan (DO) như thế nào?",
      answer: "Ao nuôi bị mất đi hoàn toàn nguồn sản xuất oxy ban ngày từ quá trình quang hợp, trong khi vi khuẩn dị dưỡng tiêu tốn lượng oxy cực lớn để phân hủy xác tảo. Thời điểm nồng độ DO tụt thấp nhất và đe dọa sinh mạng tôm nhiều nhất thường là vào rạng sáng trước lúc bình minh.",
    },
    {
      question: "Tảo silic (tảo khuê / Diatoms) có thực sự có lợi cho ao tôm không?",
      answer: "Tảo silic là nguồn thức ăn tự nhiên giàu dinh dưỡng vượt trội và thúc đẩy sự sinh sản của các loài giáp xác phù du có ích. Dù vậy, chỉ riêng màu nước nâu trà thì chưa thể khẳng định chắc chắn rằng tảo silic đang thực sự chiếm ưu thế nếu chưa soi kiểm tra dưới kính hiển vi.",
    },
    {
      question: "Làm thế nào để nhận biết chính xác các loài tảo gây hại trong ao nuôi?",
      answer: "Phương pháp chuẩn xác nhất là soi mẫu nước dưới kính hiển vi quang học và gửi mẫu đến phòng xét nghiệm chuyên sâu khi nghi ngờ có sự hiện diện của độc tố sinh học. Màu nước lạ và mùi hôi tanh chỉ là các tín hiệu cảnh báo ban đầu chứ không phải bằng chứng khoa học khẳng định.",
    },
    {
      question: "Khi nào cần kiểm tra màu nước ao tôm?",
      answer: "Kiểm tra màu và độ trong mỗi ngày, tốt nhất vào buổi sáng ở cùng một vị trí và trong điều kiện ánh sáng tương tự.",
    },
  ],
  sources: [
    {
      title: "Penaeus vannamei Species Fact Sheet",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Better Management Practices for Shrimp Farming",
      publisher: "Marine Products Export Development Authority",
      url: "https://mpeda.gov.in/?page_id=728",
    },
    {
      title: "Australian Prawn Farming Manual",
      publisher: "Australian Centre for International Agricultural Research",
      url: "https://www.aciar.gov.au/sites/default/files/legacy/node/737/Australian%20prawnfarming%20manual%20final.pdf",
    },
    {
      title: "Manual on Pond Culture of Penaeid Shrimp: Indicators of Problems in a Pond",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/4/ac006e/AC006E11.htm",
    },
    {
      title: "Shrimp Culture: Pond Design, Operation and Management , Water Quality",
      publisher: "Food and Agriculture Organization of the United Nations",
      url: "https://www.fao.org/4/AC210E/AC210E09.htm",
    },
    {
      title: "Cyanobacteria (Blue-Green Algae) and Water Quality",
      publisher: "Australian Government",
      url: "https://www.waterquality.gov.au/issues/blue-green-algae",
    },
    {
      title: "Characterising and Managing Harmful Algal Blooms That Cause Production Loss on Australian Prawn Farms",
      publisher: "Queensland Department of Agriculture and Fisheries",
      url: "https://era.dpi.qld.gov.au/id/eprint/6101/",
    },
    {
      title: "Co-Occurrence of White Shrimp Mortalities and Microcystin Toxin in a Shrimp Facility",
      publisher: "Aquaculture",
      url: "https://doi.org/10.1016/j.aquaculture.2006.08.037",
    },
  ],
};
