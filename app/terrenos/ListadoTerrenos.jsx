"use client";
// Listado de terrenos con filtros: zona, barrio, m² (mín-máx), precio máximo, zonificación y
// unidades estimadas. Estado de filtros en la URL (?zona=&barrio=…) para poder compartir búsquedas.
import { useMemo, useState, useEffect, useId } from "react";
import Link from "next/link";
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
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  return (
    <section aria-label="Listado de terrenos">
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 rounded-xl border border-outline-variant bg-surface p-4">
        <div><label htmlFor={id + "z"} className={lab}>Zona</label>
          <select id={id + "z"} className={inp} value={f.zona} onChange={(e) => setF({ ...f, zona: e.target.value, barrio: "" })}><option value="">Todas</option>{zonas.map((z) => <option key={z}>{z}</option>)}</select></div>
        <div><label htmlFor={id + "b"} className={lab}>Barrio</label>
          <select id={id + "b"} className={inp} value={f.barrio} onChange={set("barrio")}><option value="">Todos</option>{barrios.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div><label htmlFor={id + "m1"} className={lab}>m² mín.</label><input id={id + "m1"} inputMode="numeric" className={inp} value={f.m2min} onChange={set("m2min")} placeholder="200" /></div>
        <div><label htmlFor={id + "m2"} className={lab}>m² máx.</label><input id={id + "m2"} inputMode="numeric" className={inp} value={f.m2max} onChange={set("m2max")} placeholder="1000" /></div>
        <div><label htmlFor={id + "p"} className={lab}>Precio máx. (USD)</label><input id={id + "p"} inputMode="numeric" className={inp} value={f.precio} onChange={set("precio")} placeholder="800000" /></div>
        <div><label htmlFor={id + "zf"} className={lab}>Zonificación</label>
          <select id={id + "zf"} className={inp} value={f.zonif} onChange={set("zonif")}><option value="">Todas</option>{zonifs.map((z) => <option key={z}>{z}</option>)}</select></div>
        <div><label htmlFor={id + "u"} className={lab}>Apto para ≥ unidades</label><input id={id + "u"} inputMode="numeric" className={inp} value={f.unidades} onChange={set("unidades")} placeholder="10" /></div>
      </form>
      <p className="mt-4 text-[14px] text-on-surface-variant" role="status" aria-live="polite"><b className="text-primary">{res.length}</b> {res.length === 1 ? "terreno" : "terrenos"}</p>
      {res.length > 0 && (
        <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {res.map((t) => (
            <li key={t.slug}>
              <Link href={`/terrenos/${t.slug}/`} className="group flex flex-col h-full rounded-xl overflow-hidden border border-outline-variant bg-surface hover:shadow-lg transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold">
                <div className="relative aspect-[4/3] bg-surface-container-high overflow-hidden">
                  {t.foto ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={t.foto} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    : <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-container to-primary text-on-primary"><span className="material-symbols-outlined text-4xl" aria-hidden="true">landscape</span></div>}
                  <span className="absolute top-3 left-3 bg-primary/90 text-white px-2.5 py-1 rounded font-label-caps text-[10px] tracking-widest">{t.estado === "reservado" ? "RESERVADO" : "TERRENO"}</span>
                  {t.canje && <span className="absolute top-3 right-3 bg-link-gold text-primary px-2.5 py-1 rounded font-label-caps text-[10px] tracking-widest">ACEPTA CANJE</span>}
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="font-semibold text-primary text-[17px] leading-snug">{t.titulo}</h3>
                  <p className="text-[13px] text-on-surface-variant mt-1">{[t.barrio, t.zona].filter(Boolean).join(" · ")}</p>
                  <dl className="grid grid-cols-3 gap-2 mt-4 text-center">
                    <div className="rounded-lg bg-surface-container-low p-2"><dt className="text-[10px] uppercase tracking-wide text-on-surface-variant">Lote</dt><dd className="font-semibold text-primary text-[14px]">{t.m2 ? `${t.m2.toLocaleString("es-AR")} m²` : "—"}</dd></div>
                    <div className="rounded-lg bg-surface-container-low p-2"><dt className="text-[10px] uppercase tracking-wide text-on-surface-variant">Zonif.</dt><dd className="font-semibold text-primary text-[14px]">{t.zonificacion || "—"}</dd></div>
                    <div className="rounded-lg bg-surface-container-low p-2"><dt className="text-[10px] uppercase tracking-wide text-on-surface-variant">Unidades*</dt><dd className="font-semibold text-primary text-[14px]">{t.unidades || "—"}</dd></div>
                  </dl>
                  <p className="mt-auto pt-4 text-primary font-semibold text-[16px]">{usd(t.precio)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && res.length === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-outline-variant p-8 text-center">
          <p className="text-primary font-semibold">No hay terrenos con esos filtros.</p>
          <button type="button" onClick={() => setF({ zona: "", barrio: "", m2min: "", m2max: "", precio: "", zonif: "", unidades: "" })} className="mt-3 rounded-lg bg-primary text-on-primary px-4 py-2 text-[14px]">Ver todos</button>
        </div>
      )}
      {items.length > 0 && <p className="text-[12px] text-on-surface-variant mt-3">* Unidades estimadas según superficie y zonificación declaradas. Verificá la normativa con un profesional.</p>}
    </section>
  );
}
