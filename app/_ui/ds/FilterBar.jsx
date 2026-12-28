// app/_ui/ds/FilterBar.jsx — Barra de filtros unificada (directorio, terrenos, Uruguay, catálogo).
//   <FilterBar cols="sm:grid-cols-[1fr_220px_200px]"> <Field label id> <input className={FIELD} …/> </Field> …
// Exporta FIELD y LABEL para usar en inputs/selects existentes sin cambiar su lógica.
export const FIELD = "ds-field";
export const LABEL = "ds-label";

export function Field({ id, label, children, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL}>{label}</label>
      {children}
    </div>
  );
}

export default function FilterBar({ cols = "", className = "", onSubmit, children, ...rest }) {
  return (
    <form role="search" onSubmit={onSubmit || ((e) => e.preventDefault())} className={`ds-filterbar ${cols} ${className}`} {...rest}>
      {children}
    </form>
  );
}
