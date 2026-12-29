// lib/directorio.js — Directorio B2B unificado por rubro (/directorio/ y /directorio/[rubro]/).
// Solo datos reales: cada rubro lee su fuente existente (desarrolladora.json, inmobiliaria.json +
// comercializadoras del catálogo, corralon.json). Los rubros sin datos todavía se muestran con un
// CTA "Sumá tu empresa" (nunca con fichas inventadas).
// Espacios patrocinados: data/directorio-destacados.json → { "<rubro>": ["<slug>", ...] } (máx. 3 por
// rubro, siempre etiquetados "Destacado · patrocinado"). Corralones también acepta `patrocinado: true`.
import fs from "fs";
import path from "path";
import { getDesarrolladoras, getInmobiliarias, getInmobiliariasExtra, getCorralones, getDesarrollos } from "./content";
import { mapDesarrollos } from "./catalogo";

export const MAX_PATROCINADOS = 3;

export const RUBROS = [
  { slug: "desarrolladoras", nombre: "Desarrolladoras", icon: "domain", corto: "Empresas que desarrollan proyectos en pozo en CABA y GBA.",
    legacy: "/desarrolladoras-inmobiliarias-en-capital-federal/", fuente: "dev" },
  { slug: "inmobiliarias", nombre: "Inmobiliarias que comercializan pozo", icon: "real_estate_agent", corto: "Inmobiliarias y brokers que venden unidades de proyectos en pozo.",
    legacy: "/inmobiliarias-que-venden-proyectos-en-pozo/", fuente: "inmo" },
  { slug: "corralones-y-materiales", nombre: "Corralones y materiales", icon: "storefront", corto: "Corralones, cadenas y fabricantes de materiales para obra.",
    legacy: "/corralones-y-materiales-de-construccion-en-caba/", fuente: "corralon" },
  { slug: "constructoras", nombre: "Constructoras", icon: "construction", corto: "Empresas constructoras con obra residencial identificable.", fuente: "estatico" },
  { slug: "estudios-de-arquitectura", nombre: "Estudios de arquitectura", icon: "architecture", corto: "Estudios que proyectan los edificios residenciales del catálogo.", fuente: "estatico" },
  { slug: "pisos-y-revestimientos", nombre: "Pisos y revestimientos", icon: "grid_view", corto: "Pisos de madera, porcelanato, cerámicos, vinílicos/SPC y deck para constructoras y desarrolladoras.", fuente: "estatico" },
  { slug: "proveedores-de-obra", nombre: "Proveedores de obra", icon: "handyman", corto: "Aberturas, sanitarios, ascensores, calefacción y construcción en seco.", fuente: "estatico" },
  { slug: "financiacion-y-creditos", nombre: "Financiación y créditos", icon: "account_balance", corto: "Bancos con crédito hipotecario en Argentina.", fuente: "estatico" },
  { slug: "escribanias", nombre: "Escribanías", icon: "gavel", corto: "Colegios de escribanos y escribanías con experiencia en pozo.", fuente: "estatico" },
];

export function rubroPorSlug(s) { return RUBROS.find((r) => r.slug === s) || null; }
// URL canónica de cada rubro: los que ya tenían página histórica (con tráfico) se quedan en esa URL.
export function hrefRubro(r) { return r && r.legacy ? r.legacy : `/directorio/${r.slug}/`; }
// Página de medios / contacto para espacios destacados del directorio.
export const URL_DESTACADOS = "/anunciantes/directorios/";

function loadJson(name) {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", `${name}.json`), "utf8")); } catch { return null; }
}

function patrocinadosDe(rubro) {
  const d = loadJson("directorio-destacados") || {};
  return (Array.isArray(d[rubro]) ? d[rubro] : []).slice(0, MAX_PATROCINADOS);
}

const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/\b(sa|srl|s\.a\.|grupo|group|desarrollos?|desarrolladora|developers?|construcciones?|constructora|inmobiliaria|propiedades|de|la|el)\b/g, " ")
  .replace(/[^a-z0-9]+/g, " ").trim();
const ZONA_LABEL = { caba: "CABA", gba: "GBA", "gba-norte": "GBA Norte", "gba-sur": "GBA Sur", "gba-oeste": "GBA Oeste", nacional: "Todo el país" };
const tituloZona = (k) => ZONA_LABEL[k] || String(k || "").split("-").map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");
function iniciales(n) {
  const w = String(n || "").replace(/\(.*?\)/g, "").trim().split(/\s+/).filter(Boolean);
  return ((w[0] || "")[0] || "").toUpperCase() + ((w[1] || "")[0] || "").toUpperCase();
}

// Normaliza cada fuente a una entrada común del directorio.
// { slug, nombre, iniciales, web, href, zona, zonaKeys[], servicios[], proyectos, badge, patrocinado }
export async function entradasRubro(rubroSlug) {
  const r = rubroPorSlug(rubroSlug);
  if (!r || !r.fuente) return [];
  let out = [];
  if (r.fuente === "dev") {
    const devs = await getDesarrolladoras();
    let items = [];
    try { items = mapDesarrollos(await getDesarrollos()); } catch { items = []; }
    const nombresItems = items.map((i) => norm(i.desarrolladoraNombre || i.desarrolladora));
    out = devs.map((d) => {
      const k = norm(d.nombre);
      const n = k && k.length >= 3 ? nombresItems.filter((x) => x && (x === k || x.includes(k))).length : 0;
      return {
        slug: d.slug, nombre: d.nombre, iniciales: d.iniciales || iniciales(d.nombre), web: d.web, href: `/desarrolladoras/${d.slug}/`,
        zona: d.barrios || "", zonaKeys: String(d.barriosKey || "").split(/\s+/).filter(Boolean),
        servicios: [d.estructura, d.badge].filter(Boolean), proyectos: Math.max(n, (d.proyectosSlug || []).length),
        desc: d.desc || "",
      };
    });
  } else if (r.fuente === "inmo") {
    const base = await getInmobiliarias();
    let extra = [];
    try { extra = (await getInmobiliariasExtra()).filter((x) => (x.proyectosSlug || []).length > 0); } catch { extra = []; }
    const vistos = new Set();
    out = [...base, ...extra].filter((d) => (vistos.has(d.slug) ? false : vistos.add(d.slug))).map((d) => {
      const proyectos = (d.proyectosSlug || []).length;
      return {
        slug: d.slug, nombre: d.nombre, iniciales: d.iniciales || iniciales(d.nombre), web: d.web,
        href: proyectos > 0 || d.landeable ? `/inmobiliaria/${d.slug}/` : "",
        zona: d.zonas || "", zonaKeys: String(d.zonasKey || "").split(/\s+/).filter(Boolean),
        servicios: [d.espec, d.matricula && !/no\s*public/i.test(d.matricula) ? `Matrícula ${d.matricula}` : ""].filter(Boolean),
        proyectos, desc: "",
      };
    });
  } else if (r.fuente === "corralon") {
    const cs = await getCorralones();
    out = cs.map((c) => ({
      slug: String(c.slug || c.nombre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      nombre: c.nombre, iniciales: c.iniciales || iniciales(c.nombre), web: c.web, href: "",
      zona: c.zona || "", zonaKeys: String(c.zonaKey || "").split(/\s+/).filter(Boolean),
      servicios: [c.tipo, c.espec].filter(Boolean), proyectos: null, desc: c.desc || "", badge: c.badge || "", _patro: c.patrocinado === true,
      _landing: true,
    }));
  } else if (r.fuente === "estatico") {
    const data = loadJson("directorio-rubros") || {};
    out = (Array.isArray(data[r.slug]) ? data[r.slug] : []).map((c) => {
      const proys = Array.isArray(c.proyectosCatalogo) ? c.proyectosCatalogo : [];
      const web = c.web || "";
      const listaProy = proys.slice(0, 3).map((p) => p.nombre.split(" — ")[0]).join(", ");
      return {
        slug: String(c.slug || c.nombre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        nombre: c.nombre, iniciales: iniciales(c.nombre), web, _landing: true,
        href: "", showroom: c.showroom || "", mayorista: !!c.mayorista, fuente: c.fuente || "",
        proyectosCatalogo: proys, descLarga: c.desc || "", galeria: Array.isArray(c.galeria) ? c.galeria : [],
        // Perfil enriquecido (todo público, de su sitio oficial). El mail NUNCA se expone: ver emailEmpresa().
        whatsapp: String(c.whatsapp || "").replace(/\D/g, ""), telefono: c.telefono || "", horarios: c.horarios || "",
        showrooms: Array.isArray(c.showrooms) ? c.showrooms : [], certificaciones: c.certificaciones || [], obras: c.obras || [],
        cifras: c.cifras || [], portada: c.portada || "", fundacion: c.fundacion || null, paraObras: c.paraObras || "",
        redes: c.redes || {}, actualizado: c.actualizado || "",
        zona: c.zona || "", zonaKeys: c.zonaKeys || [],
        servicios: c.servicios || [], proyectos: proys.length ? proys.length : null,
        desc: [c.desc, listaProy ? `En el catálogo: ${listaProy}${proys.length > 3 ? "…" : ""}.` : ""].filter(Boolean).join(" "),
      };
    });
  }
  const patro = new Set(patrocinadosDe(r.slug));
  let nPatro = 0;
  out = out.map((e) => {
    const p = (patro.has(e.slug) || e._patro) && nPatro < MAX_PATROCINADOS;
    if (p) nPatro++;
    const { _patro, _landing, ...rest } = e;
    const href = _landing ? `/directorio/${r.slug}/${e.slug}/` : rest.href;
    return { ...rest, href, patrocinado: !!p };
  });
  return out;
}

export function zonasDe(entradas) {
  const m = new Map();
  for (const e of entradas) for (const k of e.zonaKeys || []) m.set(k, (m.get(k) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ key: k, label: tituloZona(k), n }));
}

export async function resumenRubros() {
  const res = [];
  for (const r of RUBROS) {
    let n = 0;
    try { n = (await entradasRubro(r.slug)).length; } catch { n = 0; }
    res.push({ ...r, n });
  }
  return res;
}

// ---- Landings por empresa (/directorio/[rubro]/[empresa]/) ----
// Solo rubros sin landing propia previa (estáticos + corralones). Desarrolladoras e inmobiliarias ya
// tienen /desarrolladoras/[slug]/ e /inmobiliaria/[slug]/.
export const RUBROS_CON_LANDING = RUBROS.filter((r) => r.fuente === "estatico" || r.fuente === "corralon").map((r) => r.slug);

/** Empresa "fina": sin descripción y con pocos datos → noindex (la página igual existe para el lead). */
export function empresaIndexable(e) {
  if (!e) return false;
  const datos = (e.desc ? 1 : 0) + ((e.servicios || []).length >= 2 ? 1 : 0) + (e.web ? 1 : 0) + (e.proyectos ? 1 : 0) + (e.showroom || (e.showrooms || []).length ? 1 : 0) + (e.whatsapp || e.telefono ? 1 : 0);
  return datos >= 3;
}

export async function getEmpresa(rubroSlug, empresaSlug) {
  if (!RUBROS_CON_LANDING.includes(rubroSlug)) return null;
  const es = await entradasRubro(rubroSlug);
  return es.find((e) => e.slug === empresaSlug) || null;
}

export async function paramsEmpresas() {
  const out = [];
  for (const r of RUBROS_CON_LANDING) {
    let es = [];
    try { es = await entradasRubro(r); } catch { es = []; }
    for (const e of es) out.push({ rubro: r, empresa: e.slug });
  }
  return out;
}

/** Para app/sitemap.js: URLs absolutas-relativas de las landings indexables. */
export async function directorioEmpresasSitemap() {
  const out = [];
  for (const r of RUBROS_CON_LANDING) {
    let es = [];
    try { es = await entradasRubro(r); } catch { es = []; }
    for (const e of es) if (empresaIndexable(e)) out.push(`/directorio/${r}/${e.slug}/`);
  }
  return out;
}

/** Mail de la empresa SOLO del lado servidor (nunca se manda al cliente). */
export async function emailEmpresa(rubroSlug, empresaSlug) {
  const r = rubroPorSlug(rubroSlug);
  if (!r) return "";
  const slugDe = (c) => String(c.slug || c.nombre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  let lista = [];
  if (r.fuente === "estatico") { const d = loadJson("directorio-rubros") || {}; lista = Array.isArray(d[r.slug]) ? d[r.slug] : []; }
  else if (r.fuente === "corralon") { try { lista = await getCorralones(); } catch { lista = []; } }
  const c = lista.find((x) => slugDe(x) === empresaSlug);
  const m = c && (c.email || c.mail) ? String(c.email || c.mail).trim() : "";
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m) ? m : "";
}
