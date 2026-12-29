"use client";
// Listado de terrenos — mismo comportamiento que el catálogo: filtros + orden en la URL, grilla DS
// paginada con "Cargar más" (useCargarMas/CargarMas). Filtros: zona, barrio, m² mín/máx, precio máx,
// incidencia máx (USD/m² vendible), zonificación, permuta.
import { useMemo, useState, useEffect, useId } from "react";
import { ListingCard, Badge, FilterBar, Field, FIELD, ResultsCount, EmptyState } from "../_ui/ds";
import { useCargarMas, CargarMas } from "../_ui/ds/Listado";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

const usd = (n) => (n ? "USD " + Math.round(n).toLocaleString("es-AR") : "A consultar");
const num = (v) => { const n = parseInt(String(v || "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? n : null; };
const VACIO = { zona: "", barrio: "", m2min: "", m2max: "", precio: "", inc: "", zonif: "", permuta: "", orden: "" };
const ORDENES = [
  ["", "Más recientes"],
  ["precio", "Menor precio"],
  ["m2", "Mayor superficie"],
  ["inc", "Menor incidencia"],
  ["vend", "Más m² vendibles"],
];

export default function ListadoTerrenos({ items = [], zonas = [] }) {
  const id = useId();
  const router = useRouter(); const pathname = usePathname(); const sp = useSearchParams();
  const ini = (k) => (sp && sp.get(k)) || "";
  const [f, setF] = useState(() => Object.fromEntries(Object.keys(VACIO).map((k) => [k, ini(k)])));
  useEffect(() => {
    const q = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => v && q.set(k, v));
    const s = q.toString(); router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  }, [f]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const barrios = useMemo(() => [...new Set(items.filter((t) => !f.zona || t.zona === f.zona).map((t) => t.barrio).filter(Boolean))].sort(), [items, f.zona]);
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
      precio: (a, b) => (a.precio || big) - (b.precio || big),
      m2: (a, b) => (b.m2 || 0) - (a.m2 || 0),
      inc: (a, b) => (a.incidencia || big) - (b.incidencia || big),
      vend: (a, b) => (b.m2v || b.m2c || 0) - (a.m2v || a.m2c || 0),
    }[f.orden] || ((a, b) => (a.orden ?? 999) - (b.orden ?? 999));
    return [...r].sort(cmp);
  }, [items, f]);
  const resetKey = JSON.stringify(f);
  const p = useCargarMas(res, { resetKey });
  const reset = () => setF({ ...VACIO });

  return (
    <section aria-label="Listado de terrenos">
      <FilterBar cols="grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        <Field id={id + "z"} label="Zona">
          <select id={id + "z"} className={FIELD} value={f.zona} onChange={(e) => setF({ ...f, zona: e.target.value, barrio: "" })}><option value="">Todas</option>{zonas.map((z) => <option key={z}>{z}</option>)}</select></Field>
        <Field id={id + "b"} label="Barrio">
          <select id={id + "b"} className={FIELD} value={f.barrio} onChange={set("barrio")}><option value="">Todos</option>{barrios.map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field id={id + "m1"} label="m² mín."><input id={id + "m1"} inputMode="numeric" className={FIELD} value={f.m2min} onChange={set("m2min")} placeholder="150" /></Field>
        <Field id={id + "m2"} label="m² máx."><input id={id + "m2"} inputMode="numeric" className={FIELD} value={f.m2max} onChange={set("m2max")} placeholder="600" /></Field>
        <Field id={id + "p"} label="Precio máx. (USD)"><input id={id + "p"} inputMode="numeric" className={FIELD} value={f.precio} onChange={set("precio")} placeholder="500000" /></Field>
        <Field id={id + "i"} label="Incidencia máx. (USD/m²)"><input id={id + "i"} inputMode="numeric" className={FIELD} value={f.inc} onChange={set("inc")} placeholder="400" /></Field>
        <Field id={id + "zf"} label="Zonificación">
          <select id={id + "zf"} className={FIELD} value={f.zonif} onChange={set("zonif")}><option value="">Todas</option>{zonifs.map((z) => <option key={z}>{z}</option>)}</select></Field>
        <Field id={id + "pm"} label="Permuta">
          <select id={id + "pm"} className={FIELD} value={f.permuta} onChange={set("permuta")}><option value="">Indistinto</option><option value="1">Acepta permuta</option></select></Field>
        <Field id={id + "o"} label="Ordenar por">
          <select id={id + "o"} className={FIELD} value={f.orden} onChange={set("orden")}>{ORDENES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      </FilterBar>
      <ResultsCount n={res.length} singular="terreno" plural="terrenos" className="mt-8" />
      {res.length > 0 && (
        <>
          <ul className="ds-grid mt-6" aria-label="Resultados">
            {p.visibles.map((t) => (
              <li key={t.slug} className="list-none">
                <ListingCard
                  href={`/terrenos/${t.slug}/`}
                  media={t.foto ? { src: t.foto, alt: t.titulo } : null}
                  mediaFallback={<div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary to-[#1A2647]"><span className="material-symbols-outlined text-4xl text-gold-light" aria-hidden="true">landscape</span></div>}
                  badges={<><Badge tone="dark">{t.estado === "reservado" ? "Reservado" : "Terreno"}</Badge>{t.zonificacion && <Badge tone="light">{t.zonificacion}</Badge>}{t.canje && <Badge tone="gold">Permuta</Badge>}</>}
                  title={t.titulo}
                  subtitle={[t.barrio, t.zona].filter(Boolean).join(" · ")}
                  meta={[
                    t.m2 && { icon: "square_foot", label: `${Math.round(t.m2).toLocaleString("es-AR")} m² lote` },
                    (t.m2v || t.m2c) && { icon: "apartment", label: `${(t.m2v || t.m2c).toLocaleString("es-AR")} m² ${t.m2v ? "vend." : "constr."}` },
                    t.incidencia && { icon: "query_stats", label: `Inc. USD ${t.incidencia.toLocaleString("es-AR")}/m²` },
                  ]}
                  kicker="Precio"
                  value={usd(t.precio)}
                  fine={t.fuente ? `Publica: ${t.fuente}` : undefined}
                />
              </li>
            ))}
          </ul>
          <CargarMas mostrando={p.mostrando} total={p.total} hayMas={p.hayMas} onMore={p.cargarMas} etiqueta="terrenos" />
        </>
      )}
      {items.length > 0 && res.length === 0 && (
        <EmptyState className="mt-8" title="No hay terrenos con esos filtros."
          action={<button type="button" onClick={reset} className="ds-btn ds-btn--primary">Ver todos</button>} />
      )}
      {items.length > 0 && <p className="text-[12px] text-on-surface-variant mt-6">Incidencia = precio ÷ m² vendibles (o construibles si la inmobiliaria no informa vendibles). Datos publicados por cada inmobiliaria; verificá la normativa con un profesional antes de ofertar.</p>}
    </section>
  );
}
