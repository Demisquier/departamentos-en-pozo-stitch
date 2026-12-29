// app/_ui/Faq.jsx — Acordeón FAQ canónico (DS lujo silencioso): filas con hairline, sin cajas.
//   - items: [[pregunta, respuesta], ...]
//   - title / sub: encabezado opcional (SectionTitle)
import SectionTitle from "./SectionTitle";

export default function Faq({ items = [], title, sub, className = "" }) {
  if (!items.length) return null;
  return (
    <section className={className ? `mt-12 ${className}` : "mt-12"}>
      {title && <SectionTitle sub={sub}>{title}</SectionTitle>}
      <div className="ds-faq">
        {items.map(([q, a]) => (
          <details key={q} className="ds-faq__item group">
            <summary className="ds-faq__q">
              <span>{q}</span>
              <span aria-hidden="true" className="ds-faq__icon">+</span>
            </summary>
            <p className="ds-faq__a">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
