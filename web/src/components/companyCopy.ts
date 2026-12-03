import type { LandingLocale } from './landing/publicRoutes';

type CompanyCopy = {
  title: string;
  intro: string;
  heading: string;
  link: string;
  action: string;
  items: { title: string; body: string; href?: string; action?: string }[];
};

export const companyCopy: Record<LandingLocale, Record<'about' | 'workflow' | 'orson', CompanyCopy>> = {
  en: {
    about: {
      title: 'About Shrimply',
      intro: 'Shrimply Technologies makes software for shrimp farms to keep feeding, water quality, sampling, harvest and cost records by pond and crop.',
      heading: 'Who uses Shrimply',
      link: '/how-it-works',
      action: 'See the farm workflow',
      items: [
        { title: 'Pond technicians', body: 'Log feeding, water readings and samples on a phone during pond rounds.' },
        { title: 'Farm managers', body: 'Review pond history, compare records across shifts and check which ponds need a follow-up.' },
        { title: 'Farm owners', body: 'Use recorded harvests, sales and expenses to review crop costs and results.' },
      ],
    },
    workflow: {
      title: 'From the pond round to the crop report',
      intro: 'Technicians record what happened at the pond. Managers use the same records to plan follow-up checks and review the crop.',
      heading: 'A shift on the farm',
      link: '/download',
      action: 'Open Shrimply on your phone',
      items: [
        { title: 'Log the pond round', body: 'The technician chooses the pond and records the amount fed, the time of the water reading and what was left in the feed tray.' },
        { title: 'Hand over to the manager', body: 'The manager opens the pond history, compares today’s records with the previous shift and asks for another reading if a result needs checking.' },
        { title: 'Review the crop', body: 'The team records partial and final harvests. The manager checks sold weight and recorded expenses when reviewing cost per kg.' },
        { title: 'Check nearby disease reports', body: 'Regional alerts show an approximate area and report status. The team can review its own pond records and follow its farm’s testing procedure if there is a concern.', href: '/features/disease-alerts', action: 'See how regional alerts work' },
      ],
    },
    orson: {
      title: 'Ask Orson about your pond records',
      intro: 'Ask about a change in feed, water quality or growth. Orson can compare recorded observations and suggest what to check next.',
      heading: 'What you can ask Orson',
      link: '/features/water-quality-monitoring',
      action: 'See how water records are logged',
      items: [
        { title: 'Which records changed?', body: 'Ask how morning oxygen or daily feed has changed over several days. Check which pond and dates the answer uses.' },
        { title: 'What is still unknown?', body: 'A feed log shows how much went into the pond. Tray observations help show how much was eaten. A record trend alone cannot establish a cause or diagnose a disease.' },
        { title: 'What can I check next?', body: 'Review the latest tray observation, fresh water readings and the date of the last sample. Ask your technician to confirm any missing or uncertain entries.' },
      ],
    },
  },
  id: {
    about: {
      title: 'Tentang Shrimply',
      intro: 'Shrimply Technologies membuat aplikasi untuk mencatat pakan, kualitas air, sampling, panen, dan biaya per kolam dan siklus budidaya.',
      heading: 'Siapa yang memakai Shrimply?',
      link: '/how-it-works',
      action: 'Lihat cara kerjanya',
      items: [
        { title: 'Teknisi tambak', body: 'Catat pemberian pakan, hasil ukur kualitas air, dan hasil sampling lewat ponsel saat keliling kolam.' },
        { title: 'Manajer tambak', body: 'Lihat riwayat kolam, bandingkan catatan antarshift, dan periksa kolam yang perlu ditindaklanjuti.' },
        { title: 'Pemilik tambak', body: 'Gunakan catatan panen, penjualan, dan pengeluaran untuk meninjau biaya dan hasil tiap siklus.' },
      ],
    },
    workflow: {
      title: 'Dari keliling kolam sampai laporan panen',
      intro: 'Teknisi mencatat kegiatan di kolam. Manajer memakai catatan yang sama untuk menentukan apa yang perlu diperiksa dan meninjau hasil siklus.',
      heading: 'Contoh alur kerja di tambak',
      link: '/download',
      action: 'Buka Shrimply di ponsel',
      items: [
        { title: 'Catat kegiatan di kolam', body: 'Teknisi memilih kolam lalu mencatat jumlah pakan, waktu pengukuran kualitas air, dan sisa pakan di anco.' },
        { title: 'Manajer meninjau catatan', body: 'Manajer membuka riwayat kolam, membandingkan catatan hari ini dengan giliran kerja sebelumnya, dan meminta pengukuran ulang bila perlu.' },
        { title: 'Tinjau hasil siklus', body: 'Tim mencatat panen parsial dan panen akhir. Manajer memeriksa berat yang terjual dan pengeluaran tercatat saat menghitung biaya per kg.' },
        { title: 'Peringatan penyakit di sekitar tambak', body: 'Peringatan menampilkan perkiraan wilayah dan status laporan. Jika ada kekhawatiran, tinjau catatan kolam dan ikuti prosedur pemeriksaan di tambak.', href: '/features/disease-alerts', action: 'Lihat cara kerja peringatan' },
      ],
    },
    orson: {
      title: 'Tanya Orson tentang catatan kolam',
      intro: 'Tanyakan perubahan pada pakan, kualitas air, atau pertumbuhan. Orson membantu membandingkan catatan dan mencari hal yang perlu dicek.',
      heading: 'Apa yang bisa ditanyakan ke Orson?',
      link: '/features/water-quality-monitoring',
      action: 'Lihat cara mencatat kualitas air',
      items: [
        { title: 'Catatan mana yang berubah?', body: 'Tanyakan perubahan oksigen pagi atau jumlah pakan harian selama beberapa hari. Periksa kolam dan tanggal yang dipakai dalam jawaban.' },
        { title: 'Apa yang belum diketahui?', body: 'Catatan pakan menunjukkan jumlah yang diberikan. Sisa pakan di anco membantu menilai jumlah yang dimakan. Perubahan angka saja belum cukup untuk mengetahui penyebab atau memastikan penyakit.' },
        { title: 'Apa yang bisa diperiksa berikutnya?', body: 'Cek catatan anco terakhir, hasil ukur kualitas air terbaru, dan tanggal sampling terakhir. Minta teknisi mengonfirmasi catatan yang kosong atau meragukan.' },
      ],
    },
  },
  th: {
    about: {
      title: 'เกี่ยวกับ Shrimply',
      intro: 'Shrimply Technologies ทำซอฟต์แวร์ให้ฟาร์มกุ้งบันทึกอาหาร คุณภาพน้ำ การสุ่มตัวอย่าง การจับกุ้ง และต้นทุนแยกตามบ่อและรอบเลี้ยง',
      heading: 'ใครใช้ Shrimply',
      link: '/how-it-works',
      action: 'ดูขั้นตอนการทำงานในฟาร์ม',
      items: [
        { title: 'ช่างประจำบ่อ', body: 'ใช้โทรศัพท์บันทึกการให้อาหาร ค่าคุณภาพน้ำ และผลการสุ่มตัวอย่างระหว่างเดินตรวจบ่อ' },
        { title: 'ผู้จัดการฟาร์ม', body: 'เปิดดูประวัติบ่อ เปรียบเทียบบันทึกระหว่างกะ และดูว่าบ่อไหนต้องตรวจเพิ่ม' },
        { title: 'เจ้าของฟาร์ม', body: 'ใช้บันทึกการจับกุ้ง ยอดขาย และค่าใช้จ่ายเพื่อทบทวนต้นทุนและผลของแต่ละรอบเลี้ยง' },
      ],
    },
    workflow: {
      title: 'จากการเดินตรวจบ่อถึงรายงานรอบเลี้ยง',
      intro: 'ช่างบันทึกสิ่งที่พบที่บ่อ ผู้จัดการใช้บันทึกชุดเดียวกันเพื่อวางแผนตรวจซ้ำและทบทวนผลการเลี้ยง',
      heading: 'ตัวอย่างงานในหนึ่งกะ',
      link: '/download',
      action: 'เปิด Shrimply บนโทรศัพท์',
      items: [
        { title: 'บันทึกระหว่างตรวจบ่อ', body: 'ช่างเลือกบ่อและบันทึกปริมาณอาหาร เวลาวัดคุณภาพน้ำ และอาหารที่เหลือในยอ' },
        { title: 'ส่งต่องานให้ผู้จัดการ', body: 'ผู้จัดการเปิดประวัติบ่อ เปรียบเทียบข้อมูลวันนี้กับกะก่อน และขอให้วัดใหม่เมื่อจำเป็น' },
        { title: 'ทบทวนผลรอบเลี้ยง', body: 'ทีมบันทึกการจับบางส่วนและการจับปิดรอบ ผู้จัดการตรวจน้ำหนักที่ขายและค่าใช้จ่ายเพื่อดูต้นทุนต่อกิโลกรัม' },
        { title: 'ดูรายงานโรคในพื้นที่ใกล้เคียง', body: 'การแจ้งเตือนแสดงพื้นที่โดยประมาณและสถานะรายงาน หากมีข้อกังวลให้ทบทวนบันทึกบ่อและทำตามขั้นตอนการตรวจของฟาร์ม', href: '/features/disease-alerts', action: 'ดูวิธีใช้การแจ้งเตือน' },
      ],
    },
    orson: {
      title: 'ถาม Orson จากบันทึกบ่อของคุณ',
      intro: 'ถามเรื่องการเปลี่ยนแปลงของอาหาร คุณภาพน้ำ หรือการเติบโต Orson ช่วยเปรียบเทียบบันทึกและชี้ว่าควรตรวจอะไรต่อ',
      heading: 'ถามอะไรกับ Orson ได้บ้าง',
      link: '/features/water-quality-monitoring',
      action: 'ดูวิธีบันทึกคุณภาพน้ำ',
      items: [
        { title: 'บันทึกไหนเปลี่ยนไป', body: 'ถามว่าค่าออกซิเจนช่วงเช้าหรืออาหารรายวันเปลี่ยนไปอย่างไรในช่วงหลายวัน แล้วดูว่าคำตอบอ้างถึงบ่อและวันที่ใด' },
        { title: 'ยังสรุปอะไรไม่ได้', body: 'บันทึกอาหารบอกปริมาณที่ให้ ข้อมูลจากยอช่วยประเมินปริมาณที่กิน การเปลี่ยนแปลงในบันทึกอย่างเดียวบอกสาเหตุหรือวินิจฉัยโรคไม่ได้' },
        { title: 'ควรตรวจอะไรต่อ', body: 'ดูผลเช็คยอล่าสุด ค่าคุณภาพน้ำที่เพิ่งวัด และวันที่สุ่มตัวอย่างล่าสุด ขอให้ช่างยืนยันรายการที่ขาดหรือไม่แน่ใจ' },
      ],
    },
  },
  vi: {
    about: {
      title: 'Về Shrimply',
      intro: 'Shrimply Technologies làm phần mềm để trại nuôi tôm ghi chép thức ăn, chất lượng nước, lấy mẫu, thu hoạch và chi phí theo từng ao và vụ nuôi.',
      heading: 'Ai sử dụng Shrimply',
      link: '/how-it-works',
      action: 'Xem quy trình làm việc tại trại',
      items: [
        { title: 'Kỹ thuật viên', body: 'Dùng điện thoại ghi lượng thức ăn, chỉ số nước và kết quả lấy mẫu khi đi kiểm tra ao.' },
        { title: 'Quản lý trại', body: 'Xem lịch sử ao, so sánh ghi chép giữa các ca và xác định ao nào cần kiểm tra thêm.' },
        { title: 'Chủ trại', body: 'Dùng số liệu thu hoạch, doanh thu và chi phí đã ghi để xem kết quả từng vụ nuôi.' },
      ],
    },
    workflow: {
      title: 'Từ lần kiểm tra ao đến báo cáo vụ nuôi',
      intro: 'Kỹ thuật viên ghi những gì diễn ra ở ao. Quản lý dùng cùng dữ liệu để lên lịch kiểm tra lại và xem kết quả vụ nuôi.',
      heading: 'Ví dụ về một ca làm việc',
      link: '/download',
      action: 'Mở Shrimply trên điện thoại',
      items: [
        { title: 'Ghi chép khi kiểm tra ao', body: 'Kỹ thuật viên chọn ao và ghi lượng thức ăn, giờ đo chất lượng nước và lượng thức ăn còn lại trên sàng.' },
        { title: 'Bàn giao cho quản lý', body: 'Quản lý mở lịch sử ao, so sánh ghi chép hôm nay với ca trước và yêu cầu đo lại nếu cần.' },
        { title: 'Xem lại kết quả vụ nuôi', body: 'Đội ngũ ghi các đợt thu tỉa và lần thu cuối. Quản lý xem khối lượng đã bán và chi phí đã ghi để tính chi phí mỗi kg.' },
        { title: 'Xem báo cáo dịch bệnh gần trại', body: 'Cảnh báo hiển thị khu vực ước chừng và tình trạng báo cáo. Khi có lo ngại, hãy xem lại ghi chép ao và làm theo quy trình kiểm tra của trại.', href: '/features/disease-alerts', action: 'Xem cách hoạt động của cảnh báo' },
      ],
    },
    orson: {
      title: 'Hỏi Orson về ghi chép ao nuôi',
      intro: 'Hỏi về thay đổi của thức ăn, chất lượng nước hoặc tăng trưởng. Orson giúp so sánh ghi chép và gợi ý điều cần kiểm tra tiếp.',
      heading: 'Có thể hỏi Orson điều gì?',
      link: '/features/water-quality-monitoring',
      action: 'Xem cách ghi chỉ số nước',
      items: [
        { title: 'Ghi chép nào đã thay đổi?', body: 'Hỏi lượng thức ăn hằng ngày hoặc oxy buổi sáng đã thay đổi ra sao trong vài ngày. Kiểm tra xem câu trả lời dùng dữ liệu của ao nào và ngày nào.' },
        { title: 'Điều gì còn chưa rõ?', body: 'Nhật ký thức ăn ghi lượng đã cho ăn. Quan sát sàng giúp ước lượng lượng tôm đã ăn. Một xu hướng trong ghi chép chưa đủ để xác định nguyên nhân hay chẩn đoán bệnh.' },
        { title: 'Nên kiểm tra gì tiếp theo?', body: 'Xem lần kiểm tra sàng mới nhất, kết quả đo nước gần đây và ngày lấy mẫu cuối. Nhờ kỹ thuật viên xác nhận những ghi chép còn thiếu hoặc chưa chắc chắn.' },
      ],
    },
  },
};
