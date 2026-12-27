// lib/calidadFicha.js — Puntaje 0–100 de calidad del contenido de una ficha (estilo "Listing Quality Score").
// Se calcula con el dato crudo del catálogo (data/desarrollo*.json) + ruteo de contacto + WhatsApp + verificación.
import { acf } from "./content";
import RUTEO from "../data/ruteo-leads.json";
import { waParaDev } from "./wa";
import { verificacionDeSlug } from "./verificados";

const txt = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
const vacio = (v) => v == null || String(v).trim() === "" || /^\s*(a\s+)?consultar\s*$/i.test(String(v));
const any = (n, ks) => { for (const k of ks) { const v = acf(n, k); if (!vacio(v)) return v; } return null; };
function amenities(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((a) => (typeof a === "string" ? a : a?.amenity || a?.nombre || a?.label || a?.value || "")).filter(Boolean);
  return String(raw).split(/[,\n;]/).map((s) => s.trim()).filter(Boolean);
}
export function contarFotos(node, imagen) {
  const g1 = Array.isArray(node.galeria) ? node.galeria : [];
  const g2 = Array.isArray(acf(node, "galeria")) ? acf(node, "galeria") : [];
  const html = (node.content && node.content.rendered) || "";
  const cont = [...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]);
  const render = acf(node, "render");
  const urls = [imagen, render, ...g1, ...g2, ...cont].filter((u) => typeof u === "string" && u.length > 8);
  return new Set(urls.map((u) => u.split("?")[0])).size;
}

// Checklist: [clave, etiqueta, puntos, ok, consejo]
export function calidadFicha(node, item) {
  const fotos = contarFotos(node, item && item.imagen);
  const desc = txt((node.content && node.content.rendered) || "").length;
  const amen = amenities(acf(node, "amenities")).length;
  const precioDesde = !vacio(acf(node, "precio_desde")), precioM2 = !vacio(acf(node, "precio_m2"));
  const tip = !vacio(any(node, ["tipologias", "ambientes"]));
  const entrega = !vacio(any(node, ["fecha_entrega", "entrega"]));
  const dir = !vacio(acf(node, "direccion"));
  const geo = item && item.lat != null && item.lng != null;
  const ruteo = ((RUTEO && RUTEO.slugs) || {})[node.slug] || {};
  const mail = /@/.test(String(ruteo.email || ""));
  let wa = false; try { wa = !!(waParaDev(item ? item.desarrolladora : "") || {}).esDelDev; } catch (e) {}
  const html = (node.content && node.content.rendered) || "";
  const media = /youtube\.com|youtu\.be|vimeo\.com|\.mp4|brochure|\.pdf/i.test(html) || !vacio(any(node, ["video", "brochure", "tour"]));
  const financ = !vacio(any(node, ["esquema_cuotas", "anticipo"])) || (Array.isArray(acf(node, "esquema_pago")) && acf(node, "esquema_pago").length > 0);
  const verif = !!verificacionDeSlug(node.slug);
  const checks = [
    ["fotos6", `Al menos 6 fotos o renders (tiene ${fotos})`, 15, fotos >= 6, "Mandanos renders o fotos de obra en buena resolución."],
    ["fotos10", "10 o más imágenes (galería completa)", 5, fotos >= 10, "Las fichas con 10+ imágenes retienen más y reciben más consultas."],
    ["precio", "Precio desde publicado", 15, precioDesde, precioM2 ? "Tiene precio por m²: sumá el precio desde de la unidad más chica." : "Sin precio la ficha pierde consultas: compartí al menos un precio desde."],
    ["tipologias", "Tipologías / ambientes", 10, tip, "Indicá monoambiente, 2, 3 ambientes, etc."],
    ["entrega", "Fecha estimada de entrega", 10, entrega, "Mes y año estimado de posesión."],
    ["direccion", "Dirección y ubicación en el mapa", 10, dir && geo, dir ? "Falta ubicarla en el mapa (confirmá la dirección exacta)." : "Compartí la dirección exacta."],
    ["descripcion", `Descripción completa (${desc} caracteres)`, 10, desc >= 600, "Contanos concepto, terminaciones, amenities y entorno (600+ caracteres)."],
    ["amenities", `Amenities detallados (${amen})`, 8, amen >= 3, "Listá los amenities (pileta, SUM, gimnasio, cocheras…)."],
    ["contacto", "Contacto directo (mail y WhatsApp propio)", 10, mail && wa, mail ? "Sumá un WhatsApp comercial para recibir contactos directos." : "Necesitamos un mail comercial para mandarte los leads."],
    ["media", "Video, tour o brochure", 4, media, "Un video o brochure en PDF suma confianza y tiempo en la ficha."],
    ["verificado", "Datos verificados por la empresa", 3, verif, "Confirmá tus datos en la pestaña Actualizar datos."],
  ];
  // Financiación: dato que el comprador más busca; suma como bonus informativo (no altera el máximo de 100).
  const score = Math.min(100, checks.reduce((s, c) => s + (c[3] ? c[2] : 0), 0));
  return { score, fotos, financiacion: financ, checks: checks.map(([k, l, p, ok, tip]) => ({ k, l, p, ok, tip })) };
}
