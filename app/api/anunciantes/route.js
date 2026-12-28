import { guard } from "../../../lib/seguridad";
// /api/anunciantes — Consultas comerciales del media kit (/anunciantes/). Valida, filtra bots (honeypot),
// limita 1 envío cada 30 s por IP y manda SOLO a contacto@.
import { sendMail } from "../../../lib/resend";

export const dynamic = "force-dynamic";
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const esc = (s) => String(s || "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c])).slice(0, 2000);
const INTERESES = ["Publicar proyectos", "Reporte / panel", "Destacados", "Amplificá (Meta/Google)", "Directorio: perfil premium", "Directorio destacado", "Otro"];
const TIPOS = ["Desarrolladora", "Inmobiliaria", "Proveedor / servicio", "Constructora", "Estudio de arquitectura", "Otro"];
const ultimos = new Map();

export async function POST(req) {
  { const _rl = await guard(req, "anunciantes", { limit: 5 }); if (_rl) return _rl; }
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (b.web) return Response.json({ ok: true }); // honeypot
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
  if (Date.now() - (ultimos.get(ip) || 0) < 30e3) return Response.json({ ok: false, error: "espera" }, { status: 429 });
  const { empresa, nombre, email, whatsapp, tipo, interes, mensaje, origen } = b;
  if (!empresa || !nombre || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !TIPOS.includes(tipo) || !INTERESES.includes(interes))
    return Response.json({ ok: false, error: "datos" }, { status: 400 });
  ultimos.set(ip, Date.now());
  const fila = (k, v) => `<tr><td style="padding:6px 10px;color:#6b7480;vertical-align:top">${k}</td><td style="padding:6px 10px">${esc(v) || "—"}</td></tr>`;
  const html = `<p><b>${esc(nombre)}</b> (${esc(empresa)}) consultó desde el media kit.</p>
    <table style="font-family:Arial;font-size:14px;border-collapse:collapse">${fila("Empresa", empresa)}${fila("Tipo", tipo)}${fila("Nombre", nombre)}${fila("Mail", email)}${fila("WhatsApp", whatsapp)}${fila("Le interesa", interes)}${fila("Mensaje", mensaje)}${fila("Origen", origen)}</table>
    <p style="color:#666">Siguiente paso: responder en 24 h hábiles. Si ya tiene fichas, revisar su actividad en el panel antes de proponer.</p>`;
  try { await sendMail({ to: CONTACTO, subject: `Anunciantes — ${String(interes)} · ${String(empresa).slice(0, 80)}`, html, replyTo: email }); }
  catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
  return Response.json({ ok: true });
}
