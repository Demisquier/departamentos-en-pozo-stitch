import { guard } from "../../../lib/seguridad";
// /api/amplifica — Nueva solicitud de Amplificá (campañas en Meta/Google desde nuestra cuenta, prepagas).
// Valida, filtra bots (honeypot + tiempo mínimo), limita 1 envío / 30 s por IP, crea la solicitud con id y link privado firmado,
// manda el mail de "Recibida" al cliente (copia oculta a contacto@) y el aviso interno a contacto@ con el link de gestión.
import { sendMail } from "../../../lib/resend";
import { PAUTA_MINIMA_TOTAL as PAUTA_MINIMA } from "../../../lib/amplifica";
import { enviarCapiLead } from "../../../lib/adsServer";
import { nuevoId, guardarNueva, linkEstado, notificar, persistente, CONTACTO, SITE } from "../../../lib/amplificaStore";

export const dynamic = "force-dynamic";
const CANALES = ["Meta", "Google", "Ambos"];
const OBJETIVOS = ["Más leads", "Leads más calificados", "Lanzamiento"];
const ultimos = new Map();
const limpio = (s, n = 300) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const MAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/;

function links(txt) {
  return String(txt || "").split(/[\s,]+/).filter(Boolean).slice(0, 8).filter((u) => { try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:"; } catch (e) { return false; } });
}

export async function POST(req) {
  { const _rl = await guard(req, "amplifica", { limit: 5 }); if (_rl) return _rl; }
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (b.web) return Response.json({ ok: true, id: null }); // honeypot
  if (b.t0 && Date.now() - Number(b.t0) < 3000) return Response.json({ ok: true, id: null }); // enviado en <3 s: bot
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
  if (Date.now() - (ultimos.get(ip) || 0) < 30e3) return Response.json({ ok: false, error: "espera" }, { status: 429 });

  const errores = {};
  const empresa = limpio(b.empresa, 120), nombre = limpio(b.nombre, 120), email = limpio(b.email, 160).toLowerCase(), whatsapp = limpio(b.whatsapp, 40);
  const proyecto = limpio(b.proyecto, 160), proyectoSlug = /^[a-z0-9-]{3,160}$/.test(String(b.proyectoSlug || "")) ? b.proyectoSlug : "";
  const presupuesto = Math.round(Number(b.presupuesto) || 0);
  if (!empresa) errores.empresa = "Completá la empresa.";
  if (!nombre) errores.nombre = "Completá tu nombre.";
  if (!MAIL_RE.test(email)) errores.email = "Revisá el mail.";
  if (!proyecto) errores.proyecto = "Elegí o escribí el proyecto.";
  if (presupuesto < PAUTA_MINIMA || presupuesto > 200000) errores.presupuesto = `La pauta mínima es USD ${PAUTA_MINIMA} por mes.`;
  if (!CANALES.includes(b.canales)) errores.canales = "Elegí los canales.";
  if (!OBJETIVOS.includes(b.objetivo)) errores.objetivo = "Elegí un objetivo.";
  if (b.terminos !== true) errores.terminos = "Tenés que aceptar las condiciones.";
  if (Object.keys(errores).length) return Response.json({ ok: false, error: "datos", errores }, { status: 400 });
  ultimos.set(ip, Date.now());

  const sol = { id: nuevoId(), empresa, nombre, email, whatsapp, proyecto, proyectoSlug, presupuesto, canales: b.canales, objetivo: b.objetivo,
    material: links(b.material).join(" "), comentarios: limpio(b.comentarios, 1000), origen: limpio(b.origen, 120), moneda: "USD" };
  let guardada;
  try { guardada = await guardarNueva(sol); } catch (e) { guardada = { ok: false, o: sol, error: String(e.message || e) }; }
  const o = guardada.o;

  const fila = (k, v) => `<tr><td style="padding:5px 10px;color:#6b7480;vertical-align:top">${k}</td><td style="padding:5px 10px">${esc(v) || "—"}</td></tr>`;
  const adm = `${SITE}/api/amplifica/admin/?id=${o.id}`;
  try {
    await sendMail({ to: CONTACTO, replyTo: email, fromName: "Amplificá", subject: `Amplificá — nueva solicitud ${o.id} · ${empresa.slice(0, 60)}`,
      html: `<div style="font-family:Arial;font-size:14px"><p><b>${esc(nombre)}</b> (${esc(empresa)}) pidió campañas para <b>${esc(proyecto)}</b>.</p>
      <table style="border-collapse:collapse">${fila("Mail", email)}${fila("WhatsApp", whatsapp)}${fila("Pauta mensual (USD)", presupuesto)}${fila("Canales", b.canales)}${fila("Objetivo", b.objetivo)}${fila("Material", o.material)}${fila("Comentarios", o.comentarios)}${fila("Origen", o.origen)}</table>
      <p>Link del cliente: <a href="${linkEstado(o.id)}">${linkEstado(o.id)}</a></p>
      <p>Gestionar (cargar propuesta, confirmar pago, material, activar): <a href="${adm}&k=TU_PANEL_KEY">${adm}&amp;k=…</a> (agregá tu PANEL_KEY).</p>
      ${guardada.ok ? "" : `<p style="color:#b00"><b>La solicitud NO quedó guardada en la planilla (falta APPS_SCRIPT_SECRET / patch del Apps Script, o Google Sheets).</b> Cargala a mano. Datos:</p><pre style="background:#f4f4f4;padding:10px;white-space:pre-wrap">${esc(JSON.stringify(o, null, 2))}</pre>`}</div>` });
    await notificar(o, "recibida");
  } catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
  // Meta CAPI (sólo si META_CAPI_TOKEN + NEXT_PUBLIC_META_PIXEL_ID): mismo event_id que el Pixel → deduplica.
  await enviarCapiLead({ sheet: { email, whatsapp, proyecto: "Amplificá · " + proyecto, proyectoSlug, url: SITE + "/desarrolladoras/amplifica/" }, eventId: typeof b.eventId === "string" ? b.eventId : "", req, atribucion: b.atribucion }).catch(() => {});
  return Response.json({ ok: true, id: o.id, estado: linkEstado(o.id), persistida: guardada.ok && persistente() });
}
