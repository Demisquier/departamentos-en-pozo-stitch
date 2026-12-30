// Índice de sitemaps: /sitemap.xml (la URL que ya conocen Search Console, Bing y robots.txt)
// apunta a las secciones que genera app/sitemap.js con generateSitemaps().
import { SITE } from "../../lib/constants";
import { SECCIONES } from "../sitemap";

export const revalidate = 3600;

export async function GET() {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SECCIONES.map((id) => `  <sitemap><loc>${SITE}/sitemap/${id}.xml</loc></sitemap>`).join("\n")}
  <sitemap><loc>${SITE}/video-sitemap.xml</loc></sitemap>
</sitemapindex>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
