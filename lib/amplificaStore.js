// lib/amplificaStore.js — Solicitudes de Amplificá (server-only): id, link privado firmado, estados, persistencia y mails.
// Modelo: las campañas corren desde NUESTRA cuenta publicitaria; la desarrolladora prepaga pauta + fee.
// Persistencia (en orden de preferencia):
//  1) Service account (GOOGLE_SA_EMAIL/GOOGLE_SA_KEY/LEADS_SHEET_ID): Vercel escribe la pestaña "Amplifica" directo.
//  2) Sin claves de Google ("modo híbrido"): el Apps Script del webhook de leads guarda/lee la pestaña "Amplifica".
//     Requiere APPS_SCRIPT_SECRET en Vercel y la misma propiedad en el script (el handler de Amplificá la exige SIEMPRE,
//     porque devuelve datos de clientes). Ver AppsScript-amplifica-patch.gs.
//  3) Sin ninguno: la solicitud igual se registra por mail a contacto@ y la página de estado muestra "Recibida".
import crypto from "crypto";
import { sheetsReady, ensureTab, getValues, appendRows, updateValues } from "./googleSheets";
import { SHEET_WEBHOOK } from "./leadPipeline";
import { panelKey } from "./metricas";
import { sendMail } from "./resend";
import { feeServicio, costoPauta, RECARGO_MP } from "./amplifica";

export const SITE = "https://departamentosenpozo.com.ar";
export const CONTACTO = "contacto@departamentosenpozo.com.ar";
export const PASOS = [
  ["recibida", "Recibida", "Revisamos tus proyectos y tus datos."],
  ["propuesta", "Propuesta enviada", "Te mandamos el plan de campañas y el monto a pagar."],
  ["pagado", "Pago confirmado", "Confirmamos el pago de pauta y fee."],
  ["material", "Material OK", "Tenemos fotos, renders o video suficientes para las piezas."],
  ["activa", "Campaña activa", "Las campañas están corriendo y los leads te llegan directo."],
  ["reporte", "Reporte", "Te mandamos resultados: inversión, leads y costo por lead."],
];
export const idxPaso = (e) => Math.max(0, PASOS.findIndex(([k]) => k === e));

const TAB = "Amplifica";
const COLS = ["id", "creado", "estado", "empresa", "nombre", "email", "whatsapp", "proyecto", "proyectoSlug", "presupuesto", "canales", "objetivo", "material", "comentarios", "pauta", "fee", "total", "moneda", "metodo", "mpLink", "pagoId", "reporteUrl", "origen", "actualizado"];

const secreto = () => { const v = String(process.env.AMPLIFICA_SECRET || panelKey() || process.env.MAIL_SECRET || ""); if (v.length < 16) throw new Error("amplifica: falta secreto"); return v; };
export const nuevoId = () => "AMP-" + crypto.randomBytes(5).toString("hex").toUpperCase();
export function tokenSolicitud(id) {
  let s = ""; try { s = secreto(); } catch { return null; }
  return crypto.createHmac("sha256", s).update("amp:" + id).digest("base64url").slice(0, 24);
}
export function tokenOk(id, t) {
  const ok = tokenSolicitud(id);
  if (!ok || !t || typeof t !== "string" || t.length !== ok.length || !/^AMP-[0-9A-F]{10}$/.test(id)) return false;
  return crypto.timingSafeEqual(Buffer.from(ok), Buffer.from(t));
}
export const linkEstado = (id) => `${SITE}/desarrolladoras/amplifica/estado/${id}/?t=${tokenSolicitud(id)}`;
const ahora = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 16).replace("T", " ");

const webhookReady = () => !sheetsReady() && String(process.env.APPS_SCRIPT_SECRET || "").length >= 16;
export const persistente = () => sheetsReady() || webhookReady();
export const backend = () => (sheetsReady() ? "sheets" : webhookReady() ? "apps-script" : "ninguno");

// Llamada al Apps Script: POST text/plain (evita preflight), timeout 8 s, respuesta JSON {ok, ...}.
async function gas(accion, extra = {}) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(SHEET_WEBHOOK, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ tipo: "amplifica", accion, cols: COLS, ...extra, _secret: process.env.APPS_SCRIPT_SECRET }), signal: ctrl.signal, cache: "no-store" });
    const j = await r.json().catch(() => null);
    if (!j || !j.ok) throw new Error("apps_script " + (j && j.error ? j.error : r.status));
    return j;
  } finally { clearTimeout(t); }
}

async function filas() {
  await ensureTab(TAB, COLS);
  return getValues(TAB + "!A2:X");
}
const aObj = (r, fila) => { const o = { fila }; COLS.forEach((k, i) => { o[k] = r[i] ?? ""; }); return o; };
const aFila = (o) => COLS.map((k) => (o[k] == null ? "" : String(o[k])));

export async function guardarNueva(sol) {
  const o = { ...sol, creado: ahora(), actualizado: ahora(), estado: "recibida" };
  if (sheetsReady()) { await ensureTab(TAB, COLS); await appendRows(TAB, [aFila(o)]); return { ok: true, o }; }
  if (webhookReady()) { try { await gas("crear", { fila: aFila(o) }); return { ok: true, o }; } catch (e) { return { ok: false, o, error: e.message }; } }
  return { ok: false, o };
}
export async function leer(id) {
  if (!/^AMP-[0-9A-F]{10}$/.test(String(id || ""))) return null;
  if (sheetsReady()) {
    const rows = await filas();
    const i = rows.findIndex((r) => r && r[0] === id);
    return i < 0 ? null : aObj(rows[i], i + 2);
  }
  if (webhookReady()) { const j = await gas("leer", { id }); return j.fila ? aObj(j.fila, j.n) : null; }
  return null;
}
export async function listar() {
  if (sheetsReady()) return (await filas()).map((r, i) => aObj(r, i + 2)).filter((o) => o.id);
  if (webhookReady()) { const j = await gas("listar"); return (j.filas || []).map((r, i) => aObj(r, i + 2)).filter((o) => o.id); }
  return [];
}
export async function actualizar(id, cambios) {
  const o = await leer(id);
  if (!o) return null;
  const n = { ...o, ...cambios, actualizado: ahora() };
  if (sheetsReady()) await updateValues(`${TAB}!A${o.fila}:X${o.fila}`, [aFila(n)]);
  else await gas("actualizar", { id, fila: aFila(n) });
  return n;
}

// Propuesta: pauta (USD) + fee escalonado. Moneda de cobro: USD (transferencia) o ARS vía MercadoPago con tipo de cambio fijado por env.
export function calcularPropuesta(pauta) {
  const p = Math.round(Number(pauta) || 0);
  const { fee } = feeServicio(p);
  // total = pauta + impuestos de plataforma (est.) + 6% costos + fee. IVA del fee aparte en la factura.
  return { pauta: p, fee: Math.round(fee), total: Math.round(costoPauta(p).total) + Math.round(fee) };
}

export async function crearPreferenciaMP(o) {
  const token = process.env.MP_ACCESS_TOKEN, tc = Number(process.env.AMPLIFICA_TC_ARS);
  if (!token || !tc) return null; // sin credenciales o sin tipo de cambio: se cobra por transferencia
  const total = Math.round(Number(o.total) * (1 + RECARGO_MP) * tc); // MercadoPago: +8% de recargo
  const r = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-Idempotency-Key": `${o.id}-${o.total}` },
    body: JSON.stringify({
      items: [{ id: o.id, title: `Amplificá · ${String(o.proyecto).slice(0, 60)} (pauta + fee)`, quantity: 1, unit_price: total, currency_id: "ARS" }],
      payer: { email: o.email },
      external_reference: o.id,
      notification_url: `${SITE}/api/amplifica/webhook/`,
      back_urls: { success: linkEstado(o.id), pending: linkEstado(o.id), failure: linkEstado(o.id) },
      auto_return: "approved",
      statement_descriptor: "DEPTOSENPOZO",
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.init_point) throw new Error("mp_pref " + r.status);
  return { link: j.init_point, ars: total };
}

// ---- Mails transaccionales (al cliente, con copia oculta a contacto@) ----
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const usd = (v) => "USD " + Number(v || 0).toLocaleString("es-AR");
function plantilla(o, titulo, cuerpo, cta = "Ver el estado de mi solicitud") {
  return `<div style="font-family:Arial,sans-serif;background:#eef1f6;padding:24px 0"><table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden;max-width:100%">
  <tr><td style="background:#0C1A36;padding:22px 26px;color:#fff"><div style="color:#C9A04A;font-size:12px;letter-spacing:2px;font-weight:bold">AMPLIFICÁ · DEPARTAMENTOS EN POZO</div><div style="font-size:21px;margin-top:6px">${esc(titulo)}</div><div style="font-size:13px;color:#98a4bd;margin-top:4px">Solicitud ${esc(o.id)} · ${esc(o.proyecto)}</div></td></tr>
  <tr><td style="padding:22px 26px;font-size:15px;color:#1c2431;line-height:1.55">Hola ${esc(String(o.nombre).split(" ")[0])}, ${cuerpo}</td></tr>
  <tr><td align="center" style="padding:4px 26px 24px"><a href="${linkEstado(o.id)}" style="display:inline-block;background:#C9A04A;color:#0C1A36;font-weight:bold;text-decoration:none;padding:13px 24px;border-radius:10px">${esc(cta)}</a></td></tr>
  <tr><td style="background:#0b1730;padding:14px 26px;color:#98a4bd;font-size:12px">Link privado: no lo compartas. ¿Dudas? Respondé este mail o escribinos a ${CONTACTO}.</td></tr></table></div>`;
}
export function mailPaso(o, paso) {
  switch (paso) {
    case "recibida": return { s: `Recibimos tu solicitud de Amplificá (${o.id})`, h: plantilla(o, "Recibimos tu solicitud", `gracias por confiar en nosotros. En 24 h hábiles te mandamos una propuesta para <b>${esc(o.proyecto)}</b> con el plan de campañas en ${esc(o.canales)} y el monto a invertir. Podés seguir cada paso desde tu link privado.`) };
    case "propuesta": return { s: `Tu propuesta de Amplificá está lista (${o.id})`, h: plantilla(o, "Tu propuesta está lista", `armamos el plan para <b>${esc(o.proyecto)}</b>: pauta mensual <b>${usd(o.pauta)}</b> + impuestos y costos de la pauta + fee <b>${usd(o.fee)}</b> = <b>${usd(o.total)}</b> (+ IVA del fee; por MercadoPago +8%). En tu link privado tenés el detalle y cómo pagar. La campaña arranca cuando confirmamos el pago y tenemos el material.`, "Ver propuesta y pagar") };
    case "pagado": return { s: `Pago confirmado — Amplificá (${o.id})`, h: plantilla(o, "Pago confirmado", `recibimos el pago. ${o.material ? "Ya estamos revisando el material que compartiste." : "Ahora necesitamos el material: fotos, renders, un video vertical de 15–30 s y el brochure. Mandanos el link a una carpeta respondiendo este mail."}`) };
    case "material": return { s: `Material aprobado — Amplificá (${o.id})`, h: plantilla(o, "Material aprobado", `el material está OK. Estamos armando las piezas y las audiencias; te avisamos cuando la campaña esté activa.`) };
    case "activa": return { s: `Tu campaña está activa (${o.id})`, h: plantilla(o, "Tu campaña está activa", `las campañas de <b>${esc(o.proyecto)}</b> ya están corriendo. Los leads te llegan directo por mail con el origen marcado. Te mandamos un reporte con resultados.`) };
    case "reporte": return { s: `Reporte de tu campaña (${o.id})`, h: plantilla(o, "Reporte de resultados", `ya está el reporte de tu campaña: inversión, leads y costo por lead.${o.reporteUrl ? ` <a href="${esc(o.reporteUrl)}">Abrir reporte</a>.` : ""}`, "Ver estado y reporte") };
    default: return null;
  }
}
export async function notificar(o, paso) {
  const m = mailPaso(o, paso); if (!m) return;
  await sendMail({ to: o.email, bcc: CONTACTO, subject: m.s, html: m.h, replyTo: CONTACTO, fromName: "Departamentos en Pozo" });
}
