/** lib/indexabilidad.js — Reglas únicas de indexabilidad (auditoría 28/12/2026, thin content).
 *  Las usan la plantilla (robots) y app/sitemap.js, para que nunca haya noindex en el sitemap. */
import { sellosDeSlug } from "./sellos";

/** Perfil de desarrolladora indexable: ≥1 proyecto publicado, o sellos verificados,
 *  o descripción propia sustantiva (≥ 400 caracteres). */
/** Perfiles con demanda real comprobada en Search Console (búsquedas de marca con clics/impresiones
 *  en jul–dic 2026) que la regla de thin content dejó en noindex el 28/12. Se mantienen indexables
 *  para no perder ese tráfico. Revisar trimestralmente con GSC (SEO-Oportunidades-Perdidas-2026-12.md). */
export const INDEXAR_POR_DEMANDA = {
  desarrolladoras: new Set(["grupo-1880", "estudio-hampton-rivoira", "as-arquitectos", "fernandez-prieto", "fidez-group", "sposito-asociados"]),
  inmobiliarias: new Set(["irujo-bienes-raices", "lepore-recoleta", "inmobiliaria-o-keefe"]),
};

/** Landing de inmobiliaria indexable: no sintética, o sintética con ≥2 proyectos, o con demanda comprobada. */
export function inmoIndexable(slug, sintetica, nProyectos) {
  if (INDEXAR_POR_DEMANDA.inmobiliarias.has(slug)) return (nProyectos || 0) > 0;
  return !(sintetica && (nProyectos || 0) < 2);
}

export function devIndexable(dev, nProyectos) {
  if (!dev) return false;
  if (INDEXAR_POR_DEMANDA.desarrolladoras.has(dev.slug)) return true;
  if ((nProyectos || 0) > 0) return true;
  if (sellosDeSlug(dev.slug)) return true;
  return String(dev.desc || "").replace(/<[^>]+>/g, "").trim().length >= 400;
}

/** Landing de catálogo por barrio indexable: ≥ 3 proyectos. */
export const MIN_PROYECTOS_BARRIO = 3;
