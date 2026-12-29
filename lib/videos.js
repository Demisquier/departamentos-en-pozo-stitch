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
  const actualizado = lista.reduce((m, v) => (v.fecha && v.fecha > m ? v.fecha : m), reelsData?._actualizado || "");
  return { videos: lista.map(({ _orden, ...v }) => v), actualizado: actualizado || null };
}
