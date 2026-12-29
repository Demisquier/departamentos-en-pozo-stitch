"use client";
// Listado de terrenos — buscador "resultados primero" (estilo portal): barra de filtros arriba, conteo,
// orden, grilla DS paginada (useCargarMas/CargarMas) y toggle Lista | Mapa (MapaResultados del catálogo).
// SSR: NO usa useSearchParams (eso hacía bail-out del render en servidor y las cards no llegaban al HTML).
// El estado inicial es vacío (mismo HTML en server y cliente); los filtros de la URL se leen en useEffect
// y se sincronizan con history.replaceState.
import { useMemo, useState, useEffect, useId, useRef } from "react";
import { ListingCard, Badge, FilterBar, Field, FIELD, ResultsCount, EmptyState } from "../_ui/ds";
import { useCargarMas, CargarMas } from "../_ui/ds/Listado";
import MapaResultados, { CarruselMapa, TarjetaMapa, etiquetaPrecio } from "../_ui/ds/MapaResultados";

const usd = (n) => (n ? "USD " + Math.round(n).toLocaleString("es-AR") : "A consultar");
const num = (v) => { const n = parseInt(String(v || "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? n : null; };
const VACIO = { zona: "", barrio: "", m2min: "", m2max: "", precio: "", inc: "", zonif: "", permuta: "", orden: "" };
const ORDENES = [
  ["", "Relevancia"],
  ["recientes", "Más recientes"],
  ["precio", "Menor precio"],
  ["precio-desc", "Mayor precio"],
  ["m2", "Mayor superficie"],
  ["usdm2", "Menor USD/m²"],
  ["inc", "Menor incidencia"],
];
const PRECIOS = [["", "Cualquiera"], ["300000", "Hasta USD 300.000"], ["500000", "Hasta USD 500.000"], ["800000", "Hasta USD 800.000"], ["1200000", "Hasta USD 1.200.000"], ["2000000", "Hasta USD 2.000.000"]];
const M2MIN = [["", "Cualquiera"], ["150", "Desde 150 m²"], ["250", "Desde 250 m²"], ["400", "Desde 400 m²"], ["700", "Desde 700 m²"], ["1000", "Desde 1.000 m²"]];

function useEsMobile() {
  const [m, setM] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(max-width: 767px)");
    const h = () => setM(q.matches); h();
    q.addEventListener ? q.addEventListener("change", h) : q.addListener(h);
    return () => (q.removeEventListener ? q.removeEventListener("change", h) : q.removeListener(h));
  }, []);
  return m;
}

const aMapa = (t) => ({
  id: t.slug, lat: t.lat, lng: t.lng, precio: t.precio, precioLabel: t.precio ? etiquetaPrecio(t.precio) : null,
  titulo: t.titulo, subtitulo: [t.barrio, t.m2 ? Math.round(t.m2).toLocaleString("es-AR") + " m²" : null].filter(Boolean).join(" · "),
  foto: t.foto || null, fotos: t.fotos && t.fotos.length ? t.fotos : null, href: `/terrenos/${t.slug}/`, ctaLabel: "Ver terreno",
});

export function CardTerreno({ t }) {
  return (
    <ListingCard
      href={`/terrenos/${t.slug}/`}
      media={t.foto ? { src: t.foto, alt: t.titulo } : null}
      mediaFallback={<div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary to-[#1A2647]"><span className="material-symbols-outlined text-4xl text-gold-light" aria-hidden="true">landscape</span><span className="text-[12px] tracking-wide text-white/80">{t.m2 ? Math.round(t.m2).toLocaleString("es-AR") + " m² · " : ""}{t.barrio}</span></div>}
      badges={<><Badge tone="dark">{t.estado === "reservado" ? "Reservado" : "Terreno"}</Badge>{t.zonificacion && <Badge tone="light">{t.zonificacion.split(" ")[0]}</Badge>}{t.canje && <Badge tone="gold">Permuta</Badge>}</>}
      title={t.titulo}
      subtitle={[t.barrio, t.zona === "CABA" ? "CABA" : t.partido || t.zona].filter(Boolean).join(" · ")}
      meta={[
        t.m2 && { icon: "square_foot", label: `${Math.round(t.m2).toLocaleString("es-AR")} m²` },
        t.usdM2 && { icon: "payments", label: `USD ${t.usdM2.toLocaleString("es-AR")}/m²` },
        (t.m2v || t.m2c) && { icon: "apartment", label: `${(t.m2v || t.m2c).toLocaleString("es-AR")} m² ${t.m2v ? "vend." : "constr."}` },
        t.incidencia && { icon: "query_stats", label: `Inc. USD ${t.incidencia.toLocaleString("es-AR")}/m²` },
      ]}
      kicker="Precio"
      value={usd(t.precio)}
      fine={t.fuente ? `Publica: ${t.fuente}` : undefined}
    />
  );
}

export default function ListadoTerrenos({ items = [], zonas = [], fijo = {}, lugar = "CABA y GBA" }) {
  const id = useId();
  const [f, setF] = useState(VACIO);
  const [vista, setVista] = useState("lista");
  const [activeId, setActiveId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const esMobile = useEsMobile();
  const leido = useRef(false);

  // URL → estado (solo en cliente, después del primer render para no romper la hidratación).
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const ini = { ...VACIO };
    let hay = false;
    for (const k of Object.keys(VACIO)) { const v = sp.get(k); if (v) { ini[k] = v; hay = true; } }
    if (hay) setF(ini);
    if (sp.get("vista") === "mapa") setVista("mapa");
    leido.current = true;
  }, []);
  // estado → URL (sin navegación: replaceState).
  useEffect(() => {
    if (!leido.current) return;
    const q = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => v && q.set(k, v));
    if (vista === "mapa") q.set("vista", "mapa");
    const s = q.toString();
    const url = window.location.pathname + (s ? "?" + s : "") + window.location.hash;
    window.history.replaceState(window.history.state, "", url);
  }, [f, vista]);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const barrios = useMemo(() => [...new Set(items.filter((t) => !f.zona || t.zona === f.zona).map((t) => t.barrio).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")), [items, f.zona]);
  const zonifs = useMemo(() => [...new Set(items.map((t) => t.zonificacion).filter(Boolean))].sort(), [items]);
  const res = useMemo(() => {
    const r = items.filter((t) =>
      (!f.zona || t.zona === f.zona) && (!f.barrio || t.barrio === f.barrio) &&
      (!num(f.m2min) || (t.m2 || 0) >= num(f.m2min)) && (!num(f.m2max) || (t.m2 && t.m2 <= num(f.m2max))) &&
      (!num(f.precio) || (t.precio && t.precio <= num(f.precio))) &&
      (!num(f.inc) || (t.incidencia && t.incidencia <= num(f.inc))) &&
      (!f.zonif || t.zonificacion === f.zonif) && (!f.permuta || t.canje)
    );
    const big = 1e12;
    const cmp = {
      recientes: (a, b) => String(b.publicado).localeCompare(String(a.publicado)),
      precio: (a, b) => (a.precio || big) - (b.precio || big),
      "precio-desc": (a, b) => (b.precio || 0) - (a.precio || 0),
      m2: (a, b) => (b.m2 || 0) - (a.m2 || 0),
      usdm2: (a, b) => (a.usdM2 || big) - (b.usdM2 || big),
      inc: (a, b) => (a.incidencia || big) - (b.incidencia || big),
    }[f.orden] || ((a, b) => (a.orden ?? 999) - (b.orden ?? 999) || (b.foto ? 1 : 0) - (a.foto ? 1 : 0));
    return [...r].sort(cmp);
  }, [items, f]);
  const resetKey = JSON.stringify(f);
  const p = useCargarMas(res, { resetKey });
  const reset = () => setF({ ...VACIO });
  const itemsMapa = useMemo(() => res.filter((t) => t.lat != null && t.lng != null).map(aMapa), [res]);
  const nFiltros = Object.entries(f).filter(([k, v]) => v && k !== "orden").length;

  const toggle = (
    <div className="inline-flex rounded-full border border-outline-variant bg-white p-1" role="group" aria-label="Vista">
      {[["lista", "Lista", "format_list_bulleted"], ["mapa", "Mapa", "map"]].map(([v, l, ic]) => (
        <button key={v} type="button" onClick={() => setVista(v)} aria-pressed={vista === v}
          className={`min-h-[40px] px-4 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-colors ${vista === v ? "bg-primary text-on-primary" : "text-primary hover:bg-surface-container"}`}>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{ic}</span>{l}
        </button>
      ))}
    </div>
  );

  return (
    <section aria-label="Listado de terrenos">
      <FilterBar cols="grid-cols-2 md:grid-cols-4 lg:grid-cols-8">
        {!fijo.zona && (
          <Field id={id + "z"} label="Zona">
            <select id={id + "z"} className={FIELD} value={f.zona} onChange={(e) => setF((p) => ({ ...p, zona: e.target.value, barrio: "" }))}><option value="">Todas</option>{zonas.map((z) => <option key={z}>{z}</option>)}</select></Field>
        )}
        {!fijo.barrio && (
          <Field id={id + "b"} label="Barrio / localidad">
            <select id={id + "b"} className={FIELD} value={f.barrio} onChange={set("barrio")}><option value="">Todos</option>{barrios.map((b) => <option key={b}>{b}</option>)}</select></Field>
        )}
        <Field id={id + "p"} label="Precio">
          <select id={id + "p"} className={FIELD} value={f.precio} onChange={set("precio")}>{PRECIOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field id={id + "m1"} label="Superficie">
          <select id={id + "m1"} className={FIELD} value={f.m2min} onChange={set("m2min")}>{M2MIN.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field id={id + "m2"} label="m² máx."><input id={id + "m2"} inputMode="numeric" className={FIELD} value={f.m2max} onChange={set("m2max")} placeholder="Sin tope" /></Field>
        <Field id={id + "i"} label="Incidencia máx."><input id={id + "i"} inputMode="numeric" className={FIELD} value={f.inc} onChange={set("inc")} placeholder="USD/m²" /></Field>
        <Field id={id + "zf"} label="Zonificación">
          <select id={id + "zf"} className={FIELD} value={f.zonif} onChange={set("zonif")}><option value="">Todas</option>{zonifs.map((z) => <option key={z}>{z}</option>)}</select></Field>
        <Field id={id + "pm"} label="Permuta">
          <select id={id + "pm"} className={FIELD} value={f.permuta} onChange={set("permuta")}><option value="">Indistinto</option><option value="1">Acepta permuta</option></select></Field>
      </FilterBar>

      <div className="flex flex-wrap items-center justify-between gap-4 mt-6">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <ResultsCount n={res.length} singular={`terreno en venta en ${lugar}`} plural={`terrenos en venta en ${lugar}`} />
          {nFiltros > 0 && <button type="button" onClick={reset} className="ds-link text-[13px]">Limpiar filtros ({nFiltros})</button>}
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor={id + "o"} className="text-[13px] text-on-surface-variant">Ordenar</label>
          <select id={id + "o"} className={FIELD + " !w-auto min-w-[170px]"} value={f.orden} onChange={set("orden")}>{ORDENES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          {toggle}
        </div>
      </div>

      {res.length > 0 && vista === "mapa" && esMobile && (
        <div className="fixed inset-0 z-[70] bg-ivory">
          <MapaResultados items={itemsMapa} activeId={activeId} onActivate={setActiveId} hoverId={hoverId} onHover={setHoverId}
            tarjeta={false} center={[-34.6, -58.44]} className="absolute inset-0" ariaLabel="Mapa de terrenos" />
          <div className="absolute top-3 left-3 z-[650]">
            <button type="button" onClick={() => setVista("lista")} className="min-h-[44px] px-4 rounded-full bg-white text-primary text-[13px] shadow-[0_2px_12px_rgba(11,21,48,0.18)] border border-outline-variant inline-flex items-center gap-1.5" aria-label="Volver a la lista">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>{res.length} terrenos
            </button>
          </div>
          <div className="absolute inset-x-0 bottom-0 z-[650] pt-6 bg-gradient-to-t from-ivory/90 via-ivory/50 to-transparent">
            <CarruselMapa items={itemsMapa} activeId={activeId} onActivate={setActiveId} render={(it) => <TarjetaMapa item={it} />} />
          </div>
        </div>
      )}
      {res.length > 0 && vista === "mapa" && !esMobile && (
        <div className="grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-6 lg:gap-8 items-start mt-6">
          <div>
            <ul className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label="Resultados">
              {p.visibles.map((t) => (
                <li key={t.slug} className={`list-none rounded-xl transition-shadow ${hoverId === t.slug || activeId === t.slug ? "ring-1 ring-primary shadow-[0_8px_28px_rgba(11,21,48,0.12)]" : ""}`}
                  onMouseEnter={() => setHoverId(t.slug)} onMouseLeave={() => setHoverId(null)}>
                  <CardTerreno t={t} />
                </li>
              ))}
            </ul>
            <CargarMas mostrando={p.mostrando} total={p.total} hayMas={p.hayMas} onMore={p.cargarMas} etiqueta="terrenos" />
            <p className="mt-6 text-[12px] text-on-surface-variant">Ubicaciones aproximadas (barrio/calle informados por la inmobiliaria). Verificá la ubicación exacta en cada aviso.</p>
          </div>
          <div className="md:sticky md:top-[96px] h-[calc(100vh-120px)] min-h-[520px] rounded-2xl overflow-hidden border border-outline-variant">
            <MapaResultados items={itemsMapa} activeId={activeId} onActivate={setActiveId} hoverId={hoverId} onHover={setHoverId}
              tarjeta center={[-34.6, -58.44]} className="h-full w-full" ariaLabel="Mapa de terrenos" />
          </div>
        </div>
      )}
      {res.length > 0 && vista === "lista" && (
        <>
          <ul className="ds-grid mt-6" aria-label="Resultados">
            {p.visibles.map((t) => (
              <li key={t.slug} className="list-none"><CardTerreno t={t} /></li>
            ))}
          </ul>
          <CargarMas mostrando={p.mostrando} total={p.total} hayMas={p.hayMas} onMore={p.cargarMas} etiqueta="terrenos" />
        </>
      )}
      {items.length > 0 && res.length === 0 && (
        <EmptyState className="mt-8" title="No hay terrenos con esos filtros."
          action={<button type="button" onClick={reset} className="ds-btn ds-btn--primary">Ver todos</button>} />
      )}
      {items.length > 0 && <p className="text-[12px] text-on-surface-variant mt-6">USD/m² = precio ÷ m² de lote. Incidencia = precio ÷ m² vendibles (o construibles si la inmobiliaria no informa vendibles). Datos publicados por cada inmobiliaria en su sitio oficial; verificá la normativa con un profesional antes de ofertar.</p>}
    </section>
  );
}
