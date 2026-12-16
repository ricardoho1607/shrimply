"use client";

import { useState, useMemo } from "react";
import { Check, Copy, RotateCcw, Info } from "lucide-react";

const labels = {
  en: {
    area: "Pond area",
    density: "Target stocking density",
    sr: "Expected survival",
    abw: "Harvest weight",
    fcr: "Feed conversion ratio",
    projection: "Pond production projections",
    target: "Stocking target",
    order: "Order",
    count: "Shrimp at harvest",
    unit: "shrimp",
    biomass: "Harvest biomass",
    feed: "Total feed demand",
    bags: "bags",
    capacity: "Carrying capacity check",
    air: "Aeration",
    ext: "Extensive",
    semi: "Semi-intensive",
    int: "Intensive",
    super: "Super-intensive",
    earth: "Tidal earthen pond",
    paddle: "Earthen pond with paddlewheels",
    lined: "HDPE with central drain",
    round: "Round tank with oxygen injection",
    light: "Check circulation on hot or cloudy days.",
    night: "Run aeration overnight and remove sludge.",
    backup: "Check the central drain and backup power.",
    warning: "Increase aeration immediately if pre-dawn DO falls below 4.0 mg/L.",
  },
  id: {
    area: "Luas kolam",
    density: "Target padat tebar",
    sr: "Perkiraan kelangsungan hidup",
    abw: "Bobot panen",
    fcr: "Rasio konversi pakan",
    projection: "Proyeksi hasil kolam",
    target: "Target tebar",
    order: "Pesan",
    count: "Jumlah udang saat panen",
    unit: "ekor",
    biomass: "Biomassa panen",
    feed: "Total kebutuhan pakan",
    bags: "sak",
    capacity: "Cek daya dukung kolam",
    air: "Aerasi",
    ext: "Ekstensif",
    semi: "Semi-intensif",
    int: "Intensif",
    super: "Super-intensif",
    earth: "Kolam tanah pasang surut",
    paddle: "Kolam tanah dengan kincir",
    lined: "HDPE dengan drainase tengah",
    round: "Bak bundar dengan injeksi oksigen",
    light: "Cek arus saat panas atau mendung.",
    night: "Nyalakan kincir sepanjang malam dan buang lumpur.",
    backup: "Cek drainase tengah dan genset.",
    warning: "Segera tambah aerasi kalau DO subuh di bawah 4,0 mg/L.",
  },
  vi: {
    area: "Diện tích ao",
    density: "Mật độ thả",
    sr: "Tỷ lệ sống dự kiến",
    abw: "Khối lượng khi thu",
    fcr: "Hệ số chuyển đổi thức ăn",
    projection: "Dự báo sản lượng ao",
    target: "Số giống thả",
    order: "Đặt mua",
    count: "Số tôm khi thu",
    unit: "con",
    biomass: "Sinh khối khi thu",
    feed: "Tổng thức ăn",
    bags: "bao",
    capacity: "Kiểm tra sức tải",
    air: "Cấp khí",
    ext: "Quảng canh",
    semi: "Bán thâm canh",
    int: "Thâm canh",
    super: "Siêu thâm canh",
    earth: "Ao đất theo thủy triều",
    paddle: "Ao đất có quạt nước",
    lined: "HDPE có hố xả giữa ao",
    round: "Bể tròn cấp oxy tinh khiết",
    light: "Kiểm tra dòng chảy khi nắng nóng hoặc nhiều mây.",
    night: "Chạy quạt suốt đêm và hút bùn.",
    backup: "Kiểm tra hố xả và máy phát dự phòng.",
    warning: "Tăng cấp khí ngay nếu DO gần sáng dưới 4,0 mg/L.",
  },
  th: {
    area: "พื้นที่บ่อ",
    density: "ความหนาแน่นเป้าหมาย",
    sr: "อัตรารอดที่คาดไว้",
    abw: "น้ำหนักตอนจับ",
    fcr: "อัตราแลกเนื้อ",
    projection: "ประมาณการผลผลิต",
    target: "จำนวนที่ปล่อย",
    order: "จำนวนที่สั่ง",
    count: "จำนวนกุ้งตอนจับ",
    unit: "ตัว",
    biomass: "ชีวมวลตอนจับ",
    feed: "อาหารรวม",
    bags: "กระสอบ",
    capacity: "ตรวจความจุบ่อ",
    air: "การเติมอากาศ",
    ext: "ธรรมชาติ",
    semi: "กึ่งพัฒนา",
    int: "พัฒนา",
    super: "หนาแน่นพิเศษ",
    earth: "บ่อดินตามน้ำขึ้นลง",
    paddle: "บ่อดินพร้อมเครื่องตีน้ำ",
    lined: "HDPE มีท่อกลางบ่อ",
    round: "บ่อกลมเติมออกซิเจนบริสุทธิ์",
    light: "ตรวจการไหลเวียนเมื่อร้อนหรือมีเมฆมาก",
    night: "เปิดเครื่องตีน้ำตลอดคืนและดูดเลน",
    backup: "ตรวจท่อกลางบ่อและไฟสำรอง",
    warning: "เพิ่มอากาศทันทีถ้า DO ก่อนฟ้าสางต่ำกว่า 4.0 mg/L",
  },
};

const KG_PER_HP_LOW_AERATION = 250;
const KG_PER_HP_HIGH_AERATION = 125;
const KG_PER_HP_RANGE = `${KG_PER_HP_HIGH_AERATION}–${KG_PER_HP_LOW_AERATION}`;

const AREA_PRESETS = [1000, 2500, 5000, 10000];

export default function StockingDensityCalculator({ locale = "en" }: { locale?: "en" | "id" | "th" | "vi" } = {}) {
  const copy = labels[locale];
  const presets = [
    { name: copy.ext, density: 10, description: copy.earth, range: "5-15" },
    { name: copy.semi, density: 40, description: copy.paddle, range: "20-50" },
    { name: copy.int, density: 100, description: copy.lined, range: "60-150" },
    { name: copy.super, density: 200, description: copy.round, range: "150-300+" },
  ];
  const isId = locale === "id";
  const isTh = locale === "th";
  const isVi = locale === "vi";
  const [pondArea, setPondArea] = useState<number>(2500);
  const [density, setDensity] = useState<number>(100);
  const [survival, setSurvival] = useState<number>(75);
  const [harvestAbw, setHarvestAbw] = useState<number>(20);
  const [fcr, setFcr] = useState<number>(1.3);
  const [copied, setCopied] = useState<boolean>(false);

  // Calculations
  const totalPl = useMemo(() => Math.round(pondArea * density), [pondArea, density]);
  const plWithBuffer = useMemo(() => Math.round(totalPl * 1.05), [totalPl]);
  const survivingPopulation = useMemo(() => Math.round(totalPl * (survival / 100)), [totalPl, survival]);
  const harvestBiomassKg = useMemo(() => (survivingPopulation * harvestAbw) / 1000, [survivingPopulation, harvestAbw]);
  const harvestBiomassTons = useMemo(() => harvestBiomassKg / 1000, [harvestBiomassKg]);
  const biomassDensityKgM2 = useMemo(() => (pondArea > 0 ? harvestBiomassKg / pondArea : 0), [harvestBiomassKg, pondArea]);
  const biomassDensityTonsHa = useMemo(() => biomassDensityKgM2 * 10, [biomassDensityKgM2]);
  
  const recommendedHpRange = useMemo(() => {
    const minHp = Math.ceil(harvestBiomassKg / KG_PER_HP_LOW_AERATION);
    const maxHp = Math.ceil(harvestBiomassKg / KG_PER_HP_HIGH_AERATION);
    return { minHp, maxHp };
  }, [harvestBiomassKg]);

  const projectedFeedKg = useMemo(() => Math.round(harvestBiomassKg * fcr), [harvestBiomassKg, fcr]);
  const feedBags25kg = useMemo(() => Math.round(projectedFeedKg / 25), [projectedFeedKg]);
  const shrimpCountPerKg = useMemo(() => (harvestAbw > 0 ? Math.round(1000 / harvestAbw) : 0), [harvestAbw]);

  // System Feasibility Evaluation
  const systemCheck = useMemo(() => {
    if (biomassDensityKgM2 < 0.6) {
      return {
        level: copy.ext,
        badgeColor: "#0F4C75",
        bgColor: "rgba(187, 225, 250, 0.2)",
        borderColor: "rgba(50, 130, 184, 0.28)",
        summary: copy.earth,
        aerationTip: copy.light,
      };
    }
    if (biomassDensityKgM2 <= 1.2) {
      return {
        level: copy.semi,
        badgeColor: "#0F4C75",
        bgColor: "rgba(187, 225, 250, 0.2)",
        borderColor: "rgba(50, 130, 184, 0.28)",
        summary: copy.paddle,
        aerationTip: copy.night,
      };
    }
    if (biomassDensityKgM2 <= 2.5) {
      return {
        level: copy.int,
        badgeColor: "#0F4C75",
        bgColor: "rgba(187, 225, 250, 0.2)",
        borderColor: "rgba(50, 130, 184, 0.28)",
        summary: copy.lined,
        aerationTip: copy.night,
      };
    }
    return {
      level: copy.super,
      badgeColor: "#0F4C75",
      bgColor: "rgba(187, 225, 250, 0.2)",
      borderColor: "rgba(50, 130, 184, 0.28)",
      summary: copy.round,
      aerationTip: copy.backup,
    };
  }, [biomassDensityKgM2, copy]);

  const handleReset = () => {
    setPondArea(2500);
    setDensity(100);
    setSurvival(75);
    setHarvestAbw(20);
    setFcr(1.3);
  };

  const handleCopySummary = async () => {
    const text = `Shrimply | ${copy.projection}
- ${copy.area} ${pondArea.toLocaleString()} m²
- ${copy.density} ${density} PL/m²
- ${copy.sr} ${survival}%
- ${copy.abw} ${harvestAbw} g (~${shrimpCountPerKg} ${copy.unit}/kg)
- FCR ${fcr}
- ${copy.target} ${totalPl.toLocaleString()} PL
- ${copy.order} (+5%) ${plWithBuffer.toLocaleString()} PL
- ${copy.count} ${survivingPopulation.toLocaleString()} ${copy.unit}
- ${copy.biomass} ${harvestBiomassKg.toLocaleString()} kg (${harvestBiomassTons.toFixed(2)} t)
- ${biomassDensityKgM2.toFixed(2)} kg/m² (${biomassDensityTonsHa.toFixed(1)} t/ha)
- ${copy.air} ${recommendedHpRange.minHp}–${recommendedHpRange.maxHp} HP (1 HP / ${KG_PER_HP_RANGE} kg)
- ${copy.feed} ${projectedFeedKg.toLocaleString()} kg (~${feedBags25kg} ${copy.bags} × 25 kg)
- ${copy.capacity} ${systemCheck.level}
https://www.shrimplytech.com${locale === "en" ? "" : "/" + locale}/resources/vannamei-stocking-density`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  return (
    <div
      style={{
        background: "var(--white)",
        border: "1px solid var(--slate)",
        borderRadius: "20px",
        padding: "clamp(16px, 6vw, 32px)",
        boxShadow: "0 16px 40px rgba(13, 33, 55, 0.06)",
        fontFamily: "var(--sans)",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px", marginBottom: "24px" }}>
        <div>
          <span className="eyebrow" style={{ color: "var(--blue)", marginBottom: "8px", display: "inline-block" }}>
            {isId ? "Alat Bantu Tambak Interaktif" : isTh ? "เครื่องมือจำลองการเลี้ยงกุ้ง" : isVi ? "Công cụ trang trại tương tác" : "Interactive Farm Tool"}
          </span>
          <h3 style={{ fontSize: "1.75rem", fontWeight: 700, color: "var(--navy)", margin: 0, lineHeight: 1.2 }}>
            {isId ? "Kalkulator Padat Tebar & Biomassa Vannamei" : isTh ? "เครื่องคำนวณความหนาแน่นและชีวมวลกุ้งแวนนาไม" : isVi ? "Công cụ tính mật độ thả giống & sinh khối tôm thẻ" : "Vannamei Stocking & Biomass Calculator"}
          </h3>
          <p style={{ margin: "6px 0 0 0", color: "var(--ocean)", fontSize: "0.95rem", fontWeight: 500, maxWidth: "680px" }}>
            {isId
              ? "Simulasikan luas kolam, target padat tebar, tingkat kelangsungan hidup (SR), dan target bobot panen untuk menghitung kebutuhan benur, daya dukung kolam, dan kebutuhan kincir air."
              : isTh
              ? "ทดลองปรับขนาดบ่อ, ความหนาแน่นลูกกุ้งที่ต้องการ, อัตรารอด (SR) และขนาดกุ้งเป้าหมาย เพื่อคำนวณจำนวนลูกกุ้งที่ต้องปล่อย, แรงม้ากังหันตีน้ำ และความปลอดภัยของบ่อ"
              : isVi
              ? "Mô phỏng diện tích ao, mật độ thả giống mục tiêu, tỷ lệ sống (SR) và kích cỡ tôm thu hoạch để tính nhu cầu con giống PL, sức tải sinh học của ao và công suất quạt nước."
              : "Test your pond area, target density, survival rate, and harvest size to see exact seed requirements, peak aeration demand, and carrying capacity safety."}
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "var(--off-white)",
              border: "1px solid var(--slate)",
              color: "var(--ocean)",
              padding: "8px 14px",
              borderRadius: "10px",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            <RotateCcw size={14} />
            {isId ? "Reset" : isTh ? "รีเซ็ต" : isVi ? "Đặt lại" : "Reset"}
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: copied ? "#10b981" : "var(--navy)",
              border: "none",
              color: "#fff",
              padding: "8px 14px",
              borderRadius: "10px",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied
              ? (isId ? "Tersalin ke Clipboard!" : isTh ? "คัดลอกลงคลิปบอร์ดแล้ว!" : isVi ? "Đã sao chép vào bộ nhớ tạm!" : "Copied to Clipboard!")
              : (isId ? "Salin Ringkasan" : isTh ? "คัดลอกสรุปผล" : isVi ? "Sao chép tóm tắt" : "Copy Summary")}
          </button>
        </div>
      </div>

      {/* Preset Buttons */}
      <div style={{ marginBottom: "28px" }}>
        <div style={{ fontSize: "0.82rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--muted)", marginBottom: "8px" }}>
          {isId ? "Preset Cepat Sistem Budidaya" : isTh ? "ระบบการเลี้ยงกุ้งสำเร็จรูป" : isVi ? "Cấu hình nhanh hệ thống nuôi" : "Quick Culture System Presets"}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))", gap: "10px" }}>
          {presets.map((preset) => {
            const isSelected = density === preset.density;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => setDensity(preset.density)}
                style={{
                  textAlign: "left",
                  padding: "12px 14px",
                  borderRadius: "12px",
                  border: isSelected ? "2px solid var(--blue)" : "1px solid var(--slate)",
                  background: isSelected ? "var(--ice)" : "var(--off-white)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.9rem", color: isSelected ? "var(--navy)" : "var(--ocean)" }}>
                    {preset.name}
                  </span>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--blue)", background: "rgba(30, 111, 168, 0.1)", padding: "2px 6px", borderRadius: "6px" }}>
                    {preset.density} PL/m²
                  </span>
                </div>
                <div style={{ fontSize: "0.76rem", color: "var(--muted)", lineHeight: 1.3 }}>
                  {preset.description} ({preset.range} PL/m²)
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Input Controls Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
          gap: "20px",
          background: "var(--off-white)",
          padding: "24px",
          borderRadius: "16px",
          border: "1px solid var(--slate)",
          marginBottom: "28px",
        }}
      >
        {/* Pond Area */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <label htmlFor="calc-pond-area" style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--navy)" }}>
              {copy.area} (m²)
            </label>
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--blue)" }}>
              {pondArea.toLocaleString()} m² ({(pondArea / 10000).toFixed(2)} ha)
            </span>
          </div>
          <input
            id="calc-pond-area"
            type="number"
            min={100}
            max={50000}
            step={100}
            value={pondArea || ""}
            onChange={(e) => setPondArea(Math.max(10, Number(e.target.value) || 0))}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid var(--slate)",
              fontSize: "0.95rem",
              fontWeight: 600,
              color: "var(--navy)",
              background: "var(--white)",
              outline: "none",
              marginBottom: "8px",
            }}
          />
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {AREA_PRESETS.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setPondArea(area)}
                style={{
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: "6px",
                  border: pondArea === area ? "1px solid var(--blue)" : "1px solid var(--slate)",
                  background: pondArea === area ? "var(--ice)" : "var(--white)",
                  color: pondArea === area ? "var(--blue)" : "var(--muted)",
                  cursor: "pointer",
                }}
              >
                {area >= 10000 ? `${area / 10000} ha` : `${area.toLocaleString()} m²`}
              </button>
            ))}
          </div>
        </div>

        {/* Stocking Density */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <label htmlFor="calc-density" style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--navy)" }}>
              {copy.density}
            </label>
            <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--blue)" }}>
              {density} PL / m²
            </span>
          </div>
          <input
            id="calc-density"
            type="range"
            min={5}
            max={300}
            step={5}
            value={density}
            onChange={(e) => setDensity(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--blue)", cursor: "pointer", marginBottom: "8px" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--muted)" }}>
            <span>5 PL/m²</span>
            <span>150</span>
            <span>300+</span>
          </div>
        </div>

        {/* Expected Survival */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <label htmlFor="calc-survival" style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--navy)" }}>
              {copy.sr} (SR)
            </label>
            <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--blue)" }}>
              {survival}%
            </span>
          </div>
          <input
            id="calc-survival"
            type="range"
            min={30}
            max={95}
            step={1}
            value={survival}
            onChange={(e) => setSurvival(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--blue)", cursor: "pointer", marginBottom: "8px" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--muted)" }}>
            <span>30%</span>
            <span>75%</span>
            <span>95%</span>
          </div>
        </div>

        {/* Target Harvest ABW */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <label htmlFor="calc-abw" style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--navy)" }}>
              {copy.abw} (ABW)
            </label>
            <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--blue)" }}>
              {harvestAbw} g (~{shrimpCountPerKg} {copy.unit}/kg)
            </span>
          </div>
          <input
            id="calc-abw"
            type="range"
            min={12}
            max={35}
            step={0.5}
            value={harvestAbw}
            onChange={(e) => setHarvestAbw(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--blue)", cursor: "pointer", marginBottom: "8px" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--muted)" }}>
            <span>12 g (83 {copy.unit}/kg)</span>
            <span>20 g (50 {copy.unit}/kg)</span>
            <span>35 g (28 {copy.unit}/kg)</span>
          </div>
        </div>

        {/* Expected FCR */}
        <div style={{ gridColumn: "1 / -1" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <label htmlFor="calc-fcr" style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--navy)" }}>
                {copy.fcr} (FCR)
              </label>
              <span title={copy.fcr} style={{ color: "var(--muted)", cursor: "help" }}>
                <Info size={14} />
              </span>
            </div>
            <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--blue)" }}>
              {fcr.toFixed(2)}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <input
              id="calc-fcr"
              type="range"
              min={1.0}
              max={2.0}
              step={0.05}
              value={fcr}
              onChange={(e) => setFcr(Number(e.target.value))}
              style={{ flex: 1, minWidth: 0, accentColor: "var(--blue)", cursor: "pointer" }}
            />
            <span style={{ fontSize: "0.82rem", color: "var(--ocean)", fontWeight: 500, minWidth: "120px" }}>
              FCR 1.25 – 1.40
            </span>
          </div>
        </div>
      </div>

      {/* Primary Results Display */}
      <div style={{ marginBottom: "28px" }}>
        <div style={{ fontSize: "0.82rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--muted)", marginBottom: "12px" }}>
          {copy.projection}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: "14px" }}>
          {/* Card 1: Seed Requirement */}
          <div
            style={{
              background: "var(--off-white)",
              border: "1px solid var(--slate)",
              borderRadius: "14px",
              padding: "18px",
            }}
          >
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "6px" }}>
              1. {copy.target}
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--navy)", lineHeight: 1.1, marginBottom: "6px" }}>
              {totalPl.toLocaleString()} <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--blue)" }}>PL</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--ocean)", fontWeight: 500 }}>
              {copy.order} <strong style={{ color: "var(--navy)" }}>{plWithBuffer.toLocaleString()} PL</strong> (+5%)
            </div>
          </div>

          {/* Card 2: Surviving Population */}
          <div
            style={{
              background: "var(--off-white)",
              border: "1px solid var(--slate)",
              borderRadius: "14px",
              padding: "18px",
            }}
          >
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "6px" }}>
              2. {copy.count}
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--navy)", lineHeight: 1.1, marginBottom: "6px" }}>
              {survivingPopulation.toLocaleString()} <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--blue)" }}>{copy.unit}</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--ocean)", fontWeight: 500 }}>
              SR {survival}%
            </div>
          </div>

          {/* Card 3: Harvest biomass */}
          <div
            style={{
              background: "rgba(30, 111, 168, 0.06)",
              border: "1px solid rgba(30, 111, 168, 0.25)",
              borderRadius: "14px",
              padding: "18px",
            }}
          >
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--blue)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "6px" }}>
              3. {copy.biomass}
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--navy)", lineHeight: 1.1, marginBottom: "6px" }}>
              {harvestBiomassKg.toLocaleString(undefined, { maximumFractionDigits: 0 })} <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--blue)" }}>kg</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--ocean)", fontWeight: 600 }}>
              {harvestBiomassTons.toFixed(2)} t ({biomassDensityKgM2.toFixed(2)} kg/m²)
            </div>
          </div>

          {/* Card 4: Required Aeration */}
          <div
            style={{
              background: "var(--off-white)",
              border: "1px solid var(--slate)",
              borderRadius: "14px",
              padding: "18px",
            }}
          >
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "6px" }}>
              {isId ? "4. Perkiraan Kebutuhan Aerasi Puncak" : isVi ? "4. Công Suất Sục Khí Ước Tính Ở Mức Sinh Khối Cực Đại" : isTh ? "4. กำลังเติมอากาศโดยประมาณช่วงชีวมวลสูงสุด" : "4. Estimated Peak Aeration"}
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--navy)", lineHeight: 1.1, marginBottom: "6px" }}>
              {recommendedHpRange.minHp} – {recommendedHpRange.maxHp} <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--blue)" }}>HP</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--ocean)", fontWeight: 500 }}>
              {isId
                ? `Sekitar 1 HP per ${KG_PER_HP_RANGE} kg biomassa udang puncak`
                : isVi
                ? `Khoảng 1 HP cho mỗi ${KG_PER_HP_RANGE} kg sinh khối tôm cực đại`
                : isTh
                ? `ประมาณ 1 HP ต่อชีวมวลกุ้งสูงสุด ${KG_PER_HP_RANGE} กก.`
                : `About 1 HP per ${KG_PER_HP_RANGE} kg of peak shrimp biomass`}
            </div>
          </div>

          {/* Card 5: Feed Requirement */}
          <div
            style={{
              background: "var(--off-white)",
              border: "1px solid var(--slate)",
              borderRadius: "14px",
              padding: "18px",
            }}
          >
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "6px" }}>
              5. {copy.feed}
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--navy)", lineHeight: 1.1, marginBottom: "6px" }}>
              {projectedFeedKg.toLocaleString()} <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--blue)" }}>kg</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--ocean)", fontWeight: 500 }}>
              ~{feedBags25kg.toLocaleString()} {copy.bags} (25 kg) · {fcr.toFixed(2)} FCR
            </div>
          </div>
        </div>
      </div>

      {/* System Feasibility & Safety Check Banner */}
      <div
        style={{
          background: systemCheck.bgColor,
          border: `1px solid ${systemCheck.borderColor}`,
          borderRadius: "14px",
          padding: "20px 24px",
          display: "flex",
          alignItems: "flex-start",
          gap: "16px",
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "4px" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: systemCheck.badgeColor }}>
              {copy.capacity}
            </span>
            <span
              style={{
                fontSize: "0.76rem",
                fontWeight: 700,
                background: "var(--white)",
                color: systemCheck.badgeColor,
                padding: "2px 8px",
                borderRadius: "999px",
                border: `1px solid ${systemCheck.borderColor}`,
              }}
            >
              {systemCheck.level} ({biomassDensityKgM2.toFixed(2)} kg/m²)
            </span>
          </div>
          <p style={{ margin: "0 0 6px 0", fontSize: "0.92rem", fontWeight: 600, color: "var(--navy)", lineHeight: 1.4 }}>
            {systemCheck.summary}
          </p>
          <div style={{ fontSize: "0.84rem", color: "var(--ocean)", fontWeight: 500 }}>
            <strong>{copy.air}</strong> {systemCheck.aerationTip} {copy.warning}
          </div>
        </div>
      </div>
    </div>
  );
}
