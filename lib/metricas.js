// lib/metricas.js — Métricas propias por proyecto (server-only).
// Por qué Sheets: usa la service account que ya guarda los leads (sin base nueva ni claves extra).
// Cómo: cada lote del navegador se agrega como filas [fecha, slug, tipo, n] en la pestaña "Metricas";
// el cron diario compacta los días cerrados (una fila por fecha+slug+tipo) para que no crezca.
import crypto from "crypto";
import { sheetsReady, appendRows, getValues, ensureTab, clearRange, updateValues } from "./googleSheets";

const TAB = "Metricas";
// Backend: Supabase (RPC v2) si está configurado; si no, Google Sheets.
// Server-side: preferir la service role (permite revocar las RPC de lectura del panel al rol anon).
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL, SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// Backend principal: Apps Script de contacto@ (planilla "Metricas - Departamentos en Pozo").
// Sólo guarda conteos anónimos por proyecto; no requiere claves en Vercel.
const WEBHOOK = "https://script.google.com/macros/s/AKfycbyF-SDOMPBY5uzOem-Pt2uGS7ceG2DWWQqFRTV_1ebiEp7CiY67ZN5-B-Qi4TNNZVdUmg/exec";
const usaWH = () => true;
async function wh(params, body, ms = 12000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try {
    const url = WEBHOOK + (params ? "?" + new URLSearchParams(params).toString() : "");
    const r = await fetch(url, body ? { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "text/plain" }, redirect: "follow", cache: "no-store", signal: c.signal } : { cache: "no-store", signal: c.signal });
    const j = await r.json().catch(() => null);
    if (!j || !j.ok) throw new Error("metricas webhook " + r.status);
    return j;
  } finally { clearTimeout(t); }
}
const usaSB = () => !usaWH() && !!(SB_URL && SB_KEY);
async function rpc(fn, body, ms = 8000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: "POST", cache: "no-store", signal: c.signal,
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const txt = await r.text();
    if (!r.ok) throw new Error(r.status === 404 ? "Falta crear las tablas de métricas en Supabase (privado/supabase-metricas-v2.sql)" : `${fn} ${r.status}`);
    return txt ? JSON.parse(txt) : null;
  } finally { clearTimeout(t); }
}
export const metricasActivas = () => usaWH() || usaSB() || sheetsReady();

const SLUG_OK = /^[a-z0-9-]{3,160}$/;
const TIPOS = new Set(["imp", "vis", "wa", "lead"]);
let _tabOk = false;
async function tab() { if (!_tabOk) { await ensureTab(TAB, ["fecha", "slug", "tipo", "n"]); _tabOk = true; } }

// eventos: [{s: slug, t: "imp"|"vis"|"wa"|"lead", n?: 1}] → se agrupan antes de guardar.
export async function registrarMetricas(eventos = []) {
  if (!metricasActivas()) return;
  const acc = new Map();
  for (const e of eventos) {
    if (!e || !SLUG_OK.test(String(e.s || "")) || !TIPOS.has(e.t)) continue;
    const k = e.s + "|" + e.t;
    acc.set(k, Math.min((acc.get(k) || 0) + (Number(e.n) || 1), 50));
  }
  if (!acc.size) return;
  if (usaWH()) {
    const p = [...acc.entries()].slice(0, 300).map(([k, n]) => { const [s, t] = k.split("|"); return { s, t, n }; });
    try { await wh(null, { p }, 6000); } catch (e) { console.error("metricas", e.message); }
    return;
  }
  if (usaSB()) {
    const p = [...acc.entries()].slice(0, 300).map(([k, n]) => { const [s, t] = k.split("|"); return { s, t, n }; });
    try { await rpc("track_metricas", { p }, 4000); } catch (e) { console.error("metricas", e.message); }
    return;
  }
  const f = hoyAR(0);
  const rows = [...acc.entries()].slice(0, 300).map(([k, n]) => { const [s, t] = k.split("|"); return [f, s, t, n]; });
  try { await tab(); await appendRows(TAB, rows); } catch (e) { console.error("metricas", e.message); }
}

// Datos de prueba SOLO en local: nunca en Vercel; en NODE_ENV=production exige además METRICAS_FIXTURE_LOCAL=1 (staging propio).
const FIXTURE = () => (process.env.VERCEL || process.env.VERCEL_ENV) ? null
  : (process.env.NODE_ENV === "production" && process.env.METRICAS_FIXTURE_LOCAL !== "1") ? null
  : (process.env.METRICAS_FIXTURE || null);
async function filas(desde, hasta) {
  // Sólo para staging/local: METRICAS_FIXTURE=/ruta/filas.json ([[fecha, slug, tipo, n], ...]).
  if (FIXTURE()) { const fs = await import("fs"); return JSON.parse(fs.readFileSync(FIXTURE(), "utf8")).filter((r) => r && r[1] && TIPOS.has(r[2])); }
  if (usaWH()) return ((await wh({ desde: desde || "0000", hasta: hasta || "9999" })).rows || []).filter((r) => r && r[1] && TIPOS.has(r[2]));
  if (!metricasActivas()) throw new Error("Google Sheets no configurado");
  await tab();
  return (await getValues(TAB + "!A2:D")).filter((r) => r && r[0] && r[1] && TIPOS.has(r[2]));
}
const CAMPO = { imp: "impresiones", vis: "visitas", wa: "clics_wa", lead: "leads" };

// Filas crudas [fecha, slug, tipo, n] de un rango (para series por proyecto). null si el backend no las expone (Supabase).
export async function leerFilas(desde, hasta) {
  if (usaSB() && !FIXTURE()) return null;
  return (await filas(desde, hasta)).filter((r) => r[0] >= desde && r[0] <= hasta);
}

export async function leerMetricas(desde, hasta) {
  if (usaSB()) return (await rpc("panel_metricas_v2", { p_desde: desde, p_hasta: hasta })) || [];
  const m = new Map();
  for (const [f, s, t, n] of await filas(desde, hasta)) {
    if (f < desde || f > hasta) continue;
    if (!m.has(s)) m.set(s, { slug: s, impresiones: 0, visitas: 0, clics_wa: 0, leads: 0 });
    m.get(s)[CAMPO[t]] += Number(n) || 0;
  }
  return [...m.values()];
}
export async function leerSerie(desde, hasta, slugs = null) {
  if (usaSB()) return ((await rpc("panel_serie_v2", { p_desde: desde, p_hasta: hasta, p_slugs: slugs })) || []).map((r) => ({ fecha: r.dia, ...r }));
  const set = slugs ? new Set(slugs) : null;
  const m = new Map();
  for (const [f, s, t, n] of await filas(desde, hasta)) {
    if (f < desde || f > hasta || (set && !set.has(s))) continue;
    if (!m.has(f)) m.set(f, { dia: f, fecha: f, impresiones: 0, visitas: 0, clics_wa: 0, leads: 0 });
    m.get(f)[CAMPO[t]] += Number(n) || 0;
  }
  return [...m.values()].sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
}

// Compacta días cerrados: una fila por fecha+slug+tipo. Lo llama el cron diario.
export async function compactarMetricas() {
  if (usaWH()) return wh({ op: "compactar" }).catch((e) => ({ ok: false, error: e.message }));
  if (usaSB()) return { ok: true, backend: "supabase" };
  const rows = await filas();
  const hoy = hoyAR(0);
  const acc = new Map(); const deHoy = [];
  for (const r of rows) {
    if (r[0] >= hoy) { deHoy.push(r.slice(0, 4)); continue; }
    const k = r[0] + "|" + r[1] + "|" + r[2];
    acc.set(k, (acc.get(k) || 0) + (Number(r[3]) || 0));
  }
  const viejas = [...acc.entries()].map(([k, n]) => [...k.split("|"), n]);
  const todo = [...viejas, ...deHoy];
  if (todo.length >= rows.length) return { antes: rows.length, despues: rows.length };
  await clearRange(TAB + "!A2:D");
  if (todo.length) await updateValues(TAB + "!A2:D" + (todo.length + 1), todo);
  return { antes: rows.length, despues: todo.length };
}

// Clave del panel: PANEL_KEY si existe; si no, derivada de un secreto que ya está en Vercel.
export function panelKey() {
  if (process.env.PANEL_KEY) return process.env.PANEL_KEY;
  const base = process.env.MAIL_SECRET || process.env.GOOGLE_SA_KEY;
  if (!base) return null;
  return crypto.createHmac("sha256", String(base)).update("panel-v1").digest("hex").slice(0, 24);
}
export const panelUrl = () => { const k = panelKey(); return k ? `https://departamentosenpozo.com.ar/panel?k=${k}` : null; };

// Empresa responsable de una ficha (para agrupar): la comercializadora si hay, si no la desarrolladora.
export function empresaDe(item) {
  const limpia = (s) => String(s || "").replace(/\(.*?\)/g, "").replace(/^com\.?\s*/i, "").trim();
  const n = limpia(item.comercializadora) || limpia(item.desarrolladoraNombre) || "Sin identificar";
  // Unifica mayúsculas ("SOLDATI" = "Soldati") para no duplicar empresas en el panel.
  return n === n.toUpperCase() && n.length > 3 ? n.toLowerCase().replace(/(^|[\s/.-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : n;
}
export const empresaSlug = (n) => String(n).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
// Token del link privado por empresa (no adivinable; requiere MAIL_SECRET del server).
export function tokenEmpresa(slugEmpresa) {
  return crypto.createHmac("sha256", String(panelKey() || "x")).update("emp:" + slugEmpresa).digest("hex").slice(0, 20);
}

// Fechas en hora AR (YYYY-MM-DD).
export function hoyAR(offsetDias = 0) {
  const d = new Date(Date.now() - 3 * 3600e3 + offsetDias * 864e5);
  return d.toISOString().slice(0, 10);
}
