// app/_ui/SectionTitle.jsx — H2 canónico del sitio, alineado al DS "lujo silencioso" (ds-h2).
//   - as:  "h2" (default) | "h3"
//   - sub: bajada opcional
//   - id:  ancla
export default function SectionTitle({ as: Comp = "h2", id, sub, className = "", children }) {
  const size = Comp === "h3" ? "ds-h3" : "ds-h2";
  return (
    <div className={className ? `mb-5 ${className}` : "mb-5"}>
      <Comp id={id} className={size}>{children}</Comp>
      {sub && <p className="ds-sub mt-2 max-w-2xl">{sub}</p>}
    </div>
  );
}
