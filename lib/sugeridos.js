// lib/sugeridos.js — Mail automático para consultas SIN proyecto (chat general, home, búsqueda).
// Antes caían en contacto@ y nadie respondía. Ahora: minutos después, la persona recibe 3-5
// proyectos que encajan con lo que pidió (barrio / presupuesto / ambientes) y en cada uno un
// botón "Quiero que me contacten". Si lo toca → confirma → el lead va a esa desarrolladora.
//
// Por qué el link va cifrado: el botón tiene que saber quién es la persona sin pedirle los datos
// de nuevo, pero sus datos NO pueden viajar legibles en la URL. Se cifran con AES-256-GCM usando
// MAIL_SECRET (solo el server puede leerlos) y vencen a los 30 días.
import crypto from "node:crypto";
import { loadCatalogo, cardFrom, parseBudget, detectBarrio } from "./ia";
import { landingDeBarrio, zonaDeBarrio, BARRIO_CATALOGO, NEARBY_CATALOGO, matchBarrioCatalogo } from "./barrios";
import { urlBaja } from "./emailBaja";
import { SITE, CONTACTO, CATALOGO_URL, INK, MUTE, NAVY, GOLD, esc, money, norm, withUtm, emailCard, emailLayout, botonPrimario, landingBarrio } from "./emailTemplate";

const TTL_MS = 30 * 864e5;
const key = () => crypto.createHash("sha256").update("sug:" + String(process.env.MAIL_SECRET || "x")).digest();
const b64u = (b) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");

// Token opaco con { n, e, w, s, t } (nombre, email, whatsapp, slug, timestamp).
export function tokenContacto({ nombre, email, whatsapp, slug }) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(JSON.stringify({ n: nombre || "", e: email || "", w: whatsapp || "", s: slug, t: Date.now() }), "utf8"), c.final()]);
  return b64u(Buffer.concat([iv, c.getAuthTag(), data]));
}
export function leerToken(tok) {
  try {
    const raw = unb64u(tok);
    const d = crypto.createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    const j = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8"));
    if (!j || !j.s || Date.now() - Number(j.t || 0) > TTL_MS) return null;
    return j;
  } catch { return null; }
}
export const urlContactar = (datos) => SITE + "/api/lead/contactar/?k=" + tokenContacto(datos);

// ¿Corresponde mandar sugeridos? Consulta real, con email válido y sin proyecto elegido.
export function esConsultaSinProyecto(lead) {
  const l = lead || {};
  if (l.proyectoSlug || l.proyecto) return false;
  if (l.tipo === "intake" || /^alerta/i.test(String(l.tipo || "")) || /^alerta$/i.test(String(l.origen || ""))) return false;
  if (/^suscripci[oó]n a alertas/i.test(String(l.mensaje || ""))) return false;
  if (String(l.origen || "") === "mail_sugeridos") return false;
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(l.email || "").trim());
}

// 1 envío por email cada 30 días (best-effort en memoria por instancia; Fluid reutiliza instancias).
const ENVIADOS = new Map();
export function yaEnviado(email) {
  const e = String(email || "").trim().toLowerCase(), now = Date.now();
  if (ENVIADOS.size > 5000) for (const [k, t] of ENVIADOS) if (now - t > TTL_MS) ENVIADOS.delete(k);
  const prev = ENVIADOS.get(e);
  if (prev && now - prev < TTL_MS) return true;
  ENVIADOS.set(e, now);
  return false;
}

// Qué pidió: barrio (landing), presupuesto USD y ambientes, desde campos o texto libre.
export function criterios(lead, cat) {
  const texto = [lead.barrio, lead.presupuesto, lead.ambientes, lead.mensaje, lead.busqueda, lead.q].filter(Boolean).join(" ");
  const crudo = String(lead.barrio || "").trim() || detectBarrio(cat, texto);
  let slugB = crudo ? landingDeBarrio(crudo) : null;
  if (!slugB) {
    const t = norm(texto);
    slugB = Object.keys(BARRIO_CATALOGO).find((k) => t.includes(norm(BARRIO_CATALOGO[k].label))) || null;
  }
  const pres = parseBudget(String(lead.presupuesto || "")) || parseBudget(texto);
  const mA = String(lead.ambientes || "").match(/\d/) || norm(texto).match(/(\d)\s*amb/);
  const amb = mA ? (mA[1] || mA[0]) : null;
  return { barrioSlug: slugB, barrioLabel: slugB ? BARRIO_CATALOGO[slugB].label : (crudo || ""), presupuesto: pres && pres >= 20000 ? pres : null, ambientes: amb };
}

function puntaje(p, c) {
  let s = 0;
  if (c.barrioSlug) {
    const l = landingDeBarrio(p.barrio);
    if (l === c.barrioSlug) s += 8;
    else if (l && (NEARBY_CATALOGO[c.barrioSlug] || []).includes(l)) s += 4;
    else s -= 3;
  }
  if (c.presupuesto) {
    if (!p.precioDesde) s -= 1;
    else if (p.precioDesde <= c.presupuesto) s += 5 - Math.min(3, (c.presupuesto - p.precioDesde) / c.presupuesto * 6);
    else if (p.precioDesde <= c.presupuesto * 1.1) s += 1;
    else s -= 6;
  }
  if (c.ambientes) {
    const a = (p.ambientesNums || []).map((x) => String(x).replace(/\D/g, ""));
    if (a.includes(String(c.ambientes))) s += 3;
  }
  if (p.imagen) s += 1;
  if (p.precioDesde) s += 1;
  if (p.entregaAnio && p.entregaAnio <= new Date().getFullYear() + 2) s += 0.5;
  return s;
}

// Elige 3-5 proyectos. Sin criterios → destacados de CABA con foto+precio, 1 por barrio.
export function elegir(cat, c, limit = 4) {
  const ok = cat.filter((p) => p.slug && p.imagen && p.nombre);
  const hayCriterio = !!(c.barrioSlug || c.presupuesto || c.ambientes);
  if (!hayCriterio) {
    const caba = ok.filter((p) => p.precioDesde && zonaDeBarrio(p.barrio) === "Capital Federal" && landingDeBarrio(p.barrio))
      .sort((a, b) => (a.entregaAnio || 9999) - (b.entregaAnio || 9999));
    const vistos = new Set(), out = [];
    for (const p of caba) { const l = landingDeBarrio(p.barrio); if (vistos.has(l)) continue; vistos.add(l); out.push(p); if (out.length >= limit) break; }
    return { items: out, generico: true };
  }
  const items = ok.map((p) => ({ p, s: puntaje(p, c) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.p);
  if (items.length < 3) return elegir(cat, {}, limit);
  return { items, generico: false };
}

function porQue(p, c) {
  const partes = [];
  const l = landingDeBarrio(p.barrio);
  if (c.barrioSlug && l === c.barrioSlug) partes.push("En " + c.barrioLabel);
  else if (c.barrioSlug && l && (NEARBY_CATALOGO[c.barrioSlug] || []).includes(l)) partes.push("Cerca de " + c.barrioLabel);
  if (c.presupuesto && p.precioDesde && p.precioDesde <= c.presupuesto) partes.push("dentro de tu presupuesto");
  if (c.ambientes && (p.ambientesNums || []).map((x) => String(x).replace(/\D/g, "")).includes(String(c.ambientes))) partes.push("tiene " + c.ambientes + " ambientes");
  if (p.entregaAnio) partes.push("entrega " + p.entregaAnio);
  if (!partes.length) return "";
  const s = partes.slice(0, 3).join(" · ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function botonContactar(href) {
  return '<tr><td style="padding:0 0 22px 0" align="center"><a href="' + esc(href) + '" style="display:block;background:' + GOLD + ';color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;text-decoration:none;padding:13px 18px;border-radius:10px;text-align:center">Quiero que me contacten por este proyecto</a></td></tr>';
}

// Arma el mail. `datos` = { nombre, email, whatsapp } de la persona (para los botones).
export async function armarMailSugeridos(lead, { cat } = {}) {
  cat = cat || await loadCatalogo();
  const c = criterios(lead, cat);
  const { items, generico } = elegir(cat, c, 4);
  if (!items.length) return null;
  const saludo = String(lead.nombre || "").trim().split(/\s+/)[0] || "";
  const email = String(lead.email || "").trim().toLowerCase();
  const utm = (content) => ({ medium: "email", campaign: "sugeridos", content });

  const pedido = [c.barrioLabel && !generico ? "en " + c.barrioLabel : "", c.ambientes && !generico ? "de " + c.ambientes + " ambientes" : "", c.presupuesto && !generico ? "hasta " + money(c.presupuesto) : ""].filter(Boolean).join(", ");
  const titulo = generico ? "Proyectos en pozo para empezar" : "Proyectos en pozo " + (pedido || "para vos");
  const subject = (saludo ? saludo + ", " : "") + (generico ? items.length + " proyectos en pozo para arrancar tu búsqueda" : items.length + " proyectos en pozo " + (pedido || "que encajan con tu consulta"));
  const minP = items.map((p) => p.precioDesde).filter(Boolean).sort((a, b) => a - b)[0];
  const preheader = "Elegí el que te guste y te contacta directo la desarrolladora" + (minP ? ". Desde " + money(minP) : "") + ".";

  const introHtml =
    '<p style="margin:0;font-size:15px;line-height:1.6;color:' + INK + '">' + (saludo ? "Hola " + esc(saludo) + "," : "Hola,") + " gracias por tu consulta en Departamentos en Pozo.</p>" +
    '<p style="margin:10px 0 0 0;font-size:15px;line-height:1.6;color:' + MUTE + '">' +
    (generico ? "Para que no arranques de cero, te dejamos algunos de los proyectos más completos del catálogo." : "Seleccionamos estos proyectos " + esc(pedido) + ".") +
    " Si alguno te interesa, tocá <b>“Quiero que me contacten”</b> y le pasamos tu consulta directo a la desarrolladora o comercializadora.</p>";

  const cardsHtml = items.map((p) => {
    const card = cardFrom(p);
    return emailCard({ ...card, ambientesLabel: card.ambientes }, { href: withUtm(card.url, utm("card")), porque: porQue(p, c) }) +
      botonContactar(urlContactar({ nombre: lead.nombre || "", email, whatsapp: lead.whatsapp || "", slug: p.slug }));
  }).join("");

  const landing = c.barrioSlug ? landingBarrio(c.barrioLabel, cat) : null;
  const ctaUrl = withUtm(landing ? landing.url : CATALOGO_URL, utm("cta"));
  const ctaLabel = landing ? "Ver todos los proyectos en " + landing.label : "Ver todos los proyectos en pozo";
  const ctaHtml = botonPrimario(ctaUrl, ctaLabel) +
    '<p style="margin:14px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:' + MUTE + '">¿Buscás algo distinto? Respondé este mail contándonos barrio, ambientes y presupuesto.</p>';

  const bajaUrl = email ? urlBaja(email) : "";
  const html = emailLayout({ titulo, preheader, introHtml, cardsHtml, ctaHtml, motivo: "Te escribimos porque hiciste una consulta en Departamentos en Pozo.", bajaUrl });
  const text = titulo + "\n\n" + items.map((p) => "- " + p.nombre + (p.barrio ? " (" + p.barrio + ")" : "") + (p.precioDesde ? " desde " + money(p.precioDesde) : "") +
    "\n  Ver ficha: " + withUtm(cardFrom(p).url, utm("card")) + "\n  Quiero que me contacten: " + urlContactar({ nombre: lead.nombre || "", email, whatsapp: lead.whatsapp || "", slug: p.slug })).join("\n") +
    "\n\n" + ctaLabel + ": " + ctaUrl + "\n\nDepartamentos en Pozo — " + CONTACTO + (bajaUrl ? "\nDarme de baja: " + bajaUrl : "");
  return { subject, preheader, html, text, unsubscribe: bajaUrl || undefined, slugs: items.map((p) => p.slug), criterios: c, generico };
}
