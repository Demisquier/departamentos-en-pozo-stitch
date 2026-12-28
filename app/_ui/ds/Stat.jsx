// app/_ui/ds/Stat.jsx — Dato clave (label en versalitas + valor serif). Para fichas y cards.
export default function Stat({ label, value, className = "" }) {
  return (
    <div className={className}>
      <dt className="ds-stat__label">{label}</dt>
      <dd className="ds-stat__value">{value ?? "—"}</dd>
    </div>
  );
}
