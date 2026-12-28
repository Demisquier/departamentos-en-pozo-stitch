"use client";
// Listado de un rubro del directorio: búsqueda por nombre, filtro por zona, orden, cards visuales
// (logo real vía LogoAvatar o iniciales) y hasta 3 espacios "Destacado · patrocinado" arriba.
import { useMemo, useState, useId } from "react";
import Link from "next/link";
import LogoAvatar from "../_ui/LogoAvatar";

const normTxt = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function dominio(web) { try { return new URL(web.startsWith("http") ? web : `https://${web}`).hostname.replace(/^www\./, ""); } catch { return ""; } }

function Card({ e }) {
  const cuerpo = (
    <>
      <div className="flex items-start gap-3">
        <LogoAvatar web={e.web} iniciales={e.iniciales} size={52} />
        <div className="min-w-0">
          <h3 className="font-semibold text-primary text-[16px] leading-snug [overflow-wrap:anywhere]">{e.nombre}</h3>
          {e.zona && <p className="text-[13px] text-on-surface-variant flex items-center gap-1 mt-0.5"><span className="material-symbols-outlined text-[15px] text-link-gold" aria-hidden="true">location_on</span><span className="line-clamp-1">{e.zona}</span></p>}
        </div>
      </div>
      {e.desc && <p className="text-[13px] text-on-surface-variant mt-3 line-clamp-2">{e.desc}</p>}
      {(e.servicios || []).length > 0 && (
        <ul className="flex flex-wrap gap-1.5 mt-3">
          {e.servicios.slice(0, 3).map((s) => <li key={s} className="text-[11.5px] px-2 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant line-clamp-1 max-w-full">{s}</li>)}
        </ul>
      )}
      <div className="mt-auto pt-4 flex items-center justify-between gap-2 text-[13px]">
        {typeof e.proyectos === "number" && e.proyectos > 0
          ? <span className="font-semibold text-primary">{e.proyectos} {e.proyectos === 1 ? "proyecto" : "proyectos"} en el catálogo</span>
          : <span className="text-on-surface-variant">{e.web ? dominio(e.web) : ""}</span>}
        {e.href ? <span className="text-secondary font-label-caps text-[11px] tracking-widest">VER →</span> : null}
      </div>
    </>
  );
  const cls = `group relative flex flex-col h-full rounded-xl p-5 bg-surface transition-shadow ${e.patrocinado ? "border-2 border-link-gold shadow-md" : "border border-outline-variant hover:shadow-lg"}`;
  return (
    <article className={cls}>
      {e.patrocinado && <span className="absolute -top-2.5 left-4 bg-link-gold text-primary text-[10px] font-label-caps tracking-widest px-2 py-0.5 rounded">DESTACADO · PATROCINADO</span>}
      {e.href
        ? <Link href={e.href} className="flex flex-col h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold rounded-lg">{cuerpo}</Link>
        : <div className="flex flex-col h-full">{cuerpo}</div>}
      {!e.href && e.web && <a href={e.web.startsWith("http") ? e.web : `https://${e.web}`} target="_blank" rel="nofollow noopener" className="mt-2 text-[13px] text-secondary underline self-start">Visitar web</a>}
    </article>
  );
}

export default function ListadoDirectorio({ entradas = [], zonas = [], rubroNombre = "" }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [zona, setZona] = useState("");
  const [orden, setOrden] = useState("relevancia");
  const res = useMemo(() => {
    const t = normTxt(q);
    let r = entradas.filter((e) => (!t || normTxt(e.nombre + " " + (e.servicios || []).join(" ")).includes(t)) && (!zona || (e.zonaKeys || []).includes(zona)));
    const patro = r.filter((e) => e.patrocinado);
    let resto = r.filter((e) => !e.patrocinado);
    if (orden === "az") resto.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    else if (orden === "proyectos") resto.sort((a, b) => (b.proyectos || 0) - (a.proyectos || 0) || a.nombre.localeCompare(b.nombre, "es"));
    else resto.sort((a, b) => (b.proyectos || 0) - (a.proyectos || 0) || (b.web ? 1 : 0) - (a.web ? 1 : 0) || a.nombre.localeCompare(b.nombre, "es"));
    return [...patro, ...resto];
  }, [entradas, q, zona, orden]);
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  const hayProyectos = entradas.some((e) => typeof e.proyectos === "number");
  return (
    <section aria-label={`Listado de ${rubroNombre}`}>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid sm:grid-cols-[1fr_220px_200px] gap-3 rounded-xl border border-outline-variant bg-surface p-4">
        <div><label htmlFor={id + "q"} className={lab}>Buscar por nombre</label>
          <input id={id + "q"} type="search" className={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: nombre de la empresa" /></div>
        <div><label htmlFor={id + "z"} className={lab}>Zona</label>
          <select id={id + "z"} className={inp} value={zona} onChange={(e) => setZona(e.target.value)}>
            <option value="">Todas las zonas</option>
            {zonas.map((z) => <option key={z.key} value={z.key}>{z.label} ({z.n})</option>)}
          </select></div>
        <div><label htmlFor={id + "o"} className={lab}>Ordenar</label>
          <select id={id + "o"} className={inp} value={orden} onChange={(e) => setOrden(e.target.value)}>
            <option value="relevancia">Relevancia</option>
            {hayProyectos && <option value="proyectos">Más proyectos</option>}
            <option value="az">A → Z</option>
          </select></div>
      </form>
      <p className="mt-4 text-[14px] text-on-surface-variant" role="status" aria-live="polite"><b className="text-primary">{res.length}</b> {res.length === 1 ? "empresa" : "empresas"}</p>
      {res.length ? (
        <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {res.map((e) => <li key={e.slug}><Card e={e} /></li>)}
        </ul>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-outline-variant p-8 text-center">
          <p className="text-primary font-semibold">No hay empresas con esos filtros.</p>
          <button type="button" onClick={() => { setQ(""); setZona(""); }} className="mt-3 rounded-lg bg-primary text-on-primary px-4 py-2 text-[14px]">Ver todas</button>
        </div>
      )}
    </section>
  );
}
