/** lib/indexabilidad.js — Reglas únicas de indexabilidad (auditoría 28/12/2026, thin content).
 *  Las usan la plantilla (robots) y app/sitemap.js, para que nunca haya noindex en el sitemap. */
import { sellosDeSlug } from "./sellos";

/** Perfil de desarrolladora indexable: ≥1 proyecto publicado, o sellos verificados,
 *  o descripción propia sustantiva (≥ 400 caracteres). */
export function devIndexable(dev, nProyectos) {
  if (!dev) return false;
  if ((nProyectos || 0) > 0) return true;
  if (sellosDeSlug(dev.slug)) return true;
  return String(dev.desc || "").replace(/<[^>]+>/g, "").trim().length >= 400;
}

/** Landing de catálogo por barrio indexable: ≥ 3 proyectos. */
export const MIN_PROYECTOS_BARRIO = 3;
