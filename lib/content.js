/** lib/content.js — Capa de datos (lectura local del repo).
 *  El contenido vive 100% en /data/*.json dentro del repo (congelado desde WordPress
 *  con export_wp.py). WordPress fue ELIMINADO: no queda ningún camino de red. Cada
 *  getter LEE LOCAL y devuelve la misma forma de salida que antes → páginas/URLs/SEO 1:1.
 *
 *  Este módulo agrupa: lectura+cache de data/*.json, los getters de contenido
 *  (posts/páginas/desarrollos/desarrolladoras/inmobiliarias/categorías), la
 *  normalización de entidades (mapDev/mapInmo) y los helpers de presentación de
 *  contenido (imágenes locales, TOC, tiempo de lectura, relacionados, breadcrumb).
 */
import fs from "node:fs";
import path from "node:path";
import { DESTACADOS_IDS } from "./constants";
import { stripHtml, slugifyHeading } from "./format";
import { generarDescripcion } from "./descripcion-auto";
import { reescribirLinks, esOrigenRedirect } from "./linksInternos";

// Hosts que bloquean el proxy de imágenes (weserv) pero sirven bien directo: se usan sin proxy.
const SIN_PROXY = /^(?:https?:\/\/)?(?:(?:www\.)?argenprop\.com|api\.wbsuite\.app|images\.weserv\.nl)\//i;

// ---- Lectura local (repo/data/*.json) con cache ----
const _cache = {};
// Proyectos dados de baja a pedido del titular: nunca se publican hasta pedido explícito.
let _bj = null;
function _bajados() {
  if (_bj) return _bj;
  try { _bj = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "proyectos-bajados.json"), "utf8")); } catch { _bj = {}; }
  _bj.slugs = _bj.slugs || {}; _bj.inmobiliarias = _bj.inmobiliarias || [];
  try { _bj.dups = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "proyectos-duplicados.json"), "utf8")).map || {}; } catch { _bj.dups = {}; }
  return _bj;
}
function loadData(name) {
  if (name in _cache) return _cache[name];
  let val = null;
  try {
    const p = path.join(process.cwd(), "data", `${name}.json`);
    const raw = fs.readFileSync(p, "utf8");
    val = JSON.parse(raw);
  } catch (e) {
    val = null; // el data file no existe todavía → devolvemos vacío
  }
  // Landings de inmobiliarias dadas de baja junto con su único proyecto.
  if ((name === "inmobiliaria" || name === "inmobiliaria-extra") && Array.isArray(val)) {
    const bj = _bajados();
    val = val.filter((d) => !bj.inmobiliarias.includes(d.slug) && !bj.slugs[(d.meta && d.meta.inm_proyectos_slug) || ""]);
  }
  // Guias extra: posts-extra.json se concatena a posts (archivo aparte porque posts.json
  // ya pesa mas de 1MB y no se puede editar/subir entero por el editor web de GitHub).
  if (name === "posts") {
    try {
      const extra = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "posts-extra.json"), "utf8"));
      if (Array.isArray(extra) && extra.length) val = [...(Array.isArray(val) ? val : []), ...extra];
    } catch {}
    // Guías-novedad (10 notas de actualidad de mercado): archivo aparte (mismo patrón).
    try {
      const nov = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "posts-novedades.json"), "utf8"));
      if (Array.isArray(nov) && nov.length) val = [...(Array.isArray(val) ? val : []), ...nov];
    } catch {}
    // Pillar "que es un departamento en pozo": archivo aparte (mismo motivo que posts-extra).
    try {
      const pillar = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "posts-pillar.json"), "utf8"));
      if (Array.isArray(pillar) && pillar.length) val = [...(Array.isArray(val) ? val : []), ...pillar];
    } catch {}
    // Guías de inversión por barrio (archivo aparte, mismo patrón).
    try {
      const gb = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "posts-guias-barrio.json"), "utf8"));
      if (Array.isArray(gb) && gb.length) val = [...(Array.isArray(val) ? val : []), ...gb];
    } catch {}
    // Answer-first (AEO): antepone un <p class="lead"> con la respuesta directa a guías top
    // por slug, para que ChatGPT/Claude/Gemini citen esa respuesta. Solo si aún no tiene lead.
    try {
      const aeo = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "posts-aeo-overrides.json"), "utf8"));
      if (aeo && typeof aeo === "object" && Array.isArray(val)) {
        for (const p of val) {
          const lead = p && aeo[p.slug];
          if (lead && p.content && typeof p.content.rendered === "string" && !/class="lead"/.test(p.content.rendered.slice(0, 200))) {
            p.content = { ...p.content, rendered: lead + p.content.rendered };
          }
        }
      }
    } catch {}
    // Answer-first (GEO) para TODAS las guías sin lead: usa la bajada propia (excerpt) como
    // respuesta en 1–2 frases arriba del texto, salvo que ya esté repetida al inicio.
    try {
      if (Array.isArray(val)) {
        const plano = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
        for (const p of val) {
          if (!p || !p.content || typeof p.content.rendered !== "string") continue;
          // El H1 lo pone la plantilla: un <h1> dentro del cuerpo pasa a <h2> (un solo H1 por página).
          if (/<h1[\s>]/i.test(p.content.rendered)) p.content = { ...p.content, rendered: p.content.rendered.replace(/<h1(\s|>)/gi, "<h2$1").replace(/<\/h1>/gi, "</h2>") };
          if (/class="lead"/.test(p.content.rendered.slice(0, 300))) continue;
          let ex = plano(p.excerpt && p.excerpt.rendered).replace(/\s*\[(?:…|&hellip;|\.\.\.)\]\s*$/, "").replace(/(?:…|\.\.\.)$/, "").trim();
          if (ex.length < 60) continue;
          if (ex.length > 300) ex = ex.slice(0, 297).replace(/\s+\S*$/, "") + "…";
          const inicio = plano(p.content.rendered.slice(0, 1500)).slice(0, 400);
          if (inicio.includes(ex.slice(0, 60))) continue;
          p.content = { ...p.content, rendered: `<p class="lead">${ex.replace(/</g, "&lt;")}</p>` + p.content.rendered };
        }
      }
    } catch {}
    // Title/description de CTR por slug (Search Console): no cambia el H1 ni el contenido.
    try {
      const seo = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "posts-seo-overrides.json"), "utf8"));
      if (Array.isArray(val)) for (const p of val) { const o = p && seo[p.slug]; if (o) { if (o.title) p._seoTitle = o.title; if (o.description) p._seoDesc = o.description; } }
    } catch {}
    // Patch legal puntual (auditoría): reformular una cifra que sonaba a promesa de retorno.
    try {
      for (const p of val) {
        if (p && p.slug === "precio-cierre-m2-caba-abril-2026-inversor-pozo" && p.content && typeof p.content.rendered === "string") {
          p.content = { ...p.content, rendered: p.content.rendered.replace(/el upside esperado al recibir es 22-39\s*%/gi, "el diferencial teórico pozo→entrega rondaría 22-39 % en este ejemplo ilustrativo, sin garantía de resultado") };
        }
      }
    } catch {}
    // Imagen destacada por slug (post-images.json): fotos con licencia (Pexels/CC0) +
    // credito con link. Reemplaza la imagen de las guias sin foto y de las que tenian mal
    // aspecto. Se inyecta en _embedded (featuredImage la rutea por weserv) y en meta (credito).
    try {
      const pimg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "post-images.json"), "utf8"));
      if (Array.isArray(val)) {
        for (const p of val) {
          const ov = pimg[p && p.slug];
          if (ov && ov.url) {
            p._embedded = p._embedded || {};
            p._embedded["wp:featuredmedia"] = [{ source_url: ov.url }];
            p.meta = { ...(p.meta || {}), image_credit: ov.credit || "", image_credit_url: ov.credit_url || "" };
          }
        }
      }
    } catch {}
  }
  // Desarrollos extra: desarrollo-extra.json se concatena a "desarrollo" (archivo aparte
  // porque desarrollo.json ya pesa ~800KB y no se puede editar/subir entero por el editor web).
  if (name === "desarrollo") {
    try {
      const dx = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra.json"), "utf8"));
      if (Array.isArray(dx) && dx.length) val = [...(Array.isArray(val) ? val : []), ...dx];
      const dx2 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-2.json"), "utf8"));
      if (Array.isArray(dx2) && dx2.length) val = [...(Array.isArray(val) ? val : []), ...dx2];
      const dx3 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-3.json"), "utf8"));
      if (Array.isArray(dx3) && dx3.length) val = [...(Array.isArray(val) ? val : []), ...dx3];
      const dx4 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-4.json"), "utf8"));
      if (Array.isArray(dx4) && dx4.length) val = [...(Array.isArray(val) ? val : []), ...dx4];
      const dx5 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-5.json"), "utf8"));
      if (Array.isArray(dx5) && dx5.length) val = [...(Array.isArray(val) ? val : []), ...dx5];
      const dx6 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-6.json"), "utf8"));
      if (Array.isArray(dx6) && dx6.length) val = [...(Array.isArray(val) ? val : []), ...dx6];
      const dx7 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-7.json"), "utf8"));
      if (Array.isArray(dx7) && dx7.length) val = [...(Array.isArray(val) ? val : []), ...dx7];
      const dx8 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-8.json"), "utf8"));
      if (Array.isArray(dx8) && dx8.length) val = [...(Array.isArray(val) ? val : []), ...dx8];
      const dx9 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-9.json"), "utf8"));
      if (Array.isArray(dx9) && dx9.length) val = [...(Array.isArray(val) ? val : []), ...dx9];
      const dx10 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-10.json"), "utf8"));
      if (Array.isArray(dx10) && dx10.length) val = [...(Array.isArray(val) ? val : []), ...dx10];
      const dx11 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-11.json"), "utf8"));
      if (Array.isArray(dx11) && dx11.length) val = [...(Array.isArray(val) ? val : []), ...dx11];
      const dx12 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-12.json"), "utf8"));
      if (Array.isArray(dx12) && dx12.length) val = [...(Array.isArray(val) ? val : []), ...dx12];
    } catch {}
    // Altas pedidas por la propia desarrolladora (datos confirmados por escrito). Try aparte: si el
    // archivo falta, no afecta al resto del catálogo.
    try {
      const dx13 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-13.json"), "utf8"));
      if (Array.isArray(dx13) && dx13.length) val = [...(Array.isArray(val) ? val : []), ...dx13];
    } catch {}
    // Altas desde la web oficial de la desarrolladora (Daimar, Estudio Kohon · dic-2026).
    try {
      const dx14 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-14.json"), "utf8"));
      if (Array.isArray(dx14) && dx14.length) val = [...(Array.isArray(val) ? val : []), ...dx14];
    } catch {}
    // Altas desde webs oficiales (EVO, Brothers · dic-2026).
    try {
      const dx15 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-15.json"), "utf8"));
      if (Array.isArray(dx15) && dx15.length) val = [...(Array.isArray(val) ? val : []), ...dx15];
    } catch {}
    // Altas desde webs oficiales (Grupo Masri · dic-2026).
    try {
      const dx16 = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-extra-16.json"), "utf8"));
      if (Array.isArray(dx16) && dx16.length) val = [...(Array.isArray(val) ? val : []), ...dx16];
    } catch {}
    // EXCLUIR portales/agregadores (Mudafy es un portal, no una desarrolladora): sus fichas
    // son re-publicaciones y no deben rutear leads ni figurar en el catalogo.
    if (Array.isArray(val)) {
      val = val.filter(function (n) {
        if (n.slug === "constituyentes-3309-agronomia" || n.slug === "unico-cordoba-recoleta") return false;
        if (_bajados().slugs[n.slug]) return false; // baja a pedido del titular (data/proyectos-bajados.json)
        if (_bajados().dups[n.slug]) return false;  // ficha duplicada → redirige a la canónica (data/proyectos-duplicados.json)
        var s = (((n.acf && n.acf.comercializadora) || "") + " " + ((n.acf && n.acf.desarrolladora) || "")).toLowerCase();
        return s.indexOf("mudafy") === -1;
      });
      // Dedup por slug: el mismo proyecto cargado en dos archivos aparecía 2 veces en los
      // listados. Nos quedamos con la versión más completa (imagen, precio, dev, texto).
      const _score = (n) => { const a = n.acf || {}; return (n._embedded && n._embedded["wp:featuredmedia"] ? 4 : 0) + (a.precio_desde ? 2 : 0) + (a.desarrolladora ? 2 : 0) + (a.comercializadora ? 1 : 0) + Math.min(3, ((n.content && n.content.rendered) || "").length / 600); };
      const _best = new Map();
      let _ovIds = {};
      try { _ovIds = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-overrides.json"), "utf8")); } catch {}
      for (const n of val) { const prev = _best.get(n.slug); if (!prev || _score(n) + (_ovIds[n.id] ? 5 : 0) > _score(prev) + (_ovIds[prev.id] ? 5 : 0)) _best.set(n.slug, n); }
      // Completar lo que le falte a la versión elegida con datos de su gemela.
      for (const n of val) {
        const k = _best.get(n.slug); if (k === n) continue;
        k.acf = k.acf || {};
        for (const [f, v] of Object.entries(n.acf || {})) if (v && !k.acf[f]) k.acf[f] = v;
        if (!(k._embedded && k._embedded["wp:featuredmedia"]) && n._embedded && n._embedded["wp:featuredmedia"]) k._embedded = n._embedded;
      }
      val = val.filter((n) => _best.get(n.slug) === n);
    }
    // Overrides de enriquecimiento (render/desarrolladora/amenities/precio) para fichas viejas
    // sin tocar el desarrollo.json de 793KB. Keyed por id. Solo completa lo que está vacío.
    try {
      const ov = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrollo-overrides.json"), "utf8"));
      if (ov && typeof ov === "object" && Array.isArray(val)) {
        // Hay ids repetidos entre archivos (ej. 40017 = blue-grey-freire Y lavenue-palermo). Para esos
        // ids solo vale la clave por slug: así un override nunca se aplica a la ficha equivocada.
        const _cnt = {};
        for (const it of val) _cnt[it.id] = (_cnt[it.id] || 0) + 1;
        for (const item of val) {
          const _oi = _cnt[item.id] > 1 ? null : ov[item.id];
          const o = ov[item.slug] || _oi ? { ...(_oi || {}), ...(ov[item.slug] || {}) } : null;
          if (!o) continue;
          item.acf = item.acf || {};
          // Datos confirmados por escrito por la desarrolladora: reemplazan lo anterior (no solo completan).
          if (o._titulo) item.title = { ...(item.title || {}), rendered: o._titulo };
          if (o._force && typeof o._force === "object") Object.assign(item.acf, o._force);
          if (o.render_url && !(item._embedded && item._embedded["wp:featuredmedia"])) {
            item._embedded = { "wp:featuredmedia": [{ source_url: o.render_url }] };
          }
          if (o.desarrolladora && !item.acf.desarrolladora) item.acf.desarrolladora = o.desarrolladora;
          if (o.amenities && !item.acf.amenities) item.acf.amenities = o.amenities;
          if (o.precio_desde && !item.acf.precio_desde) item.acf.precio_desde = o.precio_desde;
          for (const k of ["fecha_entrega", "tipologias", "direccion", "comercializadora"]) if (o[k] && (!item.acf[k] || (Array.isArray(item.acf[k]) && !item.acf[k].length))) item.acf[k] = o[k];
          // _unset: campos no verificables que se sacan de la ficha (mejor "Consultar" que un dato dudoso).
          if (Array.isArray(o._unset)) for (const k of o._unset) delete item.acf[k];
          // Precio verificado que reemplaza al dato anterior (auditoría con fuente).
          if (o.precio_desde_ok) item.acf.precio_desde = o.precio_desde_ok;
        }
      }
    } catch {}
    // Fotos reales por slug (data/fotos-overrides.json): la portada reemplaza la foto genérica de
    // barrio (o la falta de foto) y la galería se suma a la existente (sin duplicar, máx. 8).
    try {
      const fo = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "fotos-overrides.json"), "utf8")).fotos || {};
      if (Array.isArray(val)) {
        for (const item of val) {
          const f = fo[item.slug];
          if (!f || !f.portada) continue;
          const cur = item._embedded && item._embedded["wp:featuredmedia"] && item._embedded["wp:featuredmedia"][0] && item._embedded["wp:featuredmedia"][0].source_url;
          const generica = !cur || /\/wp-content\/uploads\/2026\/05\//.test(cur);
          if (generica) item._embedded = { ...(item._embedded || {}), "wp:featuredmedia": [{ source_url: f.portada }] };
          const prev = Array.isArray(item.galeria) ? item.galeria : (item.acf && Array.isArray(item.acf.galeria) ? item.acf.galeria : []);
          const extra = generica ? (f.galeria || []) : [f.portada, ...(f.galeria || [])];
          item.galeria = [...prev, ...extra].filter((u, i, a) => u && a.indexOf(u) === i).slice(0, 15);
        }
      }
    } catch {}
    // Imágenes de hosts que ya no sirven archivos (QA nov-2026: Mudafy files y un CDN de portal
    // devuelven error) → se descartan antes de contar fotos, así no se muestran rotas.
    try {
      const _HOST_MUERTO = /mfy-files-api-prod\.mudafy\.com|d1acdg20u0pmxj\.cloudfront\.net/i;
      // URLs puntuales caídas (data/imagenes-caidas.json), comparadas sin protocolo, query ni proxy weserv.
      let _caidas = new Set();
      try { _caidas = new Set((JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "imagenes-caidas.json"), "utf8")).urls || [])); } catch {}
      const _normImg = (u) => { let s = String(u || ""); const m = s.match(/weserv\.nl\/?\?url=([^&]+)/); if (m) { try { s = decodeURIComponent(m[1]); } catch {} } return s.replace(/^https?:\/\//, "").replace(/^\/\//, "").split("?")[0]; };
      const _MUERTA = { test: (u) => _HOST_MUERTO.test(String(u)) || (_caidas.size > 0 && _caidas.has(_normImg(u))) };
      if (Array.isArray(val)) for (const it of val) {
        if (Array.isArray(it.galeria)) it.galeria = it.galeria.filter((u) => !_MUERTA.test(String(u)));
        if (it.acf && Array.isArray(it.acf.galeria)) it.acf.galeria = it.acf.galeria.filter((u) => !_MUERTA.test(String(u)));
        const fm = it._embedded && it._embedded["wp:featuredmedia"] && it._embedded["wp:featuredmedia"][0];
        if (fm && _MUERTA.test(String(fm.source_url || ""))) {
          const alt = (it.galeria || (it.acf && it.acf.galeria) || [])[0];
          it._embedded = { ...it._embedded, "wp:featuredmedia": alt ? [{ source_url: alt }] : [] };
        }
        if (it.content && typeof it.content.rendered === "string" && /<img/i.test(it.content.rendered)) {
          const r0 = it.content.rendered;
          const r1 = r0.replace(/<img[^>]+src=["']([^"']*)["'][^>]*>/gi, (tag, src) => (_MUERTA.test(src) ? "" : tag));
          if (r1 !== r0) it.content = { ...it.content, rendered: r1 };
        }
        if (it.acf && typeof it.acf.render === "string" && _MUERTA.test(it.acf.render)) it.acf.render = (it.galeria || it.acf.galeria || [])[0] || null;
      }
    } catch {}
    // Regla de calidad: una ficha se publica solo con 6+ fotos reales del proyecto (portada +
    // galería + imágenes del texto; la foto genérica de barrio no cuenta). Las que no llegan
    // quedan ocultas y se republican solas cuando data/fotos-overrides.json les suma fotos.
    try {
      if (Array.isArray(val) && val.length && val[0] && val[0].type !== "post") {
        const _MIN_FOTOS = 6;
        const _nFotos = (it) => {
          const fm = it._embedded && it._embedded["wp:featuredmedia"] && it._embedded["wp:featuredmedia"][0] && it._embedded["wp:featuredmedia"][0].source_url;
          const port = fm && !/\/wp-content\/uploads\/2026\/05\//.test(fm) ? fm : (it.acf && typeof it.acf.render === "string" ? it.acf.render : null);
          const gal = Array.isArray(it.galeria) ? it.galeria : (it.acf && Array.isArray(it.acf.galeria) ? it.acf.galeria : []);
          const cont = [...String((it.content && it.content.rendered) || "").matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]);
          return new Set([port, ...gal, ...cont].filter(Boolean)).size;
        };
        const _ok = val.filter((it) => !it.acf || _nFotos(it) >= _MIN_FOTOS);
        // Salvaguarda: si el filtro bajara más del 25% del catálogo es un error de datos, no se aplica.
        if (_ok.length >= val.length * 0.75) val = _ok;
      }
    } catch {}
    // Descripción auto para fichas con contenido pobre (<200 chars), generada de los
    // datos del propio nodo (no pisa contenido real). Corre tras aplicar overrides.
    try {
      if (Array.isArray(val)) {
        for (const item of val) {
          const cur = ((item.content && item.content.rendered) || "").replace(/<[^>]+>/g, "").trim();
          // También reemplaza la descripción-plantilla vieja (texto casi idéntico entre fichas → Google las marca duplicadas).
          if (cur.length < 200 || (cur.length < 650 && /precio de entrada suele ubicarse por debajo del usado/i.test(cur))) {
            const _g = generarDescripcion(item);
            if (_g) item.content = { ...(item.content || {}), rendered: _g };
          }
        }
      }
    } catch {}
  }
  // Overrides de enriquecimiento de desarrolladoras (web/años/estructura/proyecto/desc) por id,
  // sin tocar desarrolladora.json. Solo completa campos meta vacíos (dato verificado con fuente).
  if (name === "desarrolladora") {
    try {
      const ov = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "desarrolladora-overrides.json"), "utf8"));
      if (ov && typeof ov === "object" && Array.isArray(val)) {
        for (const item of val) {
          const o = ov[item.id];
          if (!o) continue;
          item.meta = item.meta || {};
          for (const k of ["dev_web", "dev_anios", "dev_estructura", "dev_volumen", "dev_proyecto", "dev_desc"]) {
            if (o[k] && !item.meta[k]) item.meta[k] = o[k];
          }
        }
      }
    } catch {}
  }
    // Overrides de inmobiliaria: proyectos que comercializa (inm_proyectos_slug) por id,
  // sin tocar inmobiliaria.json. Habilita la landing /inmobiliaria/{slug}/ y su seccion.
  if (name === "inmobiliaria") {
    try {
      const ov = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "inmobiliaria-overrides.json"), "utf8"));
      if (ov && typeof ov === "object" && Array.isArray(val)) {
        for (const item of val) {
          const o = ov[item.id];
          if (!o) continue;
          item.meta = item.meta || {};
          if (o.inm_proyectos_slug && !item.meta.inm_proyectos_slug) item.meta.inm_proyectos_slug = o.inm_proyectos_slug;
        }
      }
    } catch {}
  }
  // Crawl budget: sin links internos que pasen por un 301 (destino final) y sin listar
  // posts/páginas cuyo slug ya redirige a otra URL.
  if ((name === "posts" || name === "pages") && Array.isArray(val)) {
    let _ex = null;
    const existe = (slug) => {
      if (!_ex) { const d = loadData("desarrollo"); _ex = new Set((Array.isArray(d) ? d : []).map((x) => x && x.slug)); }
      return _ex.has(slug);
    };
    val = val.filter((p) => !(p && p.slug && esOrigenRedirect(p.slug)));
    for (const p of val) {
      if (p && p.content && typeof p.content.rendered === "string") p.content = { ...p.content, rendered: reescribirLinks(p.content.rendered, existe) };
      if (p && p.excerpt && typeof p.excerpt.rendered === "string") p.excerpt = { ...p.excerpt, rendered: reescribirLinks(p.excerpt.rendered, existe) };
    }
  }
  _cache[name] = val;
  return val;
}
const hasLocal = (v) => (Array.isArray(v) ? v.length > 0 : (v && Object.keys(v).length > 0));

/** Schema JSON-LD (RankMath) por ruta pública, leído de data/schemas.json.
 *  Hoy schemas.json está vacío → devuelve []. Firma estable (varias páginas lo llaman). */
export async function getRankMathSchema(pubPath) {
  const schemas = loadData("schemas");
  if (schemas && typeof schemas === "object") {
    const s = schemas[pubPath || "/"];
    return Array.isArray(s) ? s : [];
  }
  return [];
}

// Quita los <script type="application/ld+json"> que el WordPress viejo (RankMath) dejó
// EMBEBIDOS en el HTML del contenido. En SSR esos scripts se sirven en el body y DUPLICABAN
// el schema limpio que ya emitimos en <head> (Article/BreadcrumbList/Organization con logo 404).
// Rescatamos sólo los tipos con valor de rich-result (FAQPage/Dataset/AboutPage) para
// re-emitirlos deduplicados y con @context.
const KEEP_SCHEMA = new Set(["FAQPage", "Dataset", "AboutPage"]);
export function stripEmbeddedSchema(html) {
  const keep = [];
  const cleaned = String(html || "").replace(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    (_m, body) => {
      try {
        const parsed = JSON.parse(String(body).trim());
        const arr = Array.isArray(parsed) ? parsed : (parsed && parsed["@graph"] ? parsed["@graph"] : [parsed]);
        for (const o of arr) {
          if (!o || typeof o !== "object") continue;
          let t = o["@type"];
          if (Array.isArray(t)) t = t.find((x) => KEEP_SCHEMA.has(x)) || t[0];
          if (KEEP_SCHEMA.has(t)) { if (!o["@context"]) o["@context"] = "https://schema.org"; keep.push(o); }
        }
      } catch {}
      return "";
    }
  );
  const seen = new Set();
  const uniq = keep.filter((o) => { const k = (o["@type"] || "") + "|" + (o.name || o.headline || ""); return seen.has(k) ? false : seen.add(k); });
  return { html: cleaned, keep: uniq };
}

const EMPTY_NODE = { title: { rendered: "" }, content: { rendered: "" }, excerpt: { rendered: "" }, acf: {}, _embedded: {} };
const rel = (link) => (link || "").replace(/^https?:\/\/[^/]+/, "");

// ---- Páginas ----
export async function getPageBySlug(slug) {
  const local = loadData("pages");
  if (hasLocal(local)) {
    const found = local.find((p) => p.slug === slug);
    return found || { ...EMPTY_NODE, slug };
  }
  return { ...EMPTY_NODE, slug };
}
export async function getAllPages() {
  const local = loadData("pages");
  if (hasLocal(local)) return local.map((p) => ({ id: p.id, slug: p.slug, link: p.link, title: p.title, modified: p.modified }));
  return [];
}

// ---- Posts (Novedades) ----
export async function getPosts(perPage = 5000) {
  const local = loadData("posts");
  if (hasLocal(local)) return local.slice(0, perPage);
  return [];
}
export async function getPostBySlug(slug) {
  const local = loadData("posts");
  if (hasLocal(local)) return local.find((p) => p.slug === slug) || null;
  return null;
}

// ---- Desarrollos (CPT — fichas de proyecto) ----
export async function getDesarrollos(perPage = 1000) {
  const local = loadData("desarrollo");
  if (hasLocal(local)) return local.slice(0, perPage);
  return [];
}
export async function getDesarrolloBySlug(slug) {
  const local = loadData("desarrollo");
  if (hasLocal(local)) return local.find((p) => p.slug === slug) || null;
  return null;
}

// ---- Directorio de desarrolladoras (CPT `desarrolladora`) ----
function mapDev(d) {
  const m = d.meta || {};
  const slugs = (m.dev_proyectos_slug || "").split(",").map((s) => s.trim()).filter(Boolean);
  return {
    id: d.id,
    slug: d.slug || "",
    nombre: (d.title && (d.title.rendered || d.title.raw)) || "",
    web: m.dev_web || "",
    desc: m.dev_desc || "",
    destacada: !!m.dev_destacada,
    iniciales: m.dev_iniciales || "",
    // Datos viejos no verificados (años, m²/volumen, badges de "verificada"): no se publican.
    // Lo verificado vive en data/sellos-desarrolladoras.json (con fuente y vencimiento).
    badge: /verific|trayectoria|matr[íi]cula|confiable|segur/i.test(m.dev_badge || "") ? "" : (m.dev_badge || ""),
    anios: "",
    volumen: "",
    barrios: m.dev_barrios || "",
    barriosKey: m.dev_barrios_key || "",
    proyecto: m.dev_proyecto || "",
    estructura: m.dev_estructura || "",
    proyectosSlug: slugs,
  };
}

export async function getDesarrolladoras() {
  const local = loadData("desarrolladora");
  let out = [];
  if (hasLocal(local)) out = local.map(mapDev);
  out.sort((a, b) => (b.destacada - a.destacada) || a.nombre.localeCompare(b.nombre, "es"));
  return out;
}

// ---- Directorio de inmobiliarias (CPT `inmobiliaria`) ----

// ---- Inmobiliaria ↔ proyectos (auto) ----------------------------------------------------
// Antes una inmobiliaria sólo tenía landing si alguien curaba a mano sus proyectos
// (meta.inm_proyectos_slug). Ahora, además, se le asignan AUTOMÁTICAMENTE los proyectos que
// comercializa (override harvesteado > ACF comercializadora > "Dev (comercializa X)"), y las
// comercializadoras sin ficha en el directorio reciben una landing sintética. Así toda ficha con
// inmobiliaria puede linkear a la página de esa inmobiliaria (interlinking + SEO de marca).
const _FRANQ_GEN = /^(remax|century21|coldwellbanker|kellerwilliams|engelvolkers|sothebys)$/;
const _INM_GEN = /(propiedades|propiedad|bienesraices|inmobiliaria|brokers|broker|realestate|negociosinmobiliarios|grupo)/g;
export function coreInmo(s) {
  return String(s || "").replace(/re\s*\/\s*max/gi, "remax").replace(/\(.*?\)/g, " ").split(/[\/;]/)[0]
    .toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "").replace(_INM_GEN, "");
}
function _slugify(s) {
  return String(s || "").replace(/\(.*?\)/g, " ").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " y ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}
function _comercializadoraDe(p) {
  const ov = loadData("comercializadora-overrides") || {};
  if (ov[p.slug]) return String(ov[p.slug]);
  const a = (p && p.acf && typeof p.acf === "object") ? p.acf : {};
  if (a.comercializadora) return String(a.comercializadora);
  const raw = String(a.desarrolladora || "");
  const m = raw.match(/\(\s*(?:[^)]*?;\s*)?com(?:ercializa|\.)?\s*:?\s*(.+?)\)\s*$/i) || raw.match(/^com(?:ercializa|\.)?\s*:?\s*(.+)$/i);
  return m ? m[1].trim() : "";
}
let _autoInmo = null;
async function _proyectosPorFirma() {
  if (_autoInmo) return _autoInmo;
  const map = new Map(); // core -> { nombre, slugs[] }
  for (const p of (await getDesarrollos(3000)) || []) {
    const com = _comercializadoraDe(p);
    const k = coreInmo(com);
    if (!com || k.length < 3 || _FRANQ_GEN.test(k)) continue;
    const e = map.get(k) || { nombre: com.replace(/re\s*\/\s*max/gi, "RE/MAX").replace(/\(.*?\)/g, "").split(/\s[\/;]\s|;/)[0].trim(), slugs: [] };
    if (!e.slugs.includes(p.slug)) e.slugs.push(p.slug);
    map.set(k, e);
  }
  _autoInmo = map;
  return map;
}
function _conAuto(inmo, map) {
  if (inmo.proyectosSlug && inmo.proyectosSlug.length) return inmo;
  const e = map.get(coreInmo(inmo.nombre));
  if (!e) return inmo;
  return { ...inmo, proyectosSlug: e.slugs, landeable: e.slugs.length > 0, autoProyectos: true };
}
// Slug de la landing de inmobiliaria para un nombre de comercializadora (o null).
export async function inmobiliariaSlugPorNombre(nombre) {
  const k = coreInmo(nombre);
  if (k.length < 3 || _FRANQ_GEN.test(k)) return null;
  const all = [...(await getInmobiliarias()), ...(await getInmobiliariasExtra())];
  const hit = all.find((x) => x && x.slug && x.landeable && coreInmo(x.nombre) === k);
  return hit ? hit.slug : null;
}

function mapInmo(d) {
  const m = d.meta || {};
  return {
    id: d.id,
    slug: d.slug || "",
    nombre: (d.title && (d.title.rendered || d.title.raw)) || "",
    web: m.inm_web || "",
    iniciales: m.inm_iniciales || "",
    badge: /verific|matr[íi]cula|confiable|segur/i.test(m.inm_badge || "") ? "" : (m.inm_badge || ""),
    matricula: m.inm_matricula || "",
    espec: m.inm_espec || "",
    avisos: m.inm_avisos || "",
    sucursales: m.inm_sucursales || "",
    zonas: m.inm_zonas || "",
    zonasKey: m.inm_zonas_key || "",
    destacada: !!m.inm_destacada,
    proyectosSlug: (m.inm_proyectos_slug || "").split(",").map((s) => s.trim()).filter(Boolean),
    landeable: (m.inm_proyectos_slug || "").split(",").map((s) => s.trim()).filter(Boolean).length > 0,
  };
}
// Landing real = al menos 1 proyecto publicado (si no, /inmobiliaria/{slug}/ redirige 308).
function _conLandingReal(list) {
  const d = loadData("desarrollo");
  const ex = new Set((Array.isArray(d) ? d : []).map((x) => x && x.slug));
  return list.map((x) => (x && x.landeable && !(x.proyectosSlug || []).some((s) => ex.has(s)) ? { ...x, landeable: false } : x));
}
export async function getInmobiliarias() {
  const local = loadData("inmobiliaria");
  let out = [];
  if (hasLocal(local)) out = local.map(mapInmo);
  { const _m = await _proyectosPorFirma(); out = _conLandingReal(out.map((x) => _conAuto(x, _m))); }
  // Coherencia con el copy ("las de matrícula CUCICBA verificable aparecen primero"):
  // orden = matrícula verificable (con número) > destacada > alfabético.
  const matVerif = (x) => (x.matricula && !/no\s*public/i.test(x.matricula) ? 1 : 0);
  out.sort((a, b) => (matVerif(b) - matVerif(a)) || (b.destacada - a.destacada) || a.nombre.localeCompare(b.nombre, "es"));
  return out;
}

// Una inmobiliaria por slug (para su landing) + los proyectos en pozo que comercializa.
// Los proyectos salen SOLO de la curaduria explicita (meta.inm_proyectos_slug); no hay
// auto-match por nombre (las inmobiliarias no firman la ficha del proyecto).
export async function getInmobiliariaBySlug(slug) {
  const all = await getInmobiliarias();
  let inmo = all.find((d) => d.slug === slug) || null;
  if (!inmo) { const _ex = await getInmobiliariasExtra(); inmo = (_ex || []).find((d) => d.slug === slug) || null; }
  if (!inmo) return null;
  const allP = await getDesarrollos();
  const byId = new Map((allP || []).map((p) => [p.slug, p]));
  const proyectos = (inmo.proyectosSlug || []).map((s) => byId.get(s)).filter(Boolean);
  return { inmo, proyectos };
}

// Comercializadoras fuera del directorio curado (sinteticas): 1 landing c/u por sus proyectos.
export async function getInmobiliariasExtra() {
  const local = loadData("inmobiliaria-extra");
  const map = await _proyectosPorFirma();
  const extra = (hasLocal(local) ? local : []).map((d) => _conAuto({ ...mapInmo(d), sintetica: true }, map));
  // Landings sintéticas para comercializadoras sin ficha en el directorio ni en extra.
  const dir = loadData("inmobiliaria");
  const conocidas = new Set([...(hasLocal(dir) ? dir.map(mapInmo) : []), ...extra].map((x) => coreInmo(x.nombre)));
  const usados = new Set([...(hasLocal(dir) ? dir.map(mapInmo) : []), ...extra].map((x) => x.slug));
  for (const [k, e] of map) {
    if (conocidas.has(k)) continue;
    let slug = _slugify(e.nombre);
    if (!slug || usados.has(slug)) slug = slug + "-inmobiliaria";
    if (usados.has(slug)) continue;
    usados.add(slug);
    extra.push({ id: "auto-" + slug, slug, nombre: e.nombre, web: "", iniciales: e.nombre.slice(0, 2).toUpperCase(), badge: "", matricula: "",
      espec: "Proyectos en pozo", avisos: "", sucursales: "", zonas: "", zonasKey: "", destacada: false,
      proyectosSlug: e.slugs, landeable: true, sintetica: true, autoProyectos: true });
  }
  return _conLandingReal(extra);
}

// Corralones y proveedores de materiales (data/corralon.json ya viene normalizado).
// Ordena: destacados primero, luego alfabetico. Fabricantes bajan al final por tipoKey.
export async function getCorralones() {
  const local = loadData("corralon");
  let out = Array.isArray(local) ? local.slice() : [];
  const rank = { corralon: 0, retail: 1, fabricante: 2 };
  out.sort((a, b) =>
    (b.destacada - a.destacada) ||
    ((rank[a.tipoKey] ?? 9) - (rank[b.tipoKey] ?? 9)) ||
    a.nombre.localeCompare(b.nombre, "es")
  );
  return out;
}

// Normaliza un nombre de desarrolladora para matchear (saca acentos, tildes,
// sufijos legales y palabras genéricas) → deja el "núcleo" de la marca.
const _DEV_DROP = /\b(sa|srl|group|grupo|desarrollos?|desarrolladora|developers?|construcciones?|constructora|inmobiliaria|propiedades|negocios|inversiones|inversora|proyectos?|arquitectura|arquitectos|urban|urbano|urbana|co|and|com|de|del|la|el|los|las)\b/g;
function _normDev(s) {
  return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " ").replace(/[^a-z0-9\s]/g, " ").replace(_DEV_DROP, " ").replace(/\s+/g, " ").trim();
}
// Comercializadoras/brokers: NO deben auto-agruparse como si fueran la desarrolladora
// (publican avisos de terceros). Evita over-match en las landings de desarrolladora.
const _BROKERS = new Set(["toribio achaval", "mel", "lepore", "remax", "re max", "interwin", "soldati", "tizado", "baigun", "coldwell banker", "coldwell", "bullrich", "izrastzoff", "predial", "miranda bosch", "oslan", "besso", "mikaelian", "lincoln"].map(_normDev));

// Una desarrolladora por slug (para su landing) + sus proyectos resueltos.
// Proyectos = slugs curados a mano (meta.dev_proyectos_slug) ∪ match automático
// por el campo `desarrolladora` de cada ficha (enriquecido) contra el nombre de la dev.
export async function getDesarrolladoraBySlug(slug) {
  const all = await getDesarrolladoras();
  const dev = all.find((d) => d.slug === slug) || null;
  if (!dev) return null;
  const allP = await getDesarrollos();
  const bySlug = new Map();
  // 1) Curados a mano (prioridad).
  if (dev.proyectosSlug.length) {
    for (const p of allP || []) if (dev.proyectosSlug.includes(p.slug)) bySlug.set(p.slug, p);
  }
  // 2) Match por nombre de desarrolladora (dato enriquecido de cada ficha).
  //    Se salta si la propia dev es un broker (para no aspirar avisos de terceros).
  const devN = _normDev(dev.nombre);
  if (devN.length >= 3 && !_BROKERS.has(devN)) {
    for (const p of allP || []) {
      if (bySlug.has(p.slug)) continue;
      const pN = _normDev(acf(p, "desarrolladora"));
      if (!pN || _BROKERS.has(pN)) continue;
      if (pN === devN || (devN.length >= 5 && pN.includes(devN)) || (pN.length >= 5 && devN.includes(pN))) {
        bySlug.set(p.slug, p);
      }
    }
  }
  return { dev, proyectos: [...bySlug.values()] };
}

// Destacados para la home (IDs del snippet 23 de WP)
export async function getDestacados() {
  const ids = DESTACADOS_IDS;
  const local = loadData("desarrollo");
  if (hasLocal(local)) {
    const byId = new Map(local.map((d) => [d.id, d]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  }
  return [];
}

// ---- Categorías ----
export async function getCategories() {
  const local = loadData("categories");
  if (hasLocal(local)) return local.map((c) => ({ id: c.id, slug: c.slug, name: c.name, count: c.count }));
  return [];
}
export async function getCategoryBySlug(slug) {
  const local = loadData("categories");
  if (hasLocal(local)) return local.find((c) => c.slug === slug) || null;
  return null;
}
export async function getPostsByCategory(catId, perPage = 5000) {
  const local = loadData("posts");
  if (hasLocal(local)) {
    return local.filter((p) => Array.isArray(p.categories) && p.categories.includes(catId)).slice(0, perPage);
  }
  return [];
}

// ---- Helpers de presentación (imágenes ahora locales en /public) ----
export function toRelativeMedia(url) {
  if (!url || typeof url !== "string") return url;
  // Solo re-escribe a relativo el /wp-content DE NUESTRO dominio (imágenes locales en /public).
  // Los /wp-content de sitios de terceros (ej. bmaestudio.com.ar) NO se tocan → van por weserv.
  return url.replace(/^https?:\/\/(?:www\.|cms\.)?departamentosenpozo\.com\.ar(\/wp-(?:content|includes)\/)/, "$1");
}
export function fixImgs(html) {
  if (!html || typeof html !== "string") return html;
  return html.replace(
    /https?:\/\/(?:cms\.|www\.)?departamentosenpozo\.com\.ar(\/wp-(?:content|includes)\/)/g,
    "$1"
  );
}
export function featuredImage(node, fmt = "webp") {
  const rel = toRelativeMedia(node?._embedded?.["wp:featuredmedia"]?.[0]?.source_url || null);
  // Las imágenes locales (/wp-content/...) se sirven directo. Las externas (renders de
  // fichas nuevas alojados en CDN de terceros con hotlink protection) se rutean por un
  // proxy de imágenes (weserv): las trae server-side sin nuestro Referer y las cachea.
  if (rel && SIN_PROXY.test(rel)) return rel.replace(/^http:/, "https:");
  if (rel && /^https?:\/\//i.test(rel)) {
    // output=webp + q=80: WebP pesa ~30-50% menos que JPG y lo soporta el ~97% de los
    // navegadores. Optimiza el LCP de todas las imágenes destacadas (guías/novedades).
    return `https://images.weserv.nl/?url=${encodeURIComponent(rel.replace(/^https?:\/\//, ""))}&w=1200&output=${fmt}&q=80`;
  }
  return rel;
}

// Respaldo sin costo: URL ORIGINAL (sin proxy) de la imagen destacada. Si el proxy weserv falla,
// la card prueba esta antes de mostrar el placeholder de marca. null si es local o no hay.
export function featuredImageOrigen(node) {
  const rel = toRelativeMedia(node?._embedded?.["wp:featuredmedia"]?.[0]?.source_url || null);
  if (!rel || SIN_PROXY.test(rel) || !/^https?:\/\//i.test(rel)) return null;
  return rel.replace(/^http:/, "https:");
}

// Igual que featuredImage pero para una URL suelta (imágenes de galería de las fichas).
// Externas → proxy weserv (esquiva hotlink); locales → relativas directo. Devuelve null si vacío.
export function proxyImage(url, w = 1600) {
  const r = toRelativeMedia(url || null);
  if (!r) return null;
  if (SIN_PROXY.test(r)) return /^https?:/i.test(r) ? r.replace(/^http:/, "https:") : "https://" + r;
  if (/^https?:\/\//i.test(r)) {
    return `https://images.weserv.nl/?url=${encodeURIComponent(r.replace(/^https?:\/\//, ""))}&w=${w}&output=webp&q=80`;
  }
  return r;
}
export function acf(node, key) {
  return node?.acf?.[key] ?? node?.meta?.[key] ?? null;
}

// ---- Helpers de blog (TOC, tiempo de lectura, categoría, relacionados) ----

// Tiempo de lectura estimado en minutos (~200 palabras/min de lectura en español).
export function readingTimeMinutes(html) {
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

// Inyecta un id en cada <h2> del contenido (para anclas del índice) y devuelve
// { html, toc: [{id,text}] }. Reutiliza el id si el h2 ya trae uno.
export function addHeadingIds(html) {
  if (!html || typeof html !== "string") return { html: html || "", toc: [] };
  const toc = [];
  const used = new Set();
  const out = html.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi, (m, attrs, inner) => {
    const text = stripHtml(inner);
    if (!text) return m;
    const idMatch = attrs.match(/\bid=["']([^"']+)["']/i);
    let id;
    if (idMatch) {
      id = idMatch[1];
    } else {
      id = slugifyHeading(text);
      const base = id;
      let n = 2;
      while (used.has(id)) id = `${base}-${n++}`;
    }
    used.add(id);
    toc.push({ id, text });
    const newAttrs = idMatch ? attrs : `${attrs} id="${id}"`;
    return `<h2${newAttrs}>${inner}</h2>`;
  });
  return { html: out, toc };
}

// Categoría principal desde el _embedded (para el chip/link del artículo).
export function primaryCategory(node) {
  const terms = node?._embedded?.["wp:term"]?.[0];
  const cat = Array.isArray(terms) ? terms.find((t) => t.taxonomy === "category") : null;
  return cat && cat.name ? { name: cat.name, slug: cat.slug } : null;
}

// Posts relacionados: comparten al menos una categoría con el post actual.
export function relatedPosts(node, all, limit = 3) {
  const cats = new Set(node?.categories || []);
  if (!cats.size) return (all || []).filter((p) => p.id !== node.id).slice(0, limit);
  const shared = (all || [])
    .filter((p) => p.id !== node.id && Array.isArray(p.categories) && p.categories.some((c) => cats.has(c)));
  if (shared.length >= limit) return shared.slice(0, limit);
  // Completar con recientes si faltan.
  const extra = (all || []).filter((p) => p.id !== node.id && !shared.includes(p));
  return [...shared, ...extra].slice(0, limit);
}

export { rel };
