"use client";
// Listado de terrenos con filtros: zona, barrio, m² (mín-máx), precio máximo, zonificación y
// unidades estimadas. Estado de filtros en la URL (?zona=&barrio=…) para poder compartir búsquedas.
import { useMemo, useState, useEffect, useId } from "react";
import { ListingCard, Badge, FilterBar, Field, FIELD, ResultsGrid, ResultsCount, EmptyState } from "../_ui/ds";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

const usd = (n) => (n ? "USD " + Math.round(n).toLocaleString("es-AR") : "A consultar");
const num = (v) => { const n = parseInt(String(v || "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? n : null; };

export default function ListadoTerrenos({ items = [], zonas = [] }) {
  const id = useId();
  const router = useRouter(); const pathname = usePathname(); const sp = useSearchParams();
  const ini = (k) => (sp && sp.get(k)) || "";
  const [f, setF] = useState({ zona: ini("zona"), barrio: ini("barrio"), m2min: ini("m2min"), m2max: ini("m2max"), precio: ini("precio"), zonif: ini("zonif"), unidades: ini("unidades") });
  useEffect(() => {
    const q = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => v && q.set(k, v));
    const s = q.toString(); router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  }, [f]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const barrios = useMemo(() => [...new Set(items.filter((t) => !f.zona || t.zona === f.zona).map((t) => t.barrio).filter(Boolean))].sort(), [items, f.zona]);
  const zonifs = useMemo(() => [...new Set(items.map((t) => t.zonificacion).filter(Boolean))].sort(), [items]);
  const res = useMemo(() => items.filter((t) =>
    (!f.zona || t.zona === f.zona) && (!f.barrio || t.barrio === f.barrio) &&
    (!num(f.m2min) || (t.m2 || 0) >= num(f.m2min)) && (!num(f.m2max) || (t.m2 && t.m2 <= num(f.m2max))) &&
    (!num(f.precio) || (t.precio && t.precio <= num(f.precio))) && (!f.zonif || t.zonificacion === f.zonif) &&
    (!num(f.unidades) || (t.unidades || 0) >= num(f.unidades))
  ), [items, f]);
  const reset = () => setF({ zona: "", barrio: "", m2min: "", m2max: "", precio: "", zonif: "", unidades: "" });
  return (
    <section aria-label="Listado de terrenos">
      <FilterBar cols="grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
        <Field id={id + "z"} label="Zona">
          <select id={id + "z"} className={FIELD} value={f.zona} onChange={(e) => setF({ ...f, zona: e.target.value, barrio: "" })}><option value="">Todas</option>{zonas.map((z) => <option key={z}>{z}</option>)}</select></Field>
        <Field id={id + "b"} label="Barrio">
          <select id={id + "b"} className={FIELD} value={f.barrio} onChange={set("barrio")}><option value="">Todos</option>{barrios.map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field id={id + "m1"} label="m² mín."><input id={id + "m1"} inputMode="numeric" className={FIELD} value={f.m2min} onChange={set("m2min")} placeholder="200" /></Field>
        <Field id={id + "m2"} label="m² máx."><input id={id + "m2"} inputMode="numeric" className={FIELD} value={f.m2max} onChange={set("m2max")} placeholder="1000" /></Field>
        <Field id={id + "p"} label="Precio máx. (USD)"><input id={id + "p"} inputMode="numeric" className={FIELD} value={f.precio} onChange={set("precio")} placeholder="800000" /></Field>
        <Field id={id + "zf"} label="Zonificación">
          <select id={id + "zf"} className={FIELD} value={f.zonif} onChange={set("zonif")}><option value="">Todas</option>{zonifs.map((z) => <option key={z}>{z}</option>)}</select></Field>
        <Field id={id + "u"} label="Apto para ≥ unidades"><input id={id + "u"} inputMode="numeric" className={FIELD} value={f.unidades} onChange={set("unidades")} placeholder="10" /></Field>
      </FilterBar>
      <ResultsCount n={res.length} singular="terreno" plural="terrenos" className="mt-8" />
      {res.length > 0 && (
        <ResultsGrid className="mt-6">
          {res.map((t) => (
            <li key={t.slug}>
              <ListingCard
                href={`/terrenos/${t.slug}/`}
                media={t.foto ? { src: t.foto, alt: "" } : null}
                mediaFallback={<div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary to-[#1A2647]"><span className="material-symbols-outlined text-4xl text-gold-light" aria-hidden="true">landscape</span></div>}
                badges={<><Badge tone="dark">{t.estado === "reservado" ? "Reservado" : "Terreno"}</Badge>{t.canje && <Badge tone="gold">Acepta canje</Badge>}</>}
                title={t.titulo}
                subtitle={[t.barrio, t.zona].filter(Boolean).join(" · ")}
                meta={[
                  t.m2 && { icon: "square_foot", label: `${t.m2.toLocaleString("es-AR")} m²` },
                  t.zonificacion && { icon: "layers", label: t.zonificacion },
                  t.unidades && { icon: "apartment", label: `≈ ${t.unidades} unidades*` },
                ]}
                kicker="Precio"
                value={usd(t.precio)}
              />
            </li>
          ))}
        </ResultsGrid>
      )}
      {items.length > 0 && res.length === 0 && (
        <EmptyState className="mt-8" title="No hay terrenos con esos filtros."
          action={<button type="button" onClick={reset} className="ds-btn ds-btn--primary">Ver todos</button>} />
      )}
      {items.length > 0 && <p className="text-[12px] text-on-surface-variant mt-6">* Unidades estimadas según superficie y zonificación declaradas. Verificá la normativa con un profesional.</p>}
    </section>
  );
}
