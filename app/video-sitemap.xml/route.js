// /video-sitemap.xml — Sitemap de video (Google Video Sitemaps) para que los videos embebidos
// en /videos-de-emprendimientos-en-pozo/ y en las fichas se indexen como resultados de video.
// Cada <url> es la página que contiene el video (ficha si existe; si no, la sección de videos).
import { getVideos } from "../../lib/videos";
import { SITE } from "../../lib/constants";

export const revalidate = 86400;

const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function GET() {
  let videos = [];
  try { ({ videos } = await getVideos()); } catch { videos = []; }
  const yt = videos.filter((v) => v.platform === "youtube" && v.videoId);
  const porPagina = new Map();
  for (const v of yt) {
    const loc = `${SITE}${v.ficha || "/videos-de-emprendimientos-en-pozo/"}`;
    if (!porPagina.has(loc)) porPagina.set(loc, []);
    porPagina.get(loc).push(v);
  }
  const urls = [...porPagina.entries()].map(([loc, vs]) => `  <url>
    <loc>${esc(loc)}</loc>
${vs.slice(0, 5).map((v) => `    <video:video>
      <video:thumbnail_loc>https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg</video:thumbnail_loc>
      <video:title>${esc(v.title)}</video:title>
      <video:description>${esc(`${v.title}${v.proyecto ? ` · ${v.proyecto}` : ""}${v.dev ? ` · ${v.dev}` : ""}. Video de emprendimiento en pozo.`)}</video:description>
      <video:player_loc>https://www.youtube.com/embed/${v.videoId}</video:player_loc>
${v.fecha ? `      <video:publication_date>${esc(v.fecha)}</video:publication_date>\n` : ""}      <video:family_friendly>yes</video:family_friendly>
    </video:video>`).join("\n")}
  </url>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls}
</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, s-maxage=86400, stale-while-revalidate=3600" } });
}
