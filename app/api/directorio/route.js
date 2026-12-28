import { guard } from "../../../lib/seguridad";
// /api/directorio — "Quiero aparecer / destacar mi empresa". Honeypot + 1 envío cada 30 s por IP.
// Llega SOLO a contacto@.
import { sendMail } from "../../../lib/resend";

export const dynamic = "force-dynamic";
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const esc = (s) => String(s || "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c])).slice(0, 2000);
const ultimos = new Map();

export async function POST(req) {
  { const _rl = await guard(req, "directorio", { limit: 5 }); if (_rl) return _rl; }
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (b.hp) return Response.json({ ok: true }); // honeypot
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
  if (Date.now() - (ultimos.get(ip) || 0) < 30e3) return Response.json({ ok: false, error: "espera" }, { status: 429 });
  const { empresa, rubro, nombre, email, whatsapp, web, zona, interes, comentarios } = b;
  const mailOk = email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  if (!empresa || !nombre || (!mailOk && !whatsapp)) return Response.json({ ok: false, error: "datos" }, { status: 400 });
  ultimos.set(ip, Date.now());
  const fila = (k, v) => `<tr><td style="padding:6px 10px;color:#6b7480;vertical-align:top">${k}</td><td style="padding:6px 10px">${esc(v) || "—"}</td></tr>`;
  const html = `<p><b>${esc(empresa)}</b> quiere: <b>${esc(interes)}</b>.</p>
    <table style="font-family:Arial;font-size:14px;border-collapse:collapse">${fila("Rubro", rubro)}${fila("Web", web)}${fila("Zona", zona)}${fila("Nombre", nombre)}${fila("Mail", email)}${fila("WhatsApp", whatsapp)}${fila("Comentarios", comentarios)}</table>
    <p style="color:#666">Para un espacio patrocinado: sumar el slug en data/directorio-destacados.json → { "${esc(rubro) || "rubro"}": ["slug"] } (máx. 3 por rubro).</p>`;
  try {
    await sendMail({ to: CONTACTO, subject: `Directorio — ${String(interes || "solicitud").slice(0, 50)}: ${String(empresa).slice(0, 60)}`, html, replyTo: mailOk ? email : undefined });
  } catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
  return Response.json({ ok: true });
}
