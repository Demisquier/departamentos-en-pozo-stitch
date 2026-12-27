// /api/terrenos — "Ofrecé tu terreno a desarrolladoras". Lead magnet B2B: valida, honeypot,
// 1 envío cada 30 s por IP. El pedido llega SOLO a contacto@ (no se reenvía a terceros sin OK).
import { sendMail } from "../../../lib/resend";

export const dynamic = "force-dynamic";
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const esc = (s) => String(s || "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c])).slice(0, 2000);
const ultimos = new Map();

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (b.web) return Response.json({ ok: true }); // honeypot
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
  if (Date.now() - (ultimos.get(ip) || 0) < 30e3) return Response.json({ ok: false, error: "espera" }, { status: 429 });
  const { direccion, barrio, m2, zonificacion, precio, nombre, email, whatsapp, rol, comentarios, origen } = b;
  const mailOk = email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  if (!direccion || !barrio || !nombre || (!mailOk && !whatsapp)) return Response.json({ ok: false, error: "datos" }, { status: 400 });
  ultimos.set(ip, Date.now());
  const fila = (k, v) => `<tr><td style="padding:6px 10px;color:#6b7480;vertical-align:top">${k}</td><td style="padding:6px 10px">${esc(v) || "—"}</td></tr>`;
  const html = `<p><b>${esc(nombre)}</b> ofrece un terreno a desarrolladoras.</p>
    <table style="font-family:Arial;font-size:14px;border-collapse:collapse">${fila("Dirección", direccion)}${fila("Barrio / localidad", barrio)}${fila("Superficie (m²)", m2)}
    ${fila("Zonificación / FOT", zonificacion)}${fila("Precio pretendido", precio)}${fila("Rol", rol)}${fila("Nombre", nombre)}${fila("Mail", email)}${fila("WhatsApp", whatsapp)}
    ${fila("Comentarios", comentarios)}${fila("Origen", origen)}</table>
    <p style="color:#666">Siguiente paso: validar datos catastrales y presentar a desarrolladoras activas en la zona (solo con OK del titular).</p>`;
  try {
    await sendMail({ to: CONTACTO, subject: `Terreno ofrecido — ${String(barrio).slice(0, 60)} (${String(m2 || "?").slice(0, 12)} m²)`, html, replyTo: mailOk ? email : undefined });
  } catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
  return Response.json({ ok: true });
}
