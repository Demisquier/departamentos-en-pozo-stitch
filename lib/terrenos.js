// lib/terrenos.js — Terrenos ofrecidos a desarrolladoras (data/terrenos.json). Solo publicamos
// terrenos con OK del titular; el contacto del titular nunca se expone (las consultas van a contacto@).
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
export const ZONAS_TERRENO = ["CABA", "GBA Norte", "GBA Oeste", "GBA Sur"];

// Lo mínimo que necesita el listado cliente (sin datos sensibles).
export function paraListado(arr) {
  return arr.map((t) => ({
    slug: t.slug, titulo: t.titulo || `Terreno en ${t.barrio}`, barrio: t.barrio || "", zona: t.zona || "", m2: Number(t.m2) || null,
    zonificacion: t.zonificacion || "", unidades: Number(t.unidadesEstimadas) || null, m2c: Number(t.m2Construibles) || null,
    precio: Number(t.precioUsd) || null, canje: !!t.aceptaCanje, foto: (t.fotos || [])[0] || "", estado: t.estado || "disponible",
  }));
}
