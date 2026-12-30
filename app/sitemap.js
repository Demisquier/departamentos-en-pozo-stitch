import { terrenos as terrenosSitemap, terrenosZonasSitemap } from "../lib/terrenos";
import * as directorioLib from "../lib/directorio";
import { getAllPages, getPosts, getDesarrollos, getCategories, getDesarrolladoras, getInmobiliarias, getInmobiliariasExtra, getDesarrolladoraBySlug, rel } from "../lib/wp";
import { SITE as BASE } from "../lib/constants";
import { ZONA_INMO_LABEL, BARRIO_CATALOGO, matchBarrioCatalogo } from "../lib/barrios";
import { mapDesarrollos } from "../lib/catalogo";
import { devIndexable, INDEXAR_POR_DEMANDA } from "../lib/indexabilidad";
import { proyectosUY, CIUDADES } from "../lib/uruguay";
import UY from "../data/uruguay.json";
import OBRA_NUEVA from "../data/obra-nueva-barrio.json";

/* Sitemap dividido por sección (auditoría 28/12/2026 → crawl budget):
 *   /sitemap.xml            → índice (app/sitemap.xml/route.js)
 *   /sitemap/paginas.xml    → home, hubs, herramientas, rankings, legales
 *   /sitemap/fichas.xml     → fichas de proyecto (lastmod real de cada ficha)
 *   /sitemap/barrios.xml    → landings por barrio (catálogo, desarrolladoras, inmobiliarias)
 *   /sitemap/guias.xml      → guías / notas
 *   /sitemap/empresas.xml   → perfiles de desarrolladoras e inmobiliarias
 *   /sitemap/uruguay.xml    → sub-sitio Uruguay
 * Reglas: sólo URLs 200 + indexables + canonical a sí mismas. Nada con noindex, nada que redirija.
 * Si cambiás qué es noindex en una plantilla, reflejalo acá. */

export const SECCIONES = ["paginas", "fichas", "barrios", "guias", "empresas", "uruguay"];

export async function generateSitemaps() {
  return SECCIONES.map((id) => ({ id }));
}

const d = (x) => { const t = x ? new Date(x) : null; return t && !isNaN(t) ? t : undefined; };
const e = (u, lastModified) => (lastModified ? { url: BASE + u, lastModified } : { url: BASE + u });

// Guías fusionadas con 301 (next.config.js): no van al sitemap.
const REDIR = new Set(["contrato-de-pozo-en-argentina-clausulas-clave-que-deberias-entender-antes-de-firmar", "precios-de-departamentos-en-pozo-por-barrio-en-caba-2026", "indice-precios-pozo-caba-por-barrio", "8-desarrolladoras-de-departamentos-en-pozo-en-caba-con-proyectos-entregados", "desarrolladoras-de-departamentos-en-pozo-como-evaluarlas-y-reducir-riesgos-al-invertir", "como-elegir-escribano-para-comprar-en-pozo", "mejores-barrios-para-invertir-en-pozo-en-caba-como-elegir-zona-sin-equivocarte", "tendencias-en-departamentos-en-pozo-tipologias-amenities-y-que-se-vende-mas-facil", "estrategia-alquiler-en-pozo-que-tipologia-comprar-y-como-asegurar-demanda", "estrategia-reventa-en-pozo-cuando-entrar-cuando-salir-y-como-maximizar-ganancia", "como-elegir-un-emprendimiento-en-pozo-guia-completa-para-reducir-riesgo"]);

const FIJAS = ["/", "/desarrollos-inmobiliarios/", "/contacto/", "/sobre-nosotros/", "/novedades/", "/simulador-cuota-cac-pozo/", "/alertas-de-lanzamientos-en-pozo/", "/invertir-desde-el-exterior/", "/corralones-y-materiales-de-construccion-en-caba/", "/videos-de-emprendimientos-en-pozo/", "/desarrolladoras-inmobiliarias-mas-grandes-de-argentina/", "/ranking-desarrolladoras-confiables/", "/desarrolladoras-con-obras-entregadas/", "/desarrolladoras-premiadas/", "/metodologia-sellos-desarrolladoras/", "/ranking-inmobiliarias-confiables/", "/proyectos-en-pozo-de-desarrolladoras-confiables/", "/politica-de-privacidad/", "/terminos-y-condiciones/", "/creditos-y-fuentes/", "/soy-inmobiliaria/", "/soy-desarrolladora/", "/publica-tu-proyecto/", "/precio-departamentos-en-pozo-caba/", "/departamentos-en-pozo-en-cuotas/", "/inmobiliarias-que-venden-proyectos-en-pozo/", "/departamentos-en-pozo-zona-norte/", "/monoambientes-en-pozo/", "/fideicomiso-al-costo/", "/invertir-en-ladrillo/", "/rentabilidad-alquiler-caba-por-barrio/", "/departamentos-en-construccion/", "/departamentos-en-pozo-puro/", "/departamentos-entrega-inmediata/", "/indice-precios-pozo/", "/calculadora-precio-m2/", "/equipo-editorial/", "/usar-con-chatgpt-y-claude/", "/credito-hipotecario-para-comprar-en-pozo/", "/prensa/", "/ranking-desarrolladoras-2026/", "/desarrolladoras/amplifica/", "/terrenos/", "/directorio/", "/anunciantes/", "/anunciantes/directorios/", "/directorio/constructoras/", "/directorio/estudios-de-arquitectura/", "/directorio/pisos-y-revestimientos/", "/directorio/proveedores-de-obra/", "/directorio/financiacion-y-creditos/", "/directorio/escribanias/"];

async function seccion(id) {
  const out = [];
  if (id === "paginas") {
    for (const u of FIJAS) out.push(e(u));
    if (OBRA_NUEVA?.barrios?.length) out.push(e("/obra-nueva-por-barrio/", d(OBRA_NUEVA._actualizado)));
    for (const t of terrenosSitemap()) out.push(e(`/terrenos/${t.slug}/`));
    for (const p of terrenosZonasSitemap()) out.push(e(p));
    try {
      for (const p of (await getAllPages()) || []) out.push(e(rel(p.link)));
      for (const c of (await getCategories()) || []) if (c.slug && c.slug !== "uncategorized" && (c.count || 0) > 0) out.push(e(`/category/${c.slug}/`));
    } catch {}
    return out;
  }
  if (id === "fichas") {
    try { for (const x of (await getDesarrollos(5000)) || []) out.push(e(`/desarrollos-inmobiliarios/${x.slug}/`, d(x.modified))); } catch {}
    return out;
  }
  if (id === "guias") {
    try { for (const p of ((await getPosts(5000)) || []).filter((x) => !REDIR.has(x.slug))) out.push(e(`/${p.slug}/`, d(p.modified))); } catch {}
    return out;
  }
  if (id === "barrios") {
    try {
      const [desa, inmo] = await Promise.all([getDesarrollos(5000), getInmobiliarias()]);
      const mapped = mapDesarrollos(desa || []);
      const mod = {};
      for (const x of desa || []) mod[x.slug] = d(x.modified);
      // Catálogo por barrio: ≥3 proyectos (misma regla que generateStaticParams de app/[slug]).
      for (const k of Object.keys(BARRIO_CATALOGO)) {
        const enB = mapped.filter((i) => matchBarrioCatalogo(i.barrio, k));
        if (enB.length < 3) continue;
        const f = enB.map((i) => mod[i.slug]).filter(Boolean);
        out.push(e(`/desarrollos-inmobiliarios-en-${k}/`, f.length ? new Date(Math.max(...f.map((x) => x.getTime()))) : undefined));
      }
      // Inmobiliarias por barrio: zonas con ≥3 inmobiliarias.
      const zc = {};
      for (const x of inmo || []) for (const k of String(x.zonasKey || "").split(/\s+/).filter(Boolean)) zc[k] = (zc[k] || 0) + 1;
      for (const k of Object.keys(zc)) if (zc[k] >= 3 && ZONA_INMO_LABEL[k]) out.push(e(`/mejores-inmobiliarias-en-${k}/`));
    } catch {}
    return out;
  }
  if (id === "empresas") {
    // Landings de empresas del directorio (rubros B2B). Opcional: solo si lib/directorio la exporta.
    try {
      const fn = directorioLib && directorioLib.directorioEmpresasSitemap;
      if (typeof fn === "function") for (const it of (await fn()) || []) {
        const u = typeof it === "string" ? it : it && (it.url || it.href);
        if (u) out.push(e(u.startsWith("/") ? u : `/${u}`, it && it.lastmod ? d(it.lastmod) : undefined));
      }
    } catch { /* sin directorio de empresas: se omite */ }
    try {
      const [desa, devs, inmo, inmoExtra] = await Promise.all([getDesarrollos(5000), getDesarrolladoras(), getInmobiliarias(), getInmobiliariasExtra()]);
      const pub = new Set((desa || []).map((x) => x.slug));
      const mod = {};
      for (const x of desa || []) mod[x.slug] = d(x.modified);
      const ultimo = (slugs) => { const f = (slugs || []).map((s) => mod[s]).filter(Boolean); return f.length ? new Date(Math.max(...f.map((x) => x.getTime()))) : undefined; };
      // Perfiles de desarrolladora: solo los indexables (misma regla que la plantilla, lib/indexabilidad.js).
      for (const x of devs || []) {
        if (!x.slug) continue;
        const r = await getDesarrolladoraBySlug(x.slug);
        const prj = (r && r.proyectos) || [];
        if (!devIndexable(x, prj.length)) continue;
        out.push(e(`/desarrolladoras/${x.slug}/`, ultimo(prj.map((p) => p.slug))));
      }
      // Inmobiliarias: la landing es noindex si es "sintética" (extra) con <2 proyectos publicados
      // (app/inmobiliaria/[slug]/page.jsx). Antes se contaban proyectos cargados, no publicados → 5 noindex en el sitemap.
      const vistos = new Set();
      const cands = [
        ...(inmo || []).filter((x) => x.slug && x.landeable).map((x) => ({ x, min: 1 })),
        ...(inmoExtra || []).filter((x) => x.slug && x.landeable).map((x) => ({ x, min: 2 })),
      ];
      for (const { x, min } of cands) {
        if (vistos.has(x.slug)) continue;
        const n = (x.proyectosSlug || []).filter((s) => pub.has(s)).length;
        if (n < min && !(INDEXAR_POR_DEMANDA.inmobiliarias.has(x.slug) && n > 0)) continue;
        vistos.add(x.slug);
        out.push(e(`/inmobiliaria/${x.slug}/`, ultimo(x.proyectosSlug)));
      }
    } catch {}
    return out;
  }
  if (id === "uruguay") {
    const act = d(UY && UY.actualizado);
    for (const u of ["/uruguay/", "/uruguay/vivienda-promovida/", "/uruguay/como-comprar-siendo-argentino/", ...Object.keys(CIUDADES).map((c) => `/uruguay/${c}/`)]) out.push(e(u, act));
    for (const p of proyectosUY()) out.push(e(`/uruguay/proyecto/${p.slug}/`, act));
    return out;
  }
  return out;
}

export default async function sitemap({ id }) {
  const out = await seccion(id);
  const seen = new Set();
  return out.filter((x) => (seen.has(x.url) ? false : seen.add(x.url)));
}
