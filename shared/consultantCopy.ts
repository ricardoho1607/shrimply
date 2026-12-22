import type { ConsultantAlert } from "./consultants";
import type { EnterpriseWarning } from "./enterpriseBlocks";
import { localizeAlert } from "./enterpriseHealthCopy";

// English, Indonesian, Vietnamese, Thai, Simplified Chinese. Only translate known UI
// and system messages. Keep names, observations and unrecognized report text intact.
export const consultantRows = `
Consultant workspace|Ruang konsultan|Không gian tư vấn|พื้นที่ที่ปรึกษา|顾问工作台
Consultant|Konsultan|Chuyên gia tư vấn|ที่ปรึกษา|顾问
Monitor and advise multiple farm companies.|Pantau dan beri saran kepada beberapa perusahaan tambak.|Theo dõi và tư vấn cho nhiều doanh nghiệp nuôi tôm.|ติดตามและให้คำแนะนำแก่หลายบริษัทเพาะเลี้ยงกุ้ง|跟踪多家养殖企业的情况并提供建议。
Approved client access|Akses dengan izin klien|Truy cập khi khách hàng cho phép|เข้าถึงเมื่อได้รับอนุญาตจากลูกค้า|经客户授权访问
Personal watchlist|Daftar pantauan pribadi|Danh sách theo dõi cá nhân|รายการติดตามส่วนตัว|个人关注列表
Farms|Tambak|Trang trại|ฟาร์ม|养殖场
Attention|Perlu dicek|Cần chú ý|ต้องตรวจสอบ|需关注
Watchlist|Pantauan|Theo dõi|ติดตาม|已关注
Follow-ups|Tindak lanjut|Theo sát|ติดตามผล|跟进
My farms|Tambak saya|Trang trại của tôi|ฟาร์มของฉัน|我的养殖场
All farms|Semua tambak|Tất cả trang trại|ทุกฟาร์ม|所有养殖场
Refresh farms|Muat ulang tambak|Làm mới trang trại|รีเฟรชฟาร์ม|刷新养殖场
Access|Akses|Quyền truy cập|สิทธิ์เข้าถึง|访问权限
Manage access|Kelola akses|Quản lý quyền truy cập|จัดการสิทธิ์เข้าถึง|管理权限
Connect farm|Hubungkan tambak|Kết nối trang trại|เชื่อมต่อฟาร์ม|连接养殖场
Connect a client|Hubungkan klien|Kết nối khách hàng|เชื่อมต่อลูกค้า|连接客户
Ask the owner to invite your email, or search using the start of the company name with its original capital letters.|Minta pemilik mengundang Anda lewat email atau cari dengan mengetik awal nama perusahaan sesuai huruf kapital aslinya.|Nhờ chủ trại gửi lời mời qua email hoặc nhập phần đầu tên công ty, giữ nguyên chữ hoa và chữ thường.|ขอให้เจ้าของส่งคำเชิญทางอีเมล หรือค้นหาด้วยอักษรต้นของชื่อบริษัทโดยใช้ตัวพิมพ์ใหญ่เล็กตามชื่อเดิม|请业主通过电子邮件邀请您，或输入公司名称的开头进行搜索，注意大小写。
Find company|Cari perusahaan|Tìm công ty|ค้นหาบริษัท|查找公司
Request access|Minta akses|Yêu cầu truy cập|ขอสิทธิ์เข้าถึง|申请访问
Waiting for approval|Menunggu persetujuan|Chờ phê duyệt|รออนุมัติ|等待批准
Invitation: all current and future ponds|Undangan untuk semua kolam saat ini dan mendatang|Lời mời cho mọi ao hiện tại và tương lai|คำเชิญสำหรับทุกบ่อในปัจจุบันและอนาคต|邀请访问现有及未来的所有池塘
Invitation for {count} pond records|Undangan untuk {count} catatan kolam|Lời mời xem {count} hồ sơ ao|คำเชิญให้ดูข้อมูลบ่อ {count} รายการ|邀请访问 {count} 条池塘记录
Accept invitation|Terima undangan|Chấp nhận lời mời|รับคำเชิญ|接受邀请
Withdraw request|Tarik permintaan|Rút yêu cầu|ถอนคำขอ|撤回申请
Decline|Tolak|Từ chối|ปฏิเสธ|拒绝
Exports|Ekspor|Xuất dữ liệu|ส่งออก|导出
on|aktif|bật|เปิด|开启
off|nonaktif|tắt|ปิด|关闭
Some farm data could not be loaded. Refresh to try again.|Sebagian data tambak gagal dimuat. Muat ulang untuk mencoba lagi.|Không tải được một số dữ liệu trang trại. Làm mới để thử lại.|โหลดข้อมูลฟาร์มบางส่วนไม่ได้ รีเฟรชเพื่อลองอีกครั้ง|部分养殖场数据加载失败，请刷新重试。
Search workspace|Cari di ruang kerja|Tìm trong không gian làm việc|ค้นหาในพื้นที่ทำงาน|搜索工作台
Find a farm…|Cari tambak…|Tìm trang trại…|ค้นหาฟาร์ม…|搜索养殖场…
Find a pond…|Cari kolam…|Tìm ao…|ค้นหาบ่อ…|搜索池塘…
Find a farm or pond…|Cari tambak atau kolam…|Tìm trang trại hoặc ao…|ค้นหาฟาร์มหรือบ่อ…|搜索养殖场或池塘…
Clear search|Hapus pencarian|Xóa tìm kiếm|ล้างการค้นหา|清除搜索
All types|Semua jenis|Mọi loại|ทุกประเภท|全部类型
Review|Periksa|Cần xem|ตรวจสอบ|待查看
Overdue|Terlambat|Quá hạn|เกินกำหนด|已逾期
{count} to review|{count} perlu dicek|{count} cần xem|ต้องตรวจสอบ {count} บ่อ|{count} 个待查看
{count} overdue|{count} terlambat|{count} quá hạn|เกินกำหนด {count} บ่อ|{count} 个已逾期
+{count} more|+{count} lainnya|Thêm {count} mục|อีก {count} รายการ|另有 {count} 项
{count} of 2 comparison ponds selected|{count} dari 2 kolam dipilih untuk dibandingkan|Đã chọn {count}/2 ao để so sánh|เลือกแล้ว {count} จาก 2 บ่อเพื่อเปรียบเทียบ|已选 {count}/2 个池塘进行比较
Compare ponds|Bandingkan kolam|So sánh ao|เปรียบเทียบบ่อ|对比池塘
Compare|Bandingkan|So sánh|เปรียบเทียบ|对比
Clear|Hapus pilihan|Bỏ chọn|ล้าง|清除
Loading…|Memuat…|Đang tải…|กำลังโหลด…|加载中…
Farm type unavailable|Jenis tambak tidak tersedia|Chưa rõ loại trang trại|ไม่มีข้อมูลประเภทฟาร์ม|暂无养殖场类型
pond|kolam|ao|บ่อ|个池塘
ponds|kolam|ao|บ่อ|个池塘
block|blok|khu|บล็อก|个分区
blocks|blok|khu|บล็อก|个分区
Unavailable|Tidak tersedia|Không khả dụng|ไม่พร้อมใช้งาน|不可用
No flags|Tanpa peringatan|Không cảnh báo|ไม่มีการแจ้งเตือน|无预警
No active ponds|Tidak ada kolam aktif|Không có ao đang nuôi|ไม่มีบ่อที่กำลังเลี้ยง|暂无在养池塘
No farms match your search.|Tidak ada tambak yang sesuai dengan pencarian Anda.|Không có trang trại phù hợp với tìm kiếm của bạn.|ไม่มีฟาร์มตรงกับการค้นหา|没有符合搜索条件的养殖场。
No ponds match your search.|Tidak ada kolam yang sesuai dengan pencarian Anda.|Không có ao phù hợp với tìm kiếm của bạn.|ไม่มีบ่อตรงกับการค้นหา|没有符合搜索条件的池塘。
Star a pond to keep it here.|Beri bintang pada kolam agar muncul di sini.|Đánh dấu sao cho ao để lưu ở đây.|แตะดาวที่บ่อเพื่อเก็บไว้ที่นี่|给池塘加星标后即可在此查看。
No review flags or overdue records on this page.|Tidak ada peringatan atau catatan terlambat di halaman ini.|Trang này không có cảnh báo hay hồ sơ quá hạn.|หน้านี้ไม่มีรายการที่ต้องตรวจสอบหรือบันทึกที่เกินกำหนด|本页没有待查看的预警或逾期记录。
No approved active ponds.|Tidak ada kolam aktif yang disetujui.|Không có ao đang nuôi được cấp quyền.|ไม่มีบ่อที่กำลังเลี้ยงซึ่งได้รับอนุญาต|暂无获准访问的在养池塘。
Flags include pond warnings, lab results, performance and farm targets. Overdue means oxygen, pH or feed records are missing or late.|Penanda mencakup peringatan kolam, hasil lab, kinerja, dan target tambak. Terlambat berarti catatan oksigen, pH, atau pakan belum ada atau terlambat.|Các mục cần xem gồm cảnh báo ao, xét nghiệm, hiệu suất và mục tiêu trang trại. Quá hạn nghĩa là thiếu hoặc chậm ghi oxy, pH hoặc thức ăn.|รายการที่ต้องตรวจสอบรวมคำเตือนบ่อ ผลแล็บ ประสิทธิภาพ และเป้าหมายฟาร์ม เกินกำหนดหมายถึงบันทึกออกซิเจน pH หรืออาหารขาดหรือล่าช้า|待查看项包括池塘预警、化验结果、养殖表现和养殖场目标。逾期表示溶氧、pH 或投喂记录缺失或延迟。
Your client workspace starts here|Mulai kelola klien di sini|Bắt đầu quản lý khách hàng ở đây|เริ่มจัดการลูกค้าที่นี่|在此管理客户
Accept an invitation or tap + on Farms to request access.|Terima undangan atau ketuk + di Tambak untuk meminta akses.|Nhận lời mời hoặc nhấn + ở mục Trang trại để yêu cầu truy cập.|รับคำเชิญหรือแตะ + ที่หน้าฟาร์มเพื่อขอสิทธิ์เข้าถึง|接受邀请或在养殖场页面点按 + 申请访问。
First page|Halaman pertama|Trang đầu|หน้าแรก|首页
Next clients|Klien berikutnya|Khách hàng tiếp theo|ลูกค้าถัดไป|下一批客户
Pin {name}|Sematkan {name}|Ghim {name}|ปักหมุด {name}|关注 {name}
Unpin {name}|Lepas sematan {name}|Bỏ ghim {name}|เลิกปักหมุด {name}|取消关注 {name}
View pond|Lihat kolam|Xem ao|ดูบ่อ|查看池塘
Back to dashboard|Kembali ke dasbor|Về bảng điều khiển|กลับไปแดชบอร์ด|返回总览
Water|Air|Nước|น้ำ|水质
Growth|Pertumbuhan|Tăng trưởng|การเติบโต|生长
Feeding|Pakan|Cho ăn|การให้อาหาร|投喂
Oxygen|Oksigen|Oxy|ออกซิเจน|溶氧
Weight|Bobot|Trọng lượng|น้ำหนัก|体重
Est. survival|Est. kelangsungan hidup|Tỷ lệ sống ước tính|อัตรารอดโดยประมาณ|预计成活率
Est. biomass|Est. biomassa|Sinh khối ước tính|ชีวมวลโดยประมาณ|预计生物量
Est. FCR|Perkiraan FCR|FCR ước tính|FCR โดยประมาณ|预计料比
Response|Respons makan|Phản ứng ăn|การกินอาหาร|摄食反应
Missing|Belum ada|Thiếu dữ liệu|ไม่มีข้อมูล|缺失
No record|Belum tercatat|Chưa ghi nhận|ไม่มีบันทึก|暂无记录
Culture day|Hari budidaya|Ngày nuôi|วันเลี้ยง|养殖天数
Day|Hari|Ngày|วันที่|天数
Density|Kepadatan|Mật độ|ความหนาแน่น|密度
g/day|g/hari|g/ngày|กรัม/วัน|克/天
weak|Lemah|Yếu|กินน้อย|弱
normal|Normal|Bình thường|ปกติ|正常
strong|Kuat|Mạnh|กินดี|强
weight|Bobot|Trọng lượng|น้ำหนัก|体重
oxygen|Oksigen|Oxy|ออกซิเจน|溶氧
feed|Pakan|Thức ăn|อาหาร|饲料
Check data|Periksa data|Kiểm tra dữ liệu|ตรวจสอบข้อมูล|核查数据
Calendar date|Tanggal kalender|Ngày theo lịch|วันที่ตามปฏิทิน|日历日期
Compare sampling dates and culture stage. FCR is feed conversion ratio.|Bandingkan tanggal sampling dan tahap budidaya. FCR adalah rasio konversi pakan.|So sánh ngày lấy mẫu và giai đoạn nuôi. FCR là hệ số chuyển đổi thức ăn.|เปรียบเทียบวันที่สุ่มตัวอย่างและระยะการเลี้ยง FCR คืออัตราแลกเนื้อ|请比较采样日期和养殖阶段。FCR 指饲料系数。
Up to 30 aligned rows from each pond’s latest 90 records.|Hingga 30 baris yang cocok dari 90 catatan terbaru tiap kolam.|Tối đa 30 dòng đối chiếu từ 90 bản ghi mới nhất của mỗi ao.|แสดงสูงสุด 30 แถวที่ตรงกันจาก 90 บันทึกล่าสุดของแต่ละบ่อ|从每个池塘最近 90 条记录中最多显示 30 行对齐数据。
Oxygen shows the lower morning/evening reading. pH shows evening when recorded, otherwise morning.|Oksigen memakai nilai pagi atau sore yang lebih rendah. pH memakai nilai sore bila ada, jika tidak nilai pagi.|Oxy hiển thị số đo thấp hơn giữa sáng và chiều. pH dùng số đo chiều nếu có, nếu không dùng buổi sáng.|ออกซิเจนแสดงค่าต่ำกว่าระหว่างเช้าและเย็น ส่วน pH ใช้ค่าเย็นหากมี มิฉะนั้นใช้ค่าเช้า|溶氧显示早晚读数中的较低值。pH 优先显示晚间读数，未记录时显示早晨读数。
Recent records|Catatan terbaru|Bản ghi gần đây|บันทึกล่าสุด|近期记录
No records yet.|Belum ada catatan.|Chưa có bản ghi.|ยังไม่มีบันทึก|暂无记录。
Show more|Tampilkan lebih banyak|Xem thêm|แสดงเพิ่มเติม|显示更多
Advice|Saran|Tư vấn|คำแนะนำ|建议
Advice & follow-ups|Saran dan tindak lanjut|Tư vấn và theo sát|คำแนะนำและการติดตามผล|建议与跟进
Add advice|Tambah saran|Thêm tư vấn|เพิ่มคำแนะนำ|添加建议
Add farm advice|Tambah saran untuk tambak|Thêm tư vấn cho trang trại|เพิ่มคำแนะนำให้ฟาร์ม|添加养殖场建议
No advice in this view yet.|Belum ada saran di sini.|Chưa có tư vấn ở đây.|ยังไม่มีคำแนะนำในหน้านี้|此处暂无建议。
Company advice|Saran perusahaan|Tư vấn cho công ty|คำแนะนำสำหรับบริษัท|公司建议
Private draft|Draf pribadi|Bản nháp riêng tư|ฉบับร่างส่วนตัว|私人草稿
Follow up {date}|Tindak lanjut {date}|Theo sát ngày {date}|ติดตามผล {date}|跟进日期 {date}
No follow-up date|Tanpa tanggal tindak lanjut|Chưa hẹn ngày|ไม่มีวันติดตามผล|未设跟进日期
Outcome:|Hasil|Kết quả|ผลลัพธ์|结果
Edit / follow up|Edit / tindak lanjut|Sửa / theo sát|แก้ไข / ติดตามผล|编辑或跟进
Follow up on advice|Tindak lanjuti saran|Theo sát tư vấn|ติดตามผลคำแนะนำ|跟进建议
New advice|Saran baru|Tư vấn mới|คำแนะนำใหม่|新建议
Observation|Pengamatan|Quan sát|ข้อสังเกต|观察结果
Recommendation|Rekomendasi|Khuyến nghị|ข้อเสนอแนะ|建议措施
Follow-up date (YYYY-MM-DD)|Tanggal tindak lanjut (YYYY-MM-DD)|Ngày theo sát (YYYY-MM-DD)|วันติดตามผล (YYYY-MM-DD)|跟进日期 (YYYY-MM-DD)
Status|Kondisi|Trạng thái|สถานะ|状态
open|Terbuka|Đang mở|เปิดอยู่|待处理
acknowledged|Diterima|Đã nhận|รับทราบแล้ว|已知悉
completed|Selesai|Đã hoàn tất|เสร็จสิ้น|已完成
Outcome / reply|Hasil / balasan|Kết quả / trả lời|ผลลัพธ์ / คำตอบ|结果或回复
Drafts are private. Shared advice is visible to approved people in this farm.|Draf hanya untuk Anda. Saran yang dibagikan dapat dilihat oleh orang yang disetujui di tambak ini.|Chỉ bạn thấy bản nháp. Người được cấp quyền ở trang trại này có thể xem tư vấn được chia sẻ.|มีเพียงคุณที่เห็นฉบับร่าง ผู้ที่ได้รับอนุญาตในฟาร์มนี้จะเห็นคำแนะนำที่แชร์|仅您能查看草稿。此养殖场获授权的人员可查看已分享的建议。
Save draft|Simpan draf|Lưu bản nháp|บันทึกฉบับร่าง|保存草稿
Share with farm|Bagikan ke tambak|Chia sẻ với trang trại|แชร์กับฟาร์ม|分享给养殖场
Invitations appear when the consultant signs in with the invited email. They expire after 7 days.|Undangan muncul saat konsultan masuk dengan email yang diundang. Masa berlakunya 7 hari.|Lời mời hiện khi chuyên gia đăng nhập bằng email được mời và hết hạn sau 7 ngày.|คำเชิญจะแสดงเมื่อที่ปรึกษาเข้าสู่ระบบด้วยอีเมลที่ได้รับเชิญ และหมดอายุใน 7 วัน|顾问使用受邀邮箱登录后即可看到邀请。邀请 7 天后过期。
Consultant email|Email konsultan|Email chuyên gia|อีเมลที่ปรึกษา|顾问邮箱
Edit access|Edit akses|Sửa quyền|แก้ไขสิทธิ์|编辑权限
Invite consultant|Undang konsultan|Mời chuyên gia|เชิญที่ปรึกษา|邀请顾问
All current and future ponds|Semua kolam saat ini dan mendatang|Mọi ao hiện tại và tương lai|ทุกบ่อในปัจจุบันและอนาคต|现有及未来的所有池塘
Future pond records and cycles require a new selection.|Catatan kolam dan siklus baru harus dipilih kembali.|Cần chọn lại hồ sơ ao và vụ nuôi mới.|ต้องเลือกข้อมูลบ่อและรอบการเลี้ยงใหม่อีกครั้ง|新增的池塘记录和养殖周期需要重新选择。
View finance assigned to approved ponds|Lihat keuangan khusus kolam yang disetujui|Xem tài chính gắn với ao được duyệt|ดูการเงินของบ่อที่อนุมัติ|查看已授权池塘的财务记录
Export approved operational records|Ekspor catatan operasional yang disetujui|Xuất hồ sơ hoạt động được duyệt|ส่งออกข้อมูลที่ได้รับอนุญาต|导出已授权的运营记录
Use this company’s Orson allowance|Gunakan kuota Orson perusahaan ini|Dùng hạn mức Orson của công ty này|ใช้โควตา Orson ของบริษัทนี้|使用该公司的 Orson 配额
Approve access|Setujui akses|Duyệt quyền|อนุมัติสิทธิ์|批准访问
Save access|Simpan akses|Lưu quyền|บันทึกสิทธิ์|保存权限
Create invitation|Buat undangan|Tạo lời mời|สร้างคำเชิญ|创建邀请
Cancel edit|Batalkan edit|Hủy chỉnh sửa|ยกเลิกการแก้ไข|取消编辑
Current consultants|Konsultan saat ini|Chuyên gia hiện tại|ที่ปรึกษาปัจจุบัน|当前顾问
{count} pond records|{count} catatan kolam|{count} hồ sơ ao|ข้อมูลบ่อ {count} รายการ|{count} 条池塘记录
Revoke|Cabut|Thu hồi|เพิกถอน|撤销
Revoke consultant access?|Cabut akses konsultan?|Thu hồi quyền của chuyên gia?|เพิกถอนสิทธิ์ที่ปรึกษาหรือไม่|撤销顾问的访问权限？
This consultant will no longer be able to load this company’s data.|Konsultan ini tidak dapat lagi memuat data perusahaan ini.|Chuyên gia này sẽ không thể tải dữ liệu công ty nữa.|ที่ปรึกษาคนนี้จะไม่สามารถโหลดข้อมูลบริษัทนี้ได้อีก|该顾问将无法再加载此公司的数据。
Invitations and requests|Undangan dan permintaan|Lời mời và yêu cầu|คำเชิญและคำขอ|邀请和申请
Choose access|Pilih akses|Chọn quyền|เลือกสิทธิ์|选择权限
Cancel invitation|Batalkan undangan|Hủy lời mời|ยกเลิกคำเชิญ|取消邀请
requested|Diminta|Đã yêu cầu|ขอแล้ว|已申请
accepted|Diterima|Đã chấp nhận|ยอมรับแล้ว|已接受
declined|Ditolak|Đã từ chối|ปฏิเสธแล้ว|已拒绝
Farm review targets|Target pemantauan tambak|Mục tiêu giám sát trại|เป้าหมายตรวจสอบฟาร์ม|养殖场监测目标
These optional targets add checks to the standard pond warnings. Leave them blank to use the standard checks alone.|Target opsional ini menambah pemeriksaan pada peringatan standar kolam. Kosongkan untuk memakai pemeriksaan standar saja.|Các mục tiêu này bổ sung kiểm tra cho cảnh báo chuẩn của ao. Để trống nếu chỉ dùng kiểm tra chuẩn.|เป้าหมายเสริมนี้เพิ่มการตรวจสอบจากคำเตือนบ่อมาตรฐาน เว้นว่างเพื่อใช้เฉพาะการตรวจสอบมาตรฐาน|这些可选目标会增加标准池塘预警之外的检查。留空则仅使用标准检查。
Minimum oxygen (mg/L)|Oksigen minimum (mg/L)|Oxy tối thiểu (mg/L)|ออกซิเจนต่ำสุด (mg/L)|最低溶氧 (mg/L)
Minimum pH|pH minimum|pH tối thiểu|pH ต่ำสุด|最低 pH
Maximum pH|pH maksimum|pH tối đa|pH สูงสุด|最高 pH
Days before records are overdue|Jumlah hari sebelum catatan terlambat|Số ngày trước khi hồ sơ quá hạn|จำนวนวันก่อนบันทึกเกินกำหนด|记录逾期天数
Save targets|Simpan target|Lưu mục tiêu|บันทึกเป้าหมาย|保存目标
Orson recap|Ringkasan Orson|Tóm tắt Orson|สรุปโดย Orson|Orson 摘要
View recap|Lihat ringkasan|Xem tóm tắt|ดูสรุป|查看摘要
Close recap|Tutup ringkasan|Đóng tóm tắt|ปิดสรุป|关闭摘要
Reviewing this block’s ponds…|Memeriksa kolam di blok ini…|Đang xem các ao trong khu này…|กำลังตรวจสอบบ่อในบล็อกนี้…|正在查看本分区的池塘…
Next actions|Langkah selanjutnya|Việc cần làm|สิ่งที่ต้องทำต่อ|下一步行动
Select a block for an Orson recap.|Pilih blok untuk ringkasan Orson.|Chọn khu để Orson tóm tắt.|เลือกบล็อกเพื่อให้ Orson สรุป|选择分区以生成 Orson 摘要。
Recaps require a block.|Pilih blok untuk membuat ringkasan.|Cần chọn khu để tóm tắt.|ต้องเลือกบล็อกก่อนดูสรุป|生成摘要需要选择分区。
The farm owner can enable Orson access.|Pemilik tambak dapat mengaktifkan akses Orson.|Chủ trại có thể cấp quyền dùng Orson.|เจ้าของฟาร์มเปิดสิทธิ์ใช้ Orson ได้|养殖场主可开启 Orson 访问权限。
Uses one farm chat|Memakai 1 kuota obrolan tambak|Dùng 1 lượt trò chuyện của trại|ใช้โควตาแชตฟาร์ม 1 ครั้ง|消耗养殖场 1 次对话额度
Ask Orson about this pond|Tanya Orson tentang kolam ini|Hỏi Orson về ao này|ถาม Orson เกี่ยวกับบ่อนี้|向 Orson 询问此池塘
Uses this company’s allowance. Only this pond’s operational records are included.|Memakai kuota perusahaan ini. Hanya catatan operasional kolam ini yang disertakan.|Dùng hạn mức của công ty này. Chỉ bao gồm hồ sơ hoạt động của ao này.|ใช้โควตาบริษัทนี้และเฉพาะบันทึกการดำเนินงานของบ่อนี้|使用该公司的配额，仅包含此池塘的运营记录。
Question|Pertanyaan|Câu hỏi|คำถาม|问题
Send question|Kirim pertanyaan|Gửi câu hỏi|ส่งคำถาม|发送问题
Ask Orson|Tanya Orson|Hỏi Orson|ถาม Orson|询问 Orson
Recorded pond finance|Catatan keuangan kolam|Tài chính ao đã ghi|การเงินบ่อที่บันทึกไว้|池塘财务记录
Directly assigned entries only. Shared costs excluded. Currency:|Hanya transaksi langsung, tanpa biaya bersama. Mata uang|Chỉ các khoản trực tiếp, không tính chi phí chung. Tiền tệ|เฉพาะรายการโดยตรง ไม่รวมค่าใช้จ่ายร่วม สกุลเงิน|仅含直接归属该池塘的账目，不含共同成本。币种
Not configured|Belum diatur|Chưa thiết lập|ยังไม่ได้ตั้งค่า|未设置
No directly assigned entries.|Tidak ada transaksi langsung.|Không có khoản trực tiếp.|ไม่มีรายการโดยตรง|暂无直接归属的账目。
Showing the first 100 entries of each type.|Menampilkan 100 transaksi pertama tiap jenis.|Hiển thị 100 khoản đầu tiên mỗi loại.|แสดง 100 รายการแรกของแต่ละประเภท|显示各类型的前 100 条记录。
expenses|Pengeluaran|Chi phí|ค่าใช้จ่าย|支出
revenues|Pendapatan|Doanh thu|รายรับ|收入
Sampling|Sampling bobot|Lấy mẫu|การสุ่มตัวอย่าง|采样
Weight and growth by sampling date|Bobot dan pertumbuhan per tanggal sampling|Trọng lượng và tăng trưởng theo ngày lấy mẫu|น้ำหนักและการเติบโตตามวันที่สุ่มตัวอย่าง|按采样日期查看体重和生长情况
Choose a farm|Pilih tambak|Chọn trang trại|เลือกฟาร์ม|选择养殖场
Saved {format} for {date}|{format} tanggal {date} tersimpan|Đã lưu {format} ngày {date}|บันทึก {format} วันที่ {date} แล้ว|已保存 {date} 的 {format}
Download as|Unduh sebagai|Tải xuống dưới dạng|ดาวน์โหลดเป็น|下载格式
Download {format} for {date}|Unduh {format} untuk {date}|Tải {format} ngày {date}|ดาวน์โหลด {format} วันที่ {date}|下载 {date} 的 {format}
No weight samples recorded in active ponds.|Belum ada sampling bobot di kolam aktif.|Chưa có mẫu cân ở các ao đang nuôi.|ยังไม่มีข้อมูลน้ำหนักในบ่อที่กำลังเลี้ยง|当前养殖池塘暂无体重采样记录。
Could not load sampling dates. Tap refresh to retry.|Tanggal sampling gagal dimuat. Ketuk muat ulang untuk mencoba lagi.|Không tải được ngày lấy mẫu. Nhấn làm mới để thử lại.|โหลดวันที่สุ่มตัวอย่างไม่ได้ แตะรีเฟรชเพื่อลองอีกครั้ง|无法加载采样日期。请点击刷新重试。
Ask the owner to allow exports.|Minta pemilik mengizinkan ekspor.|Yêu cầu chủ trại cho phép xuất dữ liệu.|ขอให้เจ้าของฟาร์มอนุญาตให้ส่งออกข้อมูล|请联系场主开通导出权限。
Cumulative feed (kg)|Pakan kumulatif (kg)|Thức ăn tích lũy (kg)|อาหารสะสม (กก.)|累计投喂量 (kg)
ADG (g/day)|ADG (g/hari)|ADG (g/ngày)|ADG (กรัม/วัน)|日增重 (克/天)
Sampling PDF|PDF sampling|PDF lấy mẫu|PDF การสุ่มตัวอย่าง|采样 PDF
Sampling report|Laporan sampling|Báo cáo lấy mẫu|รายงานการสุ่มตัวอย่าง|采样报告
Generate PDF|Buat PDF|Tạo PDF|สร้าง PDF|生成 PDF
Preparing PDF…|Menyiapkan PDF…|Đang tạo PDF…|กำลังสร้าง PDF…|正在生成 PDF…
Start date|Tanggal mulai|Ngày bắt đầu|วันที่เริ่มต้น|开始日期
End date|Tanggal akhir|Ngày kết thúc|วันที่สิ้นสุด|结束日期
Cycle start|Awal siklus|Đầu vụ|เริ่มรอบเลี้ยง|养殖周期开始
Select all|Pilih semua|Chọn tất cả|เลือกทั้งหมด|全选
Clear all|Hapus pilihan|Bỏ chọn tất cả|ล้างทั้งหมด|取消全选
{count} of {total} ponds|{count} dari {total} kolam|{count} trong số {total} ao|{count} จาก {total} บ่อ|已选 {count} 个池塘，共 {total} 个
Only ponds with weight samples in this period are included.|Hanya kolam dengan data sampling bobot pada periode ini yang disertakan.|Chỉ gồm các ao có mẫu cân trong thời gian này.|รวมเฉพาะบ่อที่มีตัวอย่างน้ำหนักในช่วงนี้|仅包含此期间有体重采样记录的池塘。
No weight samples for these dates.|Tidak ada data sampling bobot pada periode ini.|Không có mẫu cân trong thời gian này.|ไม่มีตัวอย่างน้ำหนักในช่วงนี้|所选日期内无体重采样记录。
Check the ponds and sampling dates.|Periksa kolam dan tanggal sampling.|Kiểm tra ao và ngày lấy mẫu.|ตรวจสอบบ่อและวันที่สุ่มตัวอย่าง|请检查池塘和采样日期。
Export CSV|Ekspor CSV|Xuất CSV|ส่งออก CSV|导出 CSV
Record date|Tanggal catatan|Ngày ghi|วันที่บันทึก|记录日期
Weight (g)|Bobot (g)|Trọng lượng (g)|น้ำหนัก (g)|体重 (g)
Feed (kg)|Pakan (kg)|Thức ăn (kg)|อาหาร (กก.)|饲料 (kg)
Lowest recorded oxygen (mg/L)|Oksigen terendah tercatat (mg/L)|Oxy thấp nhất đã ghi (mg/L)|ออกซิเจนต่ำสุดที่บันทึก (mg/L)|最低溶氧记录 (mg/L)
Latest recorded pH|pH terakhir tercatat|pH gần nhất đã ghi|pH ล่าสุดที่บันทึก|最近 pH 记录
Temperature (°C)|Suhu (°C)|Nhiệt độ (°C)|อุณหภูมิ (°C)|温度 (°C)
Salinity (ppt)|Salinitas (ppt)|Độ mặn (ppt)|ความเค็ม (ppt)|盐度 (ppt)
Lab results|Hasil lab|Xét nghiệm|ผลแล็บ|化验结果
Unrated|Belum dinilai|Chưa đánh giá|ยังไม่ประเมิน|未评级
Test|Uji|Chỉ tiêu|รายการตรวจ|检测项目
Result|Hasil|Kết quả|ผลตรวจ|结果
Previous|Sebelumnya|Lần trước|ครั้งก่อน|上次
N/A means there is no matching previous reading in the same units and basis.|N/A berarti tidak ada hasil sebelumnya dengan satuan dan dasar ukur yang sama.|N/A nghĩa là không có số đo trước cùng đơn vị và cơ sở tính.|N/A หมายถึงไม่มีค่าก่อนหน้าที่ใช้หน่วยและเกณฑ์การวัดเดียวกัน|N/A 表示没有单位和计量基准相同的上次读数。
No measurements recorded for this sample.|Tidak ada hasil pengukuran untuk sampel ini.|Mẫu này chưa có số đo.|ไม่มีค่าที่บันทึกสำหรับตัวอย่างนี้|此样本暂无测量记录。
No confirmed lab results for this cycle.|Belum ada hasil lab terkonfirmasi pada siklus ini.|Vụ này chưa có kết quả xét nghiệm đã xác nhận.|ยังไม่มีผลแล็บที่ยืนยันแล้วในรอบนี้|本周期暂无已确认的化验结果。
Confirmed samples · Current cycle|Sampel terkonfirmasi · Siklus ini|Mẫu đã xác nhận · Vụ hiện tại|ตัวอย่างที่ยืนยันแล้ว · รอบปัจจุบัน|已确认样本 · 当前周期
Load older samples|Muat sampel lama|Tải mẫu cũ hơn|โหลดตัวอย่างก่อนหน้า|加载更早样本
Plankton|Plankton air|Sinh vật phù du|แพลงก์ตอน|浮游生物
Plankton lab|Uji plankton|Xét nghiệm phù du|ผลตรวจแพลงก์ตอน|浮游生物检测
Water quality lab|Uji kualitas air|Xét nghiệm nước|ผลตรวจคุณภาพน้ำ|水质检测
Microbiology lab|Uji mikrobiologi|Xét nghiệm vi sinh|ผลตรวจจุลชีววิทยา|微生物检测
pH (field)|pH (lapangan)|pH (tại ao)|pH (ที่บ่อ)|pH（现场）
pH (lab)|pH (laboratorium)|pH (phòng lab)|pH (แล็บ)|pH（实验室）
Salinity (lab)|Salinitas (lab)|Độ mặn (phòng lab)|ความเค็ม (แล็บ)|盐度（实验室）
Phosphate|Fosfat|Phốt phát|ฟอสเฟต|磷酸盐
Calcium|Kalsium|Canxi|แคลเซียม|钙
Magnesium|Magnesium (Mg)|Magiê|แมกนีเซียม|镁
Total hardness|Kesadahan total|Độ cứng tổng|ความกระด้างรวม|总硬度
Yellow Vibrio|Vibrio kuning|Vibrio vàng|วิบริโอสีเหลือง|黄色弧菌
Green Vibrio|Vibrio hijau|Vibrio xanh|วิบริโอสีเขียว|绿色弧菌
Total Vibrio|Jumlah Vibrio|Tổng Vibrio|วิบริโอรวม|弧菌总数
Total bacteria|Total bakteri|Tổng vi khuẩn|แบคทีเรียรวม|细菌总数
Total plankton|Jumlah plankton|Tổng sinh vật phù du|แพลงก์ตอนรวม|浮游生物总量
Beneficial plankton|Plankton bermanfaat|Phù du có lợi|แพลงก์ตอนที่มีประโยชน์|有益浮游生物
Harmful plankton|Plankton berbahaya|Phù du có hại|แพลงก์ตอนที่เป็นอันตราย|有害浮游生物
{label} species|Spesies {label}|Loài {label}|ชนิดของ{label}|{label}种类
Unit unknown|Satuan tidak diketahui|Chưa rõ đơn vị|ไม่ทราบหน่วย|单位未知
basis unknown|Dasar ukur tidak diketahui|Chưa rõ cơ sở tính|ไม่ทราบเกณฑ์การวัด|计量基准未知
{unit} as {basis}|{unit} sebagai {basis}|{unit} tính theo {basis}|{unit} ในรูป {basis}|{unit}（以 {basis} 计）
cells/mL|sel/mL|tế bào/mL|เซลล์/มล.|个/mL
KMnO4 consumption|Konsumsi KMnO4|Lượng KMnO4 tiêu thụ|ปริมาณ KMnO4 ที่ใช้|高锰酸钾消耗量
O2 demand|Kebutuhan O2|Nhu cầu O2|ความต้องการ O2|需氧量
Oxygen below farm target|Oksigen di bawah target tambak|Oxy thấp hơn mục tiêu trại|ออกซิเจนต่ำกว่าเป้าหมายฟาร์ม|溶氧低于养殖场目标
pH outside farm target|pH di luar target tambak|pH ngoài mục tiêu trại|pH นอกช่วงเป้าหมายฟาร์ม|pH 超出养殖场目标范围
Recheck oxygen and verify aerator operation.|Ukur ulang oksigen dan periksa aerator.|Đo lại oxy và kiểm tra máy sục khí.|ตรวจออกซิเจนซ้ำและตรวจการทำงานของเครื่องเติมอากาศ|复测溶氧并检查增氧机运转情况。
Recheck pH and alkalinity against the farm targets.|Periksa kembali pH dan alkalinitas sesuai target tambak.|Đo lại pH và độ kiềm, đối chiếu với mục tiêu trại.|ตรวจ pH และความเป็นด่างซ้ำเทียบกับเป้าหมายฟาร์ม|复测 pH 和碱度并对照养殖场目标。
Check and update the {fields} records.|Periksa dan perbarui catatan {fields}.|Kiểm tra và cập nhật hồ sơ {fields}.|ตรวจสอบและอัปเดตบันทึก {fields}|检查并更新{fields}记录。
Verify the latest pond readings with the farm team.|Konfirmasi data kolam terbaru dengan tim tambak.|Xác minh số đo ao mới nhất với đội trại.|ตรวจสอบค่าล่าสุดของบ่อกับทีมฟาร์ม|与养殖团队核实最新池塘读数。
Review {report} with the farm team and compare it with current pond readings.|Tinjau {report} bersama tim tambak dan bandingkan dengan data kolam terkini.|Cùng đội trại xem {report} và so sánh với số đo hiện tại của ao.|ตรวจสอบ{report}กับทีมฟาร์มและเปรียบเทียบกับค่าปัจจุบันของบ่อ|与养殖团队查看{report}并与当前池塘读数对比。
Low oxygen and high temperature|Oksigen rendah dan suhu tinggi|Oxy thấp và nhiệt độ cao|ออกซิเจนต่ำและอุณหภูมิสูง|低溶氧及高温
pH out of range|pH di luar kisaran|pH ngoài phạm vi|pH นอกช่วง|pH 超出范围
Large pH change|Perubahan pH besar|pH biến động lớn|pH เปลี่ยนแปลงมาก|pH 波动大
Temperature stress|Stres suhu|Sốc nhiệt|ความเครียดจากอุณหภูมิ|温度应激
Salinity shock|Syok salinitas|Sốc độ mặn|ช็อกจากความเค็ม|盐度突变
Elevated NH3|NH3 meningkat|NH3 tăng|NH3 สูงขึ้น|NH3 升高
Estimated loss|Perkiraan kehilangan|Hao hụt ước tính|การสูญเสียโดยประมาณ|预计损失
Dead shrimp recovered|Udang mati ditemukan|Đã vớt tôm chết|พบกุ้งตาย|捞出死虾
Elevated ammonia|Amonia meningkat|Amoniac tăng|แอมโมเนียสูงขึ้น|氨升高
High lab NH3|NH3 lab tinggi|NH3 xét nghiệm cao|ผลแล็บ NH3 สูง|化验 NH3 偏高
Low oxygen and high TAN|Oksigen rendah dan TAN tinggi|Oxy thấp và TAN cao|ออกซิเจนต่ำและ TAN สูง|低溶氧及高总氨氮
High pH and high TAN|pH dan TAN tinggi|pH và TAN cao|pH และ TAN สูง|pH 和总氨氮偏高
High nitrite and low oxygen|Nitrit tinggi dan oksigen rendah|Nitrit cao và oxy thấp|ไนไตรต์สูงและออกซิเจนต่ำ|高亚硝酸盐及低溶氧
Low alkalinity and pH swing|Alkalinitas rendah dan pH berfluktuasi|Độ kiềm thấp và pH dao động|ความเป็นด่างต่ำและ pH แกว่ง|低碱度及 pH 波动
Heavy rain and low oxygen|Hujan lebat dan oksigen rendah|Mưa lớn và oxy thấp|ฝนตกหนักและออกซิเจนต่ำ|暴雨及低溶氧
Unstable transparency|Kecerahan tidak stabil|Độ trong không ổn định|ความโปร่งใสไม่คงที่|透明度不稳定
Slow growth + high FCR|Pertumbuhan lambat + FCR tinggi|Tăng trưởng chậm + FCR cao|โตช้า + FCR สูง|生长缓慢及料比高
Nitrite is high|Nitrit tinggi|Nitrit cao|ไนไตรต์สูง|亚硝酸盐偏高
Ammonium is elevated|Amonium meningkat|Amoni tăng|แอมโมเนียมสูงขึ้น|铵升高
Unionized ammonia is elevated|Amonia tak terionisasi meningkat|Amoniac không ion hóa tăng|แอมโมเนียไม่แตกตัวสูงขึ้น|非离子氨升高
Organic load is high|Beban organik tinggi|Tải lượng hữu cơ cao|สารอินทรีย์สูง|有机负荷高
Alkalinity buffer is low|Daya penyangga alkalinitas rendah|Khả năng đệm kiềm thấp|ความสามารถในการบัฟเฟอร์ต่ำ|碱度缓冲能力低
Vibrio pressure is elevated|Tekanan Vibrio meningkat|Áp lực Vibrio tăng|ความเสี่ยงจากวิบริโอสูงขึ้น|弧菌压力升高
Blue-green algae is high|Alga hijau-biru tinggi|Tảo lam cao|สาหร่ายสีเขียวแกมน้ำเงินสูง|蓝藻偏高
Dinoflagellata is elevated|Dinoflagellata meningkat|Tảo giáp tăng|ไดโนแฟลเจลเลตสูงขึ้น|甲藻升高
Harmful plankton pressure is elevated|Tekanan plankton berbahaya meningkat|Áp lực phù du có hại tăng|ความเสี่ยงจากแพลงก์ตอนที่เป็นอันตรายสูงขึ้น|有害浮游生物压力升高
Organic load may be feeding bacterial pressure|Beban organik dapat memicu pertumbuhan bakteri|Chất hữu cơ có thể làm vi khuẩn phát triển|สารอินทรีย์อาจส่งเสริมการเพิ่มของแบคทีเรีย|有机负荷可能促进细菌繁殖
Some lab measurements cannot be compared yet|Beberapa hasil lab belum bisa dibandingkan|Một số chỉ tiêu chưa thể so sánh|ผลแล็บบางค่ายังเปรียบเทียบไม่ได้|部分化验读数暂时无法比较
Compare water colour and transparency with the last sample. Recheck morning oxygen.|Bandingkan warna dan kecerahan air dengan sampel terakhir. Ukur ulang oksigen pagi.|So sánh màu và độ trong của nước với mẫu trước. Đo lại oxy buổi sáng.|เทียบสีและความโปร่งใสของน้ำกับตัวอย่างก่อนหน้า ตรวจออกซิเจนตอนเช้าซ้ำ|与上次样本对比水色和透明度。复测早晨溶氧。
Reduce feed pressure, strengthen aeration, and monitor appetite/mortality until nitrite falls.|Kurangi pakan, tingkatkan aerasi, dan pantau nafsu makan serta kematian sampai nitrit turun.|Giảm lượng thức ăn, tăng sục khí và theo dõi sức ăn cùng tỷ lệ chết đến khi nitrit giảm.|ลดอาหาร เพิ่มการเติมอากาศ และติดตามการกินกับการตายจนไนไตรต์ลดลง|减少投喂，加强增氧，监测摄食和死亡情况直至亚硝酸盐下降。
Check organic load, feed waste, and biofilter/water exchange conditions before increasing feed.|Periksa beban organik, sisa pakan, biofilter dan pergantian air sebelum menambah pakan.|Kiểm tra chất hữu cơ, thức ăn dư, lọc sinh học và thay nước trước khi tăng thức ăn.|ตรวจสารอินทรีย์ อาหารเหลือ ระบบกรองชีวภาพและการเปลี่ยนน้ำก่อนเพิ่มอาหาร|增加投喂前检查有机负荷、残饵、生物过滤和换水情况。
Hold feed increases, protect DO, reduce organic-load drivers, and follow the confirmed lab recommendation.|Tunda penambahan pakan, jaga DO, kurangi sumber beban organik dan ikuti rekomendasi lab yang dikonfirmasi.|Tạm ngưng tăng thức ăn, duy trì oxy hòa tan, giảm nguồn hữu cơ và làm theo khuyến nghị xét nghiệm đã xác nhận.|งดเพิ่มอาหาร รักษาออกซิเจนละลายน้ำ ลดแหล่งสารอินทรีย์ และทำตามคำแนะนำแล็บที่ยืนยันแล้ว|暂停增加投喂，维持溶氧，减少有机负荷来源，遵循已确认的化验建议。
Inspect sludge, feed waste, and siphoning schedule because high organic matter can support bacterial pressure.|Periksa lumpur, sisa pakan, dan jadwal sifon karena bahan organik tinggi dapat memicu pertumbuhan bakteri.|Kiểm tra bùn, thức ăn dư và lịch hút đáy vì chất hữu cơ cao có thể thúc đẩy vi khuẩn.|ตรวจตะกอน อาหารเหลือ และตารางดูดเลน เพราะสารอินทรีย์สูงอาจทำให้แบคทีเรียเพิ่มขึ้น|检查底泥、残饵和排污计划，过多有机物可能促进细菌繁殖。
Monitor pH swing and consider buffering support if pH becomes unstable.|Pantau fluktuasi pH dan pertimbangkan dukungan penyangga jika pH tidak stabil.|Theo dõi dao động pH và cân nhắc hỗ trợ hệ đệm nếu pH không ổn định.|ติดตามการแกว่งของ pH และพิจารณาเสริมการบัฟเฟอร์เมื่อ pH ไม่คงที่|监测 pH 波动，若 pH 不稳定，可考虑增强缓冲能力。
Reduce organic load, watch appetite and mortality closely, and retest if symptoms or poor feeding appear.|Kurangi beban organik, awasi nafsu makan dan kematian, lalu uji ulang bila muncul gejala atau nafsu makan turun.|Giảm chất hữu cơ, theo dõi sát sức ăn và tỷ lệ chết, xét nghiệm lại khi có triệu chứng hoặc ăn kém.|ลดสารอินทรีย์ เฝ้าดูการกินและการตายอย่างใกล้ชิด ตรวจซ้ำเมื่อพบอาการหรือกินน้อย|减少有机负荷，密切监测摄食和死亡情况，出现症状或摄食不佳时复检。
Track pH swing, water color, and appetite because blue-green algae dominance can destabilize the pond.|Pantau fluktuasi pH, warna air, dan nafsu makan karena dominasi alga hijau-biru dapat mengganggu kestabilan kolam.|Theo dõi dao động pH, màu nước và sức ăn vì tảo lam chiếm ưu thế có thể làm ao mất ổn định.|ติดตามการแกว่งของ pH สีน้ำ และการกิน เพราะสาหร่ายสีเขียวแกมน้ำเงินที่มากเกินไปอาจทำให้บ่อไม่เสถียร|监测 pH 波动、水色和摄食情况，蓝藻占优势可能导致池塘环境不稳定。
Watch pond color and shrimp appetite; avoid aggressive feed increases while plankton balance is unstable.|Amati warna air dan nafsu makan udang. Hindari kenaikan pakan tajam saat plankton belum stabil.|Theo dõi màu nước và sức ăn của tôm. Tránh tăng mạnh thức ăn khi phù du chưa ổn định.|ดูสีน้ำและการกินของกุ้ง หลีกเลี่ยงการเพิ่มอาหารมากเมื่อแพลงก์ตอนยังไม่สมดุล|关注水色和虾的摄食情况，浮游生物失衡时避免大幅增加投喂。
Track water color, pH swing, and appetite; avoid sudden feed increases while plankton balance is unfavorable.|Pantau warna air, fluktuasi pH dan nafsu makan. Hindari kenaikan pakan mendadak saat plankton tidak seimbang.|Theo dõi màu nước, dao động pH và sức ăn. Tránh tăng thức ăn đột ngột khi phù du mất cân bằng.|ติดตามสีน้ำ การแกว่งของ pH และการกิน หลีกเลี่ยงการเพิ่มอาหารทันทีเมื่อแพลงก์ตอนไม่สมดุล|监测水色、pH 波动和摄食情况，浮游生物失衡时避免突然增加投喂。
Prioritize sludge control, conservative feeding, aeration, and short-interval monitoring for this pond.|Utamakan pengendalian lumpur, pemberian pakan secara hati-hati, aerasi, dan pemantauan lebih sering di kolam ini.|Ưu tiên kiểm soát bùn, cho ăn thận trọng, sục khí và theo dõi ao này thường xuyên hơn.|เน้นควบคุมเลน ให้อาหารอย่างระมัดระวัง เติมอากาศ และตรวจติดตามบ่อนี้ถี่ขึ้น|优先控制底泥、谨慎投喂、增氧并加密此池的监测频率。
Verify the original lab units, analyte basis and method. Unsupported values remain excluded from automatic comparisons.|Verifikasi satuan asli lab, dasar analit, dan metodenya. Nilai yang tidak didukung tetap dikecualikan dari perbandingan otomatis.|Xác minh đơn vị gốc, cơ sở tính và phương pháp xét nghiệm. Các giá trị chưa hỗ trợ vẫn bị loại khỏi so sánh tự động.|ตรวจหน่วยเดิมของแล็บ เกณฑ์สารที่วิเคราะห์ และวิธีตรวจ ค่าที่ไม่รองรับจะไม่ใช้ในการเปรียบเทียบอัตโนมัติ|核实原始化验单位、分析物计量基准和方法。自动比较仍会排除不支持的数值。
File sharing is unavailable on this device.|Berbagi file tidak tersedia di perangkat ini.|Thiết bị này không hỗ trợ chia sẻ tệp.|อุปกรณ์นี้ไม่รองรับการแชร์ไฟล์|此设备无法共享文件。
Could not export.|Ekspor gagal.|Không thể xuất.|ส่งออกไม่ได้|导出失败。
No matching companies found.|Tidak ditemukan perusahaan yang sesuai.|Không tìm thấy công ty phù hợp.|ไม่พบบริษัทที่ตรงกัน|找不到匹配的公司。
Search failed.|Pencarian gagal.|Tìm kiếm thất bại.|ค้นหาไม่สำเร็จ|搜索失败。
Comparison failed.|Perbandingan gagal.|So sánh thất bại.|เปรียบเทียบไม่สำเร็จ|对比失败。
Could not load the consultant workspace. Please retry.|Ruang konsultan gagal dimuat. Coba lagi.|Không tải được không gian tư vấn. Vui lòng thử lại.|โหลดพื้นที่ที่ปรึกษาไม่ได้ โปรดลองอีกครั้ง|顾问工作台加载失败，请重试。
You no longer have access to this client or pond.|Akses Anda ke klien atau kolam ini telah berakhir.|Bạn không còn quyền truy cập khách hàng hoặc ao này.|คุณไม่มีสิทธิ์เข้าถึงลูกค้าหรือบ่อนี้แล้ว|您已无权访问此客户或池塘。
One of the selected ponds is no longer available.|Salah satu kolam yang dipilih sudah tidak tersedia.|Một ao đã chọn không còn khả dụng.|บ่อที่เลือกหนึ่งบ่อไม่พร้อมใช้งานแล้ว|其中一个选定池塘已不可用。
This company has over 2,000 open follow-ups. Complete older follow-ups first.|Perusahaan ini memiliki lebih dari 2.000 tindak lanjut terbuka. Selesaikan yang lama dahulu.|Công ty có hơn 2.000 mục theo sát đang mở. Hãy hoàn tất các mục cũ trước.|บริษัทนี้มีงานติดตามที่ยังเปิดอยู่เกิน 2,000 รายการ โปรดปิดงานเก่าก่อน|此公司有超过 2,000 项未完成的跟进，请先完成较早的项目。
This company has over 2,000 pond records. Ask the owner to select specific ponds.|Perusahaan ini memiliki lebih dari 2.000 catatan kolam. Minta pemilik memilih kolam tertentu.|Công ty có hơn 2.000 hồ sơ ao. Hãy nhờ chủ trại chọn ao cụ thể.|บริษัทนี้มีข้อมูลบ่อเกิน 2,000 รายการ ขอให้เจ้าของเลือกเฉพาะบ่อ|此公司有超过 2,000 条池塘记录，请业主指定池塘。
Sign in to use the consultant workspace.|Masuk untuk membuka ruang konsultan.|Đăng nhập để dùng không gian tư vấn.|เข้าสู่ระบบเพื่อใช้พื้นที่ที่ปรึกษา|请登录以使用顾问工作台。
Verify your email address first.|Verifikasi email Anda dahulu.|Xác minh email trước.|ยืนยันอีเมลก่อน|请先验证邮箱。
Client data could not be loaded. Refresh to try again.|Data klien gagal dimuat. Muat ulang untuk mencoba lagi.|Không tải được dữ liệu khách hàng. Hãy làm mới để thử lại.|โหลดข้อมูลลูกค้าไม่ได้ รีเฟรชเพื่อลองอีกครั้ง|客户数据加载失败，请刷新重试。
Enter at least three characters of the company name.|Masukkan setidaknya tiga karakter nama perusahaan.|Nhập ít nhất ba ký tự tên công ty.|กรอกชื่อบริษัทอย่างน้อยสามตัวอักษร|请至少输入公司名称的三个字符。
Your watchlist can hold up to 200 ponds.|Daftar pantauan memuat hingga 200 kolam.|Có thể theo dõi tối đa 200 ao.|ติดตามได้สูงสุด 200 บ่อ|最多可关注 200 个池塘。
Enter a valid email address.|Masukkan email yang valid.|Nhập email hợp lệ.|กรอกอีเมลที่ถูกต้อง|请输入有效邮箱。
Company not found.|Perusahaan tidak ditemukan.|Không tìm thấy công ty.|ไม่พบบริษัท|找不到公司。
An invitation is already waiting for this email.|Sudah ada undangan untuk email ini.|Email này đã có lời mời đang chờ.|อีเมลนี้มีคำเชิญรออยู่แล้ว|此邮箱已有待处理邀请。
This invitation or request has expired or was already handled.|Undangan atau permintaan ini sudah kedaluwarsa atau diproses.|Lời mời hoặc yêu cầu này đã hết hạn hoặc đã được xử lý.|คำเชิญหรือคำขอนี้หมดอายุหรือดำเนินการแล้ว|此邀请或申请已过期或已处理。
This consultant already has access. The owner can edit it in Access.|Konsultan sudah memiliki akses. Pemilik dapat mengubahnya di Akses.|Chuyên gia đã có quyền. Chủ trại có thể sửa ở mục Quyền truy cập.|ที่ปรึกษามีสิทธิ์แล้ว เจ้าของแก้ไขได้ในเมนูสิทธิ์เข้าถึง|该顾问已有访问权限。业主可在权限页面修改。
Consultant access not found.|Akses konsultan tidak ditemukan.|Không tìm thấy quyền của chuyên gia.|ไม่พบสิทธิ์ที่ปรึกษา|找不到顾问访问权限。
This advice changed or is no longer available. Refresh before editing.|Saran berubah atau tidak lagi tersedia. Muat ulang sebelum mengedit.|Tư vấn đã thay đổi hoặc không còn. Làm mới trước khi sửa.|คำแนะนำเปลี่ยนไปหรือไม่พร้อมแล้ว รีเฟรชก่อนแก้ไข|建议已更改或不可用，请刷新后再编辑。
Pond not found.|Kolam tidak ditemukan.|Không tìm thấy ao.|ไม่พบบ่อ|找不到池塘。
Add an observation and a recommendation.|Tambahkan pengamatan dan rekomendasi.|Thêm quan sát và khuyến nghị.|เพิ่มข้อสังเกตและข้อเสนอแนะ|请添加观察结果和建议。
Use a valid follow-up date (YYYY-MM-DD).|Gunakan tanggal tindak lanjut yang valid (YYYY-MM-DD).|Nhập ngày theo sát hợp lệ (YYYY-MM-DD).|ใส่วันติดตามผลที่ถูกต้อง (YYYY-MM-DD)|请输入有效的跟进日期 (YYYY-MM-DD)。
Describe the outcome before completing a follow-up.|Jelaskan hasil sebelum menyelesaikan tindak lanjut.|Mô tả kết quả trước khi hoàn tất theo sát.|ระบุผลลัพธ์ก่อนปิดงานติดตาม|请先填写结果再完成跟进。
Choose one block for the recap.|Pilih satu blok untuk ringkasan.|Chọn một khu để tóm tắt.|เลือกหนึ่งบล็อกเพื่อสรุป|请选择一个分区生成摘要。
Too many pond records in this block.|Terlalu banyak catatan kolam di blok ini.|Khu này có quá nhiều hồ sơ ao.|บล็อกนี้มีข้อมูลบ่อมากเกินไป|该分区池塘记录过多。
No approved active ponds in this block.|Tidak ada kolam aktif yang disetujui di blok ini.|Khu này không có ao đang nuôi được cấp quyền.|ไม่มีบ่อที่กำลังเลี้ยงที่อนุมัติในบล็อกนี้|此分区暂无获准访问的在养池塘。
Enter a question about this pond.|Masukkan pertanyaan tentang kolam ini.|Nhập câu hỏi về ao này.|กรอกคำถามเกี่ยวกับบ่อนี้|请输入有关此池塘的问题。
Orson is not configured.|Orson belum diatur.|Orson chưa được thiết lập.|ยังไม่ได้ตั้งค่า Orson|尚未配置 Orson。
Orson did not return an answer.|Orson tidak memberikan jawaban.|Orson không trả về câu trả lời.|Orson ไม่ได้ให้คำตอบ|Orson 未返回回答。
Choose a valid company or pond.|Pilih perusahaan atau kolam yang valid.|Chọn công ty hoặc ao hợp lệ.|เลือกบริษัทหรือบ่อที่ถูกต้อง|请选择有效公司或池塘。
Choose all ponds or up to 200 specific ponds.|Pilih semua kolam atau maksimal 200 kolam tertentu.|Chọn tất cả hoặc tối đa 200 ao cụ thể.|เลือกทุกบ่อหรือระบุสูงสุด 200 บ่อ|请选择全部池塘或指定最多 200 个池塘。
Select at least one pond.|Pilih minimal satu kolam.|Chọn ít nhất một ao.|เลือกอย่างน้อยหนึ่งบ่อ|请至少选择一个池塘。
Enter valid water targets and whole days from 0 to 30.|Masukkan target air yang valid dan jumlah hari bulat 0 hingga 30.|Nhập mục tiêu nước hợp lệ và số ngày nguyên từ 0 đến 30.|กรอกเป้าหมายน้ำที่ถูกต้องและจำนวนวันเต็มตั้งแต่ 0 ถึง 30|请输入有效水质目标及 0 到 30 的整数天数。
Minimum pH must not exceed maximum pH.|pH minimum tidak boleh melebihi pH maksimum.|pH tối thiểu không được vượt quá pH tối đa.|pH ต่ำสุดต้องไม่เกิน pH สูงสุด|最低 pH 不得高于最高 pH。
Invalid lab history page.|Halaman riwayat lab tidak valid.|Trang lịch sử xét nghiệm không hợp lệ.|หน้าประวัติแล็บไม่ถูกต้อง|化验历史页无效。
Verify the reading and check aerator operation now.|Segera verifikasi hasil dan periksa aerator.|Xác minh số đo và kiểm tra máy sục khí ngay.|ตรวจยืนยันค่าและตรวจการทำงานของเครื่องเติมอากาศทันที|立即核实读数并检查增氧机运行情况。
Verify oxygen and aeration immediately.|Segera periksa oksigen dan aerasi.|Kiểm tra ngay oxy và sục khí.|ตรวจออกซิเจนและการเติมอากาศทันที|立即核实溶氧及增氧情况。
Confirm alkalinity and compare morning and evening pH.|Konfirmasi alkalinitas dan bandingkan pH pagi dan sore.|Xác nhận độ kiềm và so sánh pH sáng và chiều.|ยืนยันความเป็นด่างและเปรียบเทียบ pH เช้าเย็น|核实碱度并对比早晚 pH。
Check alkalinity and compare with the previous day.|Periksa alkalinitas dan bandingkan dengan kemarin.|Kiểm tra độ kiềm và so với hôm trước.|ตรวจความเป็นด่างและเปรียบเทียบกับวันก่อน|检查碱度并与前一天对比。
Repeat the temperature check and measure oxygen.|Ukur ulang suhu dan periksa oksigen.|Đo lại nhiệt độ và đo oxy.|วัดอุณหภูมิซ้ำและวัดออกซิเจน|复测温度并测量溶氧。
Confirm salinity and check recent rain or water exchange.|Konfirmasi salinitas dan periksa hujan atau pergantian air terakhir.|Xác nhận độ mặn và kiểm tra mưa hoặc thay nước gần đây.|ยืนยันความเค็มและตรวจสอบฝนหรือการเปลี่ยนน้ำล่าสุด|确认盐度并检查近期降雨或换水情况。
Verify the nitrite unit, salinity, chloride and oxygen.|Periksa satuan nitrit, salinitas, klorida dan oksigen.|Kiểm tra đơn vị nitrit, độ mặn, clorua và oxy.|ตรวจหน่วยไนไตรต์ ความเค็ม คลอไรด์ และออกซิเจน|核实亚硝酸盐单位、盐度、氯离子和溶氧。
Verify the daily count, oxygen and feeding response.|Periksa jumlah harian, oksigen dan respons makan.|Xác nhận số lượng hằng ngày, oxy và phản ứng ăn.|ตรวจจำนวนรายวัน ออกซิเจน และการกิน|核实每日数量、溶氧和摄食反应。
Inspect the pond and compare recovered counts with previous days.|Periksa kolam dan bandingkan jumlah yang ditemukan dengan hari sebelumnya.|Kiểm tra ao và đối chiếu số tôm vớt được với những ngày trước.|ตรวจบ่อและเทียบจำนวนที่เก็บได้กับวันก่อนหน้า|检查池塘并与前几日捞出的数量对比。
Unknown consultant action.|Tindakan konsultan tidak dikenal.|Thao tác tư vấn không xác định.|ไม่รู้จักคำสั่งที่ปรึกษา|未知顾问操作。
N/A|N/A|N/A|N/A|N/A
Save changes|Simpan perubahan|Lưu thay đổi|บันทึกการเปลี่ยนแปลง|保存更改
Cancel|Batal|Hủy|ยกเลิก|取消
Approve request|Setujui Permintaan|Phê Duyệt Yêu Cầu|อนุมัติคำขอ|批准请求
Temperature|Suhu|Nhiệt độ|อุณหภูมิ|温度
Salinity|Salinitas|Độ mặn|ความเค็ม|盐度
Daily feed|Pakan Harian|Thức ăn ngày|อาหารรายวัน|每日饲料
Back|Kembali|Quay lại|กลับ|返回
Unassigned|Belum ditugaskan|Chưa phân công|ยังไม่มอบหมาย|未分配
All ponds|Semua kolam|Tất cả ao|ทุกบ่อ|全部池塘
Selected ponds|Kolam Terpilih|Ao Đã Chọn|บ่อที่เลือก|已选池塘
Close|Tutup|Đóng|ปิด|关闭
Company name|Nama Perusahaan|Tên công ty|ชื่อบริษัท|公司名称
Finance|Keuangan|Tài chính|การเงิน|财务
Pond details|Detail Kolam|Chi tiết ao|รายละเอียดบ่อ|池塘详情
Feed|Pakan|Thức ăn|อาหาร|饲料
All|Semua|Tất cả|ทั้งหมด|全部
Critical|Kritis|Nghiêm trọng|วิกฤต|危急
Warning|Peringatan|Cảnh báo|คำเตือน|警告
Watch|Pantau|Theo dõi|เฝ้าระวัง|关注
Performance|Kinerja|Hiệu suất|ประสิทธิภาพ|生产表现
Records|Catatan|Hồ sơ|บันทึก|记录
invited|Diundang|Đã mời|เชิญแล้ว|已邀请
Water quality|Kualitas Air|Chất lượng nước|คุณภาพน้ำ|水质
Lab report|Laporan lab|Báo cáo xét nghiệm|รายงานแล็บ|检测报告
Company|Perusahaan|Công ty|บริษัท|公司
Pond|Kolam|Ao|บ่อ|虾池
Feeding response|Respons Pakan|Phản ứng ăn|การตอบสนองต่ออาหาร|摄食反应
Green algae|Alga Hijau|Tảo xanh|สาหร่ายสีเขียว|绿藻
Blue-green algae|Alga Biru-Hijau|Tảo lam|สาหร่ายสีเขียวแกมน้ำเงิน|蓝绿藻
Golden-green algae|Alga Keemasan-Hijau|Tảo vàng xanh|สาหร่ายสีทองแกมเขียว|金绿藻
Diatoms|Diatom|Tảo silic|ไดอะตอม|硅藻
Dinoflagellates|Dinoflagellata|Tảo giáp|ไดโนแฟลเจลเลต|甲藻
Protozoa|Protozoa|Động vật nguyên sinh|โปรโตซัว|原生动物
Transparency|Kecerahan|Độ trong|ความโปร่งใส|透明度
Alkalinity|Alkalinitas|Độ kiềm|อัลคาไลนิตี้|碱度
Feed leftover + low DO|Sisa pakan dan DO rendah|Thức ăn dư và DO thấp|อาหารเหลือและ DO ต่ำ|残饵多且溶氧低
Feed pressure + poor water quality|Beban pakan dan kualitas air buruk|Áp lực cho ăn và chất lượng nước kém|ภาระอาหารและคุณภาพน้ำไม่ดี|投喂压力大且水质差
Check feed trays, oxygen and shrimp behaviour.|Periksa anco, oksigen dan perilaku udang.|Kiểm tra sàng ăn, oxy và hành vi của tôm.|ตรวจยออาหาร ออกซิเจน และพฤติกรรมกุ้ง|检查料台、溶氧和虾的行为。
Low and falling oxygen|Oksigen rendah dan terus menurun|Oxy thấp và đang giảm|ออกซิเจนต่ำและกำลังลดลง|溶氧偏低且持续下降
Low oxygen|Oksigen rendah|Oxy thấp|ออกซิเจนต่ำ|溶氧偏低
Salinity change|Perubahan salinitas|Biến động độ mặn|ความเค็มเปลี่ยนแปลง|盐度变化
Low alkalinity|Alkalinitas rendah|Độ kiềm thấp|ความเป็นด่างต่ำ|碱度偏低
High TAN|TAN tinggi|TAN cao|TAN สูง|总氨氮偏高
High nitrite|Nitrit tinggi|Nitrit cao|ไนไตรต์สูง|亚硝酸盐偏高
Weak feeding response|Respons makan lemah|Tôm ăn yếu|กุ้งกินอาหารน้อยลง|摄食反应弱
Abnormal shrimp behaviour|Perilaku udang tidak normal|Tôm có biểu hiện bất thường|กุ้งมีพฤติกรรมผิดปกติ|虾行为异常
Excess sludge|Lumpur berlebih|Quá nhiều bùn đáy|ตะกอนสะสมมาก|底泥过多
Surface scum|Buih di permukaan|Váng trên mặt nước|คราบบนผิวน้ำ|水面浮渣
Falling oxygen|Oksigen menurun|Oxy giảm|ออกซิเจนลดลง|溶氧下降
Feed amount decreased|Jumlah pakan menurun|Lượng thức ăn giảm|ปริมาณอาหารลดลง|投喂量下降
Feed above estimate|Pakan melebihi perkiraan|Lượng ăn cao hơn dự kiến|ให้อาหารมากกว่าที่คาด|投喂量高于预估
Feed below estimate|Pakan di bawah perkiraan|Lượng ăn thấp hơn dự kiến|ให้อาหารน้อยกว่าที่คาด|投喂量低于预估
Population estimates differ|Perkiraan populasi berbeda|Các ước tính số lượng tôm chênh lệch|ประมาณการจำนวนกุ้งแตกต่างกัน|存塘量估算存在差异
Slow growth|Pertumbuhan lambat|Tăng trưởng chậm|โตช้า|生长缓慢
High FCR|FCR tinggi|FCR cao|FCR สูง|料肉比偏高
Check sample weight|Periksa berat sampel|Kiểm tra trọng lượng mẫu|ตรวจน้ำหนักตัวอย่าง|核对抽样体重
`;
const messages = new Map(
  consultantRows
    .trim()
    .split("\n")
    .map((row) => {
      const columns = row.split("|");
      return [columns[0], columns] as const;
    }),
);

export function consultantText(
  key: string,
  language: string,
  values?: Record<string, string | number>,
) {
  const text =
    messages.get(key)?.[["en", "id", "vi", "th", "zh"].indexOf(language)] ??
    key;
  return values
    ? text.replace(/\{(\w+)\}/g, (token, name) => String(values[name] ?? token))
    : text;
}

export function labReadingText(label: string, language: string) {
  if (language === "en") return label;
  const tr = (value: string) => consultantText(value, language);
  if (label.endsWith(" species"))
    return consultantText("{label} species", language, {
      label: tr(label.slice(0, -8)),
    });
  const parts = label.split(" as ");
  if (parts.length === 2)
    return consultantText("{unit} as {basis}", language, {
      unit: tr(parts[0]),
      basis: tr(parts[1]),
    });
  return label.split(" · ").map(tr).join(" · ");
}

export function localizeConsultantAlert(
  alert: ConsultantAlert,
  language: string,
) {
  if (language === "en") return alert.detail;
  if (alert.code === "lab_report_risk")
    return alert.detail
      .split(" · ")
      .map((part) => consultantText(part, language))
      .join(" · ");
  return localizeAlert(
    {
      code: alert.code as EnterpriseWarning["code"],
      displayValues: alert.displayValues,
      value: alert.value,
      severity: alert.severity === "critical" ? "critical" : "warning",
      label: alert.detail,
      destination: "pond_details",
    },
    language,
  ).label;
}

export function localizeConsultantAction(
  action: string,
  language: string,
  alert?: Pick<ConsultantAlert, "code" | "displayValues">,
) {
  if (language === "en") return action;
  const records = /^Check and update the (.+) records\.$/.exec(action);
  if (records)
    return consultantText("Check and update the {fields} records.", language, {
      fields: records[1]
        .split(", ")
        .map((field) => consultantText(field, language))
        .join(", "),
    });
  const lab =
    /^Review the ((?:water quality |plankton |microbiology )?lab) report with the farm team and compare it with current pond readings\.$/.exec(
      action,
    );
  if (lab) {
    const report =
      lab[1] === "lab"
        ? "Lab report"
        : lab[1][0].toUpperCase() + lab[1].slice(1);
    return consultantText(
      "Review {report} with the farm team and compare it with current pond readings.",
      language,
      { report: consultantText(report, language) },
    );
  }
  const translated = consultantText(action, language);
  if (translated !== action || !alert || alert.code === "lab_report_risk")
    return translated;
  return (
    localizeAlert(
      {
        code: alert.code as EnterpriseWarning["code"],
        label: "",
        severity: "warning",
        destination: "pond_details",
        recommendation: action,
        displayValues: alert.displayValues,
      },
      language,
    ).recommendation ?? action
  );
}
