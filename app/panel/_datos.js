// Datos del panel: métricas (Apps Script / Sheets) + catálogo (para saber a qué empresa pertenece cada ficha).
import { getDesarrollos } from "../../lib/wp";
import { mapDesarrollos } from "../../lib/catalogo";
import { leerMetricas, leerSerie, leerFilas, empresaDe, empresaSlug, hoyAR } from "../../lib/metricas";
import { tokenNuevo, esElegible } from "../../lib/panelAcceso";
import { calidadFicha } from "../../lib/calidadFicha";
import { verificacionDeEmpresa } from "../../lib/verificados";
import { oportunidadesProyecto, oportunidadesEmpresa } from "../../lib/oportunidades";

// Amplificá oculto en reportes y mails hasta validar el flujo completo (env AMPLIFICA_EN_MAIL=true lo muestra).
export const amplificaVisible = () => process.env.AMPLIFICA_EN_MAIL === "true";
export const RANGOS = { "7": 7, "30": 30, "90": 90 };
export const pct = (a, b) => (b > 0 ? (100 * a) / b : null);
export const fmtPct = (v) => (v == null ? "—" : v < 10 ? v.toFixed(1) + "%" : Math.round(v) + "%");
const topBarrio = (b) => (String(b || "").startsWith("Palermo") ? "Palermo" : String(b || ""));
const mediana = (arr) => { const a = arr.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); if (!a.length) return null; const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };

function sumar(rows) {
  const t = { imp: 0, vis: 0, wa: 0, leads: 0 };
  for (const r of rows) { t.imp += r.imp; t.vis += r.vis; t.wa += r.wa; t.leads += r.leads; }
  t.ctr = pct(t.vis, t.imp); t.cr = pct(t.leads + t.wa, t.vis);
  return t;
}
const norm = (m) => ({ imp: Number(m.impresiones) || 0, vis: Number(m.visitas) || 0, wa: Number(m.clics_wa) || 0, leads: Number(m.leads) || 0 });

export async function cargarPanel(dias) {
  const desde = hoyAR(-(dias - 1)), hasta = hoyAR(0);
  const [met, items] = await Promise.all([leerMetricas(desde, hasta), getDesarrollos().then(mapDesarrollos).catch(() => [])]);
  const porSlug = new Map(items.map((i) => [i.slug, i]));
  const proyectos = met.map((m) => {
    const it = porSlug.get(m.slug);
    const empresa = it ? empresaDe(it) : "Fuera de catálogo";
    const r = { slug: m.slug, nombre: it ? it.nombre : m.slug, barrio: it ? it.barrio : "", empresa, ...norm(m) };
    r.ctr = pct(r.vis, r.imp); r.cr = pct(r.leads + r.wa, r.vis);
    return r;
  });
  const grupos = new Map();
  for (const p of proyectos) { if (!grupos.has(p.empresa)) grupos.set(p.empresa, []); grupos.get(p.empresa).push(p); }
  // Cantidad de fichas publicadas por empresa (aunque no tengan métricas todavía).
  const fichasPorEmpresa = new Map();
  for (const it of items) { const e = empresaDe(it); fichasPorEmpresa.set(e, (fichasPorEmpresa.get(e) || 0) + 1); }
  const empresas = [...grupos.entries()].map(([nombre, rows]) => {
    const s = empresaSlug(nombre);
    const e = { nombre, slug: s, token: tokenNuevo(s), fichas: fichasPorEmpresa.get(nombre) || rows.length, ...sumar(rows) };
    e.elegible = esElegible(e);
    return e;
  });
  return { desde, hasta, total: sumar(proyectos), proyectos, empresas, items };
}

// Empresas con data que vale la pena mostrar (default: ≥3 contactos = leads + WhatsApp en 30 días).
export async function empresasElegibles(minContactos = 3, dias = 30) {
  const { empresas } = await cargarPanel(dias);
  return empresas.filter((e) => esElegible(e, minContactos));
}

// Reporte completo de una empresa: KPIs vs período anterior, series por proyecto, benchmark de barrio y calidad de contenido.
export async function cargarEmpresa(slugEmp, dias) {
  const desde = hoyAR(-(dias - 1)), hasta = hoyAR(0);
  const pDesde = hoyAR(-(2 * dias - 1)), pHasta = hoyAR(-dias);
  const raw = await getDesarrollos().catch(() => []);
  const items = mapDesarrollos(raw);
  const nombre = items.map(empresaDe).find((n) => empresaSlug(n) === slugEmp) || null;
  if (!nombre) return null;
  const fichas = items.filter((i) => empresaDe(i) === nombre);
  const slugs = new Set(fichas.map((f) => f.slug));
  const rawPorSlug = new Map(raw.map((n) => [n.slug, n]));

  // Métricas: una sola lectura de filas crudas cubre período actual + anterior + series por proyecto.
  let actual = new Map(), previo = new Map(), serie = new Map(), seriePorSlug = new Map(), metricasOk = true, primerDia = null;
  const add = (map, s, t, n) => { if (!map.has(s)) map.set(s, { impresiones: 0, visitas: 0, clics_wa: 0, leads: 0 }); map.get(s)[{ imp: "impresiones", vis: "visitas", wa: "clics_wa", lead: "leads" }[t]] += Number(n) || 0; };
  try {
    const filas = await leerFilas(pDesde, hasta);
    if (filas) {
      for (const [f, s, t, n] of filas) {
        if (f >= pDesde && (!primerDia || f < primerDia)) primerDia = f;
        if (f >= desde) {
          add(actual, s, t, n);
          if (slugs.has(s)) { add(serie, f, t, n); if (!seriePorSlug.has(s)) seriePorSlug.set(s, new Map()); add(seriePorSlug.get(s), f, t, n); }
        } else if (f >= pDesde && f <= pHasta) add(previo, s, t, n);
      }
    } else {
      const [a, b, sr] = await Promise.all([leerMetricas(desde, hasta), leerMetricas(pDesde, pHasta), leerSerie(desde, hasta, [...slugs])]);
      for (const m of a) actual.set(m.slug, m); for (const m of b) previo.set(m.slug, m);
      if (b.length) primerDia = pDesde; // el backend agregado no expone fechas: se asume período anterior completo si trae datos
      for (const d of sr) serie.set(d.fecha || d.dia, d);
    }
  } catch (e) { metricasOk = false; }

  // Todos los proyectos del sitio con métricas (para medianas y ranking por barrio).
  const porSlug = new Map(items.map((i) => [i.slug, i]));
  const sitio = [...actual.entries()].map(([s, m]) => { const it = porSlug.get(s); const r = { slug: s, barrio: it ? topBarrio(it.barrio) : "", ...norm(m) }; r.ctr = pct(r.vis, r.imp); r.cr = pct(r.leads + r.wa, r.vis); return r; });
  const medCTR = (rows) => mediana(rows.filter((r) => r.imp >= 20).map((r) => r.ctr));
  // Conversión: promedio agregado (contactos ÷ visitas). La mediana da 0 porque la mayoría de las fichas no tiene leads en el período.
  const medCR = (rows) => { const v = rows.reduce((x, r) => x + r.vis, 0); return v >= 30 ? pct(rows.reduce((x, r) => x + r.leads + r.wa, 0), v) : null; };
  // Comparación vs barrio sólo con muestra suficiente (≥5 proyectos con datos); si no, se oculta.
  const MIN_BARRIO = 5;
  const porBarrio = new Map();
  for (const r of sitio) { if (!porBarrio.has(r.barrio)) porBarrio.set(r.barrio, []); porBarrio.get(r.barrio).push(r); }
  const sitioBench = { ctr: medCTR(sitio), cr: medCR(sitio) };

  // Días completos del rango para las series (rellena ceros).
  const dias_ = []; for (let i = dias - 1; i >= 0; i--) dias_.push(hoyAR(-i));
  const aSerie = (map) => dias_.map((d) => { const m = map.get(d) || {}; return { dia: d, vis: Number(m.visitas) || 0, leads: Number(m.leads) || 0, wa: Number(m.clics_wa) || 0, imp: Number(m.impresiones) || 0 }; });

  const proyectos = fichas.map((it) => {
    const cur = norm(actual.get(it.slug) || {}), prev = norm(previo.get(it.slug) || {});
    const b = topBarrio(it.barrio), enBarrio = (porBarrio.get(b) || []).filter((r) => r.imp > 0 || r.vis > 0);
    const barrioOk = enBarrio.length >= MIN_BARRIO;
    const ord = [...enBarrio].sort((x, y) => y.vis - x.vis);
    const pos = ord.findIndex((r) => r.slug === it.slug);
    const node = rawPorSlug.get(it.slug) || { slug: it.slug };
    const q = calidadFicha(node, it);
    const r = { slug: it.slug, nombre: it.nombre, barrio: it.barrio || "", barrioTop: b, imagen: it.imagen || null, precioLabel: it.precioLabel, etapa: it.etapa,
      ...cur, prev, ctr: pct(cur.vis, cur.imp), cr: pct(cur.leads + cur.wa, cur.vis),
      bench: barrioOk ? { ctr: medCTR(enBarrio), cr: medCR(enBarrio), n: enBarrio.length } : { ctr: null, cr: null, n: enBarrio.length, insuficiente: true },
      ranking: barrioOk && pos >= 0 && cur.vis > 0 ? { pos: pos + 1, de: ord.length } : null,
      calidad: q, serie: seriePorSlug.has(it.slug) ? aSerie(seriePorSlug.get(it.slug)) : null };
    try { r.oportunidades = oportunidadesProyecto(r, node, it); } catch (e) { r.oportunidades = []; }
    return r;
  });
  const total = sumar(proyectos), totalPrev = sumar(proyectos.map((p) => ({ ...p.prev })));
  const calidadEmpresa = proyectos.length ? Math.round(proyectos.reduce((s, p) => s + p.calidad.score, 0) / proyectos.length) : 0;
  const verif = verificacionDeEmpresa(slugEmp);

  // Recomendaciones automáticas (máx. 3, por prioridad).
  const recs = [];
  const sinContacto = proyectos.filter((p) => p.vis >= 15 && p.leads + p.wa === 0).sort((a, b) => b.vis - a.vis)[0];
  if (sinContacto) recs.push({ t: `${sinContacto.nombre} tuvo ${sinContacto.vis} visitas y ningún contacto`, d: "Revisá precio, fotos y datos faltantes: suele ser falta de precio o pocas imágenes.", tab: "proyectos" });
  const bajoCtr = proyectos.filter((p) => p.imp >= 50 && p.ctr != null && (p.bench.ctr || sitioBench.ctr) && p.ctr < 0.6 * (p.bench.ctr || sitioBench.ctr)).sort((a, b) => b.imp - a.imp)[0];
  if (bajoCtr) recs.push({ t: `${bajoCtr.nombre}: se ve mucho pero se abre poco (CTR ${fmtPct(bajoCtr.ctr)})`, d: `La mediana de ${bajoCtr.bench.ctr != null ? (bajoCtr.barrioTop || "su barrio") : "todo el sitio"} es ${fmtPct(bajoCtr.bench.ctr || sitioBench.ctr)}. Una mejor foto de portada y precio visible suben el CTR.`, tab: "calidad" });
  const pocoContenido = proyectos.filter((p) => p.calidad.score < 70).sort((a, b) => b.vis - a.vis || a.calidad.score - b.calidad.score)[0];
  if (pocoContenido) { const falta = pocoContenido.calidad.checks.filter((c) => !c.ok).slice(0, 2).map((c) => c.l.replace(/\s*\(.*\)$/, "").toLowerCase()).join(" y "); recs.push({ t: `Completá ${pocoContenido.nombre} (calidad ${pocoContenido.calidad.score}/100)`, d: `Le falta: ${falta}.`, tab: "calidad" }); }
  if (!verif) recs.push({ t: "Confirmá tus datos y activá la insignia “Datos verificados”", d: "Tus fichas muestran el sello durante 6 meses y generan más confianza.", tab: "actualizar" });
  if (amplificaVisible() && total.leads + total.wa >= 3) recs.push({ t: "Tus proyectos ya generan consultas: amplificalas con pauta", d: "Campañas en Meta y Google que llevan tráfico calificado a tus fichas.", tab: "amplifica" });

  // Período anterior comparable sólo si hay datos guardados desde su primer día (tolerancia 2 días).
  const prevOk = metricasOk && previo.size > 0 && !!primerDia && primerDia <= hoyAR(-(2 * dias - 3));
  const actualizado = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 16).replace("T", " ") + " (hora AR)";
  return { nombre, desde, hasta, pDesde, pHasta, dias, metricasOk, prevOk, actualizado, amplifica: amplificaVisible(), total, totalPrev, serie: aSerie(serie), proyectos, sitioBench,
    calidadEmpresa, verificada: verif ? verif.fecha : "", recs: recs.slice(0, 3), oportunidades: oportunidadesEmpresa(proyectos) };
}
