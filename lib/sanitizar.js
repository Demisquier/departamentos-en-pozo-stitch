// lib/sanitizar.js — Saneo de HTML de terceros (WordPress / scraping de webs de desarrolladoras)
// antes de renderizarlo con dangerouslySetInnerHTML.
//
// Sin dependencias (funciona en server components y en client components).
// Estrategia allowlist: sólo pasan los tags y atributos listados; todo lo demás se descarta.
//  - <script>, <iframe>, <object>, <embed>, <form>, <svg>, <math>, <template>, <noscript>: se eliminan CON su contenido.
//  - <style> y style="": se conservan sin expression()/url(javascript:)/@import (el contenido de WP los usa).
//  - Atributos on*, srcdoc, formaction, etc.: se eliminan.
//  - href/src: sólo http(s), mailto, tel, rutas relativas y anclas (#). javascript:, data:, vbscript: → se eliminan.
//  - Links externos: se fuerza rel="noopener noreferrer" cuando hay target.
// sanitizarInline(): para títulos/nombres (sólo formato inline).

const BLOQUE_PELIGROSO = /<(script|iframe|object|embed|form|svg|math|template|noscript|textarea|select|button|frameset|frame|applet|base|link|meta)\b[\s\S]*?(<\/\1\s*>|$)/gi;
const AUTOCIERRE_PELIGROSO = /<(script|iframe|object|embed|link|meta|base|input|frame)\b[^>]*\/?>/gi;

const TAGS_BLOQUE = new Set([
  "p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "dl", "dt", "dd",
  "blockquote", "pre", "code", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption",
  "figure", "figcaption", "img", "div", "section", "article", "aside", "header", "footer",
  "details", "summary", "a", "strong", "b", "em", "i", "u", "s", "small", "sup", "sub", "span",
  "mark", "abbr", "cite", "q", "time",
]);
const TAGS_INLINE = new Set(["strong", "b", "em", "i", "u", "small", "sup", "sub", "span", "mark", "br"]);

const ATTRS = {
  "*": new Set(["class", "id", "title", "lang", "dir", "aria-label", "aria-hidden", "role", "style"]),
  a: new Set(["href", "target", "rel", "name"]),
  img: new Set(["src", "alt", "width", "height", "loading", "decoding", "srcset", "sizes"]),
  td: new Set(["colspan", "rowspan", "align"]), th: new Set(["colspan", "rowspan", "align", "scope"]),
  ol: new Set(["start", "type", "reversed"]), li: new Set(["value"]), time: new Set(["datetime"]),
  abbr: new Set(["title"]), q: new Set(["cite"]), blockquote: new Set(["cite"]), details: new Set(["open"]),
};

function decodificarEntidades(v) {
  return String(v || "")
    .replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32))
    .replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(parseInt(d, 10) || 32))
    .replace(/&(colon|tab|newline|nbsp);?/gi, (_, n) => ({ colon: ":", tab: "\t", newline: "\n", nbsp: " " }[n.toLowerCase()]));
}

function urlSegura(v) {
  const s = decodificarEntidades(v).replace(/[\u0000-\u001F\u007F\s]+/g, "").toLowerCase();
  if (!s) return false;
  if (/^(https?:|mailto:|tel:)/.test(s)) return true;
  if (/^[a-z][a-z0-9+.-]*:/.test(s)) return false; // javascript:, data:, vbscript:, etc.
  return true; // relativa, /ruta, #ancla, ?query
}

/** CSS: fuera expression(), behavior, -moz-binding, @import, url(javascript:/data:), </style>. */
function cssSeguro(css) {
  let c = String(css || "");
  if (/expression\s*\(|behavior\s*:|-moz-binding|javascript:|vbscript:|@import|<\/?\s*style/i.test(c)) {
    c = c.replace(/expression\s*\([^)]*\)/gi, "").replace(/(behavior|-moz-binding)\s*:[^;]*;?/gi, "")
      .replace(/@import[^;]*;?/gi, "").replace(/url\s*\(\s*['"]?\s*(javascript|vbscript|data):[^)]*\)/gi, "none")
      .replace(/<\/?\s*style[^>]*>/gi, "");
    if (/javascript:|vbscript:|expression\s*\(/i.test(c)) return "";
  }
  return c.trim();
}

function escAttr(v) {
  return String(v).replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z]+);)/gi, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function limpiarAtributos(tag, rawAttrs) {
  const permitidos = ATTRS[tag];
  const out = [];
  let tieneTarget = false;
  const re = /([^\s=\/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(rawAttrs))) {
    const nombre = m[1].toLowerCase();
    const valor = m[2] != null ? m[2] : m[3] != null ? m[3] : m[4] != null ? m[4] : "";
    if (nombre.startsWith("on")) continue;
    if (!(ATTRS["*"].has(nombre) || (permitidos && permitidos.has(nombre)) || nombre.startsWith("data-"))) continue;
    if ((nombre === "href" || nombre === "src" || nombre === "cite") && !urlSegura(valor)) continue;
    if (nombre === "style") { const css = cssSeguro(decodificarEntidades(valor)); if (!css) continue; out.push(`style="${escAttr(css)}"`); continue; }
    if (nombre === "srcset" && /javascript:|data:/i.test(valor)) continue;
    if (nombre === "target") { tieneTarget = true; if (!/^_(blank|self)$/.test(valor)) continue; }
    if (nombre === "rel") continue; // lo recalculamos
    out.push(`${nombre}="${escAttr(valor)}"`);
  }
  if (tag === "a" && tieneTarget) out.push('rel="noopener noreferrer"');
  return out.length ? " " + out.join(" ") : "";
}

function sanear(html, permitidos, permitirStyle) {
  if (html == null) return "";
  let s = String(html);
  // <style>: en contenido se conservan (saneados); en inline se eliminan
  const estilos = [];
  s = s.replace(/<style\b[^>]*>([\s\S]*?)(<\/style\s*>|$)/gi, (_, css) => {
    if (!permitirStyle) return "";
    const ok = cssSeguro(css);
    if (!ok) return "";
    estilos.push(ok.replace(/<\//g, "<\\/"));
    return `\u0000STYLE${estilos.length - 1}\u0000`;
  });
  // comentarios y CDATA (pueden esconder payloads en navegadores viejos)
  s = s.replace(/<!--[\s\S]*?-->/g, "").replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "").replace(/<!(doctype|DOCTYPE)[^>]*>/g, "");
  // bloques peligrosos completos (repetimos por anidamiento)
  for (let i = 0; i < 3; i++) s = s.replace(BLOQUE_PELIGROSO, "");
  s = s.replace(AUTOCIERRE_PELIGROSO, "");
  // tags restantes: allowlist
  s = s.replace(/<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g, (todo, cierre, nombre, attrs) => {
    const tag = nombre.toLowerCase();
    if (!permitidos.has(tag)) return "";
    if (cierre) return `</${tag}>`;
    const autocierre = /\/\s*$/.test(attrs) || tag === "br" || tag === "hr" || tag === "img";
    return `<${tag}${limpiarAtributos(tag, attrs.replace(/\/\s*$/, ""))}${autocierre ? " /" : ""}>`;
  });
  // "<" sueltos que no forman un tag válido
  s = s.replace(/<(?![a-zA-Z\/])/g, "&lt;");
  s = s.replace(/\u0000STYLE(\d+)\u0000/g, (_, i) => `<style>${estilos[Number(i)]}</style>`);
  return s;
}

/** HTML de contenido (posts, descripciones, guías). */
export function sanitizarHtml(html) { return sanear(html, TAGS_BLOQUE, true); }

/** Títulos, nombres, breadcrumbs: sólo formato inline. */
export function sanitizarInline(html) { return sanear(html, TAGS_INLINE, false); }

/** Atajo para JSX: dangerouslySetInnerHTML={html(x)} */
export const html = (x) => ({ __html: sanitizarHtml(x) });
export const inline = (x) => ({ __html: sanitizarInline(x) });
