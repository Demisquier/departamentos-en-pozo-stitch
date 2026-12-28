"use client";
// Listado de un rubro del directorio: búsqueda por nombre, filtro por zona, orden, cards visuales
// (logo real vía LogoAvatar o iniciales) y hasta 3 espacios "Destacado · patrocinado" arriba.
import { useMemo, useState, useId } from "react";
import LogoAvatar from "../_ui/LogoAvatar";
import { ListingCard, Badge, FilterBar, Field, FIELD, ResultsGrid, ResultsCount, EmptyState } from "../_ui/ds";

const normTxt = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function dominio(web) { try { return new URL(web.startsWith("http") ? web : `https://${web}`).hostname.replace(/^www\./, ""); } catch { return ""; } }

function Card({ e }) {
  const web = e.web ? (e.web.startsWith("http") ? e.web : `https://${e.web}`) : null;
  const tieneProy = typeof e.proyectos === "number" && e.proyectos > 0;
  return (
    <ListingCard
      variant="entity"
      href={e.href || web || undefined}
      external={!e.href && !!web}
      featured={e.patrocinado}
      media={<LogoAvatar web={e.web} iniciales={e.iniciales} size={52} />}
      badges={e.patrocinado ? <Badge tone="gold">Destacado · patrocinado</Badge> : null}
      title={e.nombre}
      subtitle={e.zona || null}
      meta={(e.servicios || []).slice(0, 3).map((s) => ({ label: s }))}
      kicker={tieneProy ? "En el catálogo" : (web ? "Web" : null)}
      value={tieneProy ? `${e.proyectos} ${e.proyectos === 1 ? "proyecto" : "proyectos"}` : (web ? <span className="text-[15px] font-sans text-on-surface-variant">{dominio(e.web)}</span> : null)}
      cta={e.href ? "Ver" : web ? "Visitar web" : null}
      description={e.desc || null}
    />
  );
}

// Muestra cómo se ve un espacio destacado (no es una empresa: es la oferta del espacio, etiquetada).
function SlotDestacado({ href, rubroNombre }) {
  return (
    <a href={href} className="ds-card group h-full p-6 md:p-7 border-dashed border-gold/60 bg-white hover:border-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-gold" aria-label={`Espacio destacado disponible en ${rubroNombre}`}>
      <span className="inline-flex self-start items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-link-gold"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">workspace_premium</span>Espacio destacado disponible</span>
      <span className="ds-card__title mt-4">Tu empresa acá</span>
      <span className="block text-[13.5px] leading-relaxed text-on-surface-variant mt-2 flex-1">Aparecé primero en {rubroNombre.toLowerCase()}, con tu logo y un link directo, frente a quienes están armando o comprando un proyecto en pozo. Hasta 3 espacios por rubro, siempre etiquetados.</span>
      <span className="mt-6 pt-4 border-t border-surface-container flex items-center justify-between text-[13px] text-primary"><span>Ver planes</span><span className="ds-card__cta">→</span></span>
    </a>
  );
}

export default function ListadoDirectorio({ entradas = [], zonas = [], rubroNombre = "", urlDestacados = "/anunciantes/directorios/" }) {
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
  const hayProyectos = entradas.some((e) => typeof e.proyectos === "number");
  return (
    <section aria-label={`Listado de ${rubroNombre}`}>
      <FilterBar cols="sm:grid-cols-[1fr_220px_200px]">
        <Field id={id + "q"} label="Buscar por nombre">
          <input id={id + "q"} type="search" className={FIELD} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: nombre de la empresa" />
        </Field>
        <Field id={id + "z"} label="Zona">
          <select id={id + "z"} className={FIELD} value={zona} onChange={(e) => setZona(e.target.value)}>
            <option value="">Todas las zonas</option>
            {zonas.map((z) => <option key={z.key} value={z.key}>{z.label} ({z.n})</option>)}
          </select>
        </Field>
        <Field id={id + "o"} label="Ordenar">
          <select id={id + "o"} className={FIELD} value={orden} onChange={(e) => setOrden(e.target.value)}>
            <option value="relevancia">Relevancia</option>
            {hayProyectos && <option value="proyectos">Más proyectos</option>}
            <option value="az">A → Z</option>
          </select>
        </Field>
      </FilterBar>
      <ResultsCount n={res.length} singular="empresa" plural="empresas" className="mt-8" />
      {res.length ? (
        <ResultsGrid className="mt-6">
          {res.map((e) => <li key={e.slug}><Card e={e} /></li>)}
          {!q && !zona && entradas.filter((e) => e.patrocinado).length < 3 && (
            <li key="__slot"><SlotDestacado href={urlDestacados} rubroNombre={rubroNombre} /></li>
          )}
        </ResultsGrid>
      ) : (
        <EmptyState className="mt-8" title="No hay empresas con esos filtros."
          action={<button type="button" onClick={() => { setQ(""); setZona(""); }} className="ds-btn ds-btn--primary">Ver todas</button>} />
      )}
    </section>
  );
}
