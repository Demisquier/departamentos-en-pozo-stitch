// lib/indexnow.js — Avisa a Bing (y Yandex/Seznam/Naver vía IndexNow) qué URLs cambiaron.
// Por qué: la búsqueda de ChatGPT/Copilot usa el índice de Bing → indexar rápido = aparecer antes en IA.
// Cómo: lee nuestro sitemap.xml y manda las URLs a api.indexnow.org. La clave es pública por diseño
// (se valida con el archivo /public/<KEY>.txt), así que no es un secreto.
import { SITE } from "./constants";

export const INDEXNOW_KEY = "8e15a6b05a538905c04decc85b80c398";
const HOST = new URL(SITE).host;

async function urlsDelSitemap() {
  const r = await fetch(`${SITE}/sitemap.xml`, { cache: "no-store" });
  const xml = await r.text();
  const out = [];
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = (m[1].match(/<loc>([^<]+)<\/loc>/) || [])[1];
    const lm = (m[1].match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1];
    if (loc) out.push({ loc: loc.trim(), lastmod: lm ? Date.parse(lm) : 0 });
  }
  return out;
}

// todas=true → manda el sitemap completo (primera vez / manual).
// todas=false → solo fichas y guías modificadas en las últimas `horas` (las páginas fijas
// declaran lastmod=hoy siempre, por eso se filtran por ruta).
export async function pingIndexNow({ todas = false, horas = 48 } = {}) {
  const all = await urlsDelSitemap();
  const desde = Date.now() - horas * 3600e3;
  const lista = todas
    ? all.map((u) => u.loc)
    : all
        .filter((u) => u.lastmod >= desde && !/\/(desarrollos-inmobiliarios-en-|mejores-inmobiliarias-en-|category\/)/.test(u.loc))
        .filter((u) => /\/desarrollos-inmobiliarios\/[^/]+\/$/.test(u.loc) || !/^https?:\/\/[^/]+\/[^/]+\/[^/]+\//.test(u.loc))
        .map((u) => u.loc);
  const urls = [...new Set(lista)].slice(0, 10000);
  if (!urls.length) return { ok: true, enviadas: 0 };
  // Bing directo primero (es el que nos importa); si falla, el endpoint compartido. Devolvemos el
  // cuerpo de error para diagnosticar (403 = clave no validada todavía, 422 = URLs de otro host).
  const body = JSON.stringify({ host: HOST, key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList: urls });
  const intentos = [];
  for (const ep of ["https://www.bing.com/indexnow", "https://api.indexnow.org/indexnow"]) {
    const r = await fetch(ep, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body });
    const ok = r.status === 200 || r.status === 202;
    intentos.push({ ep, status: r.status, detalle: ok ? "" : (await r.text().catch(() => "")).slice(0, 200) });
    if (ok) return { ok: true, status: r.status, enviadas: urls.length, totalSitemap: all.length, intentos };
  }
  return { ok: false, enviadas: 0, totalSitemap: all.length, intentos };
}
