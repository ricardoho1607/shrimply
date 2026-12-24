export const waterReadingRows = `
Other readings (optional)|Pengukuran lain (opsional)|Số đo khác (không bắt buộc)|ค่าอื่นๆ (ไม่บังคับ)|其他测量值（可选）
Enter the readings you measured.|Masukkan hasil pengukuran Anda.|Nhập các số đo đã đo.|กรอกค่าที่คุณวัดได้|输入实际测得的数值。
Ammonia test-kit unit|Satuan alat uji amonia|Đơn vị bộ thử amoniac|หน่วยชุดทดสอบแอมโมเนีย|氨测试盒单位
Nitrite (mg/L)|Nitrit (mg/L)|Nitrit (mg/L)|ไนไตรต์ (mg/L)|亚硝酸盐 (mg/L)
Nitrite test-kit unit|Satuan alat uji nitrit|Đơn vị bộ thử nitrit|หน่วยชุดทดสอบไนไตรต์|亚硝酸盐测试盒单位
Check the test-kit label|Periksa label alat uji|Kiểm tra nhãn bộ thử|ตรวจฉลากชุดทดสอบ|查看测试盒标签
`;

export function makeUiText(rows: string) {
  const text: Record<string, string[]> = Object.fromEntries(
    rows.trim().split("\n").filter(Boolean).map(row => {
      const [key, ...translations] = row.split("|");
      return [key, translations];
    }),
  );
  return (value: string, language: string): string => {
    const index = ["id", "vi", "th", "zh"].indexOf(language);
    return text[value]?.[index] || value.replace(/_/g, " ");
  };
}

export const waterReadingText = makeUiText(waterReadingRows);
