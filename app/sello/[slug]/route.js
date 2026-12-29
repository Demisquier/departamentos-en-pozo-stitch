// Sello embebible "Publicado en Departamentos en Pozo" (SVG) para que desarrolladoras e inmobiliarias
// lo inserten en su web con un link a su ficha → backlink contextual del rubro (SEO off-page).
// Uso: /sello/{slug-ficha}.svg  ·  variante clara: ?tema=claro
// Si el slug no existe devuelve el sello genérico (nunca una imagen rota en la web del cliente).
import { getDesarrollos } from "../../../lib/wp";
import { mapDesarrollos } from "../../../lib/catalogo";

export const revalidate = 86400;

const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
const corto = (s, max) => (s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s);

export async function GET(req, { params }) {
  const slug = String(params.slug || "").replace(/\.svg$/i, "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 120);
  const claro = new URL(req.url).searchParams.get("tema") === "claro";
  let nombre = "";
  if (slug) {
    try {
      const it = mapDesarrollos(await getDesarrollos()).find((p) => p.slug === slug);
      if (it) nombre = corto(String(it.nombre || ""), 30);
    } catch (e) { /* sello genérico */ }
  }
  const bg = claro ? "#FFFFFF" : "#0C1A36", fg = claro ? "#0C1A36" : "#FFFFFF", sub = claro ? "#5B6478" : "#C9D1E0", gold = "#C9A04A";
  const linea3 = nombre ? `<text x="20" y="62" font-size="11" fill="${sub}">${esc(nombre)}</text>` : "";
  const h = nombre ? 76 : 62;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="${h}" viewBox="0 0 240 ${h}" role="img" aria-label="Publicado en Departamentos en Pozo">
<title>Publicado en Departamentos en Pozo</title>
<rect x="0.5" y="0.5" width="239" height="${h - 1}" rx="6" fill="${bg}" stroke="${claro ? "#D9DEE8" : bg}"/>
<rect x="0" y="0" width="4" height="${h}" rx="2" fill="${gold}"/>
<g font-family="Georgia, 'Times New Roman', serif">
<text x="20" y="24" font-size="10" letter-spacing="1.6" fill="${gold}" font-family="Helvetica, Arial, sans-serif" font-weight="700">PUBLICADO EN</text>
<text x="20" y="44" font-size="17" fill="${fg}">Departamentos en Pozo</text>
</g>
<g font-family="Helvetica, Arial, sans-serif">${linea3}</g>
</svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      "X-Robots-Tag": "noindex",
      "Access-Control-Allow-Origin": "*",
      "Cross-Origin-Resource-Policy": "cross-origin",
    },
  });
}
