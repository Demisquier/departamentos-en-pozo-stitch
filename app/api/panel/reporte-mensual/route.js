// /api/panel/reporte-mensual?k=PANEL_KEY            → PREVIEW: manda a contacto@ un resumen + un ejemplo (no escribe a nadie más).
// /api/panel/reporte-mensual?k=PANEL_KEY&enviar=1   → envía a cada desarrolladora/comercializadora su reporte de los últimos 30 días
//                                                      (con su link privado del panel), con copia oculta a contacto@.
// El envío real requiere el OK explícito del dueño del sitio: no hay cron que lo dispare solo.
import { sendMail } from "../../../../lib/resend";
import { panelKey, tokenEmpresa, empresaDe } from "../../../../lib/metricas";
import { cargarPanel, amplificaVisible } from "../../../panel/_datos";
import RUTEO from "../../../../data/ruteo-leads.json";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const SITE = "https://departamentosenpozo.com.ar";
const n = (v) => Number(v || 0).toLocaleString("es-AR");
const pc = (v) => (v == null ? "—" : (v < 10 ? v.toFixed(1) : Math.round(v)) + "%");

function htmlReporte(e, proyectos, desde, hasta) {
  const link = `${SITE}/panel/empresa/${e.slug}?t=${e.token}`;
  const filas = proyectos.sort((a, b) => b.leads + b.wa - (a.leads + a.wa) || b.vis - a.vis).slice(0, 10)
    .map((p) => `<tr><td style="padding:6px 8px;border-top:1px solid #eee">${p.nombre}</td><td style="padding:6px 8px;border-top:1px solid #eee;text-align:right">${n(p.vis)}</td><td style="padding:6px 8px;border-top:1px solid #eee;text-align:right">${n(p.wa)}</td><td style="padding:6px 8px;border-top:1px solid #eee;text-align:right"><b>${n(p.leads)}</b></td></tr>`).join("");
  const top0 = [...proyectos].sort((a, b) => b.leads + b.wa - (a.leads + a.wa))[0];
  const top = top0 && (top0.leads + top0.wa) > 0 ? top0 : null;
  const kpi = (k, v) => `<td width="25%" style="padding:12px 6px;background:#f6f7fb;border-radius:10px;text-align:center"><div style="font-size:12px;color:#6b7480">${k}</div><div style="font-size:22px;font-weight:bold;color:#0f1f3d">${v}</div></td>`;
  return `<div style="font-family:Arial,sans-serif;background:#eef1f6;padding:24px 0"><table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden">
  <tr><td style="background:#0f1f3d;padding:22px 26px;color:#fff"><div style="color:#c19a3e;font-size:12px;letter-spacing:2px;font-weight:bold">DEPARTAMENTOS EN POZO · REPORTE MENSUAL</div><div style="font-size:22px;margin-top:6px">${e.nombre}</div><div style="font-size:13px;color:#98a4bd;margin-top:4px">${desde} → ${hasta} · ${e.fichas} proyecto${e.fichas === 1 ? "" : "s"} publicados</div></td></tr>
  <tr><td style="padding:22px 26px 0;font-size:15px;color:#1c2431;line-height:1.5">Hola, equipo de ${e.nombre}. En los últimos 30 días tus proyectos generaron <b>${n((e.leads||0)+(e.wa||0))} contacto${((e.leads||0)+(e.wa||0))===1?"":"s"}</b> de compradores e inversores${top ? `. El más consultado fue <b>${top.nombre}</b>` : ""}.</td></tr>
  <tr><td style="padding:12px 26px 20px"><table width="100%" cellspacing="8"><tr>${kpi("Impresiones", n(e.imp))}${kpi("Visitas a ficha", n(e.vis))}${kpi("WhatsApp", n(e.wa))}${kpi("Leads", n(e.leads))}</tr></table>
  <p style="font-size:13px;color:#6b7480;margin:6px 8px 0">De cada 100 personas que vieron tus proyectos en un listado, ${pc(e.ctr)} entraron a la ficha, y ${pc(e.cr)} de las visitas terminó en contacto. Cada consulta te llegó directo, sin intermediarios.</p></td></tr>
  ${filas ? `<tr><td style="padding:0 26px 10px"><table width="100%" style="font-size:13px;color:#1c2431;border-collapse:collapse"><tr style="color:#6b7480"><td style="padding:6px 8px">Proyecto</td><td style="padding:6px 8px;text-align:right">Visitas</td><td style="padding:6px 8px;text-align:right">WhatsApp</td><td style="padding:6px 8px;text-align:right">Leads</td></tr>${filas}</table></td></tr>` : ""}
  <tr><td align="center" style="padding:16px 26px 8px"><a href="${link}" style="display:inline-block;background:#c19a3e;color:#fff;font-weight:bold;text-decoration:none;padding:13px 24px;border-radius:10px">Ver mi panel y actualizar datos</a></td></tr>
  <tr><td style="padding:6px 26px 22px;font-size:13px;color:#6b7480;text-align:center">Desde el panel podés corregir precios, entregas y fotos, y activar la insignia <b>Datos verificados</b>.</td></tr>
  ${amplificaVisible() ? `<tr><td style="padding:0 26px 22px"><table width="100%" cellpadding="0" cellspacing="0" style="background:#0C1A36;border-radius:12px"><tr><td style="padding:18px 20px;color:#fff"><div style="font-size:16px;font-weight:bold">Amplificá tus leads</div><div style="font-size:13px;color:#c8cfdc;margin-top:4px">Campañas en Meta y Google que llevan tráfico calificado a tus fichas. Plan Campaña desde USD 199 por proyecto; Amplificá con fee de 18% a 12% de la pauta. Corre desde nuestra cuenta, pauta prepaga.</div></td><td align="right" style="padding:18px 20px"><a href="${SITE}/desarrolladoras/amplifica/?e=${encodeURIComponent(e.slug)}&utm_source=reporte&utm_medium=email" style="display:inline-block;background:#C9A04A;color:#0C1A36;font-weight:bold;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:13px;white-space:nowrap">Ver cómo</a></td></tr></table></td></tr>` : ""}
  <tr><td style="background:#0b1730;padding:14px 26px;color:#98a4bd;font-size:12px">Departamentos en Pozo · contacto@departamentosenpozo.com.ar · Si no querés recibir este reporte, respondé "baja".</td></tr></table></div>`;
}

export async function GET(req) {
  const u = new URL(req.url);
  if (!panelKey() || u.searchParams.get("k") !== panelKey()) return Response.json({ ok: false }, { status: 403 });
  const enviar = u.searchParams.get("enviar") === "1";
  const data = await cargarPanel(30);
  const slugsRuteo = (RUTEO && RUTEO.slugs) || {};
  const salida = [];
  for (const e of data.empresas) {
    if (e.nombre === "Fuera de catálogo" || e.nombre === "Sin identificar") continue;
    const items = data.items.filter((i) => empresaDe(i) === e.nombre);
    const mails = [...new Set(items.map((i) => (slugsRuteo[i.slug] || {}).email).filter((m) => m && /@/.test(m)).flatMap((m) => m.split(/[,;]\s*/)))].slice(0, 3);
    const proyectos = data.proyectos.filter((p) => p.empresa === e.nombre);
    salida.push({ e, mails, html: htmlReporte(e, proyectos, data.desde, data.hasta) });
  }
  // Gate: solo empresas con tracción real (default ≥3 contactos = leads + WhatsApp en 30 días). Override: &min=N
  const min = Math.max(0, parseInt(u.searchParams.get("min") || "3", 10) || 0);
  const conMail = salida.filter((s) => s.mails.length && (s.e.vis > 0 || s.e.imp > 0) && ((s.e.leads || 0) + (s.e.wa || 0)) >= min);
  if (!enviar) {
    const tabla = conMail.map((s) => `<tr><td>${s.e.nombre}</td><td>${s.mails.join(", ")}</td><td>${n(s.e.vis)}</td><td>${n(s.e.leads)}</td></tr>`).join("");
    await sendMail({ to: CONTACTO, subject: `👀 Preview reporte mensual: ${conMail.length} empresas`, html: `<p>Se enviaría a <b>${conMail.length}</b> empresas (con mail y ≥${min} contactos en 30 días). Para enviar: agregar <code>&enviar=1</code> al link.</p><table border="1" cellpadding="4" style="border-collapse:collapse;font-size:12px"><tr><th>Empresa</th><th>Mail</th><th>Visitas</th><th>Leads</th></tr>${tabla}</table><hr><p>Ejemplo:</p>${conMail[0] ? conMail[0].html : ""}` });
    return Response.json({ ok: true, preview: true, empresas: conMail.length });
  }
  let ok = 0, err = 0;
  for (const s of conMail) {
    try { await sendMail({ to: s.mails.join(","), bcc: CONTACTO, subject: `${s.e.nombre}: ${n((s.e.leads||0)+(s.e.wa||0))} contactos en 30 días desde Departamentos en Pozo`, html: s.html, fromName: "Departamentos en Pozo" }); ok++; }
    catch (x) { err++; }
    await new Promise((r) => setTimeout(r, 400));
  }
  return Response.json({ ok: true, enviados: ok, errores: err });
}
