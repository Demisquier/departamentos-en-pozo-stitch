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
  { slug: "constructoras", nombre: "Constructoras", icon: "construction", corto: "Empresas constructoras que ejecutan obras residenciales.", fuente: null },
  { slug: "estudios-de-arquitectura", nombre: "Estudios de arquitectura", icon: "architecture", corto: "Estudios que proyectan edificios residenciales.", fuente: null },
  { slug: "escribanias", nombre: "Escribanías", icon: "gavel", corto: "Escribanías con experiencia en boletos, fideicomisos y escrituras de pozo.", fuente: null },
  { slug: "financiacion-y-creditos", nombre: "Financiación y créditos", icon: "account_balance", corto: "Bancos y entidades con crédito para comprar en pozo.", fuente: null },
  { slug: "proveedores-de-obra", nombre: "Proveedores de obra", icon: "handyman", corto: "Aberturas, ascensores, instalaciones y otros proveedores para desarrolladoras.", fuente: null },
];

export function rubroPorSlug(s) { return RUBROS.find((r) => r.slug === s) || null; }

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
const tituloZona = (k) => String(k || "").split("-").map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");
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
      servicios: [c.tipo, c.espec].filter(Boolean), proyectos: null, desc: "", badge: c.badge || "", _patro: c.patrocinado === true,
    }));
  }
  const patro = new Set(patrocinadosDe(r.slug));
  let nPatro = 0;
  out = out.map((e) => {
    const p = (patro.has(e.slug) || e._patro) && nPatro < MAX_PATROCINADOS;
    if (p) nPatro++;
    const { _patro, ...rest } = e;
    return { ...rest, patrocinado: !!p };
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
