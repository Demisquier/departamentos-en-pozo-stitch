// /api/directorio/lead — consulta a una empresa del directorio.
// Va al mail de la empresa si lo tenemos (lado servidor, nunca expuesto) y si no a contacto@; siempre con copia a contacto@.
import { guard, isEmail, isPhone, cleanHeader, esc } from "../../../../lib/seguridad";
import { sendMail } from "../../../../lib/resend";
import { getEmpresa, emailEmpresa, rubroPorSlug } from "../../../../lib/directorio";

export const dynamic = "force-dynamic";
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const SITE = "https://departamentosenpozo.com.ar";

export async function POST(req) {
  { const _rl = await guard(req, "directorio-lead", { limit: 5 }); if (_rl) return _rl; }
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (b.hp) return Response.json({ ok: true }); // honeypot
  const nombre = cleanHeader(b.nombre, 120);
  const email = String(b.email || "").trim();
  const whatsapp = String(b.whatsapp || "").trim();
  const mailOk = isEmail(email), telOk = isPhone(whatsapp);
  const canal = b.canal === "whatsapp" ? "whatsapp" : "form";
  if (canal === "whatsapp" && !telOk) return Response.json({ ok: false, error: "datos" }, { status: 400 });
  if (!nombre || (!mailOk && !telOk)) return Response.json({ ok: false, error: "datos" }, { status: 400 });
  const r = rubroPorSlug(String(b.rubro || ""));
  const e = r ? await getEmpresa(r.slug, String(b.empresa || "")) : null;
  if (!r || !e) return Response.json({ ok: false, error: "empresa" }, { status: 404 });

  const destino = await emailEmpresa(r.slug, e.slug);
  const url = `${SITE}/directorio/${r.slug}/${e.slug}/`;
  const fila = (k, v) => `<tr><td style="padding:6px 10px;color:#6b7480;vertical-align:top">${k}</td><td style="padding:6px 10px">${esc(v) || "—"}</td></tr>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1c2431">
    <p>Hola, equipo de <b>${esc(e.nombre)}</b>: recibieron una consulta desde su ficha en el directorio de Departamentos en Pozo.</p>
    <table style="border-collapse:collapse">${fila("Nombre", nombre)}${fila("Empresa / obra", b.obra)}${fila("Mail", mailOk ? email : "")}${fila("WhatsApp", telOk ? whatsapp : "")}${fila("Canal", canal === "whatsapp" ? "WhatsApp (abrió el chat con ustedes)" : "Pedido de presupuesto")}${fila("Tipo de obra", cleanHeader(b.tipoObra, 60))}${fila("m² aprox.", cleanHeader(b.m2, 30))}${fila("Plazo", cleanHeader(b.plazo, 40))}${fila("Zona de la obra", cleanHeader(b.zona, 80))}${fila("Mensaje", String(b.mensaje || "").slice(0, 1500))}</table>
    <p style="color:#6b7480;font-size:12px">Ficha: <a href="${url}">${url}</a>${destino ? "" : " · Sin mail de la empresa cargado: derivar manualmente."}</p></div>`;
  try {
    await sendMail({
      to: destino || CONTACTO,
      bcc: destino ? CONTACTO : undefined,
      subject: cleanHeader(`${canal === "whatsapp" ? "Contacto por WhatsApp" : "Pedido de presupuesto"} desde el directorio — ${e.nombre} (${r.nombre})`, 140),
      html, replyTo: mailOk ? email : undefined, fromName: "Departamentos en Pozo",
    });
  } catch (err) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
  return Response.json({ ok: true });
}
