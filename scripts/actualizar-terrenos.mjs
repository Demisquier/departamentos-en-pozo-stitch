#!/usr/bin/env node
// scripts/actualizar-terrenos.mjs — Mantiene /terrenos/ al día contra las FUENTES OFICIALES.
//
// Qué hace (en este orden):
//   1. Revisa cada aviso de data/terrenos.json (fuenteUrl, sitio oficial de la inmobiliaria):
//      - 404/410, redirección al listado general o texto "vendido/reservado" → estado "baja" / "reservado"
//        (las bajas NO se borran: quedan fuera del listado y del sitemap, y no se republican).
//      - si sigue publicado: actualiza precio, m², m² vendibles/edificables, altura y fotos cuando cambian
//        (parsers para Toribio Achával y Lepore; el resto solo se chequea vivo/baja) y marca `verificado`.
//   2. Descubre avisos NUEVOS en los listados de terrenos de las fuentes configuradas y los deja en
//      data/terrenos-nuevos.json para revisión (no se publican solos: hay que validar ≥ datos mínimos).
//   3. Imprime un resumen (vivos, bajas, cambios de precio, nuevos).
//
// Uso:   node scripts/actualizar-terrenos.mjs           (dry-run: muestra qué cambiaría, no escribe)
//        node scripts/actualizar-terrenos.mjs --write   (aplica: data/terrenos.json + data/terrenos-nuevos.json
//                                                        + data/terrenos-resumen.json con el resumen de la corrida)
// Fuentes con adaptador completo (descubren Y publican avisos nuevos con datos estructurados):
//   · Guimat Propiedades (guimatpropiedades.com.ar/terrenos/N — listado con factibilidad: zonificación, m² vendibles,
//     incidencia, plusvalía). Altas automáticas; bajas = avisos que ya no figuran en ninguna página del listado.
//   · Terres (terres.com.ar/terrenos-sitemap.xml + meta description de cada aviso: m² vendibles y precio).
// Fuentes con chequeo vivo/baja + refresh de precio/fotos: Toribio Achával, Lepore. Soldati: vivo/baja.
// Primera corrida en una máquina nueva: correr sin --write y revisar el resumen antes de aplicar.
// Ritmo: 1 request cada ~1,2 s por dominio (moderado, sin paralelismo). Nunca portales (Zonaprop,
// Argenprop, MercadoLibre): solo sitios oficiales. Nada de Grupo Marval.
// Tarea periódica sugerida: semanal (lunes 7:40), ver Terrenos-Tarea-Programada.md. Correr, revisar el diff de data/terrenos.json y
// data/terrenos-nuevos.json, y deployar con Deploy-Pozo.command.
import fs from "node:fs";
import path from "node:path";

const DRY = !process.argv.includes("--write"); // por defecto solo muestra; --write aplica cambios
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const P = path.join(ROOT, "data", "terrenos.json");
const P_NUEVOS = path.join(ROOT, "data", "terrenos-nuevos.json");
const HOY = new Date().toISOString().slice(0, 10);
const UA = "Mozilla/5.0 (compatible; DepartamentosEnPozoBot/1.0; +https://departamentosenpozo.com.ar/terrenos/)";
const BLOQUEADOS = /zonaprop|argenprop|mercadolibre|properati|mudafy|inmuebles24|marval/i;

// Fuentes con listado de terrenos (descubrimiento de avisos nuevos).
const FUENTES = [
  { nombre: "Toribio Achával", listados: ["https://toribioachaval.com/divisiones/inmuebles-comerciales/locales-y-terrenos/"], patron: /href="(\/(?:divisiones|sucursales)\/[^"]*\/propiedades\/terreno-en-venta-[^"]+)"/g, base: "https://toribioachaval.com" },
  { nombre: "Lepore Propiedades", listados: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `https://lepore.com.ar/venta/terrenos/${i > 1 ? "?pagina=" + i : ""}`), patron: /(https:\/\/lepore\.com\.ar\/propiedad\/terreno[^"'\s]+)/g, base: "" },
  { nombre: "Soldati", listados: ["https://soldati.com/terrenos"], patron: /href="(https:\/\/soldati\.com\/propiedad\/terreno[^"]+)"/g, base: "" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ultimo = new Map();
async function get(url) {
  if (BLOQUEADOS.test(url)) throw new Error("fuente no permitida: " + url);
  const host = new URL(url).host;
  const espera = 1200 - (Date.now() - (ultimo.get(host) || 0));
  if (espera > 0) await sleep(espera);
  ultimo.set(host, Date.now());
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" }, redirect: "follow" });
  return { status: r.status, url: r.url, html: r.status < 400 ? await r.text() : "" };
}
const num = (s) => {
  if (s == null) return null;
  let t = String(s).trim().replace(/\s/g, "");
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  t = t.replace(",", ".");
  const v = parseFloat(t);
  return Number.isFinite(v) ? v : null;
};
const texto = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");

// ── Parsers por fuente (mismos campos que data/terrenos.json) ──
function parseToribio(html) {
  const t = texto(html);
  const g = (re) => { const m = t.match(re); return m ? num(m[1]) : null; };
  const fotos = [...new Set(html.match(/propiedad\/sitio2\/\d+\/\d+\.\w+/g) || [])].slice(0, 12).map((s) => "https://img.toribioachaval.com/" + s);
  const precio = (t.match(/USD\s?([\d.]+)/) || [])[1];
  return {
    precioUsd: precio ? num(precio) : null, m2: g(/Sup\. Terreno \(m2\):\s*([\d.,]+)/), m2Vendibles: g(/Sup\.Vendible Estimada\(m2\):\s*([\d.,]+)/),
    m2Construibles: g(/Sup\. Edificable[^:]*:\s*([\d.,]+)/), alturaM: g(/Altura Máxima \(mts\.\):\s*([\d.,]+)/), frente: g(/Frente \(mts\.\):\s*([\d.,]+)/), fotos,
  };
}
function parseLepore(html) {
  const t = texto(html);
  const g = (re) => { const m = t.match(re); return m ? num(m[1]) : null; };
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const precio = (title.match(/USD\s?([\d.]+)/) || [])[1];
  const fotos = [...new Set(html.match(/https:\/\/cdn-images\.xintelweb\.com\/upload\/[0-9a-f]{32}\.jpe?g/g) || [])].slice(0, 12);
  return {
    precioUsd: precio ? num(precio) : null, m2: g(/Superficie:?\s*([\d.,]+)\s*m/), m2Vendibles: g(/[Vv]endibles[^:\d]{0,10}:?\s*([\d.,]+)/),
    m2Construibles: g(/[Ee]dificables[^:\d]{0,10}:?\s*([\d.,]+)/), alturaM: g(/Altura[^:]{0,20}:?\s*([\d.,]+)\s*m/), frente: g(/Frente:?\s*([\d.,]+)/), fotos,
  };
}
const PARSERS = { "Toribio Achával": parseToribio, "Lepore Propiedades": parseLepore };
const BAJA_RE = /\b(vendid[oa]|operaci[oó]n concretada|ya no est[aá] disponible|propiedad no disponible)\b/i;
const RESERVA_RE = /\breservad[oa]\b/i;


// ── Adaptadores con alta automática ──
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const slugify = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fmt = (x) => String(Math.round(x * 100) / 100).replace(".", ",");
const BARRIOS = { nunez: "Núñez", constitucion: "Constitución", "san cristobal": "San Cristóbal", "san nicolas": "San Nicolás", "villa ortuzar": "Villa Ortúzar", "villa pueyrredon": "Villa Pueyrredón", agronomia: "Agronomía", "velez sarsfield": "Vélez Sarsfield", "villa gral. mitre": "Villa General Mitre" };
const nombreBarrio = (b) => BARRIOS[norm(b)] || String(b).toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
const zonNorm = (z) => { const m = String(z || "").toUpperCase().match(/USAB ?[012]|USAM|USAA|CM|CA/); return m ? m[0].replace(" ", "") : (z || null); };

async function guimat(items, res) {
  const base = "https://www.guimatpropiedades.com.ar/terrenos/";
  const vistos = new Set(); const nuevos = []; let paginas = 0, okTodas = true;
  for (let p = 1; p <= 15; p++) {
    let r; try { r = await get(base + p); } catch (e) { okTodas = false; break; }
    if (r.status >= 400) { okTodas = false; break; }
    const t = texto(r.html); paginas++;
    const tot = t.match(/PAGINA\s+(\d+)\s+de\s+(\d+)/i);
    const bloques = t.split(/COMPARTIR/).slice(1);
    for (const b of bloques) {
      const cod = (b.match(/CODIGO:\s*(\d+)/) || [])[1]; if (!cod) continue;
      const h = b.match(/([A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9.,'\/ ]+?)\s*\|\s*([A-Za-zÁÉÍÓÚÜÑáéíóúüñ., ]+?)\s*\|/); if (!h) continue;
      const g = (re) => { const m = b.match(re); return m ? num(String(m[1]).replace(/,/g, "")) : null; };
      vistos.add(cod);
      const d = { cod, dir: h[1].trim(), barrio: h[2].trim(), precio: g(/PRECIO\s+U\$S\s*([\d,.]+)/), plusvalia: g(/PLUSVALIA\s+U\$S\s*(-?[\d,.]+)/),
        sup: g(/Sup\. Terreno:\s*([\d.]+)/), frente: g(/Frente:\s*([\d.]+)/), fondo: g(/Lat Derecho:\s*([\d.]+)/), zon: (b.match(/Zonificacion:\s*([A-Z0-9 =\-]+?)\s+Codigo/) || [])[1],
        alt: g(/Alt\. Max\.\s*:\s*([\d.]+)/), pisos: (b.match(/Cant\. Pisos:\s*(.+?)\s+Sup\./) || [])[1], vend: g(/Sup\. Vendible:\s*([\d.]+)/), edif: g(/Sup\. Edif\.\s*:\s*([\d.]+)/) };
      const url = "https://www.guimatpropiedades.com.ar/ver/" + cod;
      const ex = items.find((i) => i.fuenteUrl === url);
      if (ex) {
        if (d.precio && ex.precioUsd && d.precio !== ex.precioUsd) { res.precios.push(`${ex.slug}: ${ex.precioUsd} → ${d.precio}`); ex.precioAnterior = ex.precioUsd; ex.precioUsd = d.precio; }
        if (ex.estado === "baja") continue; ex.verificado = HOY; res.vivos++; continue;
      }
      if (!d.sup || !d.precio) continue;
      const bn = nombreBarrio(d.barrio); const dir = d.dir.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
      let slug = `terreno-${slugify(bn)}-${slugify(dir)}`; if (items.some((i) => i.slug === slug)) slug += "-" + cod;
      nuevos.push({ slug, titulo: `Terreno en ${bn} · ${dir}`, barrio: bn, zona: "CABA", direccionAprox: dir, m2: d.sup, frente: d.frente, fondo: d.fondo,
        zonificacion: zonNorm(d.zon), alturaMax: d.alt ? `${fmt(d.alt)} m (${(d.pisos || "").toLowerCase()})` : undefined, m2Construibles: d.edif ? Math.round(d.edif) : undefined,
        m2Vendibles: d.vend ? Math.round(d.vend) : undefined, precioUsd: d.precio, plusvaliaUsd: d.plusvalia ?? undefined, aceptaCanje: false, servicios: [],
        descripcion: `Lote de ${fmt(d.sup)} m² en ${bn}.${d.vend ? ` Según el estudio de factibilidad publicado por la inmobiliaria: unos ${Math.round(d.vend)} m² vendibles.` : ""} Publicado por Guimat Propiedades en su sitio oficial; verificá normativa, dominio y factibilidad antes de ofertar.`,
        fotos: [], coordAprox: true, fuenteUrl: url, contactoEmail: "terrenos@guimat.com", contactoWhatsapp: "5491135256060", fotosIncompletas: true,
        fuente: "Guimat Propiedades", contactoEmpresa: "Guimat Propiedades", estado: "disponible", publicado: HOY, verificado: HOY, orden: 900, codigoFuente: cod });
    }
    if (tot && Number(tot[1]) >= Number(tot[2])) break;
  }
  // Bajas: solo si se recorrió el listado completo (evita bajas falsas por un error de red).
  const previos = items.filter((i) => i.fuente === "Guimat Propiedades" && i.estado !== "baja").length;
  // Guarda: si el parser leyó menos de la mitad de lo conocido, el sitio cambió de formato → no dar bajas, avisar.
  if (previos && vistos.size < previos * 0.5) { res.errores.push(`Guimat: se leyeron ${vistos.size} avisos vs ${previos} conocidos; posible cambio de formato, no se marcaron bajas`); return nuevos; }
  if (okTodas && paginas > 0) for (const i of items) if (i.fuente === "Guimat Propiedades" && i.estado !== "baja" && !vistos.has(String(i.codigoFuente))) { i.estado = "baja"; i.baja = HOY; res.bajas.push(i.slug); }
  return nuevos;
}

async function terres(items, res) {
  const nuevos = [];
  let r; try { r = await get("https://terres.com.ar/terrenos-sitemap.xml"); } catch { return nuevos; }
  if (r.status >= 400) return nuevos;
  const urls = [...r.html.matchAll(/<loc>(https:\/\/terres\.com\.ar\/[0-9a-z-]+\/)<\/loc>/g)].map((m) => m[1]);
  for (const u of urls) {
    const ex = items.find((i) => i.fuenteUrl === u);
    let p; try { p = await get(u); } catch { continue; }
    if (p.status >= 400) continue;
    const meta = (p.html.match(/<meta name="description" content="([^"]+)"/) || [])[1] || "";
    const precio = num(((meta.match(/USD\s*([\d.]+)/) || [])[1] || "").replace(/\./g, ""));
    const vend = num((meta.match(/(\d[\d.]*)\s*m2 vendibles/) || [])[1]);
    const dirM = meta.match(/en venta en (.+?), ([^,]+), CABA/);
    if (ex) { if (precio && precio !== ex.precioUsd) { if (ex.precioUsd) res.precios.push(`${ex.slug}: ${ex.precioUsd} → ${precio}`); ex.precioUsd = precio; } ex.verificado = HOY; res.vivos++; continue; }
    if (!dirM || !vend) continue;
    const bn = nombreBarrio(dirM[2]); const dir = dirM[1].trim();
    nuevos.push({ slug: `terreno-${slugify(bn)}-${slugify(dir)}`, titulo: `Terreno en ${bn} · ${dir}`, barrio: bn, zona: "CABA", direccionAprox: dir, m2Vendibles: vend,
      precioUsd: precio || undefined, aceptaCanje: /m2 en la obra|canje|permuta/i.test(meta), servicios: [], descripcion: `Lote en ${bn} sobre ${dir} con unos ${vend} m² vendibles según el análisis de Terres. Publicado por Terres en su sitio oficial; pedí el reporte completo y verificá normativa y dominio antes de ofertar.`,
      fotos: [], coordAprox: true, fuenteUrl: u, contactoWhatsapp: "5491153466116", fotosIncompletas: true, fuente: "Terres", contactoEmpresa: "Terres", estado: "disponible", publicado: HOY, verificado: HOY, orden: 900 });
  }
  const vivas = new Set(urls);
  if (urls.length >= items.filter((i) => i.fuente === "Terres" && i.estado !== "baja").length * 0.5) for (const i of items) if (i.fuente === "Terres" && i.estado !== "baja" && !vivas.has(i.fuenteUrl)) { i.estado = "baja"; i.baja = HOY; res.bajas.push(i.slug); }
  return nuevos;
}
// Duplicado entre fuentes: misma calle, altura ±100 y superficie ±8 %.
function duplicado(items, dir, m2) {
  const cn = (d) => { const m = norm(d).replace(/\bav(enida)?\.?\s/g, "").match(/^([a-z.\s']+?)\s+(?:al\s+)?(\d{2,5})/); return m ? [m[1].replace(/[^a-z]/g, ""), Number(m[2])] : [null, null]; };
  const [c, n] = cn(dir); if (!c || !n) return false;
  return items.some((i) => { const [c2, n2] = cn(i.direccionAprox); return c2 && n2 && (c2.includes(c) || c.includes(c2)) && Math.abs(n2 - n) < 100 && (!i.m2 || !m2 || Math.abs(i.m2 - m2) / Math.max(i.m2, m2) < 0.08); });
}
const ADAPTADORES = { "Guimat Propiedades": guimat, Terres: terres };

async function main() {
  const doc = JSON.parse(fs.readFileSync(P, "utf8"));
  const items = doc.items || [];
  const res = { vivos: 0, bajas: [], reservados: [], precios: [], errores: [] };
  for (const t of items) {
    if (!t.fuenteUrl || t.estado === "baja" || ADAPTADORES[t.fuente]) continue; // las fuentes con adaptador se revisan por listado
    try {
      const r = await get(t.fuenteUrl);
      const idOrig = (t.fuenteUrl.match(/(\d+)\/?$/) || [])[1];
      const redirListado = idOrig && !r.url.includes(idOrig);
      if (r.status === 404 || r.status === 410 || redirListado) { res.bajas.push(t.slug); t.estado = "baja"; t.baja = HOY; continue; }
      if (r.status >= 400) { res.errores.push(`${t.slug} (${r.status})`); continue; }
      const plano = texto(r.html).slice(0, 20000);
      if (BAJA_RE.test(plano) && !/\bdisponible\b/i.test(plano)) { res.bajas.push(t.slug); t.estado = "baja"; t.baja = HOY; continue; }
      if (RESERVA_RE.test(plano) && t.estado !== "reservado") { res.reservados.push(t.slug); t.estado = "reservado"; }
      const parse = PARSERS[t.fuente];
      if (parse) {
        const d = parse(r.html);
        if (d.precioUsd && t.precioUsd && d.precioUsd !== t.precioUsd) { res.precios.push(`${t.slug}: ${t.precioUsd} → ${d.precioUsd}`); t.precioAnterior = t.precioUsd; t.precioUsd = d.precioUsd; }
        else if (d.precioUsd && !t.precioUsd) t.precioUsd = d.precioUsd;
        if (d.m2 && !t.m2) t.m2 = d.m2;
        if (d.m2Vendibles) t.m2Vendibles = Math.round(d.m2Vendibles);
        if (d.m2Construibles) t.m2Construibles = Math.round(d.m2Construibles);
        if (d.alturaM) t.alturaMax = String(d.alturaM).replace(".", ",") + " m";
        if (d.fotos && d.fotos.length > (t.fotos || []).length) { t.fotos = d.fotos; t.fotosIncompletas = d.fotos.length < 6; }
      }
      t.verificado = HOY;
      res.vivos++;
    } catch (e) { res.errores.push(`${t.slug} (${e.message})`); }
  }

  // Descubrimiento de avisos nuevos (para revisión manual).
  const conocidos = new Set(items.map((t) => t.fuenteUrl).filter(Boolean));
  const nuevos = [];
  for (const f of FUENTES) {
    for (const u of f.listados) {
      try {
        const r = await get(u);
        if (r.status >= 400) continue;
        for (const m of r.html.matchAll(f.patron)) {
          const url = (f.base || "") + m[1];
          if (!conocidos.has(url) && !nuevos.some((n) => n.url === url)) nuevos.push({ fuente: f.nombre, url, detectado: HOY });
        }
      } catch (e) { res.errores.push(`listado ${u} (${e.message})`); }
    }
  }

  // Adaptadores con alta automática (datos estructurados completos).
  const altas = [];
  for (const [nombre, fn] of Object.entries(ADAPTADORES)) {
    try { const n = await fn(items, res); for (const it of n) { Object.keys(it).forEach((k) => it[k] === undefined && delete it[k]); if (!items.some((i) => i.slug === it.slug) && !duplicado(items, it.direccionAprox, it.m2)) { items.push(it); altas.push(`${nombre}: ${it.slug}`); } } }
    catch (e) { res.errores.push(`adaptador ${nombre} (${e.message})`); }
  }
  const resumen = { fecha: HOY, vivos: res.vivos, bajas: res.bajas, reservados: res.reservados, precios: res.precios, altas, nuevosParaRevisar: nuevos.length, errores: res.errores,
    totalDisponibles: items.filter((i) => i.estado !== "baja").length, porFuente: items.filter((i) => i.estado !== "baja").reduce((a, i) => ((a[i.fuente] = (a[i.fuente] || 0) + 1), a), {}) };
  doc.actualizado = HOY;
  // Bajas por fuente (lo usa el chequeo de seguridad del workflow de GitHub Actions).
  const fuenteDe = new Map(items.map((i) => [i.slug, i.fuente || "sin fuente"]));
  resumen.bajasPorFuente = res.bajas.reduce((a, s) => ((a[fuenteDe.get(s) || "sin fuente"] = (a[fuenteDe.get(s) || "sin fuente"] || 0) + 1), a), {});
  // En modo prueba, RESUMEN_PRUEBA=1 guarda solo el resumen (data/terrenos-resumen-prueba.json), sin tocar terrenos.json.
  if (DRY && process.env.RESUMEN_PRUEBA) fs.writeFileSync(path.join(ROOT, "data", "terrenos-resumen-prueba.json"), JSON.stringify(resumen, null, 1));
  if (!DRY) {
    fs.writeFileSync(P, JSON.stringify(doc, null, 1));
    fs.writeFileSync(path.join(ROOT, "data", "terrenos-resumen.json"), JSON.stringify(resumen, null, 1));
    fs.writeFileSync(P_NUEVOS, JSON.stringify({ _doc: "Avisos detectados en fuentes oficiales que todavía no están en data/terrenos.json. Revisar y cargar (con fotos, m² y precio) o descartar.", actualizado: HOY, items: nuevos }, null, 1));
  }
  console.log(`Terrenos verificados: ${res.vivos} · bajas: ${res.bajas.length} · reservados: ${res.reservados.length} · cambios de precio: ${res.precios.length} · altas automáticas: ${altas.length} · nuevos para revisar: ${nuevos.length} · errores: ${res.errores.length}${DRY ? " (dry-run: no se escribió nada; correr con --write para aplicar)" : ""}`);
  for (const [k, v] of [["Altas", altas], ["Bajas", res.bajas], ["Reservados", res.reservados], ["Precios", res.precios], ["Errores", res.errores]]) if (v.length) console.log(`\n${k}:\n  ` + v.join("\n  "));
}
main().catch((e) => { console.error(e); process.exit(1); });
