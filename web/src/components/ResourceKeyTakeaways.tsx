const headings = {
  id: "Poin Penting",
  en: "Key Takeaways",
  vi: "Điểm chính cần nhớ",
  th: "ประเด็นสำคัญ",
};

export default function ResourceKeyTakeaways({
  locale,
  items,
  withinSections = false,
}: {
  locale: keyof typeof headings;
  items?: string[];
  withinSections?: boolean;
}) {
  if (!items?.length) return null;

  return (
    <section aria-labelledby="resource-key-takeaways" style={withinSections ? undefined : { marginTop: "56px" }}>
      <h2 id="resource-key-takeaways" className="feature-title" style={{ fontSize: "1.7rem", marginBottom: "20px" }}>
        {headings[locale]}
      </h2>
      <ul style={{ display: "grid", gap: "14px", paddingLeft: "20px", listStyleType: "disc" }}>
        {items.map(item => (
          <li key={item} style={{ color: "var(--ocean)", fontWeight: 500 }}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
