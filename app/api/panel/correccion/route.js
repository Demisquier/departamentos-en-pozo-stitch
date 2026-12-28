import { guard } from "../../../../lib/seguridad";
// /api/panel/correccion — Desde el panel privado de cada empresa: pedir corrección de datos/fotos de una ficha
// o confirmar que los datos están correctos (insignia "Datos verificados"). Valida el token firmado de la empresa (lib/panelAcceso)
// y manda el pedido a contacto@ (único destino). Nada se publica solo: se revisa y se aplica a mano.
import { sendMail } from "../../../../lib/resend";
import { validarToken } from "../../../../lib/panelAcceso";

export const dynamic = "force-dynamic";
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const esc = (s) => String(s || "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c])).slice(0, 2000);
const ultimos = new Map();

export async function POST(req) {
  { const _rl = await guard(req, "correccion", { limit: 5 }); if (_rl) return _rl; }
  let b = {};
  try { b = await req.json(); } catch (e) {}
  const { empresa, t, tipo, slug, proyecto, campo, valor, email, nombre } = b;
  if (!empresa || !validarToken(empresa, t).ok) return Response.json({ ok: false, error: "token" }, { status: 403 });
  const k = empresa + ":" + tipo + ":" + (slug || "");
  if (Date.now() - (ultimos.get(k) || 0) < 30e3) return Response.json({ ok: true, repetido: true });
  ultimos.set(k, Date.now());
  const verif = tipo === "verificacion";
  const asunto = verif ? `✅ Verificación de datos — ${esc(nombre || empresa)}` : `✏️ Corrección de ficha — ${esc(proyecto || slug)} (${esc(nombre || empresa)})`;
  const html = verif
    ? `<p><b>${esc(nombre || empresa)}</b> confirmó desde su panel que los datos de sus fichas son correctos.</p>
       <p>Fichas: ${esc((b.slugs || []).join(", "))}</p><p>Contacto: ${esc(email)}</p>
       <p>Para activar la insignia, agregar en <code>data/datos-verificados.json</code>:<br><code>"${esc(empresa)}": {"nombre": "${esc(nombre || empresa)}", "fecha": "${new Date().toISOString().slice(0, 10)}", "slugs": ${esc(JSON.stringify(b.slugs || []))}}</code></p>`
    : `<p><b>${esc(nombre || empresa)}</b> pidió corregir la ficha <a href="https://departamentosenpozo.com.ar/desarrollos-inmobiliarios/${esc(slug)}/">${esc(proyecto || slug)}</a>.</p>
       <p><b>Dato:</b> ${esc(campo)}<br><b>Valor correcto:</b> ${esc(valor)}</p><p>Contacto: ${esc(email)}</p>
       <p style="color:#666">Validar contra la web oficial antes de aplicar (override en data/desarrollo-overrides.json).</p>`;
  try {
    await sendMail({ to: CONTACTO, subject: asunto, html, replyTo: email && /@/.test(email) ? email : undefined });
  } catch (e) { return Response.json({ ok: false, error: "mail" }, { status: 500 }); }
  return Response.json({ ok: true });
}
