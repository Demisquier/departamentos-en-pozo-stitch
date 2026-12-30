#!/usr/bin/env node
// scripts/chequear-fotos.mjs — Chequeo semanal de fotos de las fichas, SIN hosting propio (costo cero).
//
// Qué hace:
//  1. Junta todas las fotos de las fichas (galería + portada) de data/desarrollo*.json.
//  2. Pide cada URL al origen (HEAD; si el servidor no soporta HEAD, GET de 1 byte), en paralelo
//     moderado y con pausa por dominio para no molestar a nadie.
//  3. Marca como caída SOLO lo que el origen confirma que no existe (404 / 410, o responde algo
//     que no es una imagen). Errores de red o timeouts NO cuentan (pueden ser pasajeros).
//  4. Agrega las caídas a data/imagenes-caidas.json (lib/content.js ya las descarta y usa la
//     siguiente foto viva como portada). Si una URL de esa lista volvió a responder bien, la saca.
//  5. Deja data/fotos-reporte.json: fichas que quedaron con < 6 fotos vivas, priorizadas, con el
//     sitio oficial de la desarrolladora (de donde conviene completar fotos, en vez de portales).
//
// Uso:  node scripts/chequear-fotos.mjs            (prueba: no escribe, muestra resumen)
//       node scripts/chequear-fotos.mjs --write    (aplica cambios en data/)
//       node scripts/chequear-fotos.mjs --limit 300 (chequea solo N URLs; útil para probar)
// Solo usa módulos de Node 20 (fetch nativo). Lo corre .github/workflows/chequear-fotos.yml.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");
const args = process.argv.slice(2);
const WRITE = args.includes("--write");
const LIMIT = Number((args[args.indexOf("--limit") + 1]) || 0) || 0;
const CONC = 8, TIMEOUT = 8000, PAUSA_DOMINIO = 250;
const UA = "Mozilla/5.0 (compatible; DPP-FotoCheck/1.0; +https://departamentosenpozo.com.ar)";

const leer = (f, def) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); } catch { return def; } };
// Misma normalización que lib/content.js: sin protocolo, sin query, sin proxy weserv.
function norm(u) {
  let s = String(u || "").trim();
  const m = s.match(/images\.weserv\.nl\/\?url=([^&]+)/);
  if (m) s = decodeURIComponent(m[1]);
  return s.replace(/^https?:\/\//, "").replace(/[?#].*$/, "");
}

// 1) Fichas y fotos
const archivos = fs.readdirSync(DATA).filter((f) => /^desarrollo(-extra(-\d+)?)?\.json$/.test(f));
const _baj = leer("proyectos-bajados.json", {}) || {};
const bajados = new Set(Array.isArray(_baj) ? _baj : Object.keys(_baj.slugs || {}));
// Las fotos viven en varios campos según el origen de la ficha (galeria, acf.galeria, acf.render,
// portada embebida) + data/fotos-overrides.json. Se juntan todas las URLs de imagen de cada ficha.
const RE_IMG = /^https?:\/\/[^\s"']+\.(?:jpe?g|png|webp|avif)(?:[?#][^\s"']*)?$/i;
function juntarImagenes(obj, out, prof = 0) {
  if (!obj || prof > 6) return;
  if (typeof obj === "string") { if (RE_IMG.test(obj.trim())) out.add(obj.trim()); return; }
  if (Array.isArray(obj)) { obj.forEach((v) => juntarImagenes(v, out, prof + 1)); return; }
  if (typeof obj === "object") for (const [k, v] of Object.entries(obj)) { if (k === "_links" || k === "content" || k === "excerpt") continue; juntarImagenes(v, out, prof + 1); }
}
const overrides = (leer("fotos-overrides.json", {}) || {}).fotos || {};
const porSlug = new Map();
for (const f of archivos) {
  const arr = leer(f, []);
  for (const n of Array.isArray(arr) ? arr : []) {
    if (!n || !n.slug || bajados.has(n.slug)) continue;
    const set = porSlug.get(n.slug)?.set || new Set();
    juntarImagenes(n, set);
    const titulo = typeof n.title === "object" ? n.title?.rendered : n.title;
    const web = n?.acf?.web || n?.acf?.sitio_web || n?.acf?.desarrolladora_web || porSlug.get(n.slug)?.web || "";
    porSlug.set(n.slug, { set, titulo: String(titulo || n.slug).replace(/<[^>]+>/g, ""), web });
  }
}
for (const [slug, o] of Object.entries(overrides)) {
  const e = porSlug.get(slug); if (!e) continue;
  juntarImagenes([o && o.portada, ...((o && o.galeria) || [])], e.set);
}
const fichas = [...porSlug.entries()].map(([slug, e]) => ({ slug, titulo: e.titulo, fotos: [...e.set], web: e.web }));
const caidasDoc = leer("imagenes-caidas.json", { urls: [] });
const caidasPrev = new Set(caidasDoc.urls || []);
let urls = [...new Set(fichas.flatMap((x) => x.fotos))];
// Se re-chequean también las ya marcadas (para "resucitar" las que volvieron).
if (LIMIT) urls = urls.slice(0, LIMIT);

// 2) Chequeo
const ultimoPorDominio = new Map();
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
async function turnoDominio(u) {
  let host = ""; try { host = new URL(u).host; } catch { return; }
  const ahora = Date.now(), prox = Math.max(ahora, (ultimoPorDominio.get(host) || 0) + PAUSA_DOMINIO);
  ultimoPorDominio.set(host, prox);
  if (prox > ahora) await esperar(prox - ahora);
}
async function pedir(u, method) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const r = await fetch(u, { method, redirect: "follow", signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: "image/*", ...(method === "GET" ? { Range: "bytes=0-0" } : {}) } });
    try { r.body && (await r.body.cancel()); } catch {}
    return { status: r.status, tipo: r.headers.get("content-type") || "" };
  } finally { clearTimeout(t); }
}
async function chequear(u) {
  await turnoDominio(u);
  try {
    let r = await pedir(u, "HEAD");
    if (r.status === 405 || r.status === 403 || r.status === 400) r = await pedir(u, "GET");
    if (r.status === 404 || r.status === 410) return "caida";
    if (r.status >= 200 && r.status < 300) return /^image\//i.test(r.tipo) || !r.tipo ? "ok" : (/text\/html/i.test(r.tipo) ? "caida" : "ok");
    return "dudosa"; // 403/5xx/otros: no se toca
  } catch { return "dudosa"; }
}
const res = new Map();
let i = 0;
async function worker() { while (i < urls.length) { const u = urls[i++]; res.set(u, await chequear(u)); } }
await Promise.all(Array.from({ length: CONC }, worker));

// 3) Resultados
const nuevasCaidas = [], resucitadas = [];
for (const [u, e] of res) {
  const k = norm(u);
  if (e === "caida" && !caidasPrev.has(k)) nuevasCaidas.push(k);
  if (e === "ok" && caidasPrev.has(k)) resucitadas.push(k);
}
const caidasFinal = new Set([...caidasPrev, ...nuevasCaidas]);
resucitadas.forEach((k) => caidasFinal.delete(k));

const reporte = fichas.map((x) => {
  const vivas = x.fotos.filter((u) => !caidasFinal.has(norm(u)) && res.get(u) !== "caida");
  return { slug: x.slug, titulo: x.titulo, fotosVivas: vivas.length, fotosTotales: x.fotos.length, webOficial: x.web || null };
}).filter((x) => x.fotosVivas < 6).sort((a, b) => a.fotosVivas - b.fotosVivas);

const cuenta = { ok: 0, caida: 0, dudosa: 0 };
for (const e of res.values()) cuenta[e]++;
const resumen = {
  fecha: new Date().toISOString(), modo: WRITE ? "write" : "prueba", fichas: fichas.length, urlsChequeadas: res.size,
  ...cuenta, nuevasCaidas: nuevasCaidas.length, resucitadas: resucitadas.length,
  fichasConMenosDe6: reporte.length, fichasSinFotos: reporte.filter((x) => x.fotosVivas === 0).length,
};
console.log(JSON.stringify(resumen, null, 2));

// Freno de seguridad: si de golpe "se caen" más del 15% de las URLs, probablemente es un bloqueo
// del runner (IP de GitHub) y no fotos realmente caídas → no se escribe nada.
if (res.size >= 200 && nuevasCaidas.length / res.size > 0.15) {
  console.error("ALERTA: demasiadas caídas nuevas (" + nuevasCaidas.length + "). Posible bloqueo; no se aplica nada.");
  process.exit(0);
}
if (WRITE) {
  fs.writeFileSync(path.join(DATA, "imagenes-caidas.json"), JSON.stringify({ ...caidasDoc, urls: [...caidasFinal].sort(), actualizado: resumen.fecha }, null, 1) + "\n");
  fs.writeFileSync(path.join(DATA, "fotos-reporte.json"), JSON.stringify({ resumen, fichas: reporte }, null, 1) + "\n");
  console.log("Escrito: data/imagenes-caidas.json y data/fotos-reporte.json");
}
