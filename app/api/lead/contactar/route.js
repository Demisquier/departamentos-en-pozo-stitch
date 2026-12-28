// app/api/lead/contactar/route.js — Botón "Quiero que me contacten" del mail de sugeridos.
// GET  → página de confirmación (los filtros antispam de los mails "abren" links solos: si el GET
//        creara el lead, la desarrolladora recibiría leads falsos). POST → crea el lead real.
import { leerToken } from "../../../../lib/sugeridos";
import { loadCatalogo } from "../../../../lib/ia";
import { pipelineVercelActivo, procesarLead, SHEET_WEBHOOK, conSecreto } from "../../../../lib/leadPipeline";
import { registrarMetricas } from "../../../../lib/metricas";
import { guard } from "../../../../lib/seguridad";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const SITE = "https://departamentosenpozo.com.ar";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function pagina(titulo, cuerpo) {
  const html = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">' +
    "<title>" + esc(titulo) + " | Departamentos en Pozo</title>" +
    '<style>body{margin:0;background:#eef1f6;font-family:Arial,Helvetica,sans-serif;color:#1c2431}.c{max-width:520px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(15,31,61,.08)}' +
    ".h{background:#0f1f3d;padding:22px 24px;color:#fff}.h small{color:#c19a3e;letter-spacing:2px;font-weight:bold;font-size:11px}.h div{font-family:Georgia,serif;font-size:22px;margin-top:6px}" +
    ".b{padding:22px 24px;font-size:15px;line-height:1.6}.btn{display:block;width:100%;box-sizing:border-box;background:#c19a3e;color:#fff;border:0;border-radius:10px;padding:14px;font-size:16px;font-weight:bold;cursor:pointer;text-align:center;text-decoration:none;margin-top:14px}" +
    ".sec{background:#0f1f3d}.m{color:#6b7480;font-size:13px}</style></head><body><div class=\"c\"><div class=\"h\"><small>DEPARTAMENTOS EN POZO</small><div>" + esc(titulo) + "</div></div><div class=\"b\">" + cuerpo + "</div></div></body></html>";
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

async function contexto(k) {
  const d = leerToken(k);
  if (!d) return null;
  const cat = await loadCatalogo();
  const p = cat.find((x) => x.slug === d.s);
  return p ? { d, p } : null;
}

const vencido = () => pagina("Este link venció", '<p>El link ya no es válido. Podés pedir que te contacten desde la ficha del proyecto o buscar otros proyectos.</p><a class="btn sec" href="' + SITE + '/desarrollos-inmobiliarios/">Ver proyectos en pozo</a>');

export async function GET(req) {
  const k = new URL(req.url).searchParams.get("k") || "";
  const ctx = await contexto(k);
  if (!ctx) return vencido();
  const { d, p } = ctx;
  const ficha = SITE + "/desarrollos-inmobiliarios/" + p.slug + "/";
  return pagina("Confirmá tu consulta",
    "<p>Vamos a pasarle tus datos a la desarrolladora o comercializadora de <b>" + esc(p.nombre) + "</b>" + (p.barrio ? " (" + esc(p.barrio) + ")" : "") + " para que te contacte.</p>" +
    '<p class="m">Datos que enviamos: ' + esc([d.n, d.e, d.w].filter(Boolean).join(" · ")) + "</p>" +
    '<form method="post" action="/api/lead/contactar/"><input type="hidden" name="k" value="' + esc(k) + '"><button class="btn" type="submit">Sí, quiero que me contacten</button></form>' +
    '<a class="btn sec" href="' + esc(ficha) + '">Primero quiero ver la ficha</a>');
}

export async function POST(req) {
  { const _rl = await guard(req, "lead-contactar", { limit: 8, windowMs: 60000 }); if (_rl) return _rl; }
  let k = "";
  try { const f = await req.formData(); k = String(f.get("k") || ""); } catch {}
  const ctx = await contexto(k);
  if (!ctx) return vencido();
  const { d, p } = ctx;
  const ficha = SITE + "/desarrollos-inmobiliarios/" + p.slug + "/";
  const ok = () => pagina("¡Listo!", "<p>Le pasamos tu consulta por <b>" + esc(p.nombre) + "</b> a quien comercializa el proyecto. Te van a contactar en breve.</p>" +
    '<p class="m">Si en unos días nadie te contactó, respondé el mail que te mandamos y lo resolvemos.</p><a class="btn sec" href="' + esc(ficha) + '">Ver la ficha del proyecto</a>');

  // Pruebas internas (contacto@ u otros en LEADS_INTERNOS): no se rutean a ninguna desarrolladora.
  const internos = String(process.env.LEADS_INTERNOS || "contacto@departamentosenpozo.com.ar").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
  if (internos.includes(String(d.e || "").toLowerCase())) return pagina("Prueba OK", "<p>Link de prueba válido para <b>" + esc(p.nombre) + "</b>. Como es un mail interno, no se envió a la desarrolladora.</p>");

  const lead = {
    nombre: d.n || "", email: d.e || "", whatsapp: d.w || "",
    proyecto: p.nombre, proyectoSlug: p.slug, barrio: p.barrio || "",
    origen: "mail_sugeridos", tipo: "contacto",
    mensaje: "Pidió que lo contacten desde el mail de proyectos sugeridos.",
    pagina: ficha,
  };
  await registrarMetricas([{ s: p.slug, t: "lead" }]).catch(() => {});
  if (pipelineVercelActivo()) {
    try { await procesarLead(lead); return ok(); } catch (e) { console.error("contactar", e && e.message); }
  }
  try {
    await fetch(SHEET_WEBHOOK, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(conSecreto(lead)) });
  } catch {}
  return ok();
}
