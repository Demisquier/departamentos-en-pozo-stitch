// Insignia "Datos verificados por la desarrolladora": la empresa confirma sus fichas desde el panel privado.
import V from "../data/datos-verificados.json";
const MESES6 = 183 * 864e5;
export function verificacionDeSlug(slug) {
  for (const [emp, d] of Object.entries((V && V.empresas) || {})) {
    if ((d.slugs || []).includes(slug) && d.fecha && Date.now() - Date.parse(d.fecha) < MESES6) return { empresa: d.nombre || emp, fecha: d.fecha };
  }
  return null;
}
export function verificacionDeEmpresa(slugEmp) {
  const d = ((V && V.empresas) || {})[slugEmp];
  return d && d.fecha && Date.now() - Date.parse(d.fecha) < MESES6 ? d : null;
}
