// lib/terrenos.js — Terrenos para desarrollar (data/terrenos.json). Fuente: sitios oficiales de las
// inmobiliarias que los publican (nunca portales). La consulta va a la inmobiliaria (contactoEmail) con bcc a contacto@.
// No se guardan datos personales del titular. contactoEmail nunca se envía al cliente.
import fs from "fs";
import path from "path";

function load() {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "terrenos.json"), "utf8")); } catch { return { items: [] }; }
}

export function terrenos() {
  const d = load();
  return (Array.isArray(d.items) ? d.items : []).filter((t) => t && t.slug && t.estado !== "baja");
}
export function terrenosActualizado() { return load().actualizado || ""; }
export function terrenoPorSlug(slug) { return terrenos().find((t) => t.slug === slug) || null; }
export const usdTxt = (n) => (n ? "USD " + Math.round(n).toLocaleString("es-AR") : "A consultar");
export const m2Txt = (n) => (n ? Math.round(n).toLocaleString("es-AR") + " m²" : "—");
export const ZONAS_TERRENO = ["CABA", "GBA Norte", "GBA Oeste", "GBA Sur"];

// Incidencia = precio / m² vendibles (si no hay vendibles, sobre construibles; se marca la base usada).
export function incidenciaDe(t) {
  const p = Number(t.precioUsd) || 0;
  const v = Number(t.m2Vendibles) || 0;
  const c = Number(t.m2Construibles) || 0;
  if (p && v) return { valor: Math.round(p / v), base: "vendible" };
  if (p && c) return { valor: Math.round(p / c), base: "construible" };
  return null;
}
export const usdM2Terreno = (t) => (Number(t.precioUsd) && Number(t.m2) ? Math.round(t.precioUsd / t.m2) : null);

// Lo mínimo que necesita el listado cliente (sin emails).
export function paraListado(arr) {
  return arr.map((t) => {
    const inc = incidenciaDe(t);
    return {
      slug: t.slug, titulo: t.titulo || `Terreno en ${t.barrio}`, barrio: t.barrio || "", zona: t.zona || "", partido: t.partido || "",
      m2: Number(t.m2) || null, usdM2: usdM2Terreno(t),
      zonificacion: t.zonificacion || "", m2c: Number(t.m2Construibles) || null, m2v: Number(t.m2Vendibles) || null,
      incidencia: inc ? inc.valor : null, incBase: inc ? inc.base : null, alturaMax: t.alturaMax || "",
      precio: Number(t.precioUsd) || null, canje: !!t.aceptaCanje, foto: (t.fotos || [])[0] || "", fotos: (t.fotos || []).slice(0, 4),
      estado: t.estado || "disponible", fuente: t.contactoEmpresa || t.fuente || "", orden: t.orden ?? 999, publicado: t.publicado || "",
      lat: t.lat ?? null, lng: t.lng ?? null,
    };
  });
}

// ── Landings por zona: /terrenos/{slug}/ (barrio/localidad con ≥3 terrenos, o zona amplia). ──
// Comparten la ruta dinámica con las fichas: los slugs de ficha empiezan con "terreno-", los de zona no.
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const slugZona = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ZONAS_AMPLIAS = {
  CABA: { slug: "capital-federal", nombre: "Capital Federal", titulo: "Terrenos en venta en Capital Federal (CABA) — para desarrollar" },
  "GBA Norte": { slug: "zona-norte", nombre: "Zona Norte (GBA)", titulo: "Terrenos en venta en Zona Norte (GBA) — para desarrollar" },
  "GBA Sur": { slug: "zona-sur", nombre: "Zona Sur (GBA)", titulo: "Terrenos en venta en Zona Sur (GBA) — para desarrollar" },
  "GBA Oeste": { slug: "zona-oeste", nombre: "Zona Oeste (GBA)", titulo: "Terrenos en venta en Zona Oeste (GBA) — para desarrollar" },
};
export const MIN_ZONA = 3;

export function zonasTerreno() {
  const all = terrenos();
  const out = [];
  for (const [z, cfg] of Object.entries(ZONAS_AMPLIAS)) {
    const items = all.filter((t) => t.zona === z);
    if (items.length >= MIN_ZONA) out.push({ ...cfg, tipo: "zona", zona: z, items });
  }
  const porBarrio = new Map();
  for (const t of all) if (t.barrio) (porBarrio.get(t.barrio) || porBarrio.set(t.barrio, []).get(t.barrio)).push(t);
  for (const [b, items] of porBarrio) {
    if (items.length < MIN_ZONA) continue;
    const z = items[0].zona;
    out.push({ slug: slugZona(b), nombre: b, tipo: "barrio", zona: z, items, titulo: `Terrenos en venta en ${b} — para desarrollar` });
  }
  return out.sort((a, b) => (a.tipo === b.tipo ? b.items.length - a.items.length : a.tipo === "zona" ? -1 : 1));
}
export function zonaTerrenoPorSlug(slug) { return zonasTerreno().find((z) => z.slug === slug) || null; }

// Para app/sitemap.js: rutas de las landings por zona + la página para dueños.
export function terrenosZonasSitemap() {
  return ["/terrenos/ofrecer/", ...zonasTerreno().map((z) => `/terrenos/${z.slug}/`)];
}

// ─────────────────────────────────────────────────────────────────────────────────────────────
// POTENCIAL PARA DESARROLLAR (ficha de terreno). Estimación ORIENTATIVA para desarrolladoras:
// no reemplaza un estudio de factibilidad ni la consulta de la plancheta en Ciudad 3D.
//
// Normativa CABA — Código Urbanístico (Ley 6.099/2018, modificado por Ley 6.776/2024). El código
// no usa FOT: la edificabilidad sale del plano límite (altura) de cada Unidad de Edificabilidad y
// de la Línea de Frente Interno. Alturas de referencia: USAB0 9 m · USAB1 12 m · USAB2 14,60 m
// (reforma 2024) · USAM 17,20 m · USAA 22,80 m · CM 31,20 m · CA 38 m (+ retiros). Las planchetas
// pueden fijar valores distintos por manzana/parcela: siempre verificar.
export const NORMATIVA_CABA = {
  USAB0: { codigo: "USAB0", nombre: "Unidad de Sustentabilidad de Altura Baja 0", altura: 9, plantas: "PB + 2", pisos: 3 },
  USAB1: { codigo: "USAB1", nombre: "Unidad de Sustentabilidad de Altura Baja 1", altura: 12, plantas: "PB + 3", pisos: 4 },
  USAB2: { codigo: "USAB2", nombre: "Unidad de Sustentabilidad de Altura Baja 2", altura: 14.6, plantas: "PB + 4", pisos: 5 },
  USAM: { codigo: "USAM", nombre: "Unidad de Sustentabilidad de Altura Media", altura: 17.2, plantas: "PB + 5", pisos: 6 },
  USAA: { codigo: "USAA", nombre: "Unidad de Sustentabilidad de Altura Alta", altura: 22.8, plantas: "PB + 7", pisos: 8 },
  CM: { codigo: "CM", nombre: "Corredor Medio", altura: 31.2, plantas: "PB + 9 + retiro", pisos: 10 },
  CA: { codigo: "CA", nombre: "Corredor Alto", altura: 38, plantas: "PB + 11 + retiros", pisos: 12 },
};
export const FUENTE_NORMATIVA = {
  texto: "Código Urbanístico de la Ciudad de Buenos Aires (Ley 6.099, modificada por Ley 6.776/2024)",
  url: "https://boletinoficial.buenosaires.gob.ar/normativaba/norma/770271",
  ciudad3d: "https://ciudad3d.buenosaires.gob.ar/",
};
// Coeficientes del estimador (documentados en la ficha):
//   m² construibles ≈ lote × ocupación media por planta (0,60) × (pisos + 0,5 de retiro)
//   m² vendibles    ≈ m² construibles × 0,75 (descuenta muros, circulaciones y espacios comunes)
// Calibrado con las prefactibilidades publicadas de la muestra (p. ej. USAB2 258 m² → 795 m² construibles).
export const COEF = { ocupacion: 0.6, retiro: 0.5, vendible: 0.75 };

export function codigoNormativa(t) {
  if (!t || t.zona !== "CABA") return null;
  const z = String(t.zonificacion || "").toUpperCase().replace(/[\s.]/g, "");
  if (!z) return null;
  if (z.startsWith("CA") || z.includes("CORREDORALTO")) return NORMATIVA_CABA.CA;
  if (z.startsWith("CM") || z.includes("CORREDORMEDIO")) return NORMATIVA_CABA.CM;
  for (const k of ["USAB0", "USAB1", "USAB2", "USAM", "USAA"]) if (z.includes(k)) return NORMATIVA_CABA[k];
  return null;
}

export function estimarM2(m2, norma) {
  if (!m2 || !norma) return null;
  const c = Math.round(m2 * COEF.ocupacion * (norma.pisos + COEF.retiro));
  return { construibles: c, vendibles: Math.round(c * COEF.vendible) };
}

const mediana = (arr) => {
  const a = arr.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
};
const normTxt = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Contexto de mercado (se calcula una vez por build): mediana USD/m² en pozo por barrio (catálogo
// propio), proyectos por barrio y desarrolladoras activas. Lazy import → lib/terrenos.js sigue
// siendo liviano para el sitemap y la API.
let _ctx = null;
export async function contextoMercado() {
  if (_ctx) return _ctx;
  try {
    const [{ getDesarrollos, getDesarrolladoras }, { mapDesarrollos }] = await Promise.all([import("./content"), import("./catalogo")]);
    const items = mapDesarrollos((await getDesarrollos(5000)) || []).filter((i) => i.etapa !== "Terminado");
    let devs = [];
    try { devs = (await getDesarrolladoras()) || []; } catch {}
    _ctx = { items, devs };
  } catch { _ctx = { items: [], devs: [] }; }
  return _ctx;
}

// Barrio del terreno ↔ barrio del catálogo (Palermo Soho/Hollywood colapsan a Palermo, etc.).
function mismoBarrio(barrioCat, barrioTerreno) {
  const a = normTxt(barrioCat), b = normTxt(barrioTerreno);
  if (!a || !b) return false;
  return a === b || a.startsWith(b + " ") || a.startsWith(b + ",") || a.startsWith(b + "(") || (b === "monserrat" && a.startsWith("montserrat"));
}

export async function potencialTerreno(t) {
  const ctx = await contextoMercado();
  const norma = codigoNormativa(t);
  const precio = Number(t.precioUsd) || null;
  const m2 = Number(t.m2) || null;
  // 1) m² construibles / vendibles: publicados > derivados de lo publicado > estimados por normativa/FOT.
  let base = null, construibles = Number(t.m2Construibles) || null, vendibles = Number(t.m2Vendibles) || null;
  if (vendibles || construibles) {
    base = "publicado";
    if (!vendibles && construibles) { vendibles = Math.round(construibles * COEF.vendible); base = "derivado"; }
  } else if (norma && m2) {
    const e = estimarM2(m2, norma); construibles = e.construibles; vendibles = e.vendibles; base = "estimado";
  } else if (t.fot && m2) {
    construibles = Math.round(m2 * Number(t.fot)); vendibles = Math.round(construibles * COEF.vendible); base = "fot";
  }
  // 2) Mercado: mediana USD/m² en pozo del barrio (≥3 proyectos con precio publicado).
  const enBarrio = ctx.items.filter((i) => mismoBarrio(i.barrio, t.barrio));
  const okM2 = (v) => v && v > 600 && v < 15000;
  const preciosB = enBarrio.map((i) => i.precioM2).filter(okM2);
  // Sin ≥3 proyectos con USD/m² en el barrio → mediana de la zona (CABA o GBA), rotulada como tal.
  let m2Pozo = preciosB.length >= 3 ? mediana(preciosB) : null, m2PozoAmbito = t.barrio, nPozo = preciosB.length;
  if (!m2Pozo) {
    const esCaba = t.zona === "CABA";
    const enZona = ctx.items.filter((i) => (esCaba ? i.lat == null || (i.lat > -34.71 && i.lat < -34.53 && i.lng > -58.54 && i.lng < -58.33) : true));
    const pz = enZona.map((i) => i.precioM2).filter(okM2);
    if (esCaba && pz.length >= 10) { m2Pozo = mediana(pz); m2PozoAmbito = "CABA"; nPozo = pz.length; }
  }
  // 3) Incidencia y ratio terreno / ventas.
  const incidencia = precio && vendibles ? Math.round(precio / vendibles) : null;
  const ingreso = vendibles && m2Pozo ? Math.round(vendibles * m2Pozo) : null;
  const ratio = precio && ingreso ? precio / ingreso : null;
  // El semáforo solo se muestra con precio de venta del PROPIO barrio (con la mediana de CABA sería engañoso:
  // en el sur sobreestima la venta y en el norte la subestima).
  const semaforo = ratio == null || m2PozoAmbito !== t.barrio ? null
    : ratio <= 0.18 ? { tono: "verde", label: "Incidencia baja", txt: "El terreno pesa poco sobre la venta potencial: deja margen para obra, costos y ganancia." }
    : ratio <= 0.25 ? { tono: "ambar", label: "En rango de mercado", txt: "Relación terreno/venta habitual para desarrollos residenciales en CABA. El margen depende del costo de obra y la velocidad de venta." }
    : { tono: "rojo", label: "Exigente", txt: "El terreno pesa mucho sobre la venta potencial: conviene negociar precio, proponer canje por m² o apuntar a un producto de mayor valor." };
  // 4) Incidencia típica del barrio según los terrenos publicados (≥2) o la zona.
  const todos = terrenos().filter((x) => x.slug !== t.slug);
  const incDe = (x) => (Number(x.precioUsd) && Number(x.m2Vendibles) ? x.precioUsd / x.m2Vendibles : null);
  let incB = mediana(todos.filter((x) => normTxt(x.barrio) === normTxt(t.barrio)).map(incDe).filter(Boolean));
  let incBn = todos.filter((x) => normTxt(x.barrio) === normTxt(t.barrio) && incDe(x)).length;
  let incAmbito = t.barrio;
  if (incBn < 2) { incB = mediana(todos.filter((x) => x.zona === t.zona).map(incDe).filter(Boolean)); incBn = todos.filter((x) => x.zona === t.zona && incDe(x)).length; incAmbito = t.zona === "CABA" ? "CABA" : t.zona; }
  // 5) Proyectos en pozo cercanos (mismo barrio; con coordenadas se ordenan por distancia) y desarrolladoras activas.
  const dist = (i) => (t.lat && t.lng && i.lat && i.lng ? Math.hypot((i.lat - t.lat) * 111, (i.lng - t.lng) * 92) : 99);
  const cercanos = enBarrio.map((i) => ({ i, d: dist(i) })).sort((a, b) => a.d - b.d).slice(0, 4).map(({ i, d }) => ({
    slug: i.slug, nombre: i.nombre, barrio: i.barrio, imagen: i.imagen || null, precioM2: i.precioM2 || null, precioLabel: i.precioLabel, etapa: i.etapa, entrega: i.entrega, km: d < 50 ? Math.round(d * 10) / 10 : null,
  }));
  const conteo = new Map();
  // Solo desarrolladoras (no comercializadoras/inmobiliarias que a veces figuran en el campo dev).
  const NO_DEV = /propiedades|broker|inmobiliaria|real\s?estate|bienes\s?ra[ií]ces|negocios inmobiliarios|re\/?max|century/i;
  for (const i of enBarrio) { const n = (i.desarrolladoraNombre || "").trim(); if (n && !NO_DEV.test(n)) conteo.set(n, (conteo.get(n) || 0) + 1); }
  const devIdx = new Map(ctx.devs.map((d) => [normTxt(d.nombre), d]));
  const desarrolladoras = [...conteo.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, c]) => {
    const d = devIdx.get(normTxt(n));
    return { nombre: n, proyectos: c, href: d && d.slug ? `/desarrolladoras/${d.slug}/` : null };
  });
  // 6) Escenarios por zonificación (cuando el aviso no la informa, CABA).
  const escenarios = !norma && t.zona === "CABA" && m2
    ? ["USAB2", "USAM", "USAA", "CM"].map((k) => {
      const n = NORMATIVA_CABA[k]; const e = estimarM2(m2, n);
      return { codigo: k, nombre: n.nombre, altura: n.altura, plantas: n.plantas, construibles: e.construibles, vendibles: e.vendibles, incidencia: precio ? Math.round(precio / e.vendibles) : null };
    })
    : null;
  return {
    norma, base, construibles, vendibles, incidencia, m2Pozo, m2PozoAmbito, nPozo, ingreso, ratio, semaforo,
    incTipica: incB ? Math.round(incB) : null, incTipicaN: incBn, incAmbito, cercanos, nProyectosBarrio: enBarrio.length, desarrolladoras, escenarios,
  };
}
