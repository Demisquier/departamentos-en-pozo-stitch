// /api/amplifica/webhook/ — Notificaciones de pago de MercadoPago para Amplificá.
// Seguridad: valida la firma x-signature (HMAC-SHA256 con MP_WEBHOOK_SECRET sobre "id:{data.id};request-id:{x-request-id};ts:{ts};"),
// rechaza firmas viejas (>10 min), y NO confía en el body: consulta el pago a la API de MP y sólo marca "pagado" si está aprobado,
// corresponde a la solicitud (external_reference) y el monto cubre la propuesta.
import crypto from "crypto";
import { leer, actualizar, notificar, idxPaso, CONTACTO } from "../../../../lib/amplificaStore";
import { sendMail } from "../../../../lib/resend";

export const dynamic = "force-dynamic";

function firmaValida(req, dataId) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  const sig = req.headers.get("x-signature") || "", reqId = req.headers.get("x-request-id") || "";
  if (!secret || !sig || !dataId) return false;
  const parts = Object.fromEntries(sig.split(",").map((p) => p.trim().split("=").map((x) => x.trim())));
  const ts = parts.ts, v1 = parts.v1;
  if (!ts || !v1 || !/^[0-9a-f]{64}$/i.test(v1)) return false;
  const tsMs = Number(ts) > 1e12 ? Number(ts) : Number(ts) * 1000;
  if (!tsMs || Math.abs(Date.now() - tsMs) > 10 * 60e3) return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${reqId};ts:${ts};`;
  const calc = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(v1.toLowerCase()));
}

export async function POST(req) {
  const u = new URL(req.url);
  let body = {}; try { body = await req.json(); } catch (e) {}
  const tipo = u.searchParams.get("type") || u.searchParams.get("topic") || body.type;
  const dataId = u.searchParams.get("data.id") || (body.data && body.data.id);
  if (!firmaValida(req, dataId)) return Response.json({ ok: false }, { status: 401 });
  if (tipo !== "payment") return Response.json({ ok: true, ignorado: tipo || "?" });
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token || !/^\d{3,20}$/.test(String(dataId))) return Response.json({ ok: false }, { status: 400 });
  const r = await fetch(`https://api.mercadopago.com/v1/payments/${dataId}`, { headers: { Authorization: "Bearer " + token } });
  const pago = await r.json().catch(() => ({}));
  if (!r.ok) return Response.json({ ok: false }, { status: 502 }); // MP reintenta
  const id = String(pago.external_reference || "");
  const o = /^AMP-[0-9A-F]{10}$/.test(id) ? await leer(id) : null;
  if (!o) return Response.json({ ok: true, sinSolicitud: true });
  if (pago.status !== "approved") return Response.json({ ok: true, estado: pago.status });
  if (o.pagoId === String(pago.id)) return Response.json({ ok: true, repetido: true }); // idempotente
  const esperadoARS = Math.round(Number(o.total) * Number(process.env.AMPLIFICA_TC_ARS || 0));
  const cubre = !esperadoARS || Number(pago.transaction_amount) >= esperadoARS * 0.99;
  if (!cubre) {
    await sendMail({ to: CONTACTO, subject: `⚠️ Amplificá ${id}: pago aprobado por un monto menor al esperado`, html: `<p>Pago ${pago.id}: ARS ${pago.transaction_amount} vs esperado ARS ${esperadoARS}. Revisar antes de confirmar.</p>` }).catch(() => {});
    return Response.json({ ok: true, revisar: true });
  }
  if (idxPaso(o.estado) >= 2) { await actualizar(id, { pagoId: String(pago.id) }); return Response.json({ ok: true, yaPagado: true }); }
  const n = await actualizar(id, { estado: "pagado", pagoId: String(pago.id) });
  try { await notificar(n, "pagado"); } catch (e) {}
  return Response.json({ ok: true });
}
