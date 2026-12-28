// app/_ui/ds/ResultsGrid.jsx — Grilla de resultados (1/2/3 cols, gap 28/32) + contador + vacío.
export default function ResultsGrid({ as: Tag = "ul", className = "", children, ...rest }) {
  return <Tag className={`ds-grid ${className}`} {...rest}>{children}</Tag>;
}

export function ResultsCount({ n, singular, plural, className = "" }) {
  return (
    <p className={`ds-count ${className}`} role="status" aria-live="polite">
      <b>{Number(n || 0).toLocaleString("es-AR")}</b> {n === 1 ? singular : plural}
    </p>
  );
}

export function EmptyState({ title, text, action, className = "" }) {
  return (
    <div className={`ds-empty ${className}`}>
      <p className="ds-h2 !text-[22px]">{title}</p>
      {text && <p className="ds-lead mx-auto mt-3 !text-[15px]">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
