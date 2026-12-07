// app/api/sugeridos/route.js — Vista previa / prueba del mail de proyectos sugeridos.
// GET ?barrio=palermo&presupuesto=150000&ambientes=2  → muestra el HTML del mail (persona ficticia).
// GET ...&enviar_prueba=1 → lo manda SOLO a contacto@ (nunca a terceros; máx. 1 cada 10 min).
// Los botones de la prueba usan contacto@ → al confirmarlos no se crea ningún lead real.
import { armarMailSugeridos } from "../../../lib/sugeridos";
import { sendMail } from "../../../lib/resend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTACTO = "contacto@departamentosenpozo.com.ar";
let ultimaPrueba = 0;

export async function GET(req) {
  const u = new URL(req.url);
  const lead = {
    nombre: "Demi (prueba)", email: CONTACTO, whatsapp: "",
    barrio: u.searchParams.get("barrio") || "", presupuesto: u.searchParams.get("presupuesto") || "",
    ambientes: u.searchParams.get("ambientes") || "", mensaje: u.searchParams.get("q") || "",
  };
  const m = await armarMailSugeridos(lead);
  if (!m) return Response.json({ ok: false, error: "sin_proyectos" });
  if (u.searchParams.get("enviar_prueba") === "1") {
    if (Date.now() - ultimaPrueba < 10 * 60000) return Response.json({ ok: false, error: "esperá 10 minutos entre pruebas" });
    ultimaPrueba = Date.now();
    await sendMail({ to: CONTACTO, subject: "[PRUEBA] " + m.subject, html: m.html, text: m.text, replyTo: CONTACTO });
    return Response.json({ ok: true, enviado: CONTACTO, subject: m.subject, slugs: m.slugs, criterios: m.criterios });
  }
  return new Response(m.html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
