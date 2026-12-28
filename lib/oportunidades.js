// lib/oportunidades.js — "Oportunidades de mejora" del reporte privado (server-only).
// Por qué: decirle a la desarrolladora QUÉ mejorar y CÓMO, en lenguaje simple, sólo con datos reales del sitio.
// Cada oportunidad: { k, t (qué pasa), d (cómo arreglarlo, 1 línea), cta: "material" | "corregir", peso }.
import { acf } from "./content";

const MESES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };

// "202712" | "20271201" | "Diciembre 2027" | "12/2027" | "2027" → 202712 (año solo = diciembre). null si no se entiende.
export function entregaYM(v) {
  const s = String(v || "").trim().toLowerCase();
  if (!s) return null;
  let m = s.match(/^(\d{4})(\d{2})(\d{2})?$/); if (m) return Number(m[1] + m[2]);
  m = s.match(/^(\d{1,2})\/(\d{4})$/); if (m) return Number(m[2]) * 100 + Number(m[1]);
  m = s.match(/([a-záéíóú]+)\s+(?:de\s+)?(\d{4})/); if (m && MESES[m[1]]) return Number(m[2]) * 100 + MESES[m[1]];
  m = s.match(/^(\d{4})$/); if (m) return Number(m[1]) * 100 + 12;
  return null;
}
const hoyYM = () => { const d = new Date(Date.now() - 3 * 3600e3); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1; };
const fp = (v) => (v == null ? "—" : Math.round(v));

// p: proyecto del reporte (con métricas, calidad, bench). node: dato crudo del catálogo. it: item mapeado.
export function oportunidadesProyecto(p, node, it) {
  const out = [];
  const chk = Object.fromEntries((p.calidad && p.calidad.checks ? p.calidad.checks : []).map((c) => [c.k, c]));
  const terminado = /terminad/i.test(String((it && it.etapa) || ""));
  if (p.vis >= 15 && p.leads + p.wa === 0)
    out.push({ k: "sin_contacto", peso: 100 + p.vis, t: `${p.vis} personas vieron la ficha y nadie consultó`, d: chk.precio && !chk.precio.ok ? "Publicá un precio desde: es lo primero que busca quien compra en pozo." : "Revisá que precio, fotos y entrega estén completos y actualizados.", cta: "corregir" });
  if (chk.precio && !chk.precio.ok) out.push({ k: "precio", peso: 90, t: "No tiene precio publicado", d: "Compartinos al menos el precio desde de la unidad más chica.", cta: "corregir" });
  const ym = entregaYM(acf(node, "fecha_entrega") || acf(node, "entrega"));
  if (!terminado && ym && ym < hoyYM()) out.push({ k: "entrega", peso: 85, t: "La fecha de entrega publicada ya pasó", d: "Confirmanos la nueva fecha estimada o si ya está terminado.", cta: "corregir" });
  if (p.calidad && p.calidad.fotos < 6) out.push({ k: "fotos", peso: 80, t: `Tiene ${p.calidad.fotos} imagen${p.calidad.fotos === 1 ? "" : "es"}`, d: "Sumá al menos 10 fotos o renders en buena resolución.", cta: "material" });
  if (p.imp >= 50 && p.ctr != null && p.bench && !p.bench.insuficiente && p.bench.ctr != null && p.ctr < 0.6 * p.bench.ctr)
    out.push({ k: "portada", peso: 70, t: `Se ve en los listados pero se abre poco: entran ${fp(p.ctr)} de cada 100 (en ${p.barrioTop || "el barrio"}, ${fp(p.bench.ctr)})`, d: "Una foto de portada más atractiva y el precio visible ayudan a que entren más.", cta: "material" });
  if (chk.contacto && !chk.contacto.ok) out.push({ k: "contacto", peso: 60, t: /WhatsApp/.test(chk.contacto.tip) ? "No tiene WhatsApp comercial propio" : "No tenemos un mail comercial para mandarte consultas", d: /WhatsApp/.test(chk.contacto.tip) ? "Pasanos un WhatsApp de ventas y te llegan los contactos directo." : "Pasanos el mail de ventas para recibir las consultas.", cta: "corregir" });
  return out.sort((a, b) => b.peso - a.peso).slice(0, 3);
}

// Las 3 más importantes de toda la empresa (priorizando proyectos con más visitas).
export function oportunidadesEmpresa(proyectos) {
  const todas = [];
  for (const p of proyectos) for (const o of p.oportunidades || []) todas.push({ ...o, slug: p.slug, nombre: p.nombre, score: o.peso + Math.min(50, p.vis) });
  const vistos = new Set(), out = [];
  for (const o of todas.sort((a, b) => b.score - a.score)) {
    if (vistos.has(o.slug)) continue; // una por proyecto, para que no se repita el mismo
    vistos.add(o.slug); out.push(o);
    if (out.length === 3) break;
  }
  return out;
}
