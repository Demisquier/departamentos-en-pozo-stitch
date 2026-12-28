// lib/etapas.js — Mails por etapa a desarrolladoras/inmobiliarias (server-only).
// Por qué: avisar cuando una empresa cruza un hito real (primeros resultados, tracción, destacada) o mejora su información,
// sin mandar nada automático por defecto: el endpoint /api/panel/etapas arma un resumen para contacto@ con links de aprobación.
// Estado (qué etapa ya se avisó a cada empresa): pestaña "EtapasPanel" de la planilla de Sheets (si hay service account);
// si no, data/etapas-notificadas.json (solo lectura en Vercel: el resumen trae el JSON para pegarlo tras cada envío).
import crypto from "crypto";
import { sheetsReady, ensureTab, getValues, appendRows, updateValues } from "./googleSheets";
import { panelKey } from "./metricas";
import ESTADO_JSON from "../data/etapas-notificadas.json";

export const ETAPAS = {
  1: { nombre: "Primeros resultados", regla: "≥1 contacto (lead o WhatsApp) o ≥50 visitas a ficha en 30 días" },
  2: { nombre: "Tracción", regla: "≥3 contactos en 30 días" },
  3: { nombre: "Destacada", regla: "≥10 contactos en 30 días" },
};
export const contactosDe = (e) => (Number(e.leads) || 0) + (Number(e.wa) || 0);
export function etapaDe(e) {
  const c = contactosDe(e);
  if (c >= 10) return 3;
  if (c >= 3) return 2;
  if (c >= 1 || (Number(e.vis) || 0) >= 50) return 1;
  return 0;
}

// ---- Estado ----
const TAB = "EtapasPanel";
const HEAD = ["slug", "etapa", "calidad", "verificada", "fecha"];
export async function leerEstado() {
  const m = new Map();
  if (sheetsReady()) {
    await ensureTab(TAB, HEAD);
    const rows = await getValues(TAB + "!A2:E");
    rows.forEach((r, i) => { if (r && r[0]) m.set(r[0], { etapa: Number(r[1]) || 0, calidad: r[2] === "" || r[2] == null ? null : Number(r[2]), verificada: r[3] || "", fecha: r[4] || "", fila: i + 2 }); });
    return { m, backend: "sheets" };
  }
  for (const [slug, v] of Object.entries((ESTADO_JSON && ESTADO_JSON.empresas) || {})) m.set(slug, { etapa: Number(v.etapa) || 0, calidad: v.calidad ?? null, verificada: v.verificada || "", fecha: v.fecha || "" });
  return { m, backend: "json" };
}
export async function guardarEstado(estado, slug, nuevo) {
  const fecha = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const row = [slug, nuevo.etapa, nuevo.calidad ?? "", nuevo.verificada || "", fecha];
  const prev = estado.m.get(slug);
  estado.m.set(slug, { ...nuevo, fecha, fila: prev && prev.fila });
  if (estado.backend !== "sheets") return { ok: false, json: true };
  if (prev && prev.fila) await updateValues(`${TAB}!A${prev.fila}:E${prev.fila}`, [row]);
  else await appendRows(TAB, [row]);
  return { ok: true };
}
export function snippetJson(estado) {
  const empresas = {};
  for (const [slug, v] of estado.m) empresas[slug] = { etapa: v.etapa, calidad: v.calidad, verificada: v.verificada, fecha: v.fecha };
  return JSON.stringify({ _doc: "Estado de mails por etapa ya avisados (lo usa lib/etapas.js cuando no hay Google Sheets).", empresas }, null, 2);
}

// ---- Qué corresponde avisar ----
// tipo "etapa": cruzó una etapa mayor a la ya avisada. tipo "actualizacion": verificó datos o subió ≥10 pts de calidad.
export function pendiente(e, st) {
  const etapa = etapaDe(e);
  const prev = st || { etapa: 0, calidad: null, verificada: "" };
  if (etapa > (prev.etapa || 0)) return { tipo: "etapa", etapa };
  if (st && e.verificada && e.verificada !== prev.verificada) return { tipo: "actualizacion", etapa: prev.etapa, motivo: "verificada" };
  if (st && prev.calidad != null && e.calidad != null && e.calidad - prev.calidad >= 10) return { tipo: "actualizacion", etapa: prev.etapa, motivo: "calidad", de: prev.calidad };
  return null;
}
export const firmaAprobacion = (slug, p) => crypto.createHmac("sha256", String(panelKey() || "x")).update(`etapa:${slug}:${p.tipo}:${p.etapa}:${p.motivo || ""}`).digest("hex").slice(0, 20);

// ---- Mail ----
const SITE = "https://departamentosenpozo.com.ar";
const n = (v) => Number(v || 0).toLocaleString("es-AR");
const pc = (v) => (v == null ? "—" : (v < 10 ? v.toFixed(1).replace(".", ",") : Math.round(v)) + "%");
const kpi = (k, v) => `<td width="25%" style="padding:12px 6px;background:#f6f7fb;border-radius:10px;text-align:center"><div style="font-size:12px;color:#6b7480">${k}</div><div style="font-size:22px;font-weight:bold;color:#0f1f3d">${v}</div></td>`;

export function asuntoEtapa(e, p) {
  const c = contactosDe(e);
  if (p.tipo === "actualizacion") return p.motivo === "verificada" ? `${e.nombre}: tus datos ya figuran como verificados` : `${e.nombre}: la calidad de tus fichas subió a ${e.calidad}/100`;
  if (p.etapa === 3) return `${e.nombre}: ${n(c)} contactos en 30 días, entre las empresas más consultadas`;
  if (p.etapa === 2) return `${e.nombre}: ya son ${n(c)} contactos en 30 días desde Departamentos en Pozo`;
  return `${e.nombre}: tus proyectos ya tienen resultados en Departamentos en Pozo`;
}

export function htmlEtapa(e, p, { top, desde, hasta }) {
  const link = `${SITE}/panel/empresa/${e.slug}/?t=${encodeURIComponent(e.token)}`;
  const c = contactosDe(e);
  const titulo = p.tipo === "actualizacion" ? "Actualización de tu información" : `Etapa: ${ETAPAS[p.etapa].nombre}`;
  let intro;
  if (p.tipo === "actualizacion" && p.motivo === "verificada") intro = `Confirmaste los datos de tus proyectos: ahora muestran la insignia <b>Datos verificados</b> durante 6 meses.`;
  else if (p.tipo === "actualizacion") intro = `Con la información que sumaste, la calidad de contenido de tus fichas pasó de <b>${p.de}/100</b> a <b>${e.calidad}/100</b>. Las fichas más completas reciben más consultas.`;
  else if (p.etapa === 3) intro = `En los últimos 30 días tus proyectos generaron <b>${n(c)} contactos</b> de compradores e inversores. Estás entre las empresas con más consultas del sitio.`;
  else if (p.etapa === 2) intro = `En los últimos 30 días tus proyectos generaron <b>${n(c)} contactos</b> de compradores e inversores. Cada consulta te llegó directo, sin intermediarios.`;
  else intro = c > 0 ? `Tus proyectos ya generaron <b>${n(c)} contacto${c === 1 ? "" : "s"}</b> en los últimos 30 días, con <b>${n(e.vis)} visitas</b> a tus fichas.` : `En los últimos 30 días tus fichas tuvieron <b>${n(e.vis)} visitas</b> de personas que buscan comprar en pozo.`;
  const topTxt = top && (top.leads + top.wa > 0 || top.vis > 0) ? `<p style="font-size:14px;color:#1c2431;margin:14px 0 0">El proyecto más ${top.leads + top.wa > 0 ? "consultado" : "visitado"} fue <b>${top.nombre}</b>: ${n(top.vis)} visitas${top.leads + top.wa > 0 ? ` y ${n(top.leads + top.wa)} contacto${top.leads + top.wa === 1 ? "" : "s"}` : ""}.</p>` : "";
  return `<div style="font-family:Arial,sans-serif;background:#eef1f6;padding:24px 0"><table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden">
  <tr><td style="background:#0f1f3d;padding:22px 26px;color:#fff"><div style="color:#c19a3e;font-size:12px;letter-spacing:2px;font-weight:bold">DEPARTAMENTOS EN POZO · ${titulo.toUpperCase()}</div><div style="font-size:22px;margin-top:6px">${e.nombre}</div><div style="font-size:13px;color:#98a4bd;margin-top:4px">${desde} → ${hasta} · ${n(e.fichas)} proyecto${e.fichas === 1 ? "" : "s"} publicados</div></td></tr>
  <tr><td style="padding:22px 26px 4px;font-size:15px;color:#1c2431;line-height:1.5">Hola, equipo de ${e.nombre}. ${intro}${topTxt}</td></tr>
  <tr><td style="padding:12px 26px 6px"><table width="100%" cellspacing="8"><tr>${kpi("Impresiones", n(e.imp))}${kpi("Visitas a ficha", n(e.vis))}${kpi("WhatsApp", n(e.wa))}${kpi("Leads", n(e.leads))}</tr></table>
  <p style="font-size:13px;color:#6b7480;margin:6px 8px 0">De cada 100 personas que vieron tus proyectos en un listado, ${pc(e.ctr)} entraron a la ficha; ${pc(e.cr)} de las visitas terminó en contacto.</p></td></tr>
  <tr><td align="center" style="padding:18px 26px 8px"><a href="${link}" style="display:inline-block;background:#c19a3e;color:#fff;font-weight:bold;text-decoration:none;padding:13px 24px;border-radius:10px">Ver mi reporte completo</a></td></tr>
  <tr><td style="padding:6px 26px 22px;font-size:13px;color:#6b7480;text-align:center">En tu reporte privado ves cada proyecto por separado, la calidad de su contenido y podés actualizar precios, entregas y fotos.</td></tr>
  <tr><td style="background:#0b1730;padding:14px 26px;color:#98a4bd;font-size:12px">Datos propios del sitio, sin bots. Departamentos en Pozo · contacto@departamentosenpozo.com.ar · Si no querés recibir estos avisos, respondé "baja".</td></tr></table></div>`;
}
