import SeoLandingPageTH from "@/components/SeoLandingPageTH";
import { featureSeoPages_th, seoMetadataTH } from "@/config/seo";

const page = featureSeoPages_th.find(item => item.path === "/th/features/assets-maintenance")!;

export const metadata = seoMetadataTH(page, "/features/assets-maintenance");

export default function AssetsMaintenancePageTH() {
  return (
    <SeoLandingPageTH
      path={page.path}
      eyebrow="อุปกรณ์และการบำรุงรักษา"
      title={["สแกนรหัสเพื่อดู", "ประวัติการซ่อมบำรุง"]}
      intro={page.description}
      sections={[
        { title: "เลือกเครื่องให้ถูกต้อง", body: "เครื่องตีน้ำสองเครื่องอาจดูเหมือนกัน สแกนป้ายบนเครื่องที่จะซ่อมเพื่อเปิดข้อมูลให้ตรงกับเครื่องก่อนบันทึกงาน" },
        { title: "ติดตามการย้ายอุปกรณ์", body: "เมื่อย้ายปั๊มน้ำไปอีกบ่อ ให้บันทึกผู้รับและลงข้อมูลการคืนเมื่อส่งเครื่องกลับเข้าคลัง" },
        { title: "ดูประวัติการซ่อม", body: "เปรียบเทียบสภาพเครื่องก่อนและหลังการซ่อมแต่ละครั้ง ตรวจสอบอะไหล่ที่ใช้ ชั่วโมงทำงาน และค่าใช้จ่ายของเครื่องนั้น" },
      ]}
      related={[
        { href: "/th/features/shrimp-harvest-tracking", label: "บ่อและการจับขาย", description: "ติดตามตั้งแต่ลงลูกกุ้งจนถึงทยอยจับและจับหมดบ่อ" },
        { href: "/th/features/disease-alerts", label: "การเฝ้าระวังโรค", description: "ดูรายงานโรคในภูมิภาคและสัญญาณความเสี่ยงของฟาร์ม" },
        { href: "/th/features/team-management", label: "หนึ่งทีมที่เชื่อมถึงกัน", description: "กำหนดสิทธิ์ที่เหมาะสมให้เจ้าของ ผู้จัดการ และช่างเทคนิค" },
      ]}
    />
  );
}
