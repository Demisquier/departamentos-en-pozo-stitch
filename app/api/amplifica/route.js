// /api/amplifica — Solicitudes de "Amplificá tus leads" (campañas Meta/Google gestionadas). Concierge MVP:
// valida, filtra bots (honeypot) y limita a 1 envío cada 30 s por IP. Manda el pedido SOLO a contacto@.
import { sendMail } from "../../../lib/resend";

export const dynamic = "force-dynamic";
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const esc = (s) => String(s || "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c])).slice(0, 2000);
const PRESUPUESTOS = ["300-500", "500-1000", "1000-2500", "2500+"];
const CANALES = ["Meta", "Google", "Ambos"];
const OBJETIVOS = ["Más leads", "Leads más calificados", "Lanzamiento"];
const ultimos = new Map();

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (b.web) return Response.json({ ok: true }); // honeypot: bots completan el campo oculto
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
  if (Date.now() - (ultimos.get(ip) || 0) < 30e3) return Response.json({ ok: false, error: "espera" }, { status: 429 });
  const { empresa, nombre, email, whatsapp, proyectos, presupuesto, canales, objetivo, material, comentarios, origen } = b;
  if (!empresa || !nombre || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !proyectos
    || !PRESUPUESTOS.includes(presupuesto) || !CANALES.includes(canales) || !OBJETIVOS.includes(objetivo))
    return Response.json({ ok: false, error: "datos" }, { status: 400 });
  ultimos.set(ip, Date.now());
  const fila = (k, v) => `<tr><td style="padding:6px 10px;color:#6b7480;vertical-align:top">${k}</td><td style="padding:6px 10px">${esc(v) || "—"}</td></tr>`;
  const html = `<p><b>${esc(nombre)}</b> (${esc(empresa)}) pidió campañas gestionadas.</p>
    <table style="font-family:Arial;font-size:14px;border-collapse:collapse">${fila("Empresa", empresa)}${fila("Nombre", nombre)}${fila("Mail", email)}${fila("WhatsApp", whatsapp)}
    ${fila("Proyecto(s)", proyectos)}${fila("Presupuesto mensual USD", presupuesto)}${fila("Canales", canales)}${fila("Objetivo", objetivo)}
    ${fila("Material", material)}${fila("Comentarios", comentarios)}${fila("Origen", origen)}</table>
    <p style="color:#666">Siguiente paso: chequear leads/30 días en el panel, responder en 24 h hábiles con propuesta y pedir acceso como partner a su cuenta publicitaria.</p>`;
  try {
    await sendMail({ to: CONTACTO, subject: `Amplificá — solicitud de ${String(empresa).slice(0, 80)}`, html, replyTo: email });
  } catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
  return Response.json({ ok: true });
}
