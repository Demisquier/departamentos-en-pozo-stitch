// /api/panel/etapas/ — Mails por etapa a desarrolladoras/inmobiliarias. SEGURO por defecto: nunca escribe a una empresa sin aprobación.
//  GET ?k=PANEL_KEY                      → resumen a contacto@ con quién cruzó una etapa, vista previa y link "Aprobar" por empresa.
//  GET ?k=PANEL_KEY&aprobar=SLUG&t=FIRMA → manda ESE mail (a los mails de ruteo de la empresa, bcc contacto@) y registra la etapa.
//  GET ?k=PANEL_KEY&registrar=1          → registra el estado actual de todas sin mandar nada (punto de partida limpio).
//  GET ?k=PANEL_KEY&ver=SLUG             → muestra en el navegador el mail que recibiría esa empresa (no envía).
//  Cron de Vercel (lunes 13:00 UTC = 10:00 AR) → sólo el resumen a contacto@.
//  ETAPAS_AUTO_SEND=true → el resumen pasa a enviar directo (no recomendado hasta validar el flujo).
import { sendMail } from "../../../../lib/resend";
import { panelKey, empresaDe } from "../../../../lib/metricas";
import { getDesarrollos } from "../../../../lib/wp";
import { cargarPanel } from "../../../panel/_datos";
import { calidadFicha } from "../../../../lib/calidadFicha";
import { verificacionDeEmpresa } from "../../../../lib/verificados";
import { ETAPAS, etapaDe, contactosDe, leerEstado, guardarEstado, pendiente, firmaAprobacion, asuntoEtapa, htmlEtapa, snippetJson } from "../../../../lib/etapas";
import RUTEO from "../../../../data/ruteo-leads.json";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const CONTACTO = "contacto@departamentosenpozo.com.ar";
const SITE = "https://departamentosenpozo.com.ar";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function autorizado(req, u) {
  const k = panelKey();
  if (k && u.searchParams.get("k") === k) return "admin";
  const auth = req.headers.get("authorization") || "";
  if (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) return "cron";
  if (!process.env.CRON_SECRET && /vercel-cron/i.test(req.headers.get("user-agent") || "")) return "cron";
  return null;
}

async function armar() {
  const [data, raw] = await Promise.all([cargarPanel(30), getDesarrollos().catch(() => [])]);
  const rawPorSlug = new Map(raw.map((x) => [x.slug, x]));
  const slugsRuteo = (RUTEO && RUTEO.slugs) || {};
  const out = [];
  for (const e of data.empresas) {
    if (e.nombre === "Fuera de catálogo" || e.nombre === "Sin identificar") continue;
    const items = data.items.filter((i) => empresaDe(i) === e.nombre);
    const mails = [...new Set(items.map((i) => (slugsRuteo[i.slug] || {}).email).filter((m) => m && /@/.test(m)).flatMap((m) => m.split(/[,;]\s*/)))].slice(0, 3);
    if (!mails.length) continue;
    const qs = items.map((it) => { try { return calidadFicha(rawPorSlug.get(it.slug) || { slug: it.slug }, it).score; } catch (x) { return null; } }).filter((x) => x != null);
    const v = verificacionDeEmpresa(e.slug);
    const emp = { ...e, calidad: qs.length ? Math.round(qs.reduce((a, b) => a + b, 0) / qs.length) : null, verificada: v ? v.fecha : "" };
    const proys = data.proyectos.filter((p) => p.empresa === e.nombre).sort((a, b) => b.leads + b.wa - (a.leads + a.wa) || b.vis - a.vis);
    out.push({ e: emp, mails, top: proys[0] || null });
  }
  return { data, filas: out };
}

const html = (body, status = 200) => new Response(`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><body style="font-family:Arial;padding:24px;max-width:760px">${body}</body>`, { status, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, nofollow" } });

export async function GET(req) {
  const u = new URL(req.url);
  const quien = autorizado(req, u);
  if (!quien) return Response.json({ ok: false }, { status: 403 });
  const { data, filas } = await armar();
  const estado = await leerEstado();
  const fechas = { desde: data.desde, hasta: data.hasta };

  // Vista previa en el navegador (no envía).
  const ver = quien === "admin" && u.searchParams.get("ver");
  if (ver) {
    const f = filas.find((x) => x.e.slug === ver);
    if (!f) return html("<p>Empresa no encontrada o sin mail de contacto.</p>", 404);
    const p = pendiente(f.e, estado.m.get(ver)) || { tipo: "etapa", etapa: Math.max(1, etapaDe(f.e)) };
    return html(`<p style="color:#666">Asunto: <b>${esc(asuntoEtapa(f.e, p))}</b> · Para: ${esc(f.mails.join(", "))}</p>` + htmlEtapa(f.e, p, { top: f.top, ...fechas }));
  }

  // Registrar estado actual sin enviar.
  if (quien === "admin" && u.searchParams.get("registrar") === "1") {
    for (const f of filas) { const st = estado.m.get(f.e.slug); await guardarEstado(estado, f.e.slug, { etapa: Math.max(etapaDe(f.e), (st && st.etapa) || 0), calidad: f.e.calidad, verificada: f.e.verificada }); }
    return estado.backend === "sheets" ? Response.json({ ok: true, registradas: filas.length, backend: "sheets" })
      : html(`<p>No hay Google Sheets configurado: pegá esto en <code>data/etapas-notificadas.json</code> y deployá.</p><pre style="background:#f4f4f4;padding:12px;white-space:pre-wrap">${esc(snippetJson(estado))}</pre>`);
  }

  // Aprobar y enviar UN mail.
  const aprobar = quien === "admin" && u.searchParams.get("aprobar");
  if (aprobar) {
    const f = filas.find((x) => x.e.slug === aprobar);
    const p = f && pendiente(f.e, estado.m.get(aprobar));
    if (!f || !p) return html("<p>Ya no hay nada pendiente para esta empresa (quizás ya se envió).</p>");
    if (u.searchParams.get("t") !== firmaAprobacion(aprobar, p)) return html("<p>El link de aprobación no coincide con la etapa actual. Pedí un resumen nuevo.</p>", 409);
    await sendMail({ to: f.mails.join(","), bcc: CONTACTO, subject: asuntoEtapa(f.e, p), html: htmlEtapa(f.e, p, { top: f.top, ...fechas }), fromName: "Departamentos en Pozo" });
    const g = await guardarEstado(estado, aprobar, { etapa: Math.max(p.etapa, ((estado.m.get(aprobar) || {}).etapa) || 0), calidad: f.e.calidad, verificada: f.e.verificada });
    return html(`<p>✅ Enviado a <b>${esc(f.e.nombre)}</b> (${esc(f.mails.join(", "))}).</p>` + (g.json ? `<p>Sin Google Sheets: actualizá <code>data/etapas-notificadas.json</code> con esto y deployá, para no repetir el aviso:</p><pre style="background:#f4f4f4;padding:12px;white-space:pre-wrap">${esc(snippetJson(estado))}</pre>` : ""));
  }

  // Resumen (default y cron).
  const pend = filas.map((f) => ({ ...f, p: pendiente(f.e, estado.m.get(f.e.slug)) })).filter((x) => x.p);
  const auto = process.env.ETAPAS_AUTO_SEND === "true";
  if (auto) {
    let ok = 0;
    for (const x of pend) {
      try { await sendMail({ to: x.mails.join(","), bcc: CONTACTO, subject: asuntoEtapa(x.e, x.p), html: htmlEtapa(x.e, x.p, { top: x.top, ...fechas }), fromName: "Departamentos en Pozo" }); await guardarEstado(estado, x.e.slug, { etapa: Math.max(x.p.etapa, ((estado.m.get(x.e.slug) || {}).etapa) || 0), calidad: x.e.calidad, verificada: x.e.verificada }); ok++; } catch (err) {}
      await new Promise((r) => setTimeout(r, 400));
    }
    return Response.json({ ok: true, auto: true, enviados: ok, pendientes: pend.length });
  }
  if (!pend.length) return Response.json({ ok: true, pendientes: 0 });
  const k = panelKey();
  const filasHtml = pend.map((x) => {
    const et = x.p.tipo === "etapa" ? `E${x.p.etapa} · ${ETAPAS[x.p.etapa].nombre}` : x.p.motivo === "verificada" ? "Actualización · datos verificados" : `Actualización · calidad ${x.p.de}→${x.e.calidad}`;
    const base = `${SITE}/api/panel/etapas/?k=${k}`;
    return `<tr><td style="padding:6px;border-top:1px solid #eee"><b>${esc(x.e.nombre)}</b><br><span style="color:#777;font-size:12px">${esc(x.mails.join(", "))}</span></td><td style="padding:6px;border-top:1px solid #eee">${et}</td><td style="padding:6px;border-top:1px solid #eee;text-align:right">${contactosDe(x.e)} contactos · ${x.e.vis} visitas</td><td style="padding:6px;border-top:1px solid #eee;white-space:nowrap"><a href="${base}&ver=${x.e.slug}">Ver mail</a> · <a href="${base}&aprobar=${x.e.slug}&t=${firmaAprobacion(x.e.slug, x.p)}"><b>Aprobar y enviar</b></a></td></tr>`;
  }).join("");
  const ej = pend[0];
  await sendMail({ to: CONTACTO, subject: `🎯 ${pend.length} empresa${pend.length === 1 ? "" : "s"} cruzaron una etapa — aprobar mails`, fromName: "Panel Departamentos en Pozo",
    html: `<div style="font-family:Arial;font-size:13px"><p>Empresas que cruzaron una etapa (datos reales de los últimos 30 días, ${data.desde} → ${data.hasta}). <b>No se envió nada</b>: cada mail sale sólo si lo aprobás.</p>
    <p style="color:#666">Etapas: E1 ${ETAPAS[1].regla} · E2 ${ETAPAS[2].regla} · E3 ${ETAPAS[3].regla}. Cada etapa se avisa una sola vez. Estado guardado en: ${estado.backend === "sheets" ? "Google Sheets (pestaña EtapasPanel)" : "data/etapas-notificadas.json"}.</p>
    <table cellspacing="0" style="border-collapse:collapse;width:100%">${filasHtml}</table><hr><p>Ejemplo (${esc(ej.e.nombre)}):</p>${htmlEtapa(ej.e, ej.p, { top: ej.top, ...fechas })}</div>` });
  return Response.json({ ok: true, resumen: true, pendientes: pend.length, via: quien });
}
