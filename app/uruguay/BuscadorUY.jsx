"use client";
// Buscador propio de la sección Uruguay: filtros por ciudad, barrio, precio, ambientes, Vivienda Promovida,
// etapa y entrega. Estado en la URL (compartible), resultados con aria-live, accesible por teclado.
import { useMemo, useState, useEffect, useId } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

const CIUDADES = [["", "Todas las ciudades"], ["montevideo", "Montevideo"], ["punta-del-este", "Punta del Este"], ["ciudad-de-la-costa", "Ciudad de la Costa"]];
const PRECIOS = [["", "Cualquier precio"], ["100000", "Hasta USD 100.000"], ["130000", "Hasta USD 130.000"], ["160000", "Hasta USD 160.000"], ["200000", "Hasta USD 200.000"], ["300000", "Hasta USD 300.000"]];
const AMB = [["", "Cualquiera"], ["1", "Mono"], ["2", "2 amb."], ["3", "3 amb."], ["4", "4+ amb."]];
const ORDEN = [["precio", "Precio: menor a mayor"], ["precio-desc", "Precio: mayor a menor"], ["entrega", "Entrega más próxima"], ["nombre", "Nombre (A–Z)"]];
const usd = (n) => "USD " + Math.round(n).toLocaleString("es-AR");
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const ent = (e) => (/^\d{6}$/.test(e) ? MESES[+e.slice(4, 6) - 1] + " " + e.slice(0, 4) : "");
const ambLabel = (a) => { if (!a.length) return ""; const s = [...a].sort((x, y) => x - y); const f = (x) => (x === 1 ? "mono" : x); return (s.length > 1 ? f(s[0]) + " a " + f(s[s.length - 1]) : f(s[0])) + (s[s.length - 1] === 1 ? "" : " amb."); };

export default function BuscadorUY({ items, ciudadFija = "" }) {
  const router = useRouter(); const pathname = usePathname(); const sp = useSearchParams();
  const ids = { c: useId(), b: useId(), p: useId(), a: useId(), o: useId(), vp: useId() };
  const init = (k, d = "") => (sp && sp.get(k)) || d;
  const [f, setF] = useState({ ciudad: ciudadFija || init("ciudad"), barrio: init("barrio"), precio: init("precio"), amb: init("amb"), vp: init("vp") === "1", etapa: init("etapa"), orden: init("orden", "precio") });
  const set = (k, v) => setF((o) => ({ ...o, [k]: v, ...(k === "ciudad" ? { barrio: "" } : {}) }));

  // URL compartible (sin recargar ni scrollear).
  useEffect(() => {
    const q = new URLSearchParams();
    if (f.ciudad && !ciudadFija) q.set("ciudad", f.ciudad);
    if (f.barrio) q.set("barrio", f.barrio);
    if (f.precio) q.set("precio", f.precio);
    if (f.amb) q.set("amb", f.amb);
    if (f.vp) q.set("vp", "1");
    if (f.etapa) q.set("etapa", f.etapa);
    if (f.orden && f.orden !== "precio") q.set("orden", f.orden);
    const s = q.toString();
    router.replace(pathname + (s ? "?" + s : ""), { scroll: false });
  }, [f, ciudadFija, pathname, router]);

  const barrios = useMemo(() => {
    const m = {};
    items.filter((p) => !f.ciudad || p.ciudadSlug === f.ciudad).forEach((p) => { m[p.barrio] = (m[p.barrio] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [items, f.ciudad]);

  const res = useMemo(() => {
    let r = items.filter((p) =>
      (!f.ciudad || p.ciudadSlug === f.ciudad) && (!f.barrio || p.barrio === f.barrio) &&
      (!f.precio || (p.precio && p.precio <= +f.precio)) &&
      (!f.amb || p.amb.some((a) => (f.amb === "4" ? a >= 4 : a === +f.amb))) &&
      (!f.vp || p.vp) && (!f.etapa || p.estado === f.etapa));
    const conPrecio = (p) => (p.precio ? 0 : 1);
    if (f.orden === "precio") r = r.sort((a, b) => conPrecio(a) - conPrecio(b) || (a.precio || 0) - (b.precio || 0));
    if (f.orden === "precio-desc") r = r.sort((a, b) => conPrecio(a) - conPrecio(b) || (b.precio || 0) - (a.precio || 0));
    if (f.orden === "entrega") r = r.sort((a, b) => (a.entrega || "999999").localeCompare(b.entrega || "999999"));
    if (f.orden === "nombre") r = r.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return r;
  }, [items, f]);

  const activos = ["barrio", "precio", "amb", "etapa"].filter((k) => f[k]).length + (f.vp ? 1 : 0) + (f.ciudad && !ciudadFija ? 1 : 0);
  const limpiar = () => setF({ ciudad: ciudadFija, barrio: "", precio: "", amb: "", vp: false, etapa: "", orden: "precio" });
  const sel = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";

  return (
    <section aria-labelledby="buscador-uy-titulo" className="mt-2">
      <h2 id="buscador-uy-titulo" className="sr-only">Buscador de proyectos en pozo en Uruguay</h2>
      <form role="search" aria-label="Filtrar proyectos en Uruguay" onSubmit={(e) => e.preventDefault()} className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 md:p-5">
        <div className={`grid grid-cols-2 gap-3 ${ciudadFija ? "md:grid-cols-5" : "md:grid-cols-6"}`}>
          {!ciudadFija && (
            <div className="col-span-2 md:col-span-1">
              <label htmlFor={ids.c} className={lab}>Ciudad</label>
              <select id={ids.c} className={sel} value={f.ciudad} onChange={(e) => set("ciudad", e.target.value)}>{CIUDADES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
          )}
          <div className="col-span-2 md:col-span-1">
            <label htmlFor={ids.b} className={lab}>Barrio</label>
            <select id={ids.b} className={sel} value={f.barrio} onChange={(e) => set("barrio", e.target.value)}>
              <option value="">Todos los barrios</option>
              {barrios.map(([b, n]) => <option key={b} value={b}>{b} ({n})</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={ids.p} className={lab}>Precio desde</label>
            <select id={ids.p} className={sel} value={f.precio} onChange={(e) => set("precio", e.target.value)}>{PRECIOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </div>
          <div>
            <label htmlFor={ids.a} className={lab}>Ambientes</label>
            <select id={ids.a} className={sel} value={f.amb} onChange={(e) => set("amb", e.target.value)}>{AMB.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </div>
          <fieldset className="col-span-2 md:col-span-1">
            <legend className={lab}>Etapa</legend>
            <div className="flex gap-1.5" role="radiogroup">
              {[["", "Todas"], ["En pozo", "Pozo"], ["En construcción", "En obra"]].map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={f.etapa === v} onClick={() => set("etapa", v)}
                  className={`flex-1 whitespace-nowrap rounded-lg border px-2 py-2.5 text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold ${f.etapa === v ? "bg-primary text-on-primary border-primary" : "bg-white border-outline-variant text-primary"}`}>{l}</button>
              ))}
            </div>
          </fieldset>
          <div className="col-span-2 md:col-span-1">
            <label htmlFor={ids.o} className={lab}>Ordenar</label>
            <select id={ids.o} className={sel} value={f.orden} onChange={(e) => set("orden", e.target.value)}>{ORDEN.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label htmlFor={ids.vp} className="inline-flex items-center gap-2 text-[15px] text-primary cursor-pointer">
            <input id={ids.vp} type="checkbox" checked={f.vp} onChange={(e) => set("vp", e.target.checked)} className="h-5 w-5 accent-[#c19a3e]" />
            Solo Vivienda Promovida <span className="text-on-surface-variant text-[13px]">(beneficios impositivos)</span>
          </label>
          {activos > 0 && <button type="button" onClick={limpiar} className="text-[14px] underline text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold rounded">Limpiar filtros ({activos})</button>}
        </div>
      </form>

      <p className="mt-5 text-[15px] text-on-surface-variant" aria-live="polite" role="status">
        <b className="text-primary">{res.length}</b> {res.length === 1 ? "proyecto" : "proyectos"}{res.filter((p) => p.precio).length ? <> · desde <b className="text-primary">{usd(Math.min(...res.filter((p) => p.precio).map((p) => p.precio)))}</b></> : null}
      </p>

      {res.length ? (
        <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-label="Resultados">
          {res.map((p) => (
            <li key={p.slug}>
              <Link href={`/uruguay/proyecto/${p.slug}/`} className="group block h-full rounded-xl overflow-hidden border border-outline-variant bg-white hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold transition-shadow">
                <div className="aspect-[4/3] bg-surface-container-low overflow-hidden">
                  {p.foto ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.foto} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform" /> : null}
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap gap-2 mb-2">
                    {p.vp && <span className="text-[11px] font-semibold uppercase tracking-wide bg-link-gold/15 text-primary px-2 py-0.5 rounded">Vivienda Promovida</span>}
                    {p.estado && <span className="text-[11px] uppercase tracking-wide bg-surface-container-low text-on-surface-variant px-2 py-0.5 rounded">{p.estado}</span>}
                  </div>
                  <h3 className="font-semibold text-primary text-[17px] leading-snug">{p.nombre}</h3>
                  <p className="text-on-surface-variant text-[14px]">{p.barrio} · {p.ciudad}</p>
                  <p className="mt-2 text-[15px] font-semibold text-primary">{p.precio ? "Desde " + usd(p.precio) : "Precio: consultar"}</p>
                  <p className="text-[13px] text-on-surface-variant">{[ambLabel(p.amb), p.entrega ? "Entrega " + ent(p.entrega) : "", p.dev].filter(Boolean).join(" · ")}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-outline-variant p-8 text-center">
          <p className="text-primary font-semibold">No hay proyectos con esos filtros.</p>
          <button type="button" onClick={limpiar} className="mt-3 rounded-lg bg-primary text-on-primary px-4 py-2 text-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold">Ver todos</button>
        </div>
      )}
    </section>
  );
}
