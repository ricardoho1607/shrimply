import Link from "next/link";
import type { ResourceArticle } from "@/data/resourceLibrary";

export default function RecordResourceWithShrimply({
  record,
}: {
  record: NonNullable<ResourceArticle["recordWithShrimply"]>;
}) {
  return (
    <section aria-labelledby="record-with-shrimply" className="resource-article-note" style={{ marginTop: "56px" }}>
      <h3 id="record-with-shrimply" className="feature-title">{record.heading}</h3>
      <p style={{ marginTop: "12px", fontWeight: 500 }}>{record.body}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px 24px", marginTop: "12px" }}>
        <Link href={record.app.href} style={{ textDecoration: "underline" }}>{record.app.label}</Link>
        <Link href={record.pricing.href} style={{ textDecoration: "underline" }}>{record.pricing.label}</Link>
      </div>
    </section>
  );
}
