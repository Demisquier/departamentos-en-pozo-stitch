// lib/leadPipeline.js — Pipeline de leads 100% en Vercel (reemplaza el doPost del Apps Script).
// Por cada lead: 1) dedup  2) guarda fila en la planilla (mismas columnas, mapeadas por encabezado)
// 3) manda el lead DESDE contacto@ al destino (inmobiliaria > desarrolladora > contacto@)
// 4) te manda la copia interna con el ruteo y, si falta el contacto de la inmobiliaria, un link
//    para cargarlo una sola vez  5) manda el mail de "similares" al interesado (máx. 1 cada 7 días).
import crypto from "node:crypto";
import { sheetsReady, tabs, getValues, appendRow } from "./googleSheets";
import { sendMail, resendReady } from "./resend";
import { resolverDestino, CONTACTO } from "./leadRouting";
import { esConsultaSinProyecto, yaEnviado, armarMailSugeridos } from "./sugeridos";
import { hmacMail } from "./secretos";

export const SITE = "https://departamentosenpozo.com.ar";

// Dos variantes del modo Vercel (LEADS_PIPELINE=vercel):
//  • Con service account (GOOGLE_SA_*): Vercel escribe la planilla directo.
//  • Sin service account ("híbrido", sin claves): la fila la sigue guardando el Apps Script
//    (con su dedup y su mail de similares), y Vercel hace el ruteo + el mail al destino.
//    Se le manda `_vercel: true` para que el Apps Script NO mande su mail viejo de ruteo.
export const SHEET_WEBHOOK = "https://script.google.com/macros/s/AKfycbxQYPNfcKOdHuATx7f7XvXKFPJ7eVvmD7EJwJmSqN4C6PXZIauk59dOgwQE3nMlYvZf0Q/exec";
// Secreto compartido con el Apps Script (doPost rechaza requests sin `_secret` cuando la
// propiedad APPS_SCRIPT_SECRET está cargada en el script). Sin la env, no se agrega nada.
export function conSecreto(obj) {
  const s = process.env.APPS_SCRIPT_SECRET;
  return s ? { ...obj, _secret: s } : obj;
}
export function pipelineVercelActivo() {
  return process.env.LEADS_PIPELINE === "vercel" && resendReady();
}

// Token HMAC para el link "cargar contacto" (sólo lo genera el server, con MAIL_SECRET).
export function firmar(nombre) {
  return hmacMail("inmo:" + nombre, 32);
}
export function linkCargarContacto(nombre, proyecto) {
  return SITE + "/api/inmo-contacto?n=" + encodeURIComponent(nombre) + "&p=" + encodeURIComponent(proyecto || "") + "&t=" + firmar(nombre);
}

// Loop con la desarrolladora: links firmados en el mail del lead ("ya lo contacté", "no pude",
// "cambiar a dónde recibo"). No llevan datos personales: sólo un id corto del lead.
export function firmarFeedback(id, accion, to) {
  return hmacMail("fb:" + id + ":" + accion + ":" + to, 24);
}
export function leadId(lead) {
  return crypto.createHash("sha256").update(String(lead.whatsapp || "") + "|" + String(lead.email || "") + "|" + String(lead.proyectoSlug || lead.proyecto || "") + "|" + new Date().toISOString().slice(0, 10)).digest("hex").slice(0, 10);
}
function linkFeedback(lead, dest, accion) {
  const id = leadId(lead);
  return SITE + "/api/lead-feedback?a=" + accion + "&id=" + id + "&to=" + encodeURIComponent(dest.to) + "&n=" + encodeURIComponent(dest.nombre) +
    "&p=" + encodeURIComponent(lead.proyecto || "") + "&t=" + firmarFeedback(id, accion, dest.to);
}

// Lead score 0-100 con lo que ya capturamos (sin pedir nada extra al usuario).
export function scoreLead(lead) {
  let s = 0;
  const wa = String(lead.whatsapp || "").replace(/\D/g, "");
  if (wa.length >= 8) s += 30;
  if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(String(lead.email || ""))) s += 20;
  const nom = String(lead.nombre || "").trim();
  if (nom.length >= 2 && !/quiero|contacten|hola|^-$|@|\d/i.test(nom)) s += 15;
  if (String(lead.presupuesto || "").trim()) s += 15;
  if (String(lead.interes || lead.objetivo || "").trim()) s += 10;
  if (lead.proyectoSlug) s += 10;
  const label = s >= 70 ? "Alta" : s >= 40 ? "Media" : "Inicial";
  return { score: Math.min(100, s), label };
}

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const hnorm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");

// Encabezado de la planilla -> campo del lead.
function campoDe(h) {
  const k = hnorm(h);
  if (/^(fecha|timestamp|date|hora)/.test(k)) return "fecha";
  if (/^(email|mail|correo)/.test(k)) return "email";
  if (/^(whatsapp|wpp|telefono|tel|celular)/.test(k)) return "whatsapp";
  if (/^(proyectoslug|slug)/.test(k)) return "proyectoSlug";
  if (/^(ruteado|ruteo|destino|enviadoa|derivado)/.test(k)) return "destino";
  if (/^(interes|objetivo)/.test(k)) return "interes";
  if (/^(mensaje|consulta|comentario)/.test(k)) return "mensaje";
  if (/^(zonas|zona|barrio)/.test(k)) return "zonas";
  for (const f of ["origen", "tipo", "nombre", "proyecto", "ambientes", "presupuesto", "desarrolladora", "comercializadora"]) if (k.startsWith(f)) return f;
  return null;
}

function fechaAR(d = new Date()) {
  const p = new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Buenos_Aires", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || {}).value || "";
  return `${g("day")}/${g("month")}/${g("year")} ${g("hour")}:${g("minute")}:${g("second")}`;
}
function parseFecha(s) {
  const m = String(s || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime() : NaN;
}

let _tab = null;
async function leadsTab() {
  if (process.env.LEADS_SHEET_TAB) return process.env.LEADS_SHEET_TAB;
  if (!_tab) _tab = (await tabs())[0];
  return _tab;
}


// Links accionables en el mail del lead: ficha del proyecto, WhatsApp (wa.me) y email.
const fichaUrlLead = (lead) => (lead.proyectoSlug ? SITE + "/desarrollos-inmobiliarios/" + encodeURIComponent(lead.proyectoSlug) + "/" : "");
const waDigits = (w) => { let d = String(w || "").replace(/\D/g, ""); if (!d) return ""; if (d.length === 10) d = "549" + d; else if (d.startsWith("0")) d = "549" + d.replace(/^0/, ""); return d.length >= 10 ? d : ""; };
function celdaLead(k, v, lead) {
  const a = (href, t) => '<a href="' + href + '" style="color:#0f1f3d">' + esc(t) + "</a>";
  if (k === "Proyecto" && fichaUrlLead(lead)) return a(fichaUrlLead(lead), v);
  if (k === "Email" && /@/.test(v)) return a("mailto:" + v, v);
  if (k === "WhatsApp" && waDigits(v)) return a("https://wa.me/" + waDigits(v), v);
  return esc(v);
}
function botonesContacto(lead, proyecto) {
  const b = [];
  const wa = waDigits(lead.whatsapp);
  const nom = String(lead.nombre || "").split(/\s+/)[0];
  if (wa) b.push('<a href="https://wa.me/' + wa + "?text=" + encodeURIComponent("Hola" + (nom && nom.length < 20 ? " " + nom : "") + ", te escribo por tu consulta en Departamentos en Pozo sobre " + proyecto + ".") + '" style="display:inline-block;background:#25d366;color:#fff;padding:9px 14px;border-radius:6px;text-decoration:none;font-weight:bold">Escribirle por WhatsApp</a>');
  if (/@/.test(lead.email || "")) b.push('<a href="mailto:' + esc(lead.email) + "?subject=" + encodeURIComponent("Tu consulta por " + proyecto) + '" style="display:inline-block;border:1px solid #0f1f3d;color:#0f1f3d;padding:8px 14px;border-radius:6px;text-decoration:none">Responder por email</a>');
  if (fichaUrlLead(lead)) b.push('<a href="' + fichaUrlLead(lead) + '" style="color:#0f1f3d;font-size:13px">Ver la ficha publicada</a>');
  return b.length ? '<p style="margin:14px 0">' + b.join(" &nbsp; ") + "</p>" : "";
}

function mailLead(lead, dest) {
  const filas = [["Nombre", lead.nombre], ["Email", lead.email], ["WhatsApp", lead.whatsapp], ["Proyecto", lead.proyecto],
    ["Consulta", lead.mensaje], ["Interés", lead.interes || lead.objetivo], ["Presupuesto", lead.presupuesto],
    ["Zonas / ambientes", [lead.zonas, lead.ambientes].filter(Boolean).join(" / ")], ["Origen", lead.origenAds]].filter(([, v]) => v);
  const proyecto = lead.proyecto || "un proyecto";
  const sc = scoreLead(lead);
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1c2431;max-width:560px">' +
    "<p>Hola, equipo de " + esc(dest.nombre) + ":</p>" +
    "<p>Una persona consultó por <b>" + esc(proyecto) + "</b> en Departamentos en Pozo (sitio independiente de análisis de proyectos en pozo) y dejó sus datos:</p>" +
    '<table style="border-collapse:collapse">' + filas.map(([k, v]) => '<tr><td style="padding:3px 12px 3px 0;color:#5b6675">' + esc(k) + "</td><td><b>" + celdaLead(k, v, lead) + "</b></td></tr>").join("") + "</table>" +
    '<p style="font-size:13px;color:#5b6675">Calidad del contacto: <b>' + sc.label + "</b> (" + sc.score + "/100 según los datos que dejó)</p>" +
    botonesContacto(lead, proyecto) +
    "<p>Pueden escribirle directamente mencionando que consultó por Departamentos en Pozo.</p>" +
    '<p style="margin:18px 0 6px">¿Pudieron contactarlo? Un clic nos ayuda a mejorar:</p>' +
    '<p><a href="' + linkFeedback(lead, dest, "contactado") + '" style="display:inline-block;background:#0f1f3d;color:#fff;padding:9px 14px;border-radius:6px;text-decoration:none;font-weight:bold">✓ Ya lo contacté</a> &nbsp; ' +
    '<a href="' + linkFeedback(lead, dest, "no") + '" style="display:inline-block;border:1px solid #0f1f3d;color:#0f1f3d;padding:8px 14px;border-radius:6px;text-decoration:none">No pude</a></p>' +
    '<p style="font-size:13px;color:#5b6675"><a href="' + linkFeedback(lead, dest, "cambiar") + '" style="color:#0f1f3d">Recibir las consultas en otro mail o WhatsApp</a> · ¿Querés que la ficha de ' + esc(proyecto) + ' esté completa y validada? Respondé este mail.</p>' +
    '<p>Saludos,<br>Equipo Departamentos en Pozo<br><a href="' + SITE + '">departamentosenpozo.com.ar</a></p>' +
    '<p style="font-size:11px;color:#98a0ab">Recibís este aviso porque figurás como comercializador/desarrollador de ' + esc(proyecto) + ". Para no recibirlos, respondé BAJA.</p></div>";
  const text = "Hola, equipo de " + dest.nombre + ":\n\nUna persona consultó por " + proyecto + " en Departamentos en Pozo y dejó sus datos:\n\n" +
    filas.map(([k, v]) => "  • " + k + ": " + v).join("\n") + "\n\nPueden escribirle directamente mencionando que consultó por Departamentos en Pozo.\n\nEquipo Departamentos en Pozo\n" + SITE;
  return { subject: "Nueva consulta por " + proyecto + " — Departamentos en Pozo", html, text };
}

function mailInterno(lead, dest, notas) {
  const tipoTxt = { inmobiliaria: "INMOBILIARIA", desarrolladora: "DESARROLLADORA", contacto: "SIN DESTINATARIO (sólo vos)" }[dest.tipo];
  let aviso = "";
  if (dest.sinContactoInmo && dest.tipo !== "inmobiliaria") {
    const link = linkCargarContacto(dest.comercializadora, lead.proyecto);
    aviso = '<div style="background:#fff7e0;border:1px solid #e8c766;padding:12px;border-radius:8px;margin:12px 0">' +
      "⚠ Este proyecto lo comercializa <b>" + esc(dest.comercializadora) + "</b>, pero no tenemos su contacto: el lead salió a " + (dest.tipo === "desarrolladora" ? "la desarrolladora" : "vos solo") + ".<br>" +
      '<a href="' + link + '" style="color:#0f1f3d;font-weight:bold">→ Cargar el contacto de ' + esc(dest.comercializadora) + " (una sola vez)</a>: desde ahí, todos sus leads le llegan directo.</div>";
  }
  const filas = Object.entries({ Nombre: lead.nombre, Email: lead.email, WhatsApp: lead.whatsapp, Proyecto: lead.proyecto, Origen: lead.origen, "Origen campaña": lead.origenAds, Tipo: lead.tipo, Consulta: lead.mensaje, Interés: lead.interes }).filter(([, v]) => v);
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1c2431;max-width:600px">' +
    "<p><b>Ruteado a " + tipoTxt + ":</b> " + esc(dest.nombre) + " &lt;" + esc(dest.to) + "&gt;" + (dest.comercializadora ? "<br>Comercializa: " + esc(dest.comercializadora) : "") +
    "<br>Lead score: <b>" + scoreLead(lead).score + "/100 (" + scoreLead(lead).label + ")</b></p>" +
    aviso + '<table style="border-collapse:collapse">' + filas.map(([k, v]) => '<tr><td style="padding:2px 12px 2px 0;color:#5b6675">' + esc(k) + "</td><td>" + esc(v) + "</td></tr>").join("") + "</table>" +
    (notas.length ? '<p style="color:#b42318">' + notas.map(esc).join("<br>") + "</p>" : "") + "</div>";
  // Asunto según qué hay que hacer: suscripción a alerta (nada), WhatsApp directo al responsable
  // (ya le llegó por WA, solo aviso) o realmente sin destinatario (acción: cargar contacto).
  const esAlerta = /alerta/i.test(String(lead.origen || "") + " " + String(lead.tipo || ""));
  const esWa = /whatsapp/i.test(String(lead.tipo || "") + " " + String(lead.origen || ""));
  let subject;
  if (dest.tipo !== "contacto") subject = "[Lead] " + (lead.proyecto || "sin proyecto") + " → " + dest.nombre;
  else if (esAlerta) subject = "[Alerta] nueva suscripción" + (lead.mensaje ? " · " + String(lead.mensaje).replace(/^Alerta[^·]*·\s*/i, "").slice(0, 60) : "");
  else if (esWa && lead.proyecto) subject = "[Lead] " + lead.proyecto + " → WhatsApp directo" + (dest.comercializadora ? " a " + dest.comercializadora : " al responsable");
  else if (lead.proyecto && !contactoValido(lead)) subject = "[Lead] " + lead.proyecto + " → ⚠ datos de contacto inválidos (no derivado)";
  else subject = "[Lead] " + (lead.proyecto || "sin proyecto") + " → ⚠ sin destinatario (revisar)";
  return { subject, html };
}

// Alertas de lanzamientos, intake de desarrolladoras y leads sin proyecto no se derivan.
// Contacto "accionable": email con formato válido o WhatsApp con al menos 10 dígitos (AR con área).
// Si no lo es (ej. "Ghg" / 52587456), no molestamos a la inmobiliaria: te llega solo a vos para revisar.
export function contactoValido(lead) {
  const em = String(lead.email || "").trim();
  const wa = String(lead.whatsapp || "").replace(/\D/g, "");
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em) || wa.length >= 10;
}

function esDerivable(lead) {
  if (!contactoValido(lead)) return false;
  if (lead.tipo === "intake" || /^alerta/i.test(String(lead.tipo || "")) || /^alerta$/i.test(String(lead.origen || ""))) return false;
  if (/^suscripci[oó]n a alertas/i.test(String(lead.mensaje || ""))) return false;
  return !!(lead.proyectoSlug || lead.proyecto);
}

// Punto de entrada. lead = payload `sheet` del cliente.
// Si en "nombre" escribieron una frase (ej. "quiero consultar para compra en pozo"), no es un nombre:
// la pasamos a la consulta para que la inmobiliaria no reciba un nombre absurdo.
function limpiarNombre(lead) {
  const n = String(lead.nombre || "").trim();
  if (n && (n.split(/\s+/).length > 4 || /\b(quiero|consult|precio|info|interes|compra|venta|pozo|depto|departamento|hola)\w*/i.test(n))) {
    return { ...lead, nombre: "", mensaje: [lead.mensaje, "Escribió: \"" + n + "\""].filter(Boolean).join(" · ") };
  }
  return lead;
}

export async function procesarLead(lead) {
  lead = limpiarNombre(lead || {});
  if (!sheetsReady()) return procesarLeadHibrido(lead);
  const notas = [];
  const tab = await leadsTab().catch(() => null);
  let headers = [], rows = [];
  try {
    const vals = await getValues(tab + "!A:Z");
    headers = vals[0] || [];
    rows = vals.slice(1);
  } catch (e) { notas.push("No pude leer la planilla: " + e.message); }
  const col = (f) => headers.findIndex((h) => campoDe(h) === f);
  const iE = col("email"), iW = col("whatsapp"), iP = col("proyecto"), iF = col("fecha");
  const email = String(lead.email || "").trim().toLowerCase(), wa = String(lead.whatsapp || "").replace(/\D/g, "");

  // 1) Dedup: mismo contacto + mismo proyecto en las últimas 15 filas -> no reenviar.
  const recientes = rows.slice(-15);
  const dup = recientes.some((r) => {
    const mismo = (email && iE >= 0 && String(r[iE] || "").trim().toLowerCase() === email) || (wa && iW >= 0 && String(r[iW] || "").replace(/\D/g, "") === wa);
    return mismo && iP >= 0 && String(r[iP] || "") === String(lead.proyecto || "");
  });
  if (dup) return { ok: true, duplicado: true };

  // Similares: ¿ya recibió uno en los últimos 7 días? (cualquier lead suyo en ese período)
  const semana = Date.now() - 7 * 864e5;
  const leadPrevio = email && iE >= 0 && rows.some((r) => String(r[iE] || "").trim().toLowerCase() === email && (iF < 0 || !(parseFecha(r[iF]) < semana)));

  // 2) Ruteo
  // Alertas / intake de desarrolladoras / leads sin proyecto: no se derivan, sólo te llegan a vos.
  const derivable = esDerivable(lead);
  const dest = derivable ? await resolverDestino(lead)
    : { to: CONTACTO, tipo: "contacto", nombre: "Departamentos en Pozo", comercializadora: "", sinContactoInmo: false };

  // 3) Guardar fila (mismas columnas que ya usa la planilla)
  const valor = { ...lead, fecha: fechaAR(), destino: dest.tipo + ": " + dest.nombre + " <" + dest.to + ">", comercializadora: dest.comercializadora || "" };
  if (headers.length) {
    try { await appendRow(tab, headers.map((h) => { const f = campoDe(h); return f ? String(valor[f] ?? "") : ""; })); }
    catch (e) { notas.push("⚠ No se guardó en la planilla: " + e.message); }
  }

  // 4) Mails
  const envios = [];
  if (dest.tipo !== "contacto") {
    const m = mailLead(lead, dest);
    envios.push(sendMail({ to: dest.to, subject: m.subject, html: m.html, text: m.text, replyTo: CONTACTO }).catch((e) => notas.push("Falló envío a destino: " + e.message)));
  }
  await Promise.all(envios);
  await enviarSugeridos(lead, notas);
  const mi = mailInterno(lead, dest, notas);
  const tareas = [sendMail({ to: CONTACTO, subject: mi.subject, html: mi.html, replyTo: lead.email || CONTACTO }).catch(() => {})];

  // 5) Similares al interesado
  if (email && !leadPrevio && (lead.proyectoSlug || lead.proyecto)) {
    tareas.push((async () => {
      const u = SITE + "/api/similares?limit=4&" + (lead.proyectoSlug ? "slug=" + encodeURIComponent(lead.proyectoSlug) : "nombre=" + encodeURIComponent(lead.proyecto)) + (lead.nombre ? "&lead=" + encodeURIComponent(String(lead.nombre).split(/\s+/)[0]) : "") + "&email=" + encodeURIComponent(email);
      const r = await fetch(u).then((x) => x.json()).catch(() => null);
      if (r && r.emailHtml && (r.similares || []).length) await sendMail({ to: email, subject: r.emailSubject, html: r.emailHtml, text: r.emailText, replyTo: CONTACTO, unsubscribe: r.unsubscribe || undefined });
    })().catch(() => {}));
  }
  await Promise.all(tareas);
  return { ok: true, destino: dest.tipo };
}


// Consulta sin proyecto → mail con 3-5 proyectos sugeridos + botón "Quiero que me contacten"
// (lib/sugeridos). 1 vez cada 30 días por email. Deja una nota en tu copia interna.
async function enviarSugeridos(lead, notas) {
  if (!esConsultaSinProyecto(lead) || yaEnviado(lead.email)) return;
  try {
    const m = await armarMailSugeridos(lead);
    if (!m) return;
    await sendMail({ to: String(lead.email).trim(), subject: m.subject, html: m.html, text: m.text, replyTo: CONTACTO, unsubscribe: m.unsubscribe });
    notas.push("✓ Se le mandó el mail de proyectos sugeridos (" + m.slugs.length + (m.generico ? ", genéricos" : "") + "): " + m.slugs.join(", "));
  } catch (e) { notas.push("Falló el mail de sugeridos: " + e.message); }
}

// Modo híbrido: el Apps Script guarda la fila (y dedup + similares); Vercel rutea y avisa.
async function procesarLeadHibrido(lead) {
  const derivable = esDerivable(lead);
  const dest = derivable ? await resolverDestino(lead)
    : { to: CONTACTO, tipo: "contacto", nombre: "Departamentos en Pozo", comercializadora: "", sinContactoInmo: false };
  const notas = [];
  // 1) Guardar en la planilla vía Apps Script (respeta su dedup de 2 min).
  let gs = null;
  try {
    const r = await fetch(SHEET_WEBHOOK, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(conSecreto({ ...lead, _vercel: true, destino: dest.tipo + ": " + dest.nombre + " <" + dest.to + ">" })) });
    gs = await r.json().catch(() => null);
  } catch (e) { notas.push("⚠ No se pudo guardar en la planilla (Apps Script): " + e.message); }
  if (gs && (gs.dedup || gs.empty)) return { ok: true, duplicado: true };
  // 2) Mail al destino + copia interna.
  if (dest.tipo !== "contacto") {
    const m = mailLead(lead, dest);
    await sendMail({ to: dest.to, subject: m.subject, html: m.html, text: m.text, replyTo: CONTACTO }).catch((e) => notas.push("Falló envío a destino: " + e.message));
  }
  await enviarSugeridos(lead, notas);
  const mi = mailInterno(lead, dest, notas);
  await sendMail({ to: CONTACTO, subject: mi.subject, html: mi.html, replyTo: lead.email || CONTACTO }).catch(() => {});
  return { ok: true, destino: dest.tipo, modo: "hibrido" };
}
