// app/_ui/ds/Breadcrumbs.jsx — Miga de pan del sistema (tono claro). Delegada al Breadcrumb
// histórico para conservar estructura y JSON-LD opcional (schema).
import Breadcrumb from "../Breadcrumb";

export default function Breadcrumbs({ items = [], schema, className = "" }) {
  return <Breadcrumb tone="light" sep="/" sepAriaHidden className={`text-[12.5px] tracking-wide ${className}`} items={items} schema={schema} ariaLabel="Migas de pan" />;
}
