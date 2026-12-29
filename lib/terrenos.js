// lib/terrenos.js — Terrenos para desarrollar (data/terrenos.json). Fuente: sitios oficiales de las
// inmobiliarias que los publican (nunca portales). La consulta va a la inmobiliaria (contactoEmail) con bcc a contacto@.
// No se guardan datos personales del titular. contactoEmail nunca se envía al cliente.
import fs from "fs";
import path from "path";

function load() {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "terrenos.json"), "utf8")); } catch { return { items: [] }; }
}

export function terrenos() {
  const d = load();
  return (Array.isArray(d.items) ? d.items : []).filter((t) => t && t.slug && t.estado !== "baja");
}
export function terrenosActualizado() { return load().actualizado || ""; }
export function terrenoPorSlug(slug) { return terrenos().find((t) => t.slug === slug) || null; }
export const usdTxt = (n) => (n ? "USD " + Math.round(n).toLocaleString("es-AR") : "A consultar");
export const m2Txt = (n) => (n ? Math.round(n).toLocaleString("es-AR") + " m²" : "—");
export const ZONAS_TERRENO = ["CABA", "GBA Norte", "GBA Oeste", "GBA Sur"];

// Incidencia = precio / m² vendibles (si no hay vendibles, sobre construibles; se marca la base usada).
export function incidenciaDe(t) {
  const p = Number(t.precioUsd) || 0;
  const v = Number(t.m2Vendibles) || 0;
  const c = Number(t.m2Construibles) || 0;
  if (p && v) return { valor: Math.round(p / v), base: "vendible" };
  if (p && c) return { valor: Math.round(p / c), base: "construible" };
  return null;
}
export const usdM2Terreno = (t) => (Number(t.precioUsd) && Number(t.m2) ? Math.round(t.precioUsd / t.m2) : null);

// Lo mínimo que necesita el listado cliente (sin emails).
export function paraListado(arr) {
  return arr.map((t) => {
    const inc = incidenciaDe(t);
    return {
      slug: t.slug, titulo: t.titulo || `Terreno en ${t.barrio}`, barrio: t.barrio || "", zona: t.zona || "", partido: t.partido || "",
      m2: Number(t.m2) || null, usdM2: usdM2Terreno(t),
      zonificacion: t.zonificacion || "", m2c: Number(t.m2Construibles) || null, m2v: Number(t.m2Vendibles) || null,
      incidencia: inc ? inc.valor : null, incBase: inc ? inc.base : null, alturaMax: t.alturaMax || "",
      precio: Number(t.precioUsd) || null, canje: !!t.aceptaCanje, foto: (t.fotos || [])[0] || "", fotos: (t.fotos || []).slice(0, 4),
      estado: t.estado || "disponible", fuente: t.contactoEmpresa || t.fuente || "", orden: t.orden ?? 999, publicado: t.publicado || "",
      lat: t.lat ?? null, lng: t.lng ?? null,
    };
  });
}

// ── Landings por zona: /terrenos/{slug}/ (barrio/localidad con ≥3 terrenos, o zona amplia). ──
// Comparten la ruta dinámica con las fichas: los slugs de ficha empiezan con "terreno-", los de zona no.
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const slugZona = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ZONAS_AMPLIAS = {
  CABA: { slug: "capital-federal", nombre: "Capital Federal", titulo: "Terrenos en venta en Capital Federal (CABA) — para desarrollar" },
  "GBA Norte": { slug: "zona-norte", nombre: "Zona Norte (GBA)", titulo: "Terrenos en venta en Zona Norte (GBA) — para desarrollar" },
  "GBA Sur": { slug: "zona-sur", nombre: "Zona Sur (GBA)", titulo: "Terrenos en venta en Zona Sur (GBA) — para desarrollar" },
  "GBA Oeste": { slug: "zona-oeste", nombre: "Zona Oeste (GBA)", titulo: "Terrenos en venta en Zona Oeste (GBA) — para desarrollar" },
};
export const MIN_ZONA = 3;

export function zonasTerreno() {
  const all = terrenos();
  const out = [];
  for (const [z, cfg] of Object.entries(ZONAS_AMPLIAS)) {
    const items = all.filter((t) => t.zona === z);
    if (items.length >= MIN_ZONA) out.push({ ...cfg, tipo: "zona", zona: z, items });
  }
  const porBarrio = new Map();
  for (const t of all) if (t.barrio) (porBarrio.get(t.barrio) || porBarrio.set(t.barrio, []).get(t.barrio)).push(t);
  for (const [b, items] of porBarrio) {
    if (items.length < MIN_ZONA) continue;
    const z = items[0].zona;
    out.push({ slug: slugZona(b), nombre: b, tipo: "barrio", zona: z, items, titulo: `Terrenos en venta en ${b} — para desarrollar` });
  }
  return out.sort((a, b) => (a.tipo === b.tipo ? b.items.length - a.items.length : a.tipo === "zona" ? -1 : 1));
}
export function zonaTerrenoPorSlug(slug) { return zonasTerreno().find((z) => z.slug === slug) || null; }

// Para app/sitemap.js: rutas de las landings por zona + la página para dueños.
export function terrenosZonasSitemap() {
  return ["/terrenos/ofrecer/", ...zonasTerreno().map((z) => `/terrenos/${z.slug}/`)];
}
