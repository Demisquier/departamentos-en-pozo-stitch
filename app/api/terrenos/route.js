import { guard } from "../../../lib/seguridad";
// /api/terrenos — Terrenos. Valida, honeypot, guard() + 1 envío cada 30 s por IP.
//   tipo "consulta" (ficha de un terreno publicado) → a la inmobiliaria que lo publica (contactoEmail
//     de data/terrenos.json), bcc contacto@, replyTo = el interesado. Sin contactoEmail → contacto@.
//   tipo "aviso" (avisame terrenos similares) y oferta de dueño → SOLO contacto@.
import { sendMail } from "../../../lib/resend";
import { terrenoPorSlug, usdTxt } from "../../../lib/terrenos";

export const dynamic = "force-dynamic";
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const esc = (s) => String(s || "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c])).slice(0, 2000);
const ultimos = new Map();

export async function POST(req) {
  { const _rl = await guard(req, "terrenos", { limit: 5 }); if (_rl) return _rl; }
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (b.web) return Response.json({ ok: true }); // honeypot
  // Throttle por IP + canal: el mismo interesado puede mandar el formulario y además tocar WhatsApp.
  const ip = ((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x") + "|" + String(b.canal || "").slice(0, 10);
  if (Date.now() - (ultimos.get(ip) || 0) < 30e3) return Response.json({ ok: false, error: "espera" }, { status: 429 });
  const { direccion, barrio, m2, zonificacion, precio, nombre, email, whatsapp, rol, comentarios, origen } = b;
  const mailOk = email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const fila0 = (k, v) => `<tr><td style="padding:6px 10px;color:#6b7480;vertical-align:top">${k}</td><td style="padding:6px 10px">${esc(v) || "—"}</td></tr>`;
  // Desarrolladoras: "Avisame cuando haya terrenos" o consulta por un terreno publicado.
  if (b.tipo === "aviso" || b.tipo === "consulta") {
    if (!nombre || (!mailOk && !whatsapp)) return Response.json({ ok: false, error: "datos" }, { status: 400 });
    ultimos.set(ip, Date.now());
    const esConsulta = b.tipo === "consulta";
    const html = `<p><b>${esc(nombre)}</b>${b.empresa ? ` (${esc(b.empresa)})` : ""} ${esConsulta ? `consulta por el terreno <b>${esc(b.titulo || b.slug)}</b>` : "quiere que le avisemos cuando haya terrenos"}.</p>
      <table style="font-family:Arial;font-size:14px;border-collapse:collapse">${esConsulta ? fila0("Terreno", `${b.titulo || ""} — https://departamentosenpozo.com.ar/terrenos/${b.slug || ""}/`) : fila0("Zona buscada", b.zonaBuscada) + fila0("Superficie buscada", b.m2Buscados)}
      ${fila0("Empresa", b.empresa)}${fila0("Nombre", nombre)}${fila0("Mail", email)}${fila0("WhatsApp", whatsapp)}${fila0("Comentarios", comentarios)}</table>
      <p style="color:#666">${esConsulta ? "Terreno sin email de inmobiliaria: responder manualmente." : "Guardar en la lista de desarrolladoras que buscan tierra y avisar cuando entre un terreno que coincida."}</p>`;
    if (esConsulta) {
      const t = b.slug ? terrenoPorSlug(String(b.slug)) : null;
      if (!t) return Response.json({ ok: false, error: "terreno" }, { status: 404 });
      const dest = t.contactoEmail && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t.contactoEmail) ? t.contactoEmail : null;
      const url = `https://departamentosenpozo.com.ar/terrenos/${t.slug}/`;
      // LeadDual manda canal "form" | "whatsapp" (en WhatsApp el interesado además abre el chat de la inmobiliaria).
      const canalTxt = b.canal === "whatsapp" ? "Tocó WhatsApp en la ficha (puede escribirles también por ahí)" : "Formulario de la ficha";
      const htmlInmo = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0C1A36;max-width:560px">
        <p>Hola${t.contactoEmpresa ? `, equipo de ${esc(t.contactoEmpresa)}` : ""}:</p>
        <p>Les llegó una consulta por un terreno que publican, desde <a href="${url}">Departamentos en Pozo</a>.</p>
        <table style="border-collapse:collapse">${fila0("Terreno", t.titulo)}${fila0("Ubicación", [t.direccionAprox, t.barrio].filter(Boolean).join(", "))}${fila0("Precio publicado", usdTxt(t.precioUsd))}${fila0("Aviso original", t.fuenteUrl)}
        ${fila0("Empresa", b.empresa)}${fila0("Nombre", nombre)}${fila0("Mail", email)}${fila0("WhatsApp", whatsapp)}${fila0("Comentarios", comentarios)}${fila0("Canal", canalTxt)}</table>
        <p>Para responder, contesten este mail (va directo al interesado) o escríbanle por WhatsApp.</p>
        <p style="color:#6b7480;font-size:12px">Departamentos en Pozo · contacto@departamentosenpozo.com.ar · Si este terreno ya no está disponible o prefieren no recibir consultas, respondan "baja" y lo retiramos.</p></div>`;
      try {
        await sendMail({ to: dest || CONTACTO, bcc: dest ? CONTACTO : undefined, subject: `${b.canal === "whatsapp" ? "Consulta por WhatsApp" : "Consulta"} por terreno — ${String(t.titulo).slice(0, 70)} (vía Departamentos en Pozo)`, html: dest ? htmlInmo : html, replyTo: mailOk ? email : undefined });
      } catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
      return Response.json({ ok: true });
    }
    try {
      await sendMail({ to: CONTACTO, subject: `Busca terreno — ${String(b.zonaBuscada || "sin zona").slice(0, 60)}${b.slug ? " (similar a " + String(b.slug).slice(0, 40) + ")" : ""}`, html, replyTo: mailOk ? email : undefined });
    } catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
    return Response.json({ ok: true });
  }
  if (!direccion || !barrio || !nombre || (!mailOk && !whatsapp)) return Response.json({ ok: false, error: "datos" }, { status: 400 });
  ultimos.set(ip, Date.now());
  const fila = (k, v) => `<tr><td style="padding:6px 10px;color:#6b7480;vertical-align:top">${k}</td><td style="padding:6px 10px">${esc(v) || "—"}</td></tr>`;
  const html = `<p><b>${esc(nombre)}</b> ofrece un terreno a desarrolladoras.</p>
    <table style="font-family:Arial;font-size:14px;border-collapse:collapse">${fila("Dirección", direccion)}${fila("Barrio / localidad", barrio)}${fila("Superficie (m²)", m2)}
    ${fila("Zonificación / FOT", zonificacion)}${fila("Precio pretendido", precio)}${fila("Rol", rol)}${fila("Nombre", nombre)}${fila("Mail", email)}${fila("WhatsApp", whatsapp)}
    ${fila("Comentarios", comentarios)}${fila("Origen", origen)}</table>
    <p style="color:#666">Siguiente paso: validar datos catastrales y presentar a desarrolladoras activas en la zona (solo con OK del titular).</p>
    <p style="color:#666"><b>Para publicarlo en /terrenos/</b> (solo con OK del titular): agregar un item en data/terrenos.json → items[] con { slug, titulo, barrio, zona, direccionAprox, m2, frente, fondo, zonificacion, fot, m2Construibles, unidadesEstimadas, precioUsd, aceptaCanje, descripcion, fotos, lat, lng, estado: "disponible", publicado }. Nunca cargar el contacto del titular ni la dirección exacta sin su OK.</p>`;
  try {
    await sendMail({ to: CONTACTO, subject: `Terreno ofrecido — ${String(barrio).slice(0, 60)} (${String(m2 || "?").slice(0, 12)} m²)`, html, replyTo: mailOk ? email : undefined });
  } catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
  return Response.json({ ok: true });
}
