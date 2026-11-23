export const feedMixCopy = {
  en: {
    title: 'Feed Mixes', empty: 'No feed mixes yet', apply: 'Apply to Pond', log: 'Log Feeding',
    undo: 'Undo Latest Batch', undoMessage: 'Return the ingredients from this unused batch to stock?',
    remove: 'Delete Mix', removeMessage: 'Delete this mix? Its batch and usage history will be kept.',
    amount: 'Mix quantity (kg)', invalidAmount: 'Enter at least 0.001 kg within the available stock.',
  },
  id: {
    title: 'Campuran Pakan', empty: 'Belum ada campuran pakan', apply: 'Gunakan ke Kolam', log: 'Catat Pakan',
    undo: 'Batalkan Batch Terakhir', undoMessage: 'Kembalikan bahan dari batch yang belum digunakan ini ke stok?',
    remove: 'Hapus Campuran', removeMessage: 'Hapus campuran ini? Riwayat batch dan pemakaian tetap tersimpan.',
    amount: 'Jumlah campuran (kg)', invalidAmount: 'Masukkan minimal 0,001 kg dan jangan melebihi stok tersedia.',
  },
  th: {
    title: 'อาหารผสม', empty: 'ยังไม่มีอาหารผสม', apply: 'ใช้กับบ่อ', log: 'บันทึกการให้อาหาร',
    undo: 'ยกเลิกชุดล่าสุด', undoMessage: 'คืนวัตถุดิบของชุดที่ยังไม่ได้ใช้นี้เข้าสต็อกหรือไม่',
    remove: 'ลบสูตรผสม', removeMessage: 'ลบสูตรผสมนี้หรือไม่ ประวัติการผลิตและการใช้จะยังอยู่',
    amount: 'ปริมาณส่วนผสม (กก.)', invalidAmount: 'กรอกอย่างน้อย 0.001 กก. และไม่เกินสต็อกที่มี',
  },
  vi: {
    title: 'Hỗn hợp thức ăn', empty: 'Chưa có hỗn hợp thức ăn', apply: 'Dùng cho ao', log: 'Ghi lượng thức ăn',
    undo: 'Hủy mẻ gần nhất', undoMessage: 'Hoàn nguyên liệu của mẻ chưa dùng này vào kho?',
    remove: 'Xóa hỗn hợp', removeMessage: 'Xóa hỗn hợp này? Lịch sử pha trộn và sử dụng vẫn được lưu.',
    amount: 'Lượng hỗn hợp (kg)', invalidAmount: 'Nhập ít nhất 0,001 kg và không vượt quá tồn kho.',
  },
  zh: {
    title: '饲料混合物', empty: '暂无饲料混合物', apply: '应用到池塘', log: '记录投喂',
    undo: '撤销上一批次', undoMessage: '将这批未使用的原料退回库存吗？',
    remove: '删除混合物', removeMessage: '删除此混合物？批次和使用记录会保留。',
    amount: '混合物用量（千克）', invalidAmount: '请输入至少 0.001 千克，且不能超过可用库存。',
  },
} as const;
