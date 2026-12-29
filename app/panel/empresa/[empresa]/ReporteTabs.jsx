"use client";
// Reporte privado por empresa con navegación interna por pestañas (estado en el hash: #resumen, #proyectos, #calidad, #actualizar, #amplifica).
import { useEffect, useRef, useState } from "react";
import Acciones from "./Acciones";

const NAVY = "#0C1A36", GOLD = "#C9A04A";
const TODAS = [["resumen", "Resumen"], ["proyectos", "Proyectos"], ["calidad", "Calidad de contenido"], ["actualizar", "Actualizar datos"], ["amplifica", "Amplificá"]];
const n = (v) => Number(v || 0).toLocaleString("es-AR");
const fp = (v) => (v == null ? "—" : v < 10 ? v.toFixed(1).replace(".", ",") + "%" : Math.round(v) + "%");
const pct = (a, b) => (b > 0 ? (100 * a) / b : null);

function Delta({ cur, prev, inv, ok = true }) {
  if (!ok) return <span className="text-[11px] text-slate-400" title="Todavía no hay datos guardados de un período anterior completo">— vs período anterior</span>;
  if (!prev && !cur) return <span className="text-[11px] text-slate-400">sin datos previos</span>;
  if (!prev) return <span className="text-[11px] font-semibold text-emerald-700">nuevo</span>;
  const d = ((cur - prev) / prev) * 100;
  const up = d >= 0, good = inv ? !up : up;
  return <span className={`text-[11px] font-semibold ${good ? "text-emerald-700" : "text-rose-700"}`}>{up ? "▲" : "▼"} {Math.abs(d) < 10 ? Math.abs(d).toFixed(1).replace(".", ",") : Math.round(Math.abs(d))}% <span className="font-normal text-slate-500">vs período anterior</span></span>;
}

function Barras({ serie, campo = "vis", alto = "h-28", etiqueta = "visitas" }) {
  if (!serie || !serie.length) return <p className="text-[13px] text-slate-500">Sin datos diarios para este período.</p>;
  const max = Math.max(1, ...serie.map((s) => s[campo] || 0));
  const total = serie.reduce((a, s) => a + (s[campo] || 0), 0);
  return (
    <figure>
      <div className={`flex items-end gap-[2px] ${alto} border-b border-slate-200`} role="img" aria-label={`${n(total)} ${etiqueta} en el período, máximo diario ${n(max)}`}>
        {serie.map((s) => (
          <div key={s.dia} title={`${s.dia}: ${s[campo] || 0} ${etiqueta}${s.leads ? ` · ${s.leads} leads` : ""}`} className="flex-1 rounded-t relative" style={{ height: `${Math.max(2, (100 * (s[campo] || 0)) / max)}%`, background: s.leads || s.wa ? NAVY : GOLD, opacity: s[campo] || s.leads || s.wa ? 0.9 : 0.25 }} />
        ))}
      </div>
      <figcaption className="flex justify-between text-[11px] text-slate-500 mt-1"><span>{serie[0].dia.slice(5)}</span><span><span className="inline-block w-2 h-2 rounded-sm mr-1 align-middle" style={{ background: NAVY }} />día con contacto</span><span>{serie[serie.length - 1].dia.slice(5)}</span></figcaption>
    </figure>
  );
}

const Card = ({ children, className = "" }) => <div className={`rounded-xl border border-slate-200 bg-white p-4 md:p-5 ${className}`}>{children}</div>;
const H = ({ children, sub }) => <div className="mb-3"><h2 className="font-semibold text-[17px]" style={{ color: NAVY }}>{children}</h2>{sub && <p className="text-[12px] text-slate-500">{sub}</p>}</div>;
const scoreColor = (s) => (s >= 80 ? "#047857" : s >= 60 ? GOLD : "#be123c");

function Kpis({ t, p, ok }) {
  const items = [
    ["Impresiones", n(t.imp), t.imp, p.imp, "veces que tu tarjeta se vio en un listado"],
    ["Visitas a ficha", n(t.vis), t.vis, p.vis, "aperturas de tus fichas"],
    ["Entran a la ficha", fp(t.ctr), t.ctr || 0, p.ctr || 0, "de cada 100 que la vieron en un listado"],
    ["WhatsApp", n(t.wa), t.wa, p.wa, "clics al WhatsApp"],
    ["Leads", n(t.leads), t.leads, p.leads, "formularios y chat"],
    ["Te contactan", fp(t.cr), t.cr || 0, p.cr || 0, "de cada 100 visitas a tus fichas"],
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {items.map(([k, v, c, pr, h]) => (
        <div key={k} className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold" title={h}>{k}</p>
          <p className="text-[24px] font-semibold leading-tight mt-0.5" style={{ color: NAVY }}>{v}</p>
          <Delta cur={c} prev={pr} ok={ok} />
          <p className="text-[11px] text-slate-400 mt-0.5">{h}</p>
        </div>
      ))}
    </div>
  );
}

function Embudo({ t }) {
  const c = t.leads + t.wa;
  const pasos = [["Impresiones", t.imp, null], ["Visitas a ficha", t.vis, pct(t.vis, t.imp)], ["Contactos", c, pct(c, t.vis)]];
  const max = Math.max(1, t.imp);
  return (
    <ol className="space-y-2.5">
      {pasos.map(([k, v, r], i) => (
        <li key={k}>
          <div className="flex justify-between text-[13px]"><span className="font-medium" style={{ color: NAVY }}>{k}</span><span className="text-slate-600">{n(v)}{r != null && <span className="text-slate-400"> · {fp(r)} del paso anterior</span>}</span></div>
          <div className="h-3 rounded-full bg-slate-100 overflow-hidden mt-1"><div className="h-full rounded-full" style={{ width: `${Math.max(2, (100 * v) / max)}%`, background: i === 2 ? NAVY : GOLD }} /></div>
        </li>
      ))}
    </ol>
  );
}

function Comparado({ label, tuyo, mediana }) {
  const mejor = tuyo != null && mediana != null ? tuyo >= mediana : null;
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 text-[13px]">
      <span className="text-slate-600">{label}</span>
      <span><b style={{ color: NAVY }}>{fp(tuyo)}</b> <span className="text-slate-400">vs {fp(mediana)}</span>{mejor != null && <span className={`ml-2 text-[11px] font-semibold ${mejor ? "text-emerald-700" : "text-rose-700"}`}>{mejor ? "por encima" : "por debajo"}</span>}</span>
    </div>
  );
}


const MAIL = "contacto@departamentosenpozo.com.ar";
const mailMaterial = (nombre) => `mailto:${MAIL}?subject=${encodeURIComponent("Material para " + nombre)}&body=${encodeURIComponent(`Hola, para mejorar la ficha de ${nombre} les comparto:\n\nLink a carpeta (Drive / WeTransfer) con fotos, renders, video o brochure: `)}`;
function Oportunidades({ items, ir, titulo = "Oportunidades de mejora", conProyecto = true }) {
  if (!items || !items.length) return null;
  return (
    <Card className="border-amber-200">
      <H sub="Con tus datos reales. Si nos mandás lo que falta, lo cargamos en 48 h hábiles.">{titulo}</H>
      <ol className="space-y-3">
        {items.map((o, i) => (
          <li key={(o.slug || "") + o.k} className="flex gap-3">
            <span className="shrink-0 w-6 h-6 rounded-full text-[12px] font-bold flex items-center justify-center text-white" style={{ background: GOLD }} aria-hidden="true">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold" style={{ color: NAVY }}>{conProyecto && o.nombre ? <span>{o.nombre}: </span> : null}{o.t}</p>
              <p className="text-[13px] text-slate-600">{o.d}{" "}
                {o.cta === "material"
                  ? <a href={mailMaterial(o.nombre || "mi proyecto")} className="font-semibold underline whitespace-nowrap" style={{ color: NAVY }}>Enviar material →</a>
                  : <button type="button" onClick={() => ir("actualizar")} className="font-semibold underline whitespace-nowrap" style={{ color: NAVY }}>Corregir dato →</button>}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Alertas({ d }) {
  if (!d.prevOk) return null;
  const t = d.total, p = d.totalPrev, al = [];
  const c = t.leads + t.wa, cp = p.leads + p.wa;
  if (p.vis >= 20 && t.vis < p.vis * 0.7) al.push(`Las visitas a tus fichas bajaron ${Math.round(100 - (100 * t.vis) / p.vis)}% contra el período anterior.`);
  if (cp >= 3 && c === 0) al.push(`El período anterior tuviste ${cp} contactos y en este ninguno.`);
  else if (cp >= 5 && c < cp * 0.5) al.push(`Los contactos bajaron de ${cp} a ${c}.`);
  if (!al.length) return null;
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[14px] text-rose-900">
      <p className="font-semibold">Atención: bajó tu rendimiento</p>
      <ul className="list-disc pl-5 mt-1 space-y-0.5">{al.map((a) => <li key={a}>{a}</li>)}</ul>
      <p className="text-[13px] mt-1">Suele pasar por precio desactualizado, entrega vencida o pocas fotos. Revisá las oportunidades de abajo.</p>
    </div>
  );
}

function VsAnterior({ t, p, ok }) {
  if (!ok) return null;
  const filas = [["Impresiones", t.imp, p.imp], ["Visitas", t.vis, p.vis], ["Contactos", t.leads + t.wa, p.leads + p.wa]];
  return (
    <Card>
      <H sub="Barra azul: este período · barra dorada: período anterior">Este período vs el anterior</H>
      <div className="space-y-3">
        {filas.map(([k, a, b]) => { const m = Math.max(1, a, b); return (
          <div key={k} className="text-[13px]">
            <div className="flex justify-between"><span style={{ color: NAVY }} className="font-medium">{k}</span><span className="text-slate-600">{n(a)} <span className="text-slate-400">vs {n(b)}</span></span></div>
            <div className="h-2 rounded-full bg-slate-100 mt-1"><div className="h-full rounded-full" style={{ width: `${Math.max(2, (100 * a) / m)}%`, background: NAVY }} /></div>
            <div className="h-2 rounded-full bg-slate-100 mt-0.5"><div className="h-full rounded-full" style={{ width: `${Math.max(2, (100 * b) / m)}%`, background: GOLD }} /></div>
          </div>); })}
      </div>
    </Card>
  );
}

const GLOSARIO = [
  ["Impresiones", "Cuántas veces la tarjeta de tu proyecto apareció en un listado del sitio."],
  ["Visitas a ficha", "Cuántas veces alguien abrió la página de tu proyecto."],
  ["Entran a la ficha", "De cada 100 personas que vieron tu proyecto en un listado, cuántas lo abrieron."],
  ["Leads", "Consultas por formulario o chat que te llegaron directo por mail."],
  ["WhatsApp", "Clics en el botón de WhatsApp de tu ficha."],
  ["Te contactan", "De cada 100 visitas a tu ficha, cuántas terminaron en un lead o WhatsApp."],
  ["Calidad", "Puntaje de 0 a 100 según fotos, precio, tipologías, entrega, ubicación y contacto cargados."],
];

function Herramientas() {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => { try { await navigator.clipboard.writeText(window.location.href); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch (e) {} };
  return (
    <div className="flex flex-wrap gap-2 mt-3 print:hidden">
      <button type="button" onClick={() => window.print()} className="rounded-full border border-white/30 px-3 py-1 text-[12px] text-white/90 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white">Descargar PDF / imprimir</button>
      <button type="button" onClick={copiar} className="rounded-full border border-white/30 px-3 py-1 text-[12px] text-white/90 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-live="polite">{copiado ? "Link copiado ✓" : "Copiar link para tu equipo"}</button>
    </div>
  );
}

// Sello embebible: la empresa lo pega en su web con link a su ficha (más confianza para su comprador; backlink para nosotros).
const SITIO = "https://departamentosenpozo.com.ar";
function SelloEmbed({ proyectos }) {
  const [sel, setSel] = useState(proyectos[0]?.slug || "");
  const [claro, setClaro] = useState(false);
  const [ok, setOk] = useState(false);
  if (!proyectos.length) return null;
  const p = proyectos.find((x) => x.slug === sel) || proyectos[0];
  const img = `${SITIO}/sello/${p.slug}.svg${claro ? "?tema=claro" : ""}`;
  const code = `<a href="${SITIO}/desarrollos-inmobiliarios/${p.slug}/" target="_blank" rel="noopener" title="${(p.nombre || "").replace(/"/g, "")} en Departamentos en Pozo"><img src="${img}" alt="Publicado en Departamentos en Pozo" width="240" height="76" loading="lazy"></a>`;
  const copiar = async () => { try { await navigator.clipboard.writeText(code); setOk(true); setTimeout(() => setOk(false), 2500); if (window.gtag) window.gtag("event", "sello_copiado", { slug: p.slug }); } catch (e) {} };
  return (
    <Card>
      <H sub="Pegalo en la página del proyecto o en tu web: muestra que el proyecto está publicado y lleva a tu ficha con el contacto directo.">Insertá este sello en tu web</H>
      <div className="flex flex-wrap items-center gap-3 mb-3">
        {proyectos.length > 1 && (
          <label className="text-[13px] text-slate-600">Proyecto{" "}
            <select value={p.slug} onChange={(e) => setSel(e.target.value)} className="ml-1 rounded-lg border border-slate-300 px-2 py-1.5 text-[14px]">
              {proyectos.map((x) => <option key={x.slug} value={x.slug}>{x.nombre}</option>)}
            </select>
          </label>
        )}
        <label className="text-[13px] text-slate-600 inline-flex items-center gap-1.5"><input type="checkbox" checked={claro} onChange={(e) => setClaro(e.target.checked)} /> Versión clara</label>
      </div>
      <div className={`rounded-lg p-4 mb-3 ${claro ? "bg-slate-100" : "bg-slate-50"}`}><img src={`/sello/${p.slug}.svg${claro ? "?tema=claro" : ""}`} alt="Vista previa del sello" width="240" height="76" /></div>
      <label className="sr-only" htmlFor="sello-code">Código del sello</label>
      <textarea id="sello-code" readOnly value={code} rows={3} onFocus={(e) => e.target.select()} className="w-full rounded-lg border border-slate-300 p-2 font-mono text-[12px] text-slate-700" />
      <button type="button" onClick={copiar} className="mt-2 rounded-full px-4 py-2 text-[13px] font-semibold focus:outline-none focus-visible:ring-2" style={{ background: NAVY, color: "#fff" }} aria-live="polite">{ok ? "Código copiado ✓" : "Copiar código"}</button>
    </Card>
  );
}

function Resumen({ d, ir }) {
  const top = [...d.proyectos].sort((a, b) => (b.leads + b.wa) - (a.leads + a.wa) || b.vis - a.vis).filter((p) => p.vis > 0).slice(0, 3);
  return (
    <div className="space-y-5">
      {!d.verificada && (
        <button type="button" onClick={() => ir("actualizar")} className="w-full text-left rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-[14px] focus:outline-none focus-visible:ring-2" style={{ color: NAVY }}>
          <b>Activá la insignia “Datos verificados”.</b> Confirmá que tus datos están correctos y tus fichas la muestran 6 meses. <span className="underline">Ir a Actualizar datos →</span>
        </button>
      )}
      <Alertas d={d} />
      <Oportunidades items={d.oportunidades} ir={ir} />
      {!d.metricasOk && <p className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2 text-[13px] text-amber-900">Las métricas no están disponibles en este momento. La calidad de contenido y la actualización de datos funcionan igual.</p>}
      <Kpis t={d.total} p={d.totalPrev} ok={d.prevOk} />
      <div className="grid md:grid-cols-2 gap-4">
        <Card><H sub="Cuántos de los que te ven terminan contactándote">Embudo</H><Embudo t={d.total} /></Card>
        <Card>
          <H sub="Comparado con todos los proyectos en pozo del sitio, en el mismo período">Cómo estás vs el mercado</H>
          <Comparado label="De cada 100 que te ven, entran" tuyo={d.total.ctr} mediana={d.sitioBench.ctr} />
          <Comparado label="De cada 100 visitas, te contactan" tuyo={d.total.cr} mediana={d.sitioBench.cr} />
          <div className="flex items-center justify-between pt-2 text-[13px]"><span className="text-slate-600">Calidad promedio de tus fichas</span><button type="button" onClick={() => ir("calidad")} className="font-semibold underline" style={{ color: scoreColor(d.calidadEmpresa) }}>{d.calidadEmpresa}/100</button></div>
        </Card>
      </div>
      <VsAnterior t={d.total} p={d.totalPrev} ok={d.prevOk} />
      <Card><H sub="Barras azules: días con al menos un contacto">Visitas por día</H><Barras serie={d.serie} /></Card>
      {top.length > 0 && (
        <div>
          <H>Tus proyectos con más tracción</H>
          <div className="grid md:grid-cols-3 gap-3">
            {top.map((p) => (
              <button key={p.slug} type="button" onClick={() => ir("proyectos", p.slug)} className="text-left rounded-xl border border-slate-200 bg-white overflow-hidden hover:shadow focus:outline-none focus-visible:ring-2">
                {p.imagen ? <img src={p.imagen} alt="" className="w-full h-28 object-cover" loading="lazy" /> : <div className="h-28" style={{ background: NAVY }} />}
                <div className="p-3"><p className="font-semibold text-[14px]" style={{ color: NAVY }}>{p.nombre}</p><p className="text-[12px] text-slate-500">{p.barrio}</p><p className="text-[12px] mt-1 text-slate-700">{n(p.vis)} visitas · <b>{n(p.leads + p.wa)} contactos</b>{p.ranking ? ` · #${p.ranking.pos} en ${p.barrioTop}` : ""}</p></div>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="print:hidden"><SelloEmbed proyectos={d.proyectos} /></div>
    </div>
  );
}

function DetalleProyecto({ p, ir, prevOk }) {
  const items = [["Impresiones", p.imp, p.prev.imp], ["Visitas", p.vis, p.prev.vis], ["WhatsApp", p.wa, p.prev.wa], ["Leads", p.leads, p.prev.leads]];
  return (
    <div className="bg-slate-50 border-t border-slate-200 p-4 space-y-4">
      {p.oportunidades && p.oportunidades.length > 0 && <Oportunidades items={p.oportunidades.map((o) => ({ ...o, nombre: p.nombre }))} ir={ir} titulo="Qué mejorar en este proyecto" conProyecto={false} />}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {items.map(([k, v, pr]) => <div key={k} className="rounded-lg bg-white border border-slate-200 p-2.5"><p className="text-[11px] uppercase tracking-wide text-slate-500">{k}</p><p className="text-[18px] font-semibold" style={{ color: NAVY }}>{n(v)}</p><Delta cur={v} prev={pr} ok={prevOk} /></div>)}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div><p className="text-[12px] font-semibold text-slate-600 mb-1">Visitas por día</p><Barras serie={p.serie} alto="h-20" /></div>
        <div className="text-[13px]">
          {p.bench.insuficiente ? <p className="py-2 border-b border-slate-100 text-[12px] text-slate-500">Comparación con {p.barrioTop || "el barrio"}: todavía hay pocos proyectos con datos ({p.bench.n}) para que sea confiable.</p> : <>
          <Comparado label={`Entran a la ficha (vs ${p.barrioTop || "el barrio"})`} tuyo={p.ctr} mediana={p.bench.ctr} />
          <Comparado label="Te contactan (vs el barrio)" tuyo={p.cr} mediana={p.bench.cr} /></>}
          <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-600">Posición por visitas en {p.barrioTop || "el barrio"}</span><b style={{ color: NAVY }}>{p.ranking ? `#${p.ranking.pos} de ${p.ranking.de}` : "—"}</b></div>
          <div className="flex justify-between py-2"><span className="text-slate-600">Calidad del contenido</span><button type="button" onClick={() => ir("calidad", p.slug)} className="font-semibold underline" style={{ color: scoreColor(p.calidad.score) }}>{p.calidad.score}/100</button></div>
          <a href={`/desarrollos-inmobiliarios/${p.slug}/`} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 text-[13px] underline" style={{ color: NAVY }}>Ver la ficha pública ↗</a>
        </div>
      </div>
    </div>
  );
}

function Proyectos({ d, abierto, setAbierto, ir }) {
  const [orden, setOrden] = useState("contactos");
  const key = { contactos: (p) => p.leads + p.wa, vis: (p) => p.vis, imp: (p) => p.imp, ctr: (p) => p.ctr || 0, calidad: (p) => p.calidad.score };
  const rows = [...d.proyectos].sort((a, b) => key[orden](b) - key[orden](a) || b.vis - a.vis);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3 text-[13px]"><span className="text-slate-500">Ordenar por:</span>
        {[["contactos", "Contactos"], ["vis", "Visitas"], ["imp", "Impresiones"], ["ctr", "% que entra"], ["calidad", "Calidad"]].map(([k, l]) => <button key={k} type="button" aria-pressed={orden === k} onClick={() => setOrden(k)} className={`px-3 py-1 rounded-full border ${orden === k ? "text-white" : "border-slate-300"}`} style={orden === k ? { background: NAVY, borderColor: NAVY } : { color: NAVY }}>{l}</button>)}
      </div>
      <ul className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden">
        {rows.map((p) => {
          const open = abierto === p.slug;
          return (
            <li key={p.slug} id={`p-${p.slug}`}>
              <button type="button" aria-expanded={open} aria-controls={`d-${p.slug}`} onClick={() => setAbierto(open ? null : p.slug)} className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset">
                <span className="flex-1 min-w-0"><span className="block font-semibold text-[14px] truncate" style={{ color: NAVY }}>{p.nombre}</span><span className="block text-[12px] text-slate-500">{p.barrio}{p.precioLabel ? ` · ${p.precioLabel}` : ""}</span></span>
                <span className="hidden md:grid grid-cols-5 gap-4 text-[12px] text-right text-slate-600 w-[380px]">
                  <span><b className="block text-[14px]" style={{ color: NAVY }}>{n(p.imp)}</b>impr.</span><span><b className="block text-[14px]" style={{ color: NAVY }}>{n(p.vis)}</b>visitas</span><span><b className="block text-[14px]" style={{ color: NAVY }}>{fp(p.ctr)}</b>entra</span><span><b className="block text-[14px]" style={{ color: NAVY }}>{n(p.leads + p.wa)}</b>contactos</span><span><b className="block text-[14px]" style={{ color: scoreColor(p.calidad.score) }}>{p.calidad.score}</b>calidad</span>
                </span>
                <span className="md:hidden text-[12px] text-slate-600 text-right">{n(p.vis)} vis · {n(p.leads + p.wa)} cont.</span>
                <span aria-hidden="true" className="text-slate-400">{open ? "▴" : "▾"}</span>
              </button>
              {open && <div id={`d-${p.slug}`}><DetalleProyecto p={p} ir={ir} prevOk={d.prevOk} /></div>}
            </li>
          );
        })}
      </ul>
      <p className="text-[12px] text-slate-500 mt-3">“% que entra”: de cada 100 personas que vieron el proyecto en un listado, cuántas abrieron la ficha. La comparación con el barrio se muestra sólo si hay al menos 5 proyectos con datos.</p>
    </div>
  );
}

function Calidad({ d, foco, ir }) {
  const rows = [...d.proyectos].sort((a, b) => (a.slug === foco ? -1 : b.slug === foco ? 1 : a.calidad.score - b.calidad.score));
  const completos = d.proyectos.filter((p) => p.calidad.score >= 80).length;
  return (
    <div className="space-y-4">
      <Card className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="shrink-0 w-24 h-24 rounded-full flex items-center justify-center text-white" style={{ background: scoreColor(d.calidadEmpresa) }}><span className="text-[30px] font-bold">{d.calidadEmpresa}</span></div>
        <div>
          <h2 className="font-semibold text-[18px]" style={{ color: NAVY }}>Calidad del contenido de tus fichas</h2>
          <p className="text-[14px] text-slate-600">{completos} de {d.proyectos.length} fichas con 80 puntos o más. Las fichas completas (fotos, precio, entrega y contacto directo) reciben más visitas desde los listados y más consultas.</p>
          <p className="text-[13px] mt-2"><button type="button" onClick={() => ir("actualizar")} className="underline font-semibold" style={{ color: NAVY }}>Enviar datos o correcciones</button> · <a className="underline" style={{ color: NAVY }} href={`mailto:contacto@departamentosenpozo.com.ar?subject=${encodeURIComponent("Material para mis fichas — " + d.nombre)}&body=${encodeURIComponent("Hola, les comparto renders / fotos / brochure / video de:\n\n(proyecto + link a carpeta)\n")}`}>Mandar fotos, renders, video o brochure</a></p>
        </div>
      </Card>
      <div className="grid md:grid-cols-2 gap-3">
        {rows.map((p) => {
          const falta = p.calidad.checks.filter((c) => !c.ok);
          return (
            <Card key={p.slug} className={p.slug === foco ? "ring-2" : ""}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="font-semibold text-[15px] truncate" style={{ color: NAVY }}>{p.nombre}</p><p className="text-[12px] text-slate-500">{p.barrio} · {p.calidad.fotos} imágenes</p></div>
                <span className="shrink-0 text-[20px] font-bold" style={{ color: scoreColor(p.calidad.score) }}>{p.calidad.score}<span className="text-[12px] text-slate-400">/100</span></span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden my-2" role="progressbar" aria-valuenow={p.calidad.score} aria-valuemin={0} aria-valuemax={100} aria-label={`Calidad ${p.nombre}`}><div className="h-full" style={{ width: `${p.calidad.score}%`, background: scoreColor(p.calidad.score) }} /></div>
              <ul className="text-[13px] space-y-1">
                {p.calidad.checks.map((c) => (
                  <li key={c.k} className="flex gap-2"><span aria-hidden="true" className={c.ok ? "text-emerald-700" : "text-rose-700"}>{c.ok ? "✓" : "✗"}</span><span className={c.ok ? "text-slate-600" : "text-slate-800"}><span className="sr-only">{c.ok ? "Completo: " : "Falta: "}</span>{c.l}{!c.ok && <span className="block text-[12px] text-slate-500">{c.tip} <span className="text-slate-400">(+{c.p} pts)</span></span>}</span></li>
                ))}
              </ul>
              {falta.length > 0 && <a className="inline-block mt-3 text-[13px] font-semibold underline" style={{ color: NAVY }} href={`mailto:contacto@departamentosenpozo.com.ar?subject=${encodeURIComponent("Material para " + p.nombre)}&body=${encodeURIComponent(`Hola, para completar la ficha de ${p.nombre} les comparto:\n\n- \n\nLink a carpeta con fotos/renders/brochure: `)}`}>Completar esta ficha →</a>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function ReporteTabs({ data: d, slug, t, vence }) {
  const TABS = d.amplifica ? TODAS : TODAS.filter(([k]) => k !== "amplifica");
  const [tab, setTab] = useState("resumen");
  const [abierto, setAbierto] = useState(null);
  const [foco, setFoco] = useState(null);
  const refs = useRef({});
  useEffect(() => {
    const leer = () => { const h = (window.location.hash || "").slice(1); if (TABS.some(([k]) => k === h)) setTab(h); };
    leer(); window.addEventListener("hashchange", leer); return () => window.removeEventListener("hashchange", leer);
  }, []);
  const ir = (k, s) => {
    setTab(k); if (typeof window !== "undefined") window.history.replaceState(null, "", `#${k}`);
    if (k === "proyectos" && s) { setAbierto(s); setTimeout(() => document.getElementById(`p-${s}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }
    else if (k === "calidad" && s) setFoco(s);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const onKey = (e, i) => {
    const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!m && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault(); const j = e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : (i + m + TABS.length) % TABS.length;
    ir(TABS[j][0]); refs.current[TABS[j][0]]?.focus();
  };
  const contactos = d.total.leads + d.total.wa;
  return (
    <div className="text-slate-800">
      <header className="rounded-2xl px-5 py-5 md:px-7 md:py-6 text-white mb-4 print:rounded-none" style={{ background: NAVY, WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
        <p className="text-[11px] uppercase tracking-[0.2em] font-semibold" style={{ color: "#E6C77E" }}>Reporte privado · Departamentos en Pozo</p>
        <h1 className="text-[26px] md:text-[32px] font-semibold leading-tight mt-1">{d.nombre}</h1>
        <p className="text-[13px] text-white/75 mt-1">{d.desde} → {d.hasta} · {d.proyectos.length} proyecto{d.proyectos.length === 1 ? "" : "s"} publicados · {n(contactos)} contactos en el período{d.verificada ? " · ✓ Datos verificados" : ""}</p>
        <nav aria-label="Período" className="flex flex-wrap gap-2 mt-3 print:hidden">
          {["7", "30", "90"].map((x) => <a key={x} href={`/panel/empresa/${slug}?d=${x}&t=${encodeURIComponent(t)}#${tab}`} aria-current={String(d.dias) === x ? "true" : undefined} className={`px-3 py-1 rounded-full text-[12px] border ${String(d.dias) === x ? "font-semibold" : "border-white/30 text-white/85"}`} style={String(d.dias) === x ? { background: GOLD, borderColor: GOLD, color: NAVY } : {}}>Últimos {x} días</a>)}
        </nav>
        <Herramientas />
      </header>
      <div role="tablist" aria-label="Secciones del reporte" className="flex gap-1 overflow-x-auto border-b border-slate-200 mb-5 sticky top-0 bg-white/95 backdrop-blur z-10 print:hidden">
        {TABS.map(([k, l], i) => (
          <button key={k} ref={(el) => (refs.current[k] = el)} role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`panel-${k}`} tabIndex={tab === k ? 0 : -1} onKeyDown={(e) => onKey(e, i)} onClick={() => ir(k)}
            className={`whitespace-nowrap px-3.5 py-2.5 text-[14px] border-b-2 -mb-px focus:outline-none focus-visible:ring-2 ${tab === k ? "font-semibold" : "border-transparent text-slate-500 hover:text-slate-800"}`} style={tab === k ? { borderColor: GOLD, color: NAVY } : {}}>{l}</button>
        ))}
      </div>
      <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0} className="focus:outline-none">
        {tab === "resumen" && <Resumen d={d} ir={ir} />}
        {tab === "proyectos" && <Proyectos d={d} abierto={abierto} setAbierto={setAbierto} ir={ir} />}
        {tab === "calidad" && <Calidad d={d} foco={foco} ir={ir} />}
        {tab === "actualizar" && <Acciones empresa={slug} t={t} nombre={d.nombre} fichas={d.proyectos.map((p) => ({ slug: p.slug, nombre: p.nombre, barrio: p.barrio }))} verificada={d.verificada} />}
        {tab === "amplifica" && d.amplifica && (
          <Card className="text-white" >
            <div className="rounded-xl p-5 md:p-7 -m-4 md:-m-5" style={{ background: NAVY }}>
              <p className="text-[11px] uppercase tracking-[0.2em] font-semibold" style={{ color: "#E6C77E" }}>Amplificá tus leads</p>
              <h2 className="text-[24px] font-semibold mt-1">Multiplicá los {n(contactos)} contactos de este período con campañas en Meta y Google</h2>
              <p className="text-[14px] text-white/80 mt-2 max-w-2xl">Armamos audiencias, keywords por barrio y tipología, copies y creatividades desde tus fichas. Los leads te llegan directo con el origen marcado y te mandamos un reporte mensual con costo por lead y calidad. Corre desde nuestra cuenta: no tenés que configurar nada.</p>
              <a href={`/desarrolladoras/amplifica/?e=${slug}&utm_source=panel&utm_medium=web&utm_campaign=reporte`} className="inline-block mt-4 rounded-lg px-5 py-2.5 text-[14px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white" style={{ background: GOLD, color: NAVY }}>Ver cómo funciona y pedir propuesta →</a>
            </div>
          </Card>
        )}
      </section>
      <details className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-[13px]">
        <summary className="cursor-pointer font-semibold" style={{ color: NAVY }}>¿Qué significa cada dato?</summary>
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 mt-3">{GLOSARIO.map(([k, v]) => <div key={k}><dt className="font-semibold" style={{ color: NAVY }}>{k}</dt><dd className="text-slate-600">{v}</dd></div>)}</dl>
      </details>
      <p className="text-[12px] font-semibold text-slate-600 mt-6">Datos propios del sitio, sin bots. Actualizado: {d.actualizado}.</p>
      <p className="text-[12px] text-slate-500 mt-1">Este link es privado: compartilo solo con tu equipo{vence ? `. Vence el ${vence}` : ""}. ¿Dudas? contacto@departamentosenpozo.com.ar</p>
    </div>
  );
}
