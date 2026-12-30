import { guard } from "../../../../lib/seguridad";
// /api/amplifica/admin/?k=PANEL_KEY[&id=AMP-…] — Gestión interna de solicitudes de Amplificá.
// GET: lista o ficha con formularios (no cambia nada). POST: ejecuta la acción (propuesta / pagado / material / activa / reporte)
// y le manda al cliente el mail del paso. Así un clic accidental o un prefetch de un link nunca cambia el estado.
import crypto from "crypto";
import { panelKey } from "../../../../lib/metricas";
import { leer, listar, actualizar, calcularPropuesta, crearPreferenciaMP, notificar, linkEstado, persistente, PASOS, idxPaso } from "../../../../lib/amplificaStore";

export const dynamic = "force-dynamic";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function autorizado(k) {
  const ok = panelKey();
  if (!ok || typeof k !== "string" || k.length !== ok.length) return false;
  return crypto.timingSafeEqual(Buffer.from(k), Buffer.from(ok));
}
const html = (body, status = 200) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Amplificá · gestión</title><body style="font-family:Arial;padding:20px;max-width:820px;margin:auto;color:#1c2431">${body}</body>`,
  { status, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, nofollow", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
const btn = "background:#0C1A36;color:#fff;border:0;border-radius:8px;padding:9px 14px;font-weight:bold;cursor:pointer";

function ficha(o, k, msg = "") {
  const i = idxPaso(o.estado);
  const form = (accion, label, extra = "") => `<form method="post" style="margin:8px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="hidden" name="k" value="${esc(k)}"><input type="hidden" name="id" value="${esc(o.id)}"><input type="hidden" name="accion" value="${accion}">${extra}<button style="${btn}">${label}</button></form>`;
  return `${msg ? `<p role="status" style="background:#ecfdf5;border:1px solid #6ee7b7;padding:8px 12px;border-radius:8px">${esc(msg)}</p>` : ""}
  <p><a href="?k=${esc(k)}">← Todas</a></p><h1 style="font-size:20px">${esc(o.id)} · ${esc(o.empresa)}</h1>
  <p>${esc(o.nombre)} · ${esc(o.email)} · ${esc(o.whatsapp)}<br>Proyecto: <b>${esc(o.proyecto)}</b> · Pedido: USD ${esc(o.presupuesto)}/mes · ${esc(o.canales)} · ${esc(o.objetivo)}<br>Material: ${esc(o.material) || "—"}<br>Comentarios: ${esc(o.comentarios) || "—"}</p>
  <p>Estado: <b>${esc(PASOS[i][1])}</b>${o.total ? ` · Propuesta: pauta USD ${esc(o.pauta)} + fee USD ${esc(o.fee)} = <b>USD ${esc(o.total)}</b>` : ""}${o.mpLink ? ` · <a href="${esc(o.mpLink)}">link de MercadoPago</a>` : ""}</p>
  <p>Link del cliente: <a href="${linkEstado(o.id)}">${linkEstado(o.id)}</a></p><hr>
  ${form("propuesta", "Enviar propuesta", `<label>Pauta mensual USD <input name="pauta" type="number" min="300" step="50" required value="${esc(o.pauta || o.presupuesto)}" style="width:110px;padding:7px"></label>`)}
  ${form("pagado", "Confirmar pago recibido")}
  ${form("material", "Material OK")}
  ${form("activa", "Campaña activa")}
  ${form("reporte", "Enviar reporte", `<label>URL del reporte <input name="reporteUrl" type="url" placeholder="https://…" style="width:280px;padding:7px"></label>`)}
  <p style="color:#666;font-size:12px">Cada botón actualiza el estado y le manda al cliente el mail de ese paso (con copia oculta a contacto@).</p>`;
}

export async function GET(req) {
  const u = new URL(req.url), k = u.searchParams.get("k");
  if (!autorizado(k)) return html("<p>Acceso denegado.</p>", 403);
  if (!persistente()) return html("<p>Falta configurar dónde se guardan las solicitudes: o bien APPS_SCRIPT_SECRET (modo híbrido: las guarda el Apps Script del webhook de leads, ver AppsScript-amplifica-patch.gs) o bien Google Sheets (GOOGLE_SA_EMAIL, GOOGLE_SA_KEY, LEADS_SHEET_ID). Mientras tanto llegan igual por mail a contacto@.</p>", 503);
  const id = u.searchParams.get("id");
  if (id) { const o = await leer(id); return o ? html(ficha(o, k)) : html("<p>No existe esa solicitud.</p>", 404); }
  const todas = (await listar()).reverse();
  return html(`<h1 style="font-size:20px">Amplificá · solicitudes (${todas.length})</h1><table style="border-collapse:collapse;width:100%;font-size:14px">${todas.map((o) => `<tr><td style="padding:6px;border-top:1px solid #eee"><a href="?k=${esc(k)}&id=${esc(o.id)}">${esc(o.id)}</a></td><td style="padding:6px;border-top:1px solid #eee">${esc(o.empresa)}<br><span style="color:#777">${esc(o.proyecto)}</span></td><td style="padding:6px;border-top:1px solid #eee">${esc(PASOS[idxPaso(o.estado)][1])}</td><td style="padding:6px;border-top:1px solid #eee">${esc(o.creado)}</td></tr>`).join("")}</table>`);
}

export async function POST(req) {
  { const _rl = await guard(req, "amplifica-admin", { limit: 5 }); if (_rl) return _rl; }
  const f = await req.formData().catch(() => null);
  const k = f && f.get("k");
  if (!autorizado(k)) return html("<p>Acceso denegado.</p>", 403);
  const id = String(f.get("id") || ""), accion = String(f.get("accion") || "");
  const o = await leer(id);
  if (!o) return html("<p>No existe esa solicitud.</p>", 404);
  let cambios = null;
  if (accion === "propuesta") {
    const p = calcularPropuesta(f.get("pauta"));
    if (p.pauta < 300) return html(ficha(o, k, "La pauta mínima es USD 300."), 400);
    cambios = { ...p, estado: "propuesta", metodo: "transferencia", mpLink: "" };
    try { const mp = await crearPreferenciaMP({ ...o, ...p }); if (mp) { cambios.metodo = "mercadopago"; cambios.mpLink = mp.link; } } catch (e) { cambios.metodo = "transferencia"; }
  } else if (["pagado", "material", "activa"].includes(accion)) cambios = { estado: accion };
  else if (accion === "reporte") {
    const url = String(f.get("reporteUrl") || "");
    let ok = !url; try { ok = ok || ["https:", "http:"].includes(new URL(url).protocol); } catch (e) {}
    if (!ok) return html(ficha(o, k, "La URL del reporte no es válida."), 400);
    cambios = { estado: "reporte", reporteUrl: url };
  } else return html(ficha(o, k, "Acción desconocida."), 400);
  const n = await actualizar(id, cambios);
  let aviso = "Estado actualizado y mail enviado al cliente.";
  try { await notificar(n, accion); } catch (e) { aviso = "Estado actualizado, pero falló el mail al cliente: reenviale el link."; }
  return html(ficha(n, k, aviso));
}
