import type { EnterpriseWarning } from './enterpriseBlocks';
import { makeUiText } from './sop/waterReadingCopy';

// Shared by native and web. Keep reported measurements, units and sample dates unchanged.
// Columns are English, Indonesian, Vietnamese, Thai and Simplified Chinese.
const text = makeUiText(`
AM|pagi|sáng|เช้า|早
PM|sore|chiều|เย็น|晚
Previous day|Kemarin|Hôm qua|วันก่อน|前一天
Low oxygen|Oksigen rendah|Oxy thấp|ออกซิเจนต่ำ|溶氧偏低
High temperature|Suhu tinggi|Nhiệt độ cao|อุณหภูมิสูง|水温偏高
Temperature outside 23–32 °C|Suhu di luar 23–32 °C|Nhiệt độ ngoài khoảng 23–32 °C|อุณหภูมินอกช่วง 23–32 °C|水温超出 23–32 °C
pH outside 7.5–8.5|pH di luar 7.5–8.5|pH ngoài khoảng 7.5–8.5|pH นอกช่วง 7.5–8.5|pH 超出 7.5–8.5
Daily pH change|Perubahan pH harian|Biến động pH trong ngày|การเปลี่ยนแปลง pH ในวันเดียวกัน|日内 pH 变化
Salinity change|Perubahan salinitas|Biến động độ mặn|ความเค็มเปลี่ยนแปลง|盐度变化
Low alkalinity|Alkalinitas rendah|Độ kiềm thấp|ความเป็นด่างต่ำ|碱度偏低
Measured NH3|NH3 terukur|NH3 đo được|NH3 ที่วัดได้|实测 NH3
Estimated NH3|Perkiraan NH3|NH3 ước tính|ค่า NH3 โดยประมาณ|估算 NH3
High TAN|TAN tinggi|TAN cao|TAN สูง|总氨氮偏高
High nitrite|Nitrit tinggi|Nitrit cao|ไนไตรต์สูง|亚硝酸盐偏高
Low salinity increases risk|Salinitas rendah meningkatkan risiko|Độ mặn thấp làm tăng rủi ro|ความเค็มต่ำเพิ่มความเสี่ยง|低盐度会增加风险
Estimated deaths today|Perkiraan kematian hari ini|Số tôm chết ước tính hôm nay|จำนวนกุ้งตายโดยประมาณวันนี้|今日估计死亡数
Rising for two days|Meningkat dua hari berturut-turut|Tăng hai ngày liên tiếp|เพิ่มขึ้นสองวันติดต่อกัน|连续两天上升
Dead shrimp recovered today, total unknown|Udang mati ditemukan hari ini, total belum diketahui|Tôm chết thu được hôm nay, chưa rõ tổng số|กุ้งตายที่เก็บได้วันนี้ ยังไม่ทราบยอดรวม|今日捞出的死虾数，死亡总数未知
Weak feeding response|Respons makan lemah|Tôm ăn yếu|กุ้งกินอาหารน้อยลง|摄食反应弱
Check oxygen and aeration immediately.|Segera periksa oksigen dan aerasi.|Kiểm tra ngay oxy và hệ thống sục khí.|ตรวจออกซิเจนและระบบเติมอากาศทันที|立即检查溶氧和增氧设备。
Recheck pH and alkalinity.|Ukur ulang pH dan alkalinitas.|Đo lại pH và độ kiềm.|ตรวจ pH และความเป็นด่างอีกครั้ง|复测 pH 和碱度。
Compare morning and evening pH and check alkalinity.|Bandingkan pH pagi dan sore serta periksa alkalinitas.|So sánh pH sáng và chiều, kiểm tra độ kiềm.|เปรียบเทียบ pH เช้าและเย็น แล้วตรวจความเป็นด่าง|对比早晚 pH 并检查碱度。
Recheck temperature and oxygen.|Ukur ulang suhu dan oksigen.|Đo lại nhiệt độ và oxy.|ตรวจอุณหภูมิและออกซิเจนอีกครั้ง|复测水温和溶氧。
Check salinity, recent rainfall and water exchange.|Periksa salinitas, hujan terakhir dan pergantian air.|Kiểm tra độ mặn, lượng mưa và việc thay nước gần đây.|ตรวจความเค็ม ฝนที่ตกและการเปลี่ยนน้ำล่าสุด|检查盐度、近期降雨和换水情况。
Confirm kit units and retest ammonia, pH and temperature together.|Pastikan satuan alat uji lalu ukur ulang amonia, pH dan suhu bersamaan.|Xác nhận đơn vị bộ thử rồi đo lại amoniac, pH và nhiệt độ cùng lúc.|ตรวจหน่วยชุดทดสอบ แล้ววัดแอมโมเนีย pH และอุณหภูมิพร้อมกันอีกครั้ง|确认试剂盒单位，同时复测氨、pH 和水温。
Check nitrite units, salinity, chloride and oxygen.|Periksa satuan nitrit, salinitas, klorida dan oksigen.|Kiểm tra đơn vị nitrit, độ mặn, clorua và oxy.|ตรวจหน่วยไนไตรต์ ความเค็ม คลอไรด์ และออกซิเจน|核对亚硝酸盐单位，检查盐度、氯离子和溶氧。
Check daily losses, oxygen and feeding response.|Periksa jumlah kematian harian, oksigen dan respons makan.|Kiểm tra số tôm chết trong ngày, oxy và sức ăn.|ตรวจจำนวนกุ้งตายรายวัน ออกซิเจน และการกินอาหาร|核对每日死亡数、溶氧和摄食反应。
Inspect the pond and compare counts with previous days.|Periksa kolam dan bandingkan jumlahnya dengan hari sebelumnya.|Kiểm tra ao và so sánh số lượng với các ngày trước.|ตรวจบ่อและเปรียบเทียบจำนวนกับวันก่อนหน้า|巡查池塘并与前几天的数量对比。
Check feed trays, oxygen and shrimp behaviour.|Periksa anco, oksigen dan perilaku udang.|Kiểm tra sàng ăn, oxy và hành vi của tôm.|ตรวจยออาหาร ออกซิเจน และพฤติกรรมกุ้ง|检查料台、溶氧和虾的行为。
Abnormal shrimp behaviour|Perilaku udang tidak normal|Tôm có biểu hiện bất thường|กุ้งมีพฤติกรรมผิดปกติ|虾行为异常
Heavy rain|Hujan lebat|Mưa lớn|ฝนตกหนัก|暴雨
Excess sludge|Lumpur berlebih|Quá nhiều bùn đáy|ตะกอนสะสมมาก|底泥过多
Surface scum|Buih di permukaan|Váng trên mặt nước|คราบบนผิวน้ำ|水面浮渣
Unstable water and transparency|Kualitas air dan kecerahan tidak stabil|Chất lượng nước và độ trong không ổn định|คุณภาพน้ำและความโปร่งใสไม่คงที่|水质和透明度不稳定
Falling oxygen|Oksigen menurun|Oxy giảm|ออกซิเจนลดลง|溶氧下降
Feed amount decreased|Jumlah pakan menurun|Lượng thức ăn giảm|ปริมาณอาหารลดลง|投喂量下降
Feed above estimate|Pakan melebihi perkiraan|Lượng ăn cao hơn dự kiến|ให้อาหารมากกว่าที่คาด|投喂量高于预估
Feed below estimate|Pakan di bawah perkiraan|Lượng ăn thấp hơn dự kiến|ให้อาหารน้อยกว่าที่คาด|投喂量低于预估
Population estimates differ|Perkiraan populasi berbeda|Các ước tính số lượng tôm chênh lệch|ประมาณการจำนวนกุ้งแตกต่างกัน|存塘量估算存在差异
Slow growth|Pertumbuhan lambat|Tăng trưởng chậm|โตช้า|生长缓慢
High FCR|FCR tinggi|FCR cao|FCR สูง|料肉比偏高
Check sample weight|Periksa berat sampel|Kiểm tra trọng lượng mẫu|ตรวจน้ำหนักตัวอย่าง|核对抽样体重
Lab alert|Peringatan laboratorium|Cảnh báo xét nghiệm|แจ้งเตือนผลตรวจ|化验预警
Review the lab report and its recommendations.|Periksa laporan dan rekomendasi laboratorium.|Xem kết quả và khuyến nghị của phòng xét nghiệm.|ตรวจรายงานและคำแนะนำของห้องปฏิบัติการ|查看化验报告及其建议。
Check water quality, aeration and feeding.|Periksa kualitas air, aerasi dan pakan.|Kiểm tra chất lượng nước, sục khí và việc cho ăn.|ตรวจคุณภาพน้ำ การเติมอากาศ และการให้อาหาร|检查水质、增氧和投喂情况。
Feed leftover + low DO|Sisa pakan dan DO rendah|Thức ăn dư và DO thấp|อาหารเหลือและ DO ต่ำ|残饵多且溶氧低
Feed pressure + poor water quality|Beban pakan dan kualitas air buruk|Áp lực cho ăn và chất lượng nước kém|ภาระอาหารและคุณภาพน้ำไม่ดี|投喂压力大且水质差
`);

export function readingLabel(label: string, language: string) {
  return label.replace(/ (AM|PM)$/, (_, period) => ' ' + text(period, language));
}

// Never parse rendered English or translate farm-entered lab notes.
export function localizeAlert(warning: EnterpriseWarning, language: string): EnterpriseWarning {
  if (!language || language === 'en') return warning;
  const t = (key: string) => text(key, language);
  // Older server snapshots have no interpolation fields. Keep the original evidence.
  if (
    !warning.displayValues &&
    !warning.code.startsWith('cross_parameter_risk:') &&
    ![
      'weak_appetite',
      'high_sludge_load',
      'surface_scum_observed',
      'abnormal_shrimp_behaviour',
      'unsafe_ph',
    ].includes(warning.code)
  )
    return warning;
  const d = warning.displayValues ?? {};
  const value = d.value ?? '';
  const measure = (unit: string) => (value === '' ? '' : ` · ${value} ${unit}`.trimEnd());
  const oxygen = 'Check oxygen and aeration immediately.';
  const ph = 'Recheck pH and alkalinity.';
  const swing = 'Compare morning and evening pH and check alkalinity.';
  const salt = 'Check salinity, recent rainfall and water exchange.';
  const ammonia = 'Confirm kit units and retest ammonia, pH and temperature together.';
  const nitrite = 'Check nitrite units, salinity, chloride and oxygen.';
  const feeding = 'Check feed trays, oxygen and shrimp behaviour.';
  const previous = typeof d.previous === 'number' ? ` · ${t('Previous day')} ${d.previous} mg/L` : '';
  const result = (label: string, action = 'Check water quality, aeration and feeding.') => ({
    ...warning,
    label,
    recommendation: warning.recommendation ? t(action) : undefined,
  });
  switch (warning.code) {
    case 'low_do':
      return result(t('Low oxygen') + measure('mg/L') + ' (< 5 mg/L)' + previous, oxygen);
    case 'low_do_high_temperature':
      return result(
        t('Low oxygen') +
          measure('mg/L') +
          ' · ' +
          t('High temperature') +
          (d.temperature != null ? ` ${d.temperature} °C` : '') +
          previous,
        oxygen,
      );
    case 'unsafe_ph':
      return result(t('pH outside 7.5–8.5') + measure(''), ph);
    case 'ph_swing':
      return result(
        t('Daily pH change') +
          (d.swing != null ? ' ' + d.swing : '') +
          (d.evening != null ? ` (${value} → ${d.evening})` : ''),
        swing,
      );
    case 'temperature_stress':
      return result(t('Temperature outside 23–32 °C') + measure('°C'), 'Recheck temperature and oxygen.');
    case 'salinity_change':
      return result(t('Salinity change') + (d.prior != null ? ` · ${d.prior} → ${value} ppt` : ''), salt);
    case 'salinity_shock':
      return result(t('Salinity change') + measure('ppt'), salt);
    case 'low_alkalinity':
      return result(t('Low alkalinity') + measure('mg/L CaCO3') + ' (< 80 mg/L)', swing);
    case 'field_nh3':
      if (d.nh3 == null) return warning;
      return result(
        d.estimated
          ? `${t('Estimated NH3')} ${d.nh3} mg/L (TAN-N ${value} mg/L)`
          : `${t('Measured NH3')} ${d.nh3} mg/L (${value} mg/L ${d.basis})`,
        ammonia,
      );
    case 'field_tan_stress':
      return result(
        t('High TAN') +
          measure('mg/L') +
          (d.stress == null ? '' : d.oxygen ? ` · DO ${d.stress} mg/L` : ` · pH ${d.stress}`),
        ammonia,
      );
    case 'nitrite_elevated':
      return result(
        [
          t('High nitrite'),
          d.no2 != null && `NO2 ${d.no2} mg/L`,
          d.lowSalt && t('Low salinity increases risk'),
          d.lowDo && t('Low oxygen'),
        ]
          .filter(Boolean)
          .join(' · '),
        nitrite,
      );
    case 'mortality':
      return result(
        [
          t('Estimated deaths today'),
          d.count,
          warning.value ? warning.value.toFixed(2) + '%' : '',
          d.rising && t('Rising for two days'),
        ]
          .filter(Boolean)
          .join(' · '),
        'Check daily losses, oxygen and feeding response.',
      );
    case 'recovered':
      return result(
        t('Dead shrimp recovered today, total unknown') + ' · ' + d.count,
        'Inspect the pond and compare counts with previous days.',
      );
    case 'weak_appetite':
      return result(t('Weak feeding response'), feeding);
    case 'ammonia_elevated':
      return result(t('High TAN') + measure('mg/L'), ammonia);
    case 'nh3_elevated':
      return result(t('Measured NH3') + measure('mg/L'), ammonia);
    case 'low_do_high_tan':
      return result(t('High TAN') + measure('mg/L') + ` · DO ${d.oxygen} mg/L`, oxygen);
    case 'high_ph_high_tan':
      return result(t('High TAN') + measure('mg/L') + ` · pH ${d.ph}`, ammonia);
    case 'high_nitrite_low_do':
      return result(t('High nitrite') + measure('mg/L') + ` · DO ${d.oxygen} mg/L`, oxygen);
    case 'low_alkalinity_high_ph_swing':
      return result(t('Low alkalinity') + measure('mg/L') + ' · ' + t('Daily pH change') + ' ' + d.swing, swing);
    case 'lab_report_risk':
      return {
        ...result([t('Lab alert'), d.issue].filter(Boolean).join(' · ')),
        recommendation: String(d.advice || t('Review the lab report and its recommendations.')),
      };
    case 'abnormal_shrimp_behaviour':
      return result(t('Abnormal shrimp behaviour'), feeding);
    case 'heavy_rain_low_do':
      return result(t('Heavy rain') + ' · ' + t('Low oxygen') + measure('mg/L'), oxygen);
    case 'high_sludge_load':
      return result(t('Excess sludge'));
    case 'surface_scum_observed':
      return result(t('Surface scum'));
    case 'plankton_transparency_instability':
      return result(t('Unstable water and transparency') + measure('cm'));
    case 'do_decline':
      return result(t('Falling oxygen') + measure('mg/L'), oxygen);
    case 'feed_allocation_drop':
      return result(t('Feed amount decreased') + measure('%'), feeding);
    case 'feed_pressure_high':
      return result(t('Feed above estimate') + measure('×'));
    case 'feed_pressure_low':
      return result(t('Feed below estimate') + measure('×'));
    case 'biomass_model_disagreement':
      return result(t('Population estimates differ') + measure('%'));
    case 'slow_growth':
      return result(t('Slow growth') + ' · ADG' + measure('g/d'));
    case 'high_fcr':
      return result(t('High FCR') + measure(''));
    case 'cross_parameter_risk:Feed leftover + low DO':
      return result(t('Feed leftover + low DO'), oxygen);
    case 'cross_parameter_risk:Feed pressure + poor water quality':
      return result(t('Feed pressure + poor water quality'));
    case 'cross_parameter_risk:Slow growth + high FCR':
      return result(t('Slow growth') + ' · ' + t('High FCR'));
    default:
      return warning;
  }
}
