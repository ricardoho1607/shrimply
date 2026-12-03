import type { LandingLocale } from './landing/publicRoutes';
import styles from './FeatureExample.module.css';

type Example = {
  title: string;
  rows: readonly (readonly [string, string])[];
  note: string;
};

const examples = {
  finance: {
    en: {
      title: 'Crop profit and loss',
      rows: [
        ['Harvest revenue', '$24,000'],
        ['Recorded crop costs', '$18,000'],
        ['Profit after recorded costs', '$6,000'],
        ['Cost per kg (4,000 kg sold)', '$4.50'],
      ],
      note: 'Compare cycles using the same cost categories.',
    },
    id: {
      title: 'Laba rugi satu siklus',
      rows: [
        ['Pendapatan panen', 'Rp360 juta'],
        ['Biaya tercatat', 'Rp270 juta'],
        ['Laba setelah biaya tercatat', 'Rp90 juta'],
        ['Biaya per kg (4.000 kg terjual)', 'Rp67.500'],
      ],
      note: 'Gunakan kategori biaya yang sama saat membandingkan siklus.',
    },
    th: {
      title: 'กำไรขาดทุนรอบเลี้ยง',
      rows: [
        ['รายได้จากการจับกุ้ง', '฿960,000'],
        ['ต้นทุนที่บันทึก', '฿720,000'],
        ['กำไรหลังหักต้นทุนที่บันทึก', '฿240,000'],
        ['ต้นทุนต่อ กก. (ขาย 4,000 กก.)', '฿180'],
      ],
      note: 'ใช้หมวดต้นทุนเดียวกันเมื่อเปรียบเทียบแต่ละรอบเลี้ยง',
    },
    vi: {
      title: 'Lãi lỗ theo vụ nuôi',
      rows: [
        ['Doanh thu thu hoạch', '600 triệu ₫'],
        ['Chi phí đã ghi', '450 triệu ₫'],
        ['Lãi sau chi phí đã ghi', '150 triệu ₫'],
        ['Chi phí mỗi kg (đã bán 4.000 kg)', '112.500 ₫'],
      ],
      note: 'Dùng cùng nhóm chi phí khi so sánh các vụ nuôi.',
    },
  },
  harvest: {
    en: {
      title: 'Harvest records for one crop',
      rows: [
        ['Partial harvest · Day 75', '800 kg'],
        ['Final harvest · Day 101', '3,200 kg'],
        ['Total landed weight', '4,000 kg'],
      ],
      note: 'Keep partial and final harvests separate when reviewing the crop total.',
    },
    id: {
      title: 'Catatan panen satu siklus',
      rows: [
        ['Panen parsial · Hari ke-75', '800 kg'],
        ['Panen akhir · Hari ke-101', '3.200 kg'],
        ['Total berat panen', '4.000 kg'],
      ],
      note: 'Pisahkan panen parsial dan panen akhir saat meninjau total panen.',
    },
    th: {
      title: 'บันทึกการจับกุ้งหนึ่งรอบเลี้ยง',
      rows: [
        ['จับบางส่วน · วันที่ 75', '800 กก.'],
        ['จับปิดรอบ · วันที่ 101', '3,200 กก.'],
        ['น้ำหนักรวม', '4,000 กก.'],
      ],
      note: 'แยกการจับบางส่วนจากการจับครั้งสุดท้ายเมื่อทบทวนยอดรวมของรอบเลี้ยง',
    },
    vi: {
      title: 'Nhật ký thu hoạch một vụ',
      rows: [
        ['Thu tỉa · Ngày 75', '800 kg'],
        ['Thu cuối vụ · Ngày 101', '3.200 kg'],
        ['Tổng khối lượng thu hoạch', '4.000 kg'],
      ],
      note: 'Tách các đợt thu tỉa và lần thu cuối khi xem tổng khối lượng của vụ.',
    },
  },
  disease: {
    en: {
      title: 'Regional disease report',
      rows: [
        ['Area', 'Coastal district'],
        ['Report status', 'Suspected'],
        ['Severity', 'Not reported'],
      ],
      note: 'The alert shows a general area. Farm names, exact locations, symptoms and losses stay private.',
    },
    id: {
      title: 'Laporan penyakit di sekitar tambak',
      rows: [
        ['Wilayah', 'Kecamatan pesisir'],
        ['Status laporan', 'Dugaan'],
        ['Tingkat keparahan', 'Belum dilaporkan'],
      ],
      note: 'Peringatan hanya menampilkan wilayah umum. Nama tambak, lokasi tepat, gejala, dan kerugian tetap bersifat pribadi.',
    },
    th: {
      title: 'รายงานโรคในพื้นที่',
      rows: [
        ['พื้นที่', 'อำเภอชายฝั่ง'],
        ['สถานะรายงาน', 'สงสัยว่าพบโรค'],
        ['ระดับความรุนแรง', 'ไม่ได้ระบุ'],
      ],
      note: 'การแจ้งเตือนระบุเพียงพื้นที่โดยประมาณ ชื่อฟาร์ม พิกัดจริง อาการ และความเสียหายเป็นข้อมูลส่วนตัว',
    },
    vi: {
      title: 'Báo cáo dịch bệnh trong khu vực',
      rows: [
        ['Khu vực', 'Huyện ven biển'],
        ['Tình trạng báo cáo', 'Nghi ngờ'],
        ['Mức độ nghiêm trọng', 'Chưa báo cáo'],
      ],
      note: 'Cảnh báo chỉ nêu khu vực chung. Tên trại, vị trí chính xác, triệu chứng và thiệt hại được giữ riêng.',
    },
  },
} satisfies Record<string, Record<LandingLocale, Example>>;

const englishExamples: Record<string, Example> = {
  'shrimp-feed-management-software': {
    title: 'Feed log and tray check',
    rows: [
      ['Morning feed logged', '12 kg'],
      ['Feed lot', 'Lot 04'],
      ['Tray observation', 'Feed left in tray'],
    ],
    note: 'Compare the amount fed with tray observations from the same round.',
  },
  'feed-management': {
    title: 'Feeding-rate guide example',
    rows: [
      ['Estimated biomass', '1,000 kg'],
      ['Starting feed rate', '3.3%'],
      ['Starting daily ration', '33 kg'],
    ],
    note: 'Use tray observations and water readings to review the starting ration.',
  },
  'feed-inventory': {
    title: 'Feed stock movement',
    rows: [
      ['Opening stock', '500 kg'],
      ['Feed delivered', '+250 kg'],
      ['Feed issued', '−120 kg'],
      ['Closing stock', '630 kg'],
    ],
    note: 'Compare the recorded balance with a physical count.',
  },
  'water-quality-monitoring': {
    title: 'Morning and afternoon water log',
    rows: [
      ['06:00 · Dissolved oxygen', '5.2 mg/L'],
      ['06:00 · pH', '7.8'],
      ['15:00 · pH', '8.2'],
    ],
    note: 'Record the time with each reading so you can compare like with like.',
  },
  'growth-sampling': {
    title: 'Two samples from the same pond',
    rows: [
      ['Day 60 · Average weight', '14 g'],
      ['Day 67 · Average weight', '16.1 g'],
      ['Average daily gain in this period', '0.3 g/day'],
    ],
    note: 'Growth comes from the change between samples. Biomass also depends on the estimated population.',
  },
};

const exampleLabel = { en: 'Illustrative example', id: 'Contoh ilustrasi', th: 'ตัวอย่างสมมติ', vi: 'Ví dụ minh họa' };

export default function FeatureExample({ path, locale = 'en' }: { path: string; locale?: LandingLocale }) {
  const page = path.split('/').at(-1) ?? '';
  const slug = page.replace(/^shrimp-/, '').replace(/-software$/, '');
  const example = slug === 'farm-finance' ? examples.finance[locale]
    : slug === 'harvest-tracking' ? examples.harvest[locale]
    : slug === 'disease-alerts' ? examples.disease[locale]
    : locale === 'en' && slug ? (englishExamples[page] ?? englishExamples[slug]) : undefined;

  if (!example) return null;
  return (
    <figure className={styles.example}>
      <figcaption><span>{exampleLabel[locale]}</span><strong>{example.title}</strong></figcaption>
      <dl>
        {example.rows.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <p>{example.note}</p>
    </figure>
  );
}
