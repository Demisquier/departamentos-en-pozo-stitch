// lib/uruguay.js — Catálogo y helpers de la sección /uruguay/ (proyectos en pozo en Uruguay,
// pensado sobre todo para inversores argentinos). Datos en data/uruguay.json (relevados de las webs
// oficiales de cada desarrolladora). Separado del catálogo argentino para no mezclar barrios/índices.
import UY from "../data/uruguay.json";

export const SITE = "https://departamentosenpozo.com.ar";
export const UY_BASE = "/uruguay/";
export const CIUDADES = {
  "montevideo": { label: "Montevideo", h1: "Departamentos en pozo en Montevideo", intro: "Montevideo concentra la mayor oferta de proyectos en pozo de Uruguay, en buena parte bajo el régimen de Vivienda Promovida (Ley 18.795). Los barrios con más proyectos son Cordón, Tres Cruces, La Blanqueada, Buceo y Palermo; Pocitos y Punta Carretas suman proyectos fuera del régimen." },
  "punta-del-este": { label: "Punta del Este", h1: "Departamentos en pozo en Punta del Este", intro: "En Punta del Este hay proyectos en pozo tanto de Vivienda Promovida (sobre Av. Roosevelt) como torres de alta gama en la Península y entre Playa Brava y Playa Mansa. Es el destino uruguayo con mayor proporción de compradores argentinos." },
  "ciudad-de-la-costa": { label: "Ciudad de la Costa (Canelones)", h1: "Departamentos en pozo en Ciudad de la Costa", intro: "Ciudad de la Costa, en Canelones y pegada a Carrasco, suma proyectos en pozo de Vivienda Promovida con formato de condominio (amenities, verde) a minutos de Montevideo y del aeropuerto de Carrasco." },
};

export function proyectosUY() { return (UY.proyectos || []).slice(); }
export function proyectoUY(slug) { return (UY.proyectos || []).find((p) => p.slug === slug) || null; }
export function porCiudad(c) { return proyectosUY().filter((p) => p.ciudadSlug === c); }
export const actualizadoUY = UY.actualizado || "";

export const usd = (n) => (n ? "USD " + Math.round(n).toLocaleString("es-AR") : "Consultar");
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export function entregaTxt(e) {
  const s = String(e || "");
  if (/^\d{6}$/.test(s)) return MESES[+s.slice(4, 6) - 1] + " " + s.slice(0, 4);
  return s || "";
}
export function ambTxt(t) {
  const n = (t || []).map((x) => parseInt(x, 10)).filter(Boolean).sort((a, b) => a - b);
  if (!n.length) return "";
  const lab = n.map((x) => (x === 1 ? "mono" : x));
  return (lab.length > 1 ? lab[0] + " a " + lab[lab.length - 1] : lab[0]) + (n[n.length - 1] === 1 ? "ambiente" : " amb.");
}
export function ordenar(arr) {
  // Primero con precio publicado (más barato primero), después el resto.
  return arr.slice().sort((a, b) => (a.precioDesde ? 0 : 1) - (b.precioDesde ? 0 : 1) || (a.precioDesde || 0) - (b.precioDesde || 0));
}
export function stats(arr) {
  const p = arr.map((x) => x.precioDesde).filter(Boolean).sort((a, b) => a - b);
  return {
    n: arr.length,
    min: p[0] || null,
    med: p.length ? (p.length % 2 ? p[(p.length - 1) / 2] : Math.round((p[p.length / 2 - 1] + p[p.length / 2]) / 2)) : null,
    vp: arr.filter((x) => x.viviendaPromovida === true).length,
  };
}

// Ambientes como números (1 = monoambiente). Acepta "2_ambientes", "mono", 2.
export function ambNums(t) {
  return (t || []).map((x) => (/mono/i.test(String(x)) ? 1 : parseInt(x, 10))).filter(Boolean);
}
// Versión liviana para el buscador cliente (solo lo que necesita la card + filtros).
export function paraBuscador(arr) {
  return arr.map((p) => ({
    slug: p.slug, nombre: p.nombre, ciudad: p.ciudad, ciudadSlug: p.ciudadSlug, barrio: p.barrio,
    vp: p.viviendaPromovida === true, estado: p.estado || "", precio: p.precioDesde || null,
    amb: ambNums(p.tipologias), entrega: String(p.entrega || ""), dev: p.desarrolladora || "", foto: (p.fotos || [])[0] || "",
  }));
}
