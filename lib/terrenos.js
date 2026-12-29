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
      slug: t.slug, titulo: t.titulo || `Terreno en ${t.barrio}`, barrio: t.barrio || "", zona: t.zona || "", m2: Number(t.m2) || null,
      zonificacion: t.zonificacion || "", m2c: Number(t.m2Construibles) || null, m2v: Number(t.m2Vendibles) || null,
      incidencia: inc ? inc.valor : null, incBase: inc ? inc.base : null, alturaMax: t.alturaMax || "",
      precio: Number(t.precioUsd) || null, canje: !!t.aceptaCanje, foto: (t.fotos || [])[0] || "", estado: t.estado || "disponible",
      fuente: t.fuente || "", orden: t.orden ?? 999, publicado: t.publicado || "",
    };
  });
}
