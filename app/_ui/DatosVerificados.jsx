import { verificacionDeSlug } from "../../lib/verificados";
const fecha = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
// Chip "Datos verificados por la desarrolladora" (si la empresa confirmó la ficha en los últimos 6 meses).
export default function DatosVerificados({ slug, className = "" }) {
  const v = verificacionDeSlug(slug);
  if (!v) return null;
  return (
    <p className={`inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary bg-emerald-50 border border-emerald-300 rounded-md px-2.5 py-1 ${className}`}>
      <span className="material-symbols-outlined text-[16px] text-emerald-700" aria-hidden="true">fact_check</span>
      Datos verificados por {v.empresa} · {fecha(v.fecha)}
    </p>
  );
}
