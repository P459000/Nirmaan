function ShellPlaceholderPage({ title, description }) {
  return (
    <section className="placeholder-card">
      <p className="eyebrow">UI Phase A</p>
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="placeholder-chip-row">
        <span className="placeholder-chip">Reusable app shell</span>
        <span className="placeholder-chip">Navigation foundation</span>
        <span className="placeholder-chip">Responsive layout ready</span>
      </div>
    </section>
  );
}

export default ShellPlaceholderPage;
