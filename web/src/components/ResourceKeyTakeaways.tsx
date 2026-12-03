const headings = {
  id: "Poin Penting",
  en: "Key Takeaways",
  vi: "Điểm chính cần nhớ",
  th: "ประเด็นสำคัญ",
};

export default function ResourceKeyTakeaways({ locale, items, quickAnswer }: {
  locale: keyof typeof headings;
  items: string[];
  quickAnswer?: { label: string; text: string };
}) {
  return (
    <aside className="resource-article-takeaways" style={{ position: "sticky", top: "110px" }}>
      <div style={{ background: "var(--off-white)", border: "1px solid var(--slate)", borderRadius: "16px", padding: "28px" }}>
        {quickAnswer && (
          <section aria-labelledby="resource-quick-answer">
            <h2 id="resource-quick-answer" className="eyebrow" style={{ marginBottom: "18px" }}>
              {quickAnswer.label}
            </h2>
            <p style={{ color: "var(--ocean)", fontWeight: 500 }}>{quickAnswer.text}</p>
          </section>
        )}
        {items.length > 0 && (
          <section aria-labelledby="resource-key-takeaways" style={quickAnswer ? { marginTop: "24px" } : undefined}>
            <h2 id="resource-key-takeaways" className="eyebrow" style={{ marginBottom: "18px" }}>
              {headings[locale]}
            </h2>
            <ul style={{ display: "grid", gap: "14px", listStyle: "none" }}>
              {items.map(item => (
                <li key={item} style={{ color: "var(--ocean)", fontWeight: 500 }}>{item}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}
