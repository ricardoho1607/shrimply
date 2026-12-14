import SeoLandingPageTH from "@/components/SeoLandingPageTH";
import { featureSeoPages_th, seoMetadataTH } from "@/config/seo";

const page = featureSeoPages_th.find(item => item.path === "/th/features/team-management")!;

export const metadata = seoMetadataTH(page, "/features/team-management");

export default function TeamManagementPageTH() {
  return (
    <SeoLandingPageTH
      path={page.path}
      eyebrow="การจัดการทีม"
      title={["ทีมฟาร์มเดียวกัน", "เข้าถึงข้อมูลตามหน้าที่"]}
      intro={page.description}
      sections={[
        { title: "อนุมัติสมาชิกทีม", body: "เจ้าของฟาร์มตรวจสอบคำขอเข้าร่วมบริษัทและดูว่าบทบาทของสมาชิกตรงกับหน้าที่ในฟาร์มหรือไม่" },
        { title: "บันทึกงานที่บ่อ", body: "เจ้าหน้าที่ประจำบ่อบันทึกปริมาณอาหาร ค่าน้ำ และผลการสุ่มตัวอย่างกุ้ง ส่วนช่างบันทึกประวัติการซ่อมบำรุงอุปกรณ์" },
        { title: "ทบทวนงานประจำวัน", body: "ผู้จัดการดูบันทึกบ่อจากหลายพื้นที่และจัดทำรายงานได้ ทีมใช้ข้อมูลล่าสุดเพื่อวางแผนการตรวจบ่อครั้งต่อไป" },
      ]}
      related={[
        { href: "/th/features/shrimp-harvest-tracking", label: "บ่อและการจับขาย", description: "ติดตามตั้งแต่ลงลูกกุ้งจนถึงทยอยจับและจับหมดบ่อ" },
        { href: "/th/features/disease-alerts", label: "การเฝ้าระวังโรค", description: "ดูรายงานโรคในภูมิภาคและสัญญาณความเสี่ยงของฟาร์ม" },
        { href: "/th/features/assets-maintenance", label: "ทรัพย์สินและบำรุงรักษา", description: "ติดตามอุปกรณ์ ประวัติซ่อม และการเคลื่อนย้ายด้วย QR code" },
      ]}
    />
  );
}
