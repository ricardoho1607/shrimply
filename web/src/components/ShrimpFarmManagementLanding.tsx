import "@/app/public-content.css";
import Link from "next/link";
import { Cpu, Layers, Activity, RefreshCcwDot } from "lucide-react";
import ProductHero from "./landing/ProductHero";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import RevealOnScroll from "@/components/RevealOnScroll";

const workflowCards = [
  {
    label: "Pond command",
    title: "Cycle records in one place",
    body: "Track DOC, stocking, survival, biomass, harvests, mortality, and pond notes without splitting the cycle story across files.",
  },
  {
    label: "Feed control",
    title: "Feed, stock, and appetite",
    body: "Connect feed inventory, feeding activity, tray response, and FCR so managers can see how daily actions affect pond performance.",
  },
  {
    label: "Finance clarity",
    title: "Costs and reports",
    body: "Turn operating records into cash flow, COGS, profit and loss, projection, and shrimp performance reports that explain the numbers.",
  },
];

const operatingAreas = [
  "Pond setup and cycle tracking",
  "Sampling, MBW, ADG, FCR, and biomass",
  "Feed inventory and feeding logs",
  "Water quality and risk signals",
  "Harvests, finance, assets, and reports",
  "Role-based team workflows",
];

const proofPoints = [
  ["01", "Pond records", "Give owners and managers a shared view of active cycles, stocking, mortality, sampling, harvests, and pond status."],
  ["02", "Feed control", "Keep feed stock, feed use, appetite, and reorder context connected to each pond cycle."],
  ["03", "Risk context", "Review water quality, disease alerts, growth movement, and unusual patterns before they become expensive surprises."],
  ["04", "Reports", "Generate operational and finance reports that are useful for reviews, planning, and team accountability."],
];

export default function ShrimpFarmManagementLanding() {
  return (
    <main className="product-page">
      <RevealOnScroll />
      <Cursor />
      <Navbar />

      <ProductHero
        locale="en"
        path="/shrimp-farm-management-software"
        title={<>Shrimp farm management software, <em>pond by pond.</em></>}
        intro="Follow each crop from stocking to harvest. Keep feed, water quality, growth and costs together so your team can see what changed in each pond."
      >
        <Link href="/how-it-works" className="btn-outline">See How It Works</Link>
      </ProductHero>

      <section className="stats-band">
        {proofPoints.map(([number, label, description], index) => (
          <div className={`stat-box r d${index + 1}`} key={label}>
            <div className="stat-num">{number}</div>
            <div className="stat-lbl">{label}</div>
            <div className="stat-desc" style={{ fontWeight: 500 }}>{description}</div>
          </div>
        ))}
      </section>

      <section className="section seo-workflows">
        <div className="container">
          <div className="seo-section-heading">
            <div className="eyebrow r d1">Farm OS</div>
            <h2 className="section-title r d2">
              Replace scattered records with one <em>operating view.</em>
            </h2>
          </div>
          <div className="features-grid seo-feature-grid">
            {workflowCards.map((card, index) => (
              <article className={`feature-card r d${index + 1}`} key={card.title}>
                <div className="seo-card-label">{card.label}</div>
                <h3 className="feature-title" style={{ marginBottom: "16px" }}>{card.title}</h3>
                <p style={{ fontWeight: 500 }}>{card.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="highlight seo-platform-section">
        <div className="highlight-grid">
          <div className="r d1">
            <div className="eyebrow" style={{ color: "rgba(255,255,255,0.6)", marginBottom: "16px" }}>
              Built for shrimp operations
            </div>
            <h2 className="section-title" style={{ color: "var(--white)", marginBottom: "24px" }}>
              The daily work stays practical. <em>The data gets stronger.</em>
            </h2>
            <p className="seo-dark-copy">
              Shrimply keeps the field workflow simple while giving owners and managers a cleaner view of
              production, biological performance, costs, and reporting readiness.
            </p>
            <div className="seo-check-grid">
              {operatingAreas.map(item => (
                <div className="seo-check" key={item}>
                  <span />
                  {item}
                </div>
              ))}
            </div>
            <Link href="/resources" className="btn-primary seo-dark-button">Explore Resources</Link>
          </div>

          <div className="r d3 seo-ops-panel">
            <div className="seo-ops-header">
              <div>
                <span>Management layer</span>
                <strong>What Shrimply connects</strong>
              </div>
              <Cpu size={22} />
            </div>
            <div className="seo-ops-list">
              <div>
                <Layers size={18} />
                <span>Mobile field logs sync into the web dashboard.</span>
              </div>
              <div>
                <Activity size={18} />
                <span>Sampling and water quality history support better growth reviews.</span>
              </div>
              <div>
                <RefreshCcwDot size={18} />
                <span>Inventory, harvests, and finance reports stay tied to farm operations.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section seo-faq-section">
        <div className="container mobile-stack-grid seo-faq-grid">
          <div className="r d1">
            <div className="eyebrow" style={{ marginBottom: "16px" }}>Questions</div>
            <h2 className="section-title">
              Built for farm teams, <em>not generic spreadsheets.</em>
            </h2>
          </div>
          <div className="seo-faq-list r d2">
            <details open>
              <summary>What does Shrimply manage?</summary>
              <p>Ponds, stocking, sampling, water quality, feeding, feed inventory, harvests, assets, finance reports, disease alerts, company setup, roles, and Orson AI insights.</p>
            </details>
            <details>
              <summary>Is this only for record keeping?</summary>
              <p>No. The platform is designed to help teams interpret production records, review pond performance, prepare reports, and spot operational risks earlier.</p>
            </details>
            <details>
              <summary>Does it support mobile and web workflows?</summary>
              <p>Yes. Field teams can log farm activity on mobile, while managers use the web dashboard for review, analysis, reporting, and company-level visibility.</p>
            </details>
          </div>
        </div>
      </section>

      <section className="section seo-final-cta">
        <div className="container r d1">
          <div className="eyebrow" style={{ marginBottom: "16px" }}>Shrimply</div>
          <h2 className="section-title">
            Give every pond cycle a cleaner <em>management system.</em>
          </h2>
          <p>
            Start with the daily records your farm already needs, then build better visibility across
            production, inventory, finance, reporting, and biological risk.
          </p>
          <div className="mobile-cta-row">
            <Link href="/auth/join?lang=en" prefetch={false} className="btn-primary">Start for free</Link>
            <Link href="/vannamei-shrimp-farming-app" className="btn-outline">Vannamei App</Link>
          </div>
        </div>
      </section>

      <Footer />

    </main>
  );
}
