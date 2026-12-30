#!/usr/bin/env node
// scripts/actualizar-videos.mjs — Refresca data/videos-auto.json desde los canales oficiales
// de YouTube de las desarrolladoras (data/youtube-canales.json).
//
// Por qué existe si el sitio ya lee los RSS en vivo: deja un snapshot versionado (respaldo si
// YouTube no responde) y permite descubrir canales nuevos desde los sitios oficiales.
//
// Uso (desde la carpeta del repo o de SUBIR-A-GITHUB, en la Mac — necesita internet):
//   node scripts/actualizar-videos.mjs                 # dry-run: muestra qué sumaría
//   node scripts/actualizar-videos.mjs --write         # escribe data/videos-auto.json
//   node scripts/actualizar-videos.mjs --descubrir     # además busca links de YouTube en los
//                                                      # sitios oficiales de desarrolladoras y
//                                                      # propone canales nuevos (no los agrega solo)
// Reglas: solo RSS público de YouTube y sitios oficiales; ritmo ~1 req/seg; nada de portales.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");
const args = new Set(process.argv.slice(2));
const WRITE = args.has("--write");
const DESCUBRIR = args.has("--descubrir");
const UA = "Mozilla/5.0 (compatible; DepartamentosEnPozoBot/1.0; +https://departamentosenpozo.com.ar/equipo-editorial/)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const leer = (f, def) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); } catch { return def; } };
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

// Catálogo: nombres de proyecto → slug (desarrollo.json + desarrollo-extra*.json).
function catalogo() {
  const files = fs.readdirSync(DATA).filter((f) => /^desarrollo(-extra(-\d+)?)?\.json$/.test(f));
  const bajados = new Set((leer("proyectos-bajados.json", []) || []).map((x) => (typeof x === "string" ? x : x?.slug)));
  const idx = new Map();
  for (const f of files) {
    for (const p of leer(f, []) || []) {
      if (!p?.slug || bajados.has(p.slug)) continue;
      const t = String(p?.title?.rendered || p?.title || "").replace(/<[^>]+>/g, "").split(/—|&#8212;|&#8211;/)[0];
      const n = norm(t);
      if (n.length >= 6 && !idx.has(n)) idx.set(n, p.slug);
    }
  }
  return idx;
}
function match(titulo, idx) {
  const t = " " + norm(titulo) + " ";
  let best = null;
  for (const [n, slug] of idx) if (t.includes(" " + n + " ") && (!best || n.length > best[0].length)) best = [n, slug];
  return best ? best[1] : null;
}

async function channelId(c) {
  if (c.channelId) return c.channelId;
  if (!c.handle) return null;
  const html = await get(`https://www.youtube.com/@${encodeURIComponent(c.handle)}`);
  return (html.match(/"(?:channelId|externalId)":"(UC[\w-]{22})"/) || [])[1] || null;
}
function parseRss(xml) {
  return String(xml).split("<entry>").slice(1).map((e) => ({
    videoId: (e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1],
    title: ((e.match(/<title>([^<]*)<\/title>/) || [])[1] || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'"),
    fecha: ((e.match(/<published>([^<]*)<\/published>/) || [])[1] || "").slice(0, 10) || null,
  })).filter((v) => v.videoId && v.title);
}

async function descubrirCanales(conocidos) {
  const devs = leer("desarrolladora.json", []) || [];
  const propuestas = [];
  for (const d of devs) {
    const web = d?.meta?.dev_web;
    const nombre = String(d?.title?.rendered || "").replace(/&#038;/g, "&");
    if (!web || conocidos.has(norm(nombre))) continue;
    try {
      const html = await get(web);
      const m = html.match(/youtube\.com\/(channel\/UC[\w-]{22}|@[\w.-]+)/);
      if (m) propuestas.push(m[1].startsWith("channel/") ? { dev: nombre, channelId: m[1].slice(8), fuente: web } : { dev: nombre, handle: m[1].slice(1), fuente: web });
    } catch {}
    await sleep(1000);
  }
  return propuestas;
}

async function main() {
  const conf = leer("youtube-canales.json", { canales: [] });
  const idx = catalogo();
  const previo = leer("videos-auto.json", { videos: [] });
  const porId = new Map((previo.videos || []).map((v) => [v.videoId, v]));
  let nuevos = 0, revisados = 0, errores = 0;

  for (const c of conf.canales || []) {
    try {
      const id = await channelId(c);
      if (!id) { errores++; console.warn(`sin channelId: ${c.dev}`); continue; }
      const vids = parseRss(await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`));
      for (const v of vids) {
        revisados++;
        const slug = match(v.title, idx);
        if (!slug) continue;
        if (!porId.has(v.videoId)) nuevos++;
        porId.set(v.videoId, { platform: "youtube", ...v, dev: c.dev, canal: id, proyectoSlug: slug });
      }
    } catch (e) { errores++; console.warn(`${c.dev}: ${e.message}`); }
    await sleep(1000);
  }

  // Quita videos cuyo proyecto se dio de baja del catálogo.
  const slugs = new Set(idx.values());
  const videos = [...porId.values()].filter((v) => slugs.has(v.proyectoSlug)).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const resumen = { canales: (conf.canales || []).length, revisados, conProyecto: videos.length, nuevos, errores };

  if (DESCUBRIR) {
    const propuestas = await descubrirCanales(new Set((conf.canales || []).map((c) => norm(c.dev))));
    resumen.canalesPropuestos = propuestas;
    console.log("Canales encontrados en sitios oficiales (revisar y sumar a data/youtube-canales.json):");
    console.log(JSON.stringify(propuestas, null, 2));
  }

  if (WRITE) {
    const out = { ...previo, _actualizado: new Date().toISOString().slice(0, 10), videos };
    fs.writeFileSync(path.join(DATA, "videos-auto.json"), JSON.stringify(out, null, 1) + "\n");
  }
  console.log(JSON.stringify(resumen, null, 2));
  if (!WRITE) console.log("(dry-run: agregá --write para guardar)");
}

main().catch((e) => { console.error(e); process.exit(1); });
