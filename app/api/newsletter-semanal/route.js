// app/api/newsletter-semanal/route.js — Newsletter semanal "Lo nuevo en pozo esta semana".
// El Apps Script de alertas (contacto@) lo llama los viernes por cada suscriptor y envía el HTML.
// Por qué un endpoint: el contenido (catálogo, precios, plantilla) vive en el sitio; el Apps Script
// sólo tiene la lista de suscriptores y manda. Misma plantilla y link de baja que las alertas.
//
// GET params:
//   email   destinatario (link de baja firmado)
//   zonas   barrios de su alerta (texto libre) → sus barrios aparecen primero
//   desde   id: lanzamientos = proyectos con id > desde (cursor de la semana anterior)
//   excluir slugs ya enviados a esa persona
//   preview "1" → devuelve el HTML directo (para revisar en el navegador)
// Respuesta: { count, slugs, ids, subject, preheader, html, text, maxId, unsubscribe }
import { getDesarrollos } from "../../../lib/wp";
import { mapDesarrollos } from "../../../lib/catalogo";
import { ambientesLabel, entregaLabel } from "../../../lib/ia";
import { BARRIO_CATALOGO, matchBarrioCatalogo, zonaDeBarrio } from "../../../lib/barrios";
import { statsEntradaPorBarrio } from "../../../lib/statsPozo";
import { urlBaja } from "../../../lib/emailBaja";
import { SITE, CATALOGO_URL, INK, MUTE, NAVY, GOLD, esc, money, norm, withUtm, fichaUrl, emailCard, emailLayout, botonPrimario } from "../../../lib/emailTemplate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFS_URL = SITE + "/alertas-de-lanzamientos-en-pozo/";
const utm = (content) => ({ medium: "email", campaign: "newsletter", content });

// Barrios de la alerta → slugs de BARRIO_CATALOGO (match flexible por label).
function slugsDeZonas(raw) {
  const t = norm(raw);
  if (!t) return [];
  return Object.entries(BARRIO_CATALOGO).filter(([slug, c]) => t.includes(norm(c.label)) || t.includes(slug.replace(/-/g, " "))).map(([s]) => s);
}

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const email = (sp.get("email") || "").trim();
  const desde = parseInt(sp.get("desde") || "0", 10) || 0;
  const excluir = new Set(String(sp.get("excluir") || "").split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean));
  const preview = sp.get("preview") === "1";
  const misSlugs = slugsDeZonas(sp.get("zonas") || "");
  const H = { "Cache-Control": "no-store" };

  let raw = [];
  try { raw = (await getDesarrollos(2000)) || []; } catch { raw = []; }
  const idPorSlug = new Map(raw.map((d) => [d.slug, Number(d.id) || 0]));
  const cat = mapDesarrollos(raw).map((p) => ({ ...p, id: idPorSlug.get(p.slug) || 0 }));
  const maxId = cat.reduce((m, p) => Math.max(m, p.id), desde);
  const esMio = (p) => misSlugs.some((s) => matchBarrioCatalogo(p.barrio, s));

  // 1) Lanzamientos de la semana: lo que entró desde el último envío (con foto). Sus barrios primero.
  const usable = cat.filter((p) => p.slug && p.imagen && !excluir.has(String(p.slug).toLowerCase()));
  let nuevos = usable.filter((p) => p.id > desde).sort((a, b) => (Number(esMio(b)) - Number(esMio(a))) || (b.id - a.id));
  // Si la semana vino floja, completamos con lo más reciente de CABA (nunca algo ya enviado).
  if (nuevos.length < 3) {
    const extra = usable.filter((p) => p.id <= desde && p.precioDesde && zonaDeBarrio(p.barrio) === "Capital Federal")
      .sort((a, b) => (Number(esMio(b)) - Number(esMio(a))) || (b.id - a.id));
    nuevos = nuevos.concat(extra.slice(0, 4 - nuevos.length));
  }
  const items = nuevos.slice(0, 5);
  if (!items.length) return Response.json({ count: 0, slugs: [], maxId }, { headers: H });
  const nNuevos = items.filter((p) => p.id > desde).length;

  // 2) Dato de la semana: precio de entrada por barrio (rota cada semana; prioriza un barrio de su alerta).
  const stats = statsEntradaPorBarrio(cat, 3).filter((f) => f.a1 || f.a2);
  const semana = Math.floor(Date.now() / (7 * 864e5));
  const mios = stats.filter((f) => misSlugs.includes(f.slug));
  const pool = mios.length ? mios : stats;
  const fila = pool.length ? pool[semana % pool.length] : null;
  let datoHtml = "", datoTxt = "";
  if (fila) {
    const partes = [fila.a1 ? "monoambiente " + money(fila.a1.med) : "", fila.a2 ? "2 ambientes " + money(fila.a2.med) : "", fila.a3 ? "3 ambientes " + money(fila.a3.med) : ""].filter(Boolean);
    const url = withUtm(SITE + "/desarrollos-inmobiliarios-en-" + fila.slug + "/#precio-entrada", utm("dato"));
    datoTxt = "Dato de la semana — cuánto cuesta entrar en pozo en " + fila.label + " (precio de entrada típico): " + partes.join(" · ") + ". " + url;
    datoHtml =
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fbf7ee;border:1px solid #ecdcb4;border-radius:12px"><tr><td style="padding:16px 18px">' +
      '<div style="font-size:12px;letter-spacing:1.5px;font-weight:bold;color:' + GOLD + '">DATO DE LA SEMANA</div>' +
      '<div style="font-size:16px;font-weight:bold;color:' + NAVY + ';margin-top:6px">Cuánto cuesta entrar en pozo en ' + esc(fila.label) + '</div>' +
      '<p style="margin:6px 0 10px 0;font-size:14px;line-height:1.55;color:' + INK + '">Precio de entrada típico: ' + esc(partes.join(" · ")) + '.</p>' +
      '<a href="' + esc(url) + '" style="font-size:14px;font-weight:bold;color:' + NAVY + '">Ver la tabla completa &rarr;</a>' +
      '</td></tr></table><div style="height:14px;line-height:14px">&nbsp;</div>';
  }

  const fecha = new Date().toLocaleDateString("es-AR", { day: "numeric", month: "long", timeZone: "America/Argentina/Buenos_Aires" });
  const titulo = "Lo nuevo en pozo esta semana";
  const subject = nNuevos >= 2 ? nNuevos + " lanzamientos en pozo esta semana" + (items[0].barrio ? ": " + items[0].nombre + " y más" : "") : "Esta semana en pozo: " + items[0].nombre + " y más proyectos";
  const preheader = (fila ? "Además: cuánto cuesta entrar en " + fila.label + ". " : "") + "Resumen semanal de Departamentos en Pozo.";
  const introHtml =
    '<p style="margin:0;font-size:15px;line-height:1.6;color:' + INK + '">Hola, este es el resumen del ' + esc(fecha) + ': ' +
    (nNuevos ? (nNuevos === 1 ? "el proyecto en pozo que entró" : "los proyectos en pozo que entraron") + " esta semana" : "proyectos en pozo recientes") +
    (misSlugs.length ? ", empezando por tus barrios" : "") + ".</p>";
  const cardsHtml = items.map((p) => {
    const porque = [p.id > desde ? "Nuevo esta semana" : "", p.precioM2 ? "USD " + Math.round(p.precioM2).toLocaleString("es-AR") + "/m²" : "", p.entregaAnio ? "entrega " + p.entregaAnio : ""].filter(Boolean).join(" · ");
    return emailCard(
      { slug: p.slug, nombre: p.nombre, barrio: p.barrio, precioDesde: p.precioDesde, imagen: p.imagen, ambientesLabel: ambientesLabel(p.ambientes, p.ambientesNums), entregaLabel: entregaLabel(p.entrega) },
      { href: withUtm(fichaUrl(p.slug), utm("card")), porque }
    );
  }).join("");
  const ctaHtml = botonPrimario(withUtm(CATALOGO_URL, utm("cta")), "Ver todos los proyectos en pozo");
  const bajaUrl = email ? urlBaja(email) : "";
  const prefsUrl = withUtm(PREFS_URL, utm("preferencias"));
  const html = emailLayout({
    titulo, preheader, introHtml, cardsHtml, despuesCardsHtml: datoHtml, ctaHtml,
    motivo: "Te llega porque te suscribiste a las alertas de Departamentos en Pozo.", bajaUrl, prefsUrl,
  });
  const text = titulo + "\n\n" + items.map((p) => "- " + p.nombre + (p.barrio ? " (" + p.barrio + ")" : "") + (p.precioDesde ? " desde " + money(p.precioDesde) : "") + "\n  " + withUtm(fichaUrl(p.slug), utm("card"))).join("\n") +
    (datoTxt ? "\n\n" + datoTxt : "") + "\n\nVer todos: " + withUtm(CATALOGO_URL, utm("cta")) + (bajaUrl ? "\nDarme de baja: " + bajaUrl : "");

  if (preview) return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", ...H, "X-Robots-Tag": "noindex" } });
  return Response.json({ count: items.length, nuevos: nNuevos, slugs: items.map((p) => p.slug), ids: items.map((p) => p.id), subject, preheader, html, text, maxId, unsubscribe: bajaUrl || null }, { headers: H });
}
