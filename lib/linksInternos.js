/** lib/linksInternos.js — Links internos sin redirecciones (crawl budget).
 *  Reescribe href internos que pasan por un 301/308 a su destino final:
 *   - mapa estático data/redirects-internos.json (espejo de next.config.js + middleware.js),
 *   - fichas de proyecto dadas de baja → landing del barrio (misma lógica que la ficha),
 *   - posts duplicados (proyectos-duplicados.json) → ficha canónica.
 *  Se aplica al contenido HTML de posts y páginas al cargarlos (lib/content.js).
 */
import fs from "node:fs";
import path from "node:path";
import { BARRIO_CATALOGO } from "./barrios";

let _map = null;
function mapa() {
  if (_map) return _map;
  try { _map = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "redirects-internos.json"), "utf8")).map || {}; } catch { _map = {}; }
  return _map;
}
let _dups = null;
function dups() {
  if (_dups) return _dups;
  try { _dups = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "proyectos-duplicados.json"), "utf8")).map || {}; } catch { _dups = {}; }
  return _dups;
}
const BARRIOS_ORD = Object.keys(BARRIO_CATALOGO).sort((x, y) => y.length - x.length);

export function barrioDeSlug(s) {
  s = String(s || "");
  return BARRIOS_ORD.find((k) => s === k || s.endsWith("-" + k) || ("-" + s + "-").includes("-" + k + "-")) || null;
}

/** Destino final de un path interno (o el mismo path si no redirige).
 *  existe(slug) → bool: si la ficha de proyecto existe (opcional). */
export function destinoFinal(p, existe) {
  if (!p || p[0] !== "/") return p;
  const [base, rest = ""] = p.split(/(?=[?#])/);
  const sin = base.replace(/\/+$/, "") || "/";
  const m = mapa();
  if (m[sin]) return m[sin] + rest;
  const d = sin.match(/^\/desarrollos-inmobiliarios\/([^/]+)$/);
  if (d) {
    const dp = dups();
    if (dp[d[1]]) return `/desarrollos-inmobiliarios/${dp[d[1]]}/` + rest;
    if (existe && !existe(d[1])) {
      const b = barrioDeSlug(d[1]);
      return (b ? `/desarrollos-inmobiliarios-en-${b}/` : "/desarrollos-inmobiliarios/") + rest;
    }
  }
  return p;
}

/** Reescribe href="..." internos (relativos o absolutos al dominio) en un HTML. */
export function reescribirLinks(html, existe) {
  if (!html || typeof html !== "string" || html.indexOf("href") < 0) return html;
  return html.replace(/href=(["'])((?:https?:\/\/(?:www\.)?departamentosenpozo\.com\.ar)?(\/[^"'#?]*)([?#][^"']*)?)\1/g, (all, q, full, p, tail = "") => {
    const to = destinoFinal(p, existe);
    if (to === p) return all;
    return `href=${q}${to}${tail}${q}`;
  });
}

/** true si el slug es origen de un redirect (no debe listarse ni enlazarse). */
export function esOrigenRedirect(slug) {
  return !!mapa()["/" + String(slug || "").replace(/^\/+|\/+$/g, "")];
}
