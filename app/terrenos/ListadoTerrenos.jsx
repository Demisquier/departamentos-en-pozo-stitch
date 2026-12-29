"use client";
// Listado de terrenos — buscador "resultados primero" (estilo portal): barra de filtros arriba, conteo,
// orden, grilla DS paginada (useCargarMas/CargarMas) y toggle Lista | Mapa (MapaResultados del catálogo).
// SSR: NO usa useSearchParams (eso hacía bail-out del render en servidor y las cards no llegaban al HTML).
// El estado inicial es vacío (mismo HTML en server y cliente); los filtros de la URL se leen en useEffect
// y se sincronizan con history.replaceState.
import { useMemo, useState, useEffect, useId, useRef } from "react";
import { ListingCard, Badge, ResultsCount, EmptyState } from "../_ui/ds";
import { useCargarMas, CargarMas } from "../_ui/ds/Listado";
import MapaResultados, { CarruselMapa, TarjetaMapa, etiquetaPrecio, enZona } from "../_ui/ds/MapaResultados";

const usd = (n) => (n ? "USD " + Math.round(n).toLocaleString("es-AR") : "A consultar");
const num = (v) => { const n = parseInt(String(v || "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? n : null; };
const VACIO = { zona: "", barrio: "", m2min: "", m2max: "", precio: "", inc: "", zonif: "", permuta: "", vend: "", orden: "" };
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
const INCS = [["", "Cualquiera"], ["400", "Hasta USD 400"], ["600", "Hasta USD 600"], ["800", "Hasta USD 800"], ["1000", "Hasta USD 1.000"]];
// Mismo lenguaje visual que los filtros del catálogo (CatalogoFiltros): pills que abren un popover
// en desktop y bottom-sheet "Filtrar" en mobile; chips redondeados para las opciones.
const chip = (active) => `inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 border rounded-full text-[13px] transition-all ${active ? "bg-primary-container text-on-primary border-primary-container" : "border-outline-variant text-primary hover:border-secondary"}`;
const SELECT = "min-h-[44px] w-full border border-outline-variant rounded-lg px-3 py-2 text-[14px] text-primary bg-surface";
function FiltroMenu({ label, activeLabel, children, panelClass = "min-w-[240px]", cerrarAlElegir = true }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const on = !!activeLabel;
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true"
        className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 border rounded-full text-[13px] whitespace-nowrap transition-colors ${on ? "bg-primary-container text-on-primary border-primary-container" : "border-outline-variant text-primary hover:border-secondary"}`}>
        <span>{activeLabel || label}</span>
        <span className={`material-symbols-outlined text-[16px] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">expand_more</span>
      </button>
      {open && (
        <div className={`absolute z-40 mt-2 bg-surface border border-outline-variant shadow-xl rounded-xl p-3 ${panelClass}`} onClick={cerrarAlElegir ? (e) => { if (e.target.closest("button")) setOpen(false); } : undefined}>
          {children}
        </div>
      )}
    </div>
  );
}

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
      (!f.zonif || t.zonificacion === f.zonif) && (!f.permuta || t.canje) && (!f.vend || t.m2v || t.m2c)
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
  // Mapa estilo Airbnb: al mover el mapa la lista de la izquierda se filtra a la zona visible.
  const [zona, setZona] = useState(null);
  useEffect(() => { setZona(null); setActiveId(null); }, [resetKey]);
  const listaZona = useMemo(() => (zona ? res.filter(enZona(zona)) : res), [res, zona]);
  const pz = useCargarMas(listaZona, { resetKey: resetKey + JSON.stringify(zona) });
  const reset = () => setF({ ...VACIO });
  const itemsMapa = useMemo(() => res.filter((t) => t.lat != null && t.lng != null).map(aMapa), [res]);
  const nFiltros = Object.entries(f).filter(([k, v]) => v && k !== "orden").length;

  // Toggle Lista | Mapa con el mismo look que el catálogo.
  const toggle = (
    <div className="flex items-center border border-outline-variant rounded-lg overflow-hidden" role="group" aria-label="Vista">
      {[["lista", "Lista", "grid_view"], ["mapa", "Mapa", "map"]].map(([v, l, ic]) => (
        <button key={v} type="button" onClick={() => setVista(v)} aria-pressed={vista === v}
          className={`flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-[13px] ${vista === v ? "bg-primary-container text-on-primary" : "text-primary hover:bg-surface-container"}`}>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{ic}</span>{l}
        </button>
      ))}
    </div>
  );

  const [sheet, setSheet] = useState(false);
  const [mas, setMas] = useState(false);
  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") setSheet(false); };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [sheet]);
  const LBL = "text-[12px] uppercase tracking-wide text-on-surface-variant mb-2";
  const nMas = ["m2max", "zonif", "permuta", "vend"].filter((k) => f[k]).length;
  const pick = (k, v) => setF((x) => ({ ...x, [k]: x[k] === v ? "" : v }));
  const chips = (opts, k) => opts.filter(([v]) => v).map(([v, l]) => (
    <button type="button" key={v} aria-pressed={f[k] === v} className={chip(f[k] === v)} onClick={() => pick(k, v)}>{l}</button>
  ));
  const zonaChips = () => zonas.map((z) => (
    <button type="button" key={z} aria-pressed={f.zona === z} className={chip(f.zona === z)} onClick={() => setF((x) => ({ ...x, zona: x.zona === z ? "" : z, barrio: "" }))}>{z}</button>
  ));
  const barrioSelect = (sfx) => (
    <>
      <label htmlFor={id + sfx} className="sr-only">Barrio o localidad</label>
      <select id={id + sfx} className={SELECT} value={f.barrio} onChange={set("barrio")}>
        <option value="">Todos los barrios</option>{barrios.map((b) => <option key={b}>{b}</option>)}
      </select>
    </>
  );
  const masCampos = (sfx) => (
    <>
      <div><p className={LBL}>Zonificación</p><div className="flex flex-wrap gap-2">{zonifs.map((z) => (
        <button type="button" key={z} aria-pressed={f.zonif === z} className={chip(f.zonif === z)} onClick={() => pick("zonif", z)}>{z}</button>
      ))}</div></div>
      <div><label htmlFor={id + sfx + "x"} className={LBL + " block"}>Superficie máxima (m²)</label>
        <input id={id + sfx + "x"} inputMode="numeric" className={SELECT + " sm:w-[200px]"} value={f.m2max} onChange={set("m2max")} placeholder="Sin tope" /></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!!f.vend} className={chip(!!f.vend)} onClick={() => pick("vend", "1")}>
          <span className="material-symbols-outlined text-[16px] mr-1" aria-hidden="true">apartment</span>Con m² vendibles/construibles</button>
        <button type="button" aria-pressed={!!f.permuta} className={chip(!!f.permuta)} onClick={() => pick("permuta", "1")}>Acepta permuta</button>
      </div>
    </>
  );
  const orden = (
    <label className="flex items-center gap-2 text-[13px] text-on-surface-variant">
      <span className="hidden lg:inline">Ordenar por</span>
      <select value={f.orden} onChange={set("orden")} aria-label="Ordenar por" className="min-h-[44px] border border-outline-variant rounded-lg px-2.5 py-2 text-[13px] text-primary bg-surface">
        {ORDENES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );

  return (
    <section aria-label="Listado de terrenos">
      <div className="border-y border-outline-variant py-2.5 mb-2 flex flex-col gap-2.5 md:sticky md:top-[60px] md:z-30 md:bg-surface">
        {/* MOBILE: botón Filtrar (bottom-sheet) + vista/orden */}
        <div className="md:hidden flex items-center justify-between gap-3">
          <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog"
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 border border-outline-variant rounded-full text-[14px] text-primary active:bg-surface-container">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">tune</span>Filtrar
            {nFiltros > 0 && <span className="ml-0.5 min-w-[20px] h-5 px-1 rounded-full bg-secondary text-white text-[11px] font-medium flex items-center justify-center">{nFiltros}</span>}
          </button>
          {toggle}
        </div>
        {/* DESKTOP: pills con popover, en una línea */}
        <div className="hidden md:flex flex-wrap items-center gap-2">
          {!fijo.zona && zonas.length > 1 && (
            <FiltroMenu label="Zona" activeLabel={f.zona || null} panelClass="min-w-[220px]">
              <div className="flex flex-wrap gap-2">{zonaChips()}</div>
            </FiltroMenu>
          )}
          {!fijo.barrio && (
            <FiltroMenu label="Barrio" activeLabel={f.barrio || null} panelClass="w-[280px]" cerrarAlElegir={false}>
              {barrioSelect("db")}
            </FiltroMenu>
          )}
          <FiltroMenu label="Precio" activeLabel={f.precio ? PRECIOS.find((x) => x[0] === f.precio)?.[1] : null} panelClass="w-[280px]">
            <div className="flex flex-wrap gap-2">{chips(PRECIOS, "precio")}</div>
          </FiltroMenu>
          <FiltroMenu label="Superficie" activeLabel={f.m2min ? M2MIN.find((x) => x[0] === f.m2min)?.[1] : null} panelClass="w-[280px]">
            <div className="flex flex-wrap gap-2">{chips(M2MIN, "m2min")}</div>
          </FiltroMenu>
          <FiltroMenu label="Incidencia" activeLabel={f.inc ? `Inc. ≤ USD ${Number(f.inc).toLocaleString("es-AR")}` : null} panelClass="w-[280px]">
            <p className="text-[12px] text-on-surface-variant mb-2">Precio ÷ m² vendibles</p>
            <div className="flex flex-wrap gap-2">{chips(INCS, "inc")}</div>
          </FiltroMenu>
          <button type="button" onClick={() => setMas(true)} aria-haspopup="dialog"
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 border rounded-full text-[13px] whitespace-nowrap transition-colors ${nMas > 0 ? "border-secondary text-secondary" : "border-outline-variant text-primary hover:border-secondary"}`}>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">tune</span>Más filtros
            {nMas > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-secondary text-white text-[11px] font-medium flex items-center justify-center">{nMas}</span>}
          </button>
          {nFiltros > 0 && <button type="button" onClick={reset} className="min-h-[44px] px-2.5 py-2 text-[13px] whitespace-nowrap text-on-surface-variant hover:text-primary underline underline-offset-2">Limpiar</button>}
          <div className="ml-auto shrink-0 flex items-center gap-3">{orden}{toggle}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 mt-4">
        <ResultsCount n={res.length} singular={`terreno en venta en ${lugar}`} plural={`terrenos en venta en ${lugar}`} />
        <div className="md:hidden">{orden}</div>
      </div>

      {mas && (
        <div className="hidden md:block fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Más filtros">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMas(false)} />
          <div className="absolute inset-0 m-auto h-fit max-h-[82vh] w-[560px] bg-surface rounded-2xl shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline-variant">
              <h2 className="text-[16px] font-medium text-primary">Más filtros</h2>
              <button type="button" onClick={() => setMas(false)} aria-label="Cerrar" className="p-2 -mr-2 text-on-surface-variant hover:text-primary"><span className="material-symbols-outlined" aria-hidden="true">close</span></button>
            </div>
            <div className="overflow-y-auto flex-1 p-5 space-y-6">{masCampos("dm")}</div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-outline-variant">
              <button type="button" onClick={() => setF((x) => ({ ...x, m2max: "", zonif: "", permuta: "", vend: "" }))} className="text-[13px] text-on-surface-variant hover:text-primary underline underline-offset-2">Limpiar estos</button>
              <button type="button" onClick={() => setMas(false)} className="rounded-full bg-primary-container text-on-primary px-6 py-2.5 text-[14px] font-medium hover:opacity-90">Ver {res.length} {res.length === 1 ? "terreno" : "terrenos"}</button>
            </div>
          </div>
        </div>
      )}
      {sheet && (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Filtrar terrenos">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSheet(false)} />
          <div className="absolute inset-x-0 bottom-0 bg-surface rounded-t-2xl max-h-[90dvh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant">
              <h2 className="text-[15px] font-medium text-primary">Filtrar terrenos</h2>
              <button type="button" onClick={() => setSheet(false)} aria-label="Cerrar filtros" className="p-2 text-on-surface-variant"><span className="material-symbols-outlined" aria-hidden="true">close</span></button>
            </div>
            <div className="overflow-y-auto flex-1 px-4 py-4 space-y-6">
              {!fijo.zona && zonas.length > 1 && <div><p className={LBL}>Zona</p><div className="flex flex-wrap gap-2">{zonaChips()}</div></div>}
              {!fijo.barrio && <div><p className={LBL}>Barrio / localidad</p>{barrioSelect("mb")}</div>}
              <div><p className={LBL}>Precio</p><div className="flex flex-wrap gap-2">{chips(PRECIOS, "precio")}</div></div>
              <div><p className={LBL}>Superficie</p><div className="flex flex-wrap gap-2">{chips(M2MIN, "m2min")}</div></div>
              <div><p className={LBL}>Incidencia (precio ÷ m² vendibles)</p><div className="flex flex-wrap gap-2">{chips(INCS, "inc")}</div></div>
              <div className="border-t border-outline-variant pt-5 space-y-6">{masCampos("mm")}</div>
            </div>
            <div className="flex items-center gap-3 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] border-t border-outline-variant bg-surface">
              <button type="button" onClick={reset} className="min-h-[44px] px-4 text-[14px] text-on-surface-variant underline underline-offset-2">Limpiar</button>
              <button type="button" onClick={() => setSheet(false)} className="flex-1 min-h-[48px] rounded-full bg-primary-container text-on-primary text-[15px] font-medium">Ver {res.length} {res.length === 1 ? "terreno" : "terrenos"}</button>
            </div>
          </div>
        </div>
      )}

      {res.length > 0 && vista === "mapa" && esMobile && (
        <div className="fixed inset-0 z-[70] bg-ivory">
          <MapaResultados items={itemsMapa} activeId={activeId} onActivate={setActiveId} hoverId={hoverId} onHover={setHoverId}
            onBoundsChange={setZona} zonaActiva={!!zona} tarjeta={false} center={[-34.6, -58.44]} className="absolute inset-0" ariaLabel="Mapa de terrenos" controlesClassName="top-[64px] left-3" />
          <div className="absolute top-3 left-3 z-[650]">
            <button type="button" onClick={() => setVista("lista")} className="min-h-[44px] px-4 rounded-full bg-white text-primary text-[13px] shadow-[0_2px_12px_rgba(11,21,48,0.18)] border border-outline-variant inline-flex items-center gap-1.5" aria-label="Volver a la lista">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>{listaZona.length} {listaZona.length === 1 ? "terreno" : "terrenos"}
            </button>
          </div>
          <div className="absolute inset-x-0 bottom-0 z-[650] pt-6 bg-gradient-to-t from-ivory/90 via-ivory/50 to-transparent">
            <CarruselMapa items={zona ? itemsMapa.filter(enZona(zona)) : itemsMapa} activeId={activeId} onActivate={setActiveId} render={(it) => <TarjetaMapa item={it} />} />
          </div>
        </div>
      )}
      {res.length > 0 && vista === "mapa" && !esMobile && (
        <div className="grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-6 lg:gap-8 items-start mt-6">
          <div>
            <p className="text-[13px] text-on-surface-variant mb-5" role="status" aria-live="polite">
              {zona ? <><strong className="text-primary font-medium">{listaZona.length}</strong> {listaZona.length === 1 ? "terreno" : "terrenos"} en esta zona del mapa{listaZona.length === 0 ? " · alejá el zoom o mové el mapa para ver más" : ""}</> : <>{res.length} {res.length === 1 ? "terreno" : "terrenos"} · {itemsMapa.length} con ubicación en el mapa</>}
            </p>
            <ul className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label="Resultados">
              {pz.visibles.map((t) => (
                <li key={t.slug} className={`list-none rounded-xl transition-shadow ${hoverId === t.slug || activeId === t.slug ? "ring-1 ring-primary shadow-[0_8px_28px_rgba(11,21,48,0.12)]" : ""}`}
                  onMouseEnter={() => setHoverId(t.slug)} onMouseLeave={() => setHoverId(null)}>
                  <CardTerreno t={t} />
                </li>
              ))}
            </ul>
            <CargarMas mostrando={pz.mostrando} total={pz.total} hayMas={pz.hayMas} onMore={pz.cargarMas} etiqueta="terrenos" />
            <p className="mt-6 text-[12px] text-on-surface-variant">Ubicaciones aproximadas (barrio/calle informados por la inmobiliaria). Verificá la ubicación exacta en cada aviso.</p>
          </div>
          <div className="md:sticky md:top-[96px] h-[calc(100vh-120px)] min-h-[520px] rounded-2xl overflow-hidden border border-outline-variant">
            <MapaResultados items={itemsMapa} activeId={activeId} onActivate={setActiveId} hoverId={hoverId} onHover={setHoverId}
              onBoundsChange={setZona} zonaActiva={!!zona} tarjeta center={[-34.6, -58.44]} className="h-full w-full" ariaLabel="Mapa de terrenos" />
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
