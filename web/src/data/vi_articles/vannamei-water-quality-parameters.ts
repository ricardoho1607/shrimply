import type { ResourceArticle } from "../resourceLibrary";
import { defaultResourceAuthorVI, defaultTechnicalReviewerVI } from "./metadata";

export const article: ResourceArticle = {
  slug: "vannamei-water-quality-parameters",
  section: "Chất lượng nước, Sức khỏe & Rủi ro",
  label: "Chất lượng nước",
  author: { ...defaultResourceAuthorVI, type: "Organization" },
  reviewer: defaultTechnicalReviewerVI,
  title: "Chất lượng nước ao tôm thẻ: DO, pH và nhiệt độ",
  seoTitle: "Chất lượng nước ao tôm thẻ: DO, pH và nhiệt độ",
  heading: "DO, pH, nhiệt độ và độ mặn ao tôm thẻ bao nhiêu là tốt?",
  description: "Nước ao tôm thẻ: DO trên 5 mg/L, pH 7,5 đến 8,5, nhiệt độ 28 đến 32°C, độ mặn 10 đến 25 ppt, độ kiềm 100 đến 160 mg/L và NH3 dưới 0,05 mg/L khi nuôi tôm.",
  quickAnswerLabel: "Trả lời nhanh",
  intro: "Bạn hãy so số đo với xu hướng của ao, giờ và độ sâu lấy mẫu, cách tôm bơi và bắt mồi rồi mới đánh giá nước có an toàn không.",
  authorBlockLabel: "Tác giả và chuyên gia thẩm định",
  readTime: "11 phút đọc",
  tags: [
    "thông số chất lượng nước tôm thẻ chân trắng",
    "thông số chất lượng nước tôm",
    "chỉ số nước tôm thẻ chân trắng",
    "chất lượng nước lý tưởng nuôi tôm",
    "chất lượng nước ao tôm",
    "bảng thông số nước tôm thẻ",
    "ngưỡng amoniac an toàn cho tôm",
    "độ kiềm chuẩn nuôi tôm thẻ",
    "độ mặn lý tưởng tôm thẻ",
    "ngưỡng DO tôm thẻ chân trắng",
    "độ pH nuôi tôm thẻ",
    "khí độc nitrit trong ao tôm",
    "giám sát chất lượng nước ao tôm",
  ],
  publishedAt: "2026-08-31",
  updatedAt: "2026-12-12",
  image: {
    src: "/resources/images/vannamei-water-quality-topic-19.webp",
    alt: "Thẻ chất lượng nước ao tôm thẻ gồm DO, pH, nhiệt độ, độ mặn, độ kiềm, amoniac và nitrit",
    width: 1440,
    height: 810,
  },
  imageBeforeQuickAnswer: true,
  relatedFeature: { label: "Phần Mềm Giám Sát Nước", href: "/vi/features/water-quality-monitoring" },
  takeaways: ["Mốc chất lượng nước ao tôm thẻ là DO trên 5 mg/L, pH 7,5 đến 8,5, nhiệt độ 28 đến 32°C, độ mặn 10 đến 25 ppt, độ kiềm 100 đến 160 mg/L và NH3 dưới 0,05 mg/L."],
  keyTakeawaysAfterContent: true,
  keyTakeaways: [
    "Khi kiểm tra chất lượng nước ao tôm thẻ, dùng pH 7,5 đến 8,5 làm mốc với dao động nhỏ trong ngày.",
    "Đo DO trước bình minh và giữ trên 5 mg/L.",
    "Dùng 28 đến 32°C làm mốc nhiệt độ.",
    "Dùng 10 đến 25 ppt làm mốc độ mặn cho tăng trưởng.",
    "Ghi TAN, pH, nhiệt độ và độ mặn từ cùng mẫu, cùng giờ khi đánh giá rủi ro amoniac.",
  ],
  sections: [
    {
      heading: "Oxy hòa tan (DO) bao nhiêu là an toàn cho tôm thẻ?",
      body: [
        "DO trên 5 mg/L là mốc an toàn, DO từ 4 đến 5 mg/L hoặc đang giảm cần theo dõi sát, còn DO kéo dài dưới 4 mg/L rất nguy hiểm, nhất là gần 3 mg/L hoặc khi tôm dạt bờ.",
        "[Ao nuôi tôm thẻ chân trắng cần bao nhiêu máy quạt nước?](/vi/resources/kincir-air-aerasi-tambak-udang-vaname)",
        "Dùng máy đo DO đã hiệu chuẩn ở vài điểm và độ sâu khác nhau. Tôm và vi khuẩn phân hủy bùn dùng oxy gần đáy, nên DO ở mặt ao có thể cao hơn mức tôm của bạn đang chịu.",
        "Ban ngày tảo có ánh sáng để tạo oxy. Ban đêm tảo ngừng tạo oxy, còn tôm, tảo và vi khuẩn trong nước và bùn vẫn hô hấp. Vì vậy DO thường thấp nhất ngay trước lúc mặt trời mọc.",
        "Một ao chứa 1.000 m³ nước (1.000 m² × 1 m) có DO trung bình 5 mg/L chỉ có khoảng 5 kg oxy hòa tan. Cách tính là 5 mg/L × 1.000.000 L = 5.000.000 mg = 5.000 g. Lượng oxy ít ỏi này có thể cạn trước bình minh nếu ao dùng oxy nhanh hơn mức quạt nước bổ sung cả đêm.",
        "Khi DO thấp, tăng sục khí trong giới hạn an toàn, hoãn tăng thức ăn và đo lại ở vài vị trí và độ sâu.",
      ],
    },
    {
      heading: "pH nước ao tôm bao nhiêu là bình thường?",
      body: [
        "pH bình thường của ao tôm thẻ là 7,5 đến 8,5, với mức dao động trong ngày ổn định.",
        "Ban ngày tảo lấy carbon dioxide nên pH tăng. Ban đêm hô hấp thải carbon dioxide làm pH giảm. Độ kiềm giúp hãm mức dao động này. Nếu chênh lệch sáng chiều lớn dần, bạn hãy kiểm tra độ kiềm, thời tiết và [màu nước ao](/vi/resources/shrimp-pond-water-colour-algae).",
        "Giữ chênh lệch pH sáng và chiều dưới 0,5. Kiểm tra ao nếu pH thường xuyên gần hoặc xuống dưới 7,0, hoặc pH buổi chiều gần 9,0. pH trên 9,5 có thể gây hại cho tôm của bạn.",
      ],
    },
    {
      heading: "Nhiệt độ và độ mặn bao nhiêu là bình thường cho tôm thẻ?",
      body: [
        "Nhiệt độ bình thường là 28 đến 32°C và mốc độ mặn tốt cho tăng trưởng là 10 đến 25 ppt.",
        "Khi nước lạnh, quá trình trao đổi chất chậm lại và tôm ăn ít đi. Nước quá nóng khiến tôm cần nhiều oxy hơn trong khi nước giữ được ít oxy hơn. Nhiệt độ tăng cũng làm phần NH3 độc trong TAN tăng lên.",
        "Độ mặn 5 đến 35 ppt vẫn có thể nuôi được nếu tôm đã quen và thành phần nước phù hợp. Khi độ mặn đổi đột ngột, tôm tốn năng lượng để cân bằng nước và muối trong cơ thể nên dễ gặp khó khi lột xác. Với [nước lợ có độ mặn thấp](/vi/resources/udang-vaname-air-payau-salinitas-rendah), đo clorua khi đánh giá nitrit và tính cả độ mặn khi tính NH3. Nếu vỏ tôm mềm lâu, kiểm tra cân bằng khoáng.",
      ],
    },
    {
      heading: "Độ kiềm và amoniac trong ao tôm bao nhiêu là an toàn?",
      body: [
        "Giữ độ kiềm 100 đến 160 mg/L tính theo CaCO3 và amoniac tự do dưới 0,05 mg/L tính theo NH3-N.",
        "TAN đo nitơ từ amoni (NH4+) và amoniac tự do (NH3). Dùng TAN dưới 0,5 mg/L làm mốc thận trọng. pH và nhiệt độ cao làm phần NH3 độc tăng, nên bạn hãy ghi TAN, pH, nhiệt độ và độ mặn từ cùng mẫu và cùng giờ.",
        "Theo dõi sát NH3-N ở 0,05 đến 0,10 mg/L. Trên 0,10 mg/L có rủi ro cao, nhất là khi pH và nhiệt độ cao. Hoãn tăng thức ăn, kiểm tra nhá và bùn đáy, rồi làm theo quy trình trại và hướng dẫn [giảm amoniac](/vi/resources/cara-menurunkan-amonia-tambak-udang).",
      ],
    },
    {
      heading: "Nitrit bao nhiêu là an toàn trong ao tôm?",
      body: [
        "Giữ nitrit dưới 0,2 mg/L NO2-N và xử lý sớm nếu chỉ số vượt 0,2 mg/L hoặc tiếp tục tăng.",
        "Nitrit cản trở hemosyanin, chất mang oxy trong dịch cơ thể tôm. Mô nhận ít oxy hơn và tạo năng lượng kém đi. Độ mặn và clorua thấp làm tôm hấp thu nitrit nhiều hơn qua mang. Xem kết quả ghi NO2-N hay NO2, đo clorua và tính nhu cầu của ao trước khi thêm muối.",
      ],
    },
    {
      heading: "DO trong ao thấp nhất vào lúc nào?",
      body: [
        "DO thấp nhất ngay trước bình minh, nên lần đo quan trọng nhất là trước khi mặt trời mọc.",
        "Đo DO và pH trước bình minh và vào buổi chiều ở cùng điểm và độ sâu. Quang hợp có thể làm DO buổi chiều cao rồi DO giảm suốt đêm. Kiểm tra nhiệt độ, độ mặn và chỉ số khác ít nhất mỗi tuần một lần và khi tôm đổi tập tính. Trong ao nuôi thâm canh, đo TAN và nitrit ít nhất hai lần mỗi tuần, tăng số lần nếu chỉ số đi lên.",
        "Nếu DO trước bình minh giảm khi nước đậm màu bỗng trong, xem hướng dẫn này. [Xử lý thế nào khi tảo tàn trong ao nuôi tôm?](/vi/resources/plankton-drop-tambak-udang-vaname)",
        "Để kiểm tra nước trước khi bắt đầu vụ nuôi, hãy làm theo hướng dẫn [Chuẩn bị ao nuôi tôm thẻ chân trắng trước khi thả giống thế nào?](/vi/resources/persiapan-tambak-udang-vaname)",
        "Trước khi thả, kiểm tra nước ao và [chọn tôm giống khỏe](/vi/resources/cara-memilih-benur-vaname). Nếu nuôi vụ đầu, xem [hướng dẫn cho người mới](/vi/resources/cara-budidaya-udang-vaname-pemula).",
      ],
      items: [
        "Giai đoạn ương vèo và đầu vụ (DOC 1–30): Ưu tiên tính ổn định môi trường, kỹ thuật thuần hóa giống, đo pH sáng - chiều, DO, nhiệt độ, độ mặn, độ kiềm và quan sát cẩn thận sau mỗi lần cấp/thay nước.",
        "Giai đoạn giữa vụ (DOC 30–70): Khi lượng thức ăn và sinh khối tôm tăng nhanh, cần giám sát chặt chẽ hơn DO rạng sáng, DO và pH buổi chiều, TAN, nitrit, tình trạng nhá (vó) và tải lượng chất thải đáy ao.",
        "Giai đoạn về đích/cuối vụ (DOC 70+ đến khi thu hoạch): Tần suất kiểm tra được quyết định dựa trên tổng sinh khối ao, công suất quạt/sục khí dự phòng, sức ăn của tôm, xu hướng thông số gần nhất và kế hoạch quản lý rủi ro của trại. Tăng cường kiểm tra ngay khi DO giảm, các hợp chất nitơ tăng cao, thời tiết thay đổi bất lợi hoặc tôm ăn yếu.",
      ],
    },
    {
      heading: "Bảng thông số chất lượng nước ao tôm thẻ",
      body: ["Dùng bảng để chọn chỉ số cần đo lại. Ngưỡng NH3 và nitrit được tính theo nitơ (NH3-N và NO2-N). Bạn hãy xem đơn vị trên bộ thử hoặc phiếu xét nghiệm trước khi so sánh."],
      table: {
        columns: [
          "Thông số",
          "Mốc tham chiếu thực tế",
          "Cần theo dõi sát",
          "Mức độ lo ngại cao",
          "Thời điểm kiểm tra",
          "Biện pháp ứng phó an toàn đầu tiên",
        ],
        rows: [
          [
            "Oxy hòa tan (DO)",
            "Trên 5 mg/L",
            "4–5 mg/L hoặc xu hướng giảm dần",
            "Duy trì < 4 mg/L, đặc biệt khi chạm mức 3 mg/L hoặc tôm có biểu hiện bất thường. Nhiệt độ, độ mặn, sinh khối tôm, thời gian phơi nhiễm, độ sâu và nhu cầu tiêu thụ oxy của đáy ao.",
            "Lúc rạng sáng và cuối buổi chiều; đo thường xuyên hơn khi sinh khối cao, trời nhiều mây u ám hoặc tôm ăn yếu",
            "Bật tối đa dàn quạt nước và hệ thống sục khí đáy an toàn, ngừng tăng cữ thức ăn, kiểm tra DO ở nhiều tầng nước và thực hiện SOP ứng phó khẩn cấp của trại. Xem thêm [Xu Hướng Chất Lượng Nước](/vi/resources/water-quality-trends).",
          ],
          [
            "Nhiệt độ nước",
            "28 đến 32°C",
            "Dao động ra ngoài đường cơ sở của trại hoặc thay đổi nhanh trong ngày",
            "Nhiệt độ quá thấp hoặc quá cao kéo dài kèm tôm giảm ăn, DO thấp hoặc hành vi bất thường. Cỡ tôm, mức độ thuần hóa, độ mặn, DO, thời tiết và thời gian phơi nhiễm.",
            "Buổi sáng và buổi chiều; sau các đợt biến động thời tiết lớn hoặc thay/cấp nước",
            "Kiểm tra kỹ DO và phản xạ ăn ở nhá (vó) trước khi điều chỉnh khẩu phần thức ăn. Xem thêm [Khẩu Phần Ăn Cho Tôm Thẻ Chân Trắng](/vi/resources/vannamei-feeding-rate).",
          ],
          [
            "Độ pH",
            "7,5 đến 8,5 với dao động trong ngày ổn định",
            "Chênh lệch sáng - chiều giãn rộng hoặc dao động ra ngoài ngưỡng cơ sở của ao",
            "Biến động đột ngột, nhiều lần đo chạm ngưỡng < 7,0 hoặc > 9,0, hoặc tôm có biểu hiện bất thường. Độ kiềm, mật độ tảo, hô hấp quần thể, mưa lớn, độ mặn, nhiệt độ và hiệu chuẩn máy đo.",
            "Lúc mặt trời mọc và giữa buổi chiều tại các vị trí lấy mẫu cố định",
            "Hiệu chuẩn lại máy đo, kiểm tra độ kiềm và mật độ tảo, áp dụng kế hoạch điều chỉnh riêng cho ao. Xem thêm [Nước ao nuôi tôm có màu gì là tốt?](/vi/resources/shrimp-pond-water-colour-algae)",
          ],
          [
            "Độ mặn",
            "10 đến 25 ppt là mốc tăng trưởng",
            "Khoảng 5–35 ppt vẫn có thể nuôi tốt nếu tôm được thuần hóa chuẩn và tính chất hóa học của nước phù hợp",
            "Biến động đột ngột, vượt ra ngoài ngưỡng thuần hóa của đàn tôm, hoặc tôm giảm ăn và tỷ lệ sống sụt giảm. Giai đoạn phát triển, nhiệt độ, chất lượng thuần hóa, hàm lượng kali, magie, canxi, độ cứng và độ kiềm.",
            "Định kỳ hàng tuần và ngay sau các đợt mưa lớn, bốc hơi mạnh hoặc cấp/thay nước",
            "Ổn định tốc độ biến động, kiểm tra bảng cân bằng khoáng đa vi lượng và tính toán lượng bổ sung cẩn thận trước khi tạt muối/khoáng. Đối chiếu với [Thu Thập Dữ Liệu Tăng Trưởng](/vi/features/growth-sampling).",
          ],
          [
            "Tổng độ kiềm (Alkalinity theo CaCO3)",
            "100 đến 160 mg/L",
            "Dưới ngưỡng mục tiêu của trại hoặc xu hướng giảm dần kèm dao động pH nới rộng",
            "Mất ổn định kéo dài, vỏ tôm mềm mỏng hoặc chậm cứng sau lột xác, không cải thiện sau xử lý. Độ mặn, độ cứng, mô hình nuôi (ao bạt hay ao đất), pH, độ tinh khiết của sản phẩm vôi/khoáng và thể tích ao.",
            "Định kỳ hàng tuần và sau các trận mưa rào lớn hoặc sau khi thay nước khối lượng lớn",
            "Xác nhận lại kết quả đo và tính toán lượng vôi/dolomite cần tạt dựa trên thể tích nước và hóa tính nguồn nước. Xem thêm [Khắc Phục Tôm Chậm Lớn & Suy Giảm ADG](/vi/resources/slow-shrimp-growth-adg-troubleshooting).",
          ],
          [
            "Tổng nitơ amoniac (TAN)",
            "Dưới 0,5 mg/L",
            "Xu hướng tăng dần hoặc ≥ 0,5 mg/L",
            "Nồng độ NH3-N tính toán tăng cao, chỉ số tiếp tục leo thang, tôm ăn yếu, bơi lội bất thường hoặc rớt đáy. Độ pH, nhiệt độ, độ mặn, đơn vị tính, thời gian phơi nhiễm, sinh khối tôm và tải lượng chất hữu cơ.",
            "Tối thiểu 2 lần/tuần trong giai đoạn nuôi thâm canh; đo thường xuyên hơn nếu chỉ số có chiều hướng tăng",
            "Ngừng tăng lượng thức ăn, đối chiếu chỉ số pH và nhiệt độ cùng thời điểm, kiểm tra nhá và hố xi-phông bùn đáy, tuân thủ kế hoạch ứng phó của trại.",
          ],
          [
            "Khí độc amoniac tự do (NH3-N)",
            "Dưới 0,05 mg/L",
            "0,05–0,10 mg/L hoặc xu hướng tăng dần",
            "> 0,10 mg/L, đặc biệt khi đi kèm pH cao, nhiệt độ cao hoặc tôm xuất hiện triệu chứng bất thường. TAN, pH, nhiệt độ, độ mặn, phương pháp tính toán, đơn vị đo và thời gian phơi nhiễm.",
            "Tính toán dựa trên mẫu nước đo đồng thời TAN, pH, nhiệt độ và độ mặn. Ít nhất hai lần mỗi tuần khi nuôi thâm canh và thường xuyên hơn nếu chỉ số tăng.",
            "Bảo đảm oxy hòa tan dồi dào, ngừng tăng cữ thức ăn, kiểm chứng lại phép tính và áp dụng SOP trại về cấp bù nước hoặc xả xi-phông đáy. Xem thêm [Tối Ưu FCR & Giảm Lãng Phí Thức Ăn](/vi/resources/fcr-shrimp-farming).",
          ],
          [
            "Khí độc Nitrit (NO2-N)",
            "Dưới 0,2 mg/L NO2-N",
            "Xu hướng tăng dần hoặc > 0,2 mg/L NO2-N",
            "Liên tục tăng khi độ mặn hoặc nồng độ ion clorua thấp, tôm giảm ăn, màu sắc thân hoặc hành vi bất thường, hoặc tôm rớt đáy. Độ mặn, hàm lượng clorua, đơn vị đo, kích cỡ tôm, thời gian phơi nhiễm và hệ vi sinh xử lý đáy/nước.",
            "Ít nhất hai lần mỗi tuần khi nuôi thâm canh và thường xuyên hơn nếu chỉ số tăng.",
            "Xác nhận đơn vị đo và nồng độ ion clorua, đảm bảo oxy hòa tan dồi dào, đánh giá lại lượng thức ăn và tải lượng hữu cơ, tính toán lượng muối/clorua bổ sung chuẩn xác trước khi can thiệp.",
          ],
          [
            "Nitrat (NO₃⁻-N)",
            "Duy trì ổn định và nằm trong ngưỡng kiểm soát của mô hình trang trại",
            "Xu hướng tăng liên tục kéo dài",
            "Chỉ số cao hoặc tăng nhanh kèm tôm chậm lớn, ăn yếu hoặc đi kèm các trục trặc chất lượng nước khác. Độ mặn, loại hệ thống nuôi (tuần hoàn RAS, biofloc, hay thay nước), thời gian tích tụ, đơn vị đo, tỷ lệ thay nước và các hợp chất nitơ khác.",
            "Định kỳ mỗi 1–2 tuần, hoặc đo thường xuyên hơn trong các hệ thống nuôi ít thay nước",
            "Kiểm chứng xu hướng và rà soát lại lượng chất rắn lơ lửng, hệ vi sinh/biofilter, lượng thức ăn đưa vào và quy trình điều tiết nước cho phép. Xem thêm [Đánh Giá Hiệu Quả Ao Nuôi](/vi/resources/pond-performance).",
          ],
        ],
      },
    },
    {
      heading: "Vì sao cùng một số đo lại có mức rủi ro khác nhau?",
      body: [
        "Rủi ro thay đổi theo cỡ tôm, nhiệt độ, độ mặn và thời gian tiếp xúc. So [xu hướng chất lượng nước](/vi/resources/water-quality-trends) với thức ăn, sinh khối, thời tiết và đáy ao. Nếu nuôi biofloc, ghi thể tích floc khi đo DO và amoniac.",
        "So số đo với [nhật ký ao nuôi trong Shrimply](/vi/resources/shrimp-farm-record-keeping) để thấy xu hướng trước và sau khi xử lý.",
      ],
      items: [
        "Oxy hòa tan: Chỉ số DO ở tầng đáy thường thấp hơn tầng mặt do tôm tập trung hoạt động và mùn bã hữu cơ phân hủy tiêu thụ nhiều oxy gần lớp trầm tích đáy. Cần đo ở các độ sâu và vị trí đại diện thay vì ngộ nhận rằng một chỉ số đo mặt nước phản ánh cho cả ao.",
        "Nhiệt độ: Nhiệt độ làm thay đổi tốc độ chuyển hóa của tôm, nhu cầu oxy, sức ăn và tỷ lệ TAN chuyển hóa thành khí độc NH₃. Chỉ điều chỉnh khẩu phần thức ăn sau khi đã kiểm tra phản xạ của tôm tại nhá (vó), lượng oxy hòa tan và xu hướng nhiệt độ những ngày gần nhất.",
        "Độ pH và độ kiềm: Quá trình quang hợp của tảo làm tăng pH vào ban ngày và quá trình hô hấp làm giảm pH vào ban đêm. Độ kiềm đóng vai trò hệ đệm giúp nước ao chống lại sự biến động pH quá mức, nhưng độ cứng và cân bằng khoáng chất cũng rất quan trọng đối với quá trình tạo vỏ; một lần đo thấy độ kiềm thấp chưa đủ để xác định nguyên nhân gây ra sự cố lột xác.",
        "Các hợp chất nitơ: TAN bao gồm ion amoni (NH₄⁺) ít độc và khí độc amoniac tự do (NH₃). Nitrit (NO₂⁻) có thể làm giảm khả năng vận chuyển oxy, gây cản trở phân tử hemosianin và rối loạn chuyển hóa năng lượng của tôm, trong khi nitrat (NO₃⁻) thường được theo dõi như một yếu tố tích lũy hữu cơ dài hạn. Cần xác định rõ phòng xét nghiệm báo cáo từng chỉ số dưới dạng nitơ nguyên tố (N) hay dạng ion toàn phần.",
      ],
    },
    {
      heading: "Bạn nên đọc các chỉ số nước cùng nhau thế nào?",
      body: [
        "Đọc TAN cùng pH, nhiệt độ và độ mặn, rồi đọc nitrit cùng độ mặn và clorua để biết mức rủi ro trong ao của bạn.",
      ],
      items: [
        "TAN + pH + nhiệt độ + độ mặn: pH và nhiệt độ càng cao thì tỷ lệ khí độc NH₃ không ion hóa càng tăng mạnh. Cần sử dụng công thức tính toán tiêu chuẩn với các số đo được lấy cùng thời điểm, ghi rõ độ mặn và đơn vị đo lường.",
        "Nitrit + độ mặn + clorua: Ion clorua có thể làm giảm sự xâm nhập của nitrit qua mang tôm, nhưng nghiên cứu cho thấy việc tạt thêm muối ăn đơn thuần không phải là giải pháp vạn năng cho mọi tình huống. Hãy đo hàm lượng clorua và nitrit, kiểm chứng đơn vị đo và tính toán lượng bổ sung chính xác cho thể tích ao thực tế.",
        "pH + độ kiềm + mật độ tảo + thời tiết: Biên độ dao động pH ngày đêm nới rộng thường xuất hiện sau những thay đổi về quang hợp, hô hấp, độ kiềm suy giảm, mưa lớn hoặc thay nước. Cần xác định rõ quy luật trước khi xử lý hóa chất cho ao.",
        "DO buổi chiều + DO rạng sáng + sinh khối: DO buổi chiều đạt mức cao nhờ quang hợp không đảm bảo lượng oxy sẽ an toàn trước lúc bình minh. Luôn đối chiếu số liệu ở cả hai thời điểm và tăng cường theo dõi khi sinh khối tôm, lượng mây che phủ hoặc tải lượng chất hữu cơ gia tăng.",
      ],
    },
    {
      heading: "Bạn làm gì khi chỉ số vượt ngưỡng?",
      body: [
        "Đo lại rồi xử lý nguy cơ tức thời như DO thấp trước. Làm theo quy trình trại, tính lượng xử lý theo ao và kiểm tra quy định địa phương trước khi dùng sản phẩm xử lý nước.",
      ],
      items: [
        "Oxy hòa tan (DO) thấp: Vận hành toàn bộ dàn quạt nước và hệ thống sục khí đáy an toàn sẵn có, ngừng việc tăng cữ thức ăn, kiểm tra mật độ phân bố của tôm và đo lại DO ở nhiều vị trí, độ sâu. Kích hoạt báo động khẩn cấp nếu tôm dạt mép bờ ao, nổi đầu mặt nước hoặc tụ quanh quạt nước, hoặc nếu chỉ số DO không thể hồi phục.",
        "pH hoặc độ kiềm bất thường: Kiểm tra lại bằng thiết bị đã hiệu chuẩn chuẩn xác, so sánh giá trị sáng - chiều, đánh giá tác động của mưa lớn, mật độ tảo, việc cấp nước mới và độ kiềm hiện tại. Tuyệt đối không giảm bớt quạt nước cần thiết, và không tạt vôi, mật rỉ đường hay men vi sinh dựa trên các liều lượng ước tính chung chung.",
        "TAN hoặc NH₃ tăng cao: Đối chiếu TAN với pH, nhiệt độ và độ mặn; đánh giá lại thức ăn thừa trên nhá, hố xi-phông, hạt lơ lửng và sự lưu chuyển nước. Ngừng tăng lượng thức ăn và tuân thủ SOP của trang trại để điều chỉnh khẩu phần, cấp bù nước sạch hoặc tăng cường xi-phông xả thải đáy ao.",
        "Nitrit tăng cao: Xác định rõ đơn vị là NO₂-N hay ion NO₂⁻ toàn phần, đồng thời đo độ mặn và nồng độ ion clorua. Đánh giá lại hệ vi sinh ao/hệ lọc sinh học, lượng thức ăn đưa vào và tải lượng hữu cơ; lập kế hoạch tính toán liều lượng khoa học trước khi tạt muối hay bổ sung vi sinh.",
        "Xuất hiện tôm rớt đáy hoặc ăn yếu kéo dài: Ghi nhận chính xác dòng thời gian và các kết quả xét nghiệm nước, thu thập mẫu tôm sống bảo quản đúng kỹ thuật, lập tức liên hệ bác sĩ thú y thủy sản, chuyên gia sức khỏe động vật thủy sản, phòng xét nghiệm bệnh phẩm hoặc kỹ sư tư vấn hiện trường giàu kinh nghiệm.",
      ],
    },
    {
      heading: "Khi nào bạn nên gọi phòng xét nghiệm hoặc chuyên gia?",
      body: [
        "Gọi phòng xét nghiệm hoặc chuyên gia nếu tôm vẫn chết, bơi bất thường, ăn yếu qua vài cữ hoặc nước đổi nhanh và biện pháp ban đầu chưa có tác dụng.",
        "Chuẩn bị và cung cấp đầy đủ mã định danh ao, ngày tuổi (DOC), mật độ thả giống và ước tính sinh khối hiện tại, lịch sử cho ăn những ngày gần nhất, diễn biến thời gian hao hụt, nhật ký thời tiết và thay nước, bảng kết quả xét nghiệm nước đã hiệu chuẩn kèm giờ đo và đơn vị, hình ảnh thực tế và các phiếu kết quả xét nghiệm phòng lab trước đó.",
      ],
    },
  ],
  checklist: [
    "Hiệu chuẩn và bảo dưỡng máy đo oxy hòa tan (DO) và máy đo pH định kỳ theo đúng hướng dẫn của nhà sản xuất và lịch kiểm soát chất lượng của trang trại.",
    "Đo oxy hòa tan (DO) lúc rạng sáng và cuối buổi chiều tại cùng vị trí và độ sâu cố định, sau đó đối chiếu xu hướng chênh lệch.",
    "Ghi chép đồng thời TAN, pH, nhiệt độ, độ mặn, thời điểm đo, phương pháp thử nghiệm, dạng hóa chất báo cáo và đơn vị tính.",
    "Theo dõi sát sự biến động của pH sáng - chiều song song với độ kiềm, diễn biến thời tiết và lịch trình cấp/thay nước.",
    "Xác định rõ đơn vị đo của nitrit và kiểm tra nồng độ ion clorua trước khi cân nhắc can thiệp bổ sung muối hoặc cân bằng khoáng.",
    "Liên kết chặt chẽ sự biến động của chất lượng nước với phản xạ tại nhá (vó), lịch sử cho ăn, kết quả chài tôm kiểm tra tăng trưởng, sinh khối và tỷ lệ hao hụt.",
  ],
  recordWithShrimply: {
    heading: "Ghi lại bằng Shrimply",
    body: "Ghi DO, pH, nhiệt độ, độ mặn, độ kiềm và amoniac theo ao và lần đo trong Shrimply. Với amoniac, ghi TAN, pH, nhiệt độ và độ mặn từ cùng mẫu và cùng giờ. Lưu đơn vị và cách tính NH3-N rồi so với lịch cho ăn, lấy mẫu, sinh khối và số tôm chết. Orson giúp bạn thấy DO giảm từng đêm hoặc amoniac tăng dần trước khi tôm có dấu hiệu stress. Dùng thử miễn phí tối đa 10 ao.",
    app: { href: "/vi/vannamei-shrimp-farming-app", label: "Xem ứng dụng Shrimply" },
    pricing: { href: "/pricing", label: "Xem các gói Shrimply" },
  },
  faqs: [
    {
      question: "Các thông số chất lượng nước lý tưởng cho tôm thẻ chân trắng là bao nhiêu?",
      answer: "Mốc nuôi thương phẩm là DO trên 5 mg/L, pH 7,5 đến 8,5, nhiệt độ 28 đến 32°C, độ mặn 10 đến 25 ppt, độ kiềm 100 đến 160 mg/L và NH3 dưới 0,05 mg/L. So các mốc với chỉ số thường thấy trong ao của bạn và tập tính của tôm.",
    },
    {
      question: "Hàm lượng amoniac an toàn trong ao nuôi tôm là bao nhiêu?",
      answer: "Giữ NH3 dưới 0,05 mg/L tính theo NH3-N và TAN dưới 0,5 mg/L, rồi ghi TAN cùng pH, nhiệt độ và độ mặn từ cùng mẫu và cùng giờ. Khi pH và nhiệt độ tăng, phần NH3 độc trong TAN cũng tăng. Dùng độ mặn và đơn vị đúng khi tính.",
    },
    {
      question: "Độ kiềm lý tưởng cho tôm thẻ chân trắng là bao nhiêu?",
      answer: "Độ kiềm 100 đến 160 mg/L tính theo CaCO3 là mốc thực tế, và mốc phù hợp cho ao của bạn tùy vào độ mặn, độ cứng và dao động pH trong ngày. Độ kiềm giúp hạn chế pH đổi nhanh. Xác nhận số đo và dùng thể tích cùng thành phần nước ao để tính cách điều chỉnh.",
    },
    {
      question: "Độ mặn lý tưởng nhất để nuôi tôm thẻ chân trắng là bao nhiêu?",
      answer: "Mốc độ mặn cho tăng trưởng là 10 đến 25 ppt, và 5 đến 35 ppt vẫn có thể nuôi được nếu tôm đã quen và thành phần nước phù hợp. Thay đổi độ mặn từ từ để tôm có thời gian cân bằng muối trong cơ thể.",
    },
    {
      question: "Mức oxy hòa tan (DO) tối thiểu an toàn cho tôm là bao nhiêu?",
      answer: "Giữ DO trước bình minh trên 5 mg/L và theo dõi sát mức 4 đến 5 mg/L hoặc xu hướng giảm. Nếu DO kéo dài dưới 4 mg/L, nhất là gần 3 mg/L hoặc khi tôm dạt bờ, tăng sục khí trong giới hạn an toàn, đo lại ở vài độ sâu và làm theo quy trình khẩn cấp của trại.",
    },
    {
      question: "Độ pH lý tưởng cho ao tôm thẻ chân trắng là bao nhiêu và mức biến động ngày đêm nào là an toàn?",
      answer: "Mốc pH là 7,5 đến 8,5, với mức dao động từ sáng đến chiều nhỏ và ổn định. Nếu dao động lớn dần hoặc pH thường xuyên gần hay vượt các mốc 7,0 và 9,0, kiểm tra độ kiềm, tảo, thời tiết và hiệu chuẩn máy.",
    },
    {
      question: "DO trong ao thấp nhất vào lúc nào?",
      answer: "DO thấp nhất ngay trước bình minh, nên bạn hãy đo trước khi mặt trời mọc mỗi ngày.",
    },
    {
      question: "Bao lâu nên kiểm tra chất lượng nước ao tôm?",
      answer: "Đo DO và pH mỗi ngày, TAN và nitrit ít nhất hai lần mỗi tuần trong ao thâm canh, các chỉ số khác ít nhất mỗi tuần một lần và mỗi khi tôm đổi tập tính. Xử lý sớm nếu nitrit vượt 0,2 mg/L NO2-N hoặc tiếp tục tăng.",
    },
  ],
  sources: [
    {
      title: "Penaeus vannamei species fact sheet",
      publisher: "FAO",
      url: "https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm",
    },
    {
      title: "Shrimp Culture: Water Quality Management",
      publisher: "FAO",
      url: "https://www.fao.org/4/AC210E/AC210E09.htm",
    },
    {
      title: "Publications on brackishwater aquaculture and shrimp health",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/page/publications/",
    },
    {
      title: "Water quality management during the culture period",
      publisher: "ICAR-CIBA",
      url: "https://ciba.res.in/wp-content/uploads/2024/11/Training-manual-LOSS-ASSESSMENT-IN-SHRIMP-FARMING.pdf#page=65",
    },
    {
      title: "Growth and carcass mineralisation of Pacific whiteleg shrimp in response to water salinity",
      publisher: "Indian Journal of Fisheries",
      url: "https://epubs.icar.org.in/index.php/IJF/article/view/59404",
    },
    {
      title: "Effects of nitrite stress on energy metabolism in Litopenaeus vannamei",
      publisher: "Antioxidants",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11591295/",
    },
    {
      title: "Nitrogenous compounds and alkalinity in low-salinity vannamei culture",
      publisher: "Aquaculture International",
      url: "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1155868/1/NitrogenousCompoundsAlkalinityPatternsPenaeusAI2023.pdf",
    },
  ],
};
