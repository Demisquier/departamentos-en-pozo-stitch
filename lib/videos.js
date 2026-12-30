// lib/videos.js — Fuente única de la sección /videos-de-emprendimientos-en-pozo/.
// Se actualiza sola: combina
//   1) data/reels.json (curado: videos verificados vía oEmbed), y
//   2) cualquier ficha del catálogo que tenga un video (campo video/videos/youtube/acf.video
//      o un link de YouTube/Vimeo en su contenido).
// Cuando se publica o se actualiza una ficha con video, aparece acá en el próximo build sin
// tocar reels.json. Los proyectos dados de baja (proyectos-bajados.json) quedan afuera
// porque getDesarrollos() ya los filtra.
import { getDesarrollos } from "./content";
import reelsData from "../data/reels.json";
import autoData from "../data/videos-auto.json";
import canalesData from "../data/youtube-canales.json";

const YT = /(?:youtube\.com\/(?:watch\?(?:[^"'\s]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i;

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const plano = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const tituloDe = (p) => plano(p?.title?.rendered || p?.title || "").replace(/&#8211;|&#8212;/g, "—");

// Barrio de la ficha: último tramo del título "Proyecto — Barrio" o el slug.
function barrioDe(p) {
  const t = tituloDe(p);
  const parte = t.includes("—") ? t.split("—").pop() : "";
  return norm(parte).replace(/\s+/g, "-") || "otros";
}

// Todos los IDs de YouTube que aparezcan en los campos de video o en el contenido de la ficha.
function videosDeFicha(p) {
  const fuentes = [p?.video, p?.videos, p?.youtube, p?.acf?.video, p?.acf?.videos, p?.acf?.youtube, p?.acf?.tour, p?.content?.rendered];
  const ids = new Set();
  for (const f of fuentes) {
    const s = typeof f === "string" ? f : f ? JSON.stringify(f) : "";
    if (!s) continue;
    const re = new RegExp(YT.source, "gi");
    let m;
    while ((m = re.exec(s))) ids.add(m[1]);
  }
  return [...ids];
}


// ---- YouTube RSS (canales oficiales de desarrolladoras) ----
// Se lee en el servidor con revalidación diaria: un video nuevo de un canal listado aparece
// solo, sin deploy. Únicamente se suman videos cuyo título nombra un proyecto del catálogo
// (así no entran videos institucionales o de obras que no publicamos).
const RSS_TIMEOUT = 4000;
async function conTimeout(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), RSS_TIMEOUT);
  try { return await fetch(url, { ...opts, signal: ctrl.signal, next: { revalidate: 86400 } }); }
  finally { clearTimeout(t); }
}
async function channelIdDe(c) {
  if (c.channelId) return c.channelId;
  if (!c.handle) return null;
  try {
    const r = await conTimeout(`https://www.youtube.com/@${encodeURIComponent(c.handle)}`);
    if (!r.ok) return null;
    const m = (await r.text()).match(/"(?:channelId|externalId)":"(UC[\w-]{22})"/);
    return m ? m[1] : null;
  } catch { return null; }
}
function parseRss(xml) {
  const out = [];
  for (const e of String(xml).split("<entry>").slice(1)) {
    const id = (e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1];
    const title = (e.match(/<title>([^<]*)<\/title>/) || [])[1];
    const pub = (e.match(/<published>([^<]*)<\/published>/) || [])[1];
    if (id && title) out.push({ videoId: id, title: title.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'"), fecha: (pub || "").slice(0, 10) || null });
  }
  return out;
}
export async function videosDeCanales() {
  const canales = Array.isArray(canalesData?.canales) ? canalesData.canales : [];
  if (process.env.VIDEOS_RSS === "0" || !canales.length) return [];
  const res = await Promise.all(canales.map(async (c) => {
    try {
      const id = await channelIdDe(c);
      if (!id) return [];
      const r = await conTimeout(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`);
      if (!r.ok) return [];
      return parseRss(await r.text()).map((v) => ({ ...v, dev: c.dev, canal: id }));
    } catch { return []; }
  }));
  return res.flat();
}

// Empareja un video (título) con una ficha del catálogo por nombre de proyecto.
function matchFicha(titulo, fichasIdx) {
  const t = " " + norm(titulo) + " ";
  let mejor = null;
  for (const [nombre, p] of fichasIdx) {
    if (nombre.length < 6) continue;
    if (t.includes(" " + nombre + " ") && (!mejor || nombre.length > mejor[0].length)) mejor = [nombre, p];
  }
  return mejor ? mejor[1] : null;
}

// Videos de un proyecto para la ficha (solo fuentes estáticas: reels + snapshot; sin red en build).
export function videosDeProyecto(slug, nombre) {
  const n = norm(nombre);
  const todos = [...(reelsData?.reels || []), ...(autoData?.videos || [])];
  return todos.filter((v) => v?.videoId && v.platform !== "instagram" && v.platform !== "tiktok" && (
    (v.ficha && v.ficha.includes(`/${slug}/`)) || v.proyectoSlug === slug || (n.length >= 6 && norm(v.proyecto || "") === n)
  )).slice(0, 2);
}

export async function getVideos() {
  const curados = Array.isArray(reelsData?.reels) ? reelsData.reels : [];
  let fichas = [];
  try { fichas = (await getDesarrollos(5000)) || []; } catch { fichas = []; }

  // Índice nombre → ficha, para enlazar cada video curado con su ficha (lead) cuando existe.
  const porNombre = new Map();
  for (const p of fichas) {
    const nombre = norm(tituloDe(p).split("—")[0]);
    if (nombre.length >= 4 && !porNombre.has(nombre)) porNombre.set(nombre, p);
  }

  const out = new Map();
  curados.forEach((r, i) => {
    if (!r?.videoId) return;
    const k = norm(r.proyecto).replace(/\s+/g, "-");
    const f = !k ? null : porNombre.get(norm(r.proyecto)) || fichas.find((p) => p?.slug === k || (k.length > 5 && p?.slug?.startsWith(k + "-")));
    out.set(r.videoId, {
      ...r,
      fecha: r.fecha || reelsData?._actualizado || null,
      ficha: r.ficha || (f ? `/desarrollos-inmobiliarios/${f.slug}/` : null),
      _orden: i,
    });
  });

  // Videos de canales oficiales: snapshot (data/videos-auto.json) + RSS en vivo.
  let enVivo = [];
  try { enVivo = await videosDeCanales(); } catch { enVivo = []; }
  const auto = [...(Array.isArray(autoData?.videos) ? autoData.videos : []), ...enVivo];
  for (const v of auto) {
    if (!v?.videoId || out.has(v.videoId)) continue;
    const f = v.proyectoSlug ? fichas.find((p) => p?.slug === v.proyectoSlug) : matchFicha(v.title, porNombre);
    if (!f) continue; // solo videos de proyectos publicados
    const nombre = tituloDe(f).split("—")[0].trim();
    out.set(v.videoId, {
      platform: "youtube",
      videoId: v.videoId,
      url: `https://www.youtube.com/watch?v=${v.videoId}`,
      title: v.title,
      barrio: barrioDe(f),
      proyecto: nombre,
      dev: v.dev || plano(f?.acf?.desarrolladora || ""),
      ficha: `/desarrollos-inmobiliarios/${f.slug}/`,
      fecha: v.fecha || null,
      fuente: "canal-oficial",
      _orden: 5000,
    });
  }

  for (const p of fichas) {
    if (p?.status && p.status !== "publish") continue;
    const ids = videosDeFicha(p);
    if (!ids.length) continue;
    const nombre = tituloDe(p).split("—")[0].trim();
    const dev = plano(p?.acf?.desarrolladora || "");
    for (const id of ids) {
      if (out.has(id)) { const v = out.get(id); if (!v.ficha) v.ficha = `/desarrollos-inmobiliarios/${p.slug}/`; continue; }
      out.set(id, {
        platform: "youtube",
        videoId: id,
        url: `https://www.youtube.com/watch?v=${id}`,
        title: `${nombre} — video del proyecto`,
        barrio: barrioDe(p),
        proyecto: nombre,
        dev,
        ficha: `/desarrollos-inmobiliarios/${p.slug}/`,
        fecha: (p.modified || p.date || "").slice(0, 10) || null,
        _orden: 10000,
      });
    }
  }

  // Más recientes primero; sin fecha, se respeta el orden curado.
  const lista = [...out.values()].sort((a, b) => {
    const fa = a.fecha || "", fb = b.fecha || "";
    if (fa !== fb) return fb.localeCompare(fa);
    return a._orden - b._orden;
  });
  const hoy = enVivo.length ? new Date().toISOString().slice(0, 10) : "";
  const actualizado = lista.reduce((m, v) => (v.fecha && v.fecha > m ? v.fecha : m), [reelsData?._actualizado || "", autoData?._actualizado || "", hoy].sort().pop());
  return { videos: lista.map(({ _orden, ...v }) => v), actualizado: actualizado || null };
}
