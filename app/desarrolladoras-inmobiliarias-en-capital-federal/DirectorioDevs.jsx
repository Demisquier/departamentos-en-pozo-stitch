"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { deaccent } from "../../lib/format";
import { BARRIO_LABEL, BARRIO_URL } from "../../lib/barrios";
import LogoAvatar from "../_ui/LogoAvatar";
import { ListingCard, Badge, ResultsGrid, FIELD } from "../_ui/ds";

// Directorio unificado de desarrolladoras (CPT `desarrolladora`). Server-rendered:
// el listado sale en el HTML (SEO). Buscador + filtro por barrio = enhancement client.
// deaccent, BARRIO_LABEL (etiquetas por clave del CPT) y BARRIO_URL (clave → slug de
// página curada, para chips navegables) viven en lib/format y lib/barrios.

function Card({ d }) {
  const n = d.proyectosCount ?? (d.proyectosSlug ? d.proyectosSlug.length : 0);
  const meta = [d.anios, d.estructura, d.obraActiva ? "Obra activa" : null].filter(Boolean).map((label) => ({ label }));
  const badge = d.badge ? <Badge tone="gold">{d.badge}</Badge> : d.destacada ? <Badge tone="gold">Destacada</Badge> : null;
  return (
    <li>
      <ListingCard
        variant="entity"
        href={`/desarrolladoras/${d.slug}/`}
        featured={!!d.destacada}
        media={<LogoAvatar web={d.web} iniciales={d.iniciales} size={52} />}
        badges={badge}
        title={d.nombre}
        subtitle={d.barrios || null}
        description={d.desc || null}
        meta={meta}
        kicker={n > 0 ? "En el catálogo" : null}
        value={n > 0 ? `${n} ${n === 1 ? "proyecto" : "proyectos"}` : null}
        cta={n > 0 ? "Ver proyectos" : "Ver perfil"}
      />
    </li>
  );
}

// Props:
//  - barrioFijo: si viene (ej "palermo"), el directorio arranca pre-filtrado a ese barrio
//    y oculta los chips (se usa en las páginas de barrio).
//  - chipsComoLinks: si es true, los chips de barrio son <a> a la página del barrio
//    (se usa en el hub: filtrar = navegar = URL propia).
//  - tituloBarrio: nombre lindo del barrio para el encabezado.
export default function DirectorioDevs({ devs = [], barrioFijo = "", chipsComoLinks = false, tituloBarrio = "" }) {
  const [q, setQ] = useState("");
  const [barrio, setBarrio] = useState(barrioFijo || "");
  const [soloDest, setSoloDest] = useState(false);

  // Barrios disponibles (de barriosKey + barrios), ordenados por frecuencia.
  const barrios = useMemo(() => {
    const count = {};
    devs.forEach((d) => {
      const keys = new Set([
        ...(d.barriosKey || "").split(/\s+/),
        ...(d.barrios || "").split(",").map((s) => deaccent(s).trim().replace(/\s+/g, "-")),
      ].filter(Boolean));
      keys.forEach((k) => { count[k] = (count[k] || 0) + 1; });
    });
    return Object.entries(count)
      .filter(([k, n]) => n >= 3 && BARRIO_LABEL[k])
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k);
  }, [devs]);

  const filtered = useMemo(() => {
    const nq = deaccent(q.trim());
    return devs.filter((d) => {
      if (soloDest && !d.destacada) return false;
      if (barrio) {
        const hay = deaccent((d.barriosKey || "") + " " + (d.barrios || "")).includes(barrio.replace(/-/g, " ")) ||
                    deaccent(d.barriosKey || "").split(/\s+/).includes(barrio);
        if (!hay) return false;
      }
      if (!nq) return true;
      return deaccent(d.nombre + " " + d.desc + " " + d.barrios).includes(nq);
    });
  }, [devs, q, barrio, soloDest]);

  const totalDest = devs.filter((d) => d.destacada).length;

  return (
    <section id="directorio" className="my-12">
      {/* H2 siempre sr-only (el H1 de la página, hub o barrio, ya es el título visible).
          Así el directorio se ve IDÉNTICO en hub y en barrio: solo cambia el texto. */}
      <h2 className="sr-only">
        {barrioFijo ? `Desarrolladoras en ${tituloBarrio || BARRIO_LABEL[barrioFijo] || barrioFijo}` : "Directorio de desarrolladoras en CABA"}
      </h2>
      <p className="text-on-surface-variant mb-6">
        {barrioFijo
          ? <>{devs.length} desarrolladoras con obra activa en pozo en {tituloBarrio || BARRIO_LABEL[barrioFijo] || barrioFijo}.</>
          : <>{devs.length} desarrolladoras activas en pozo en CABA, GBA e interior.</>}
      </p>

      <div className="flex flex-col gap-3 mb-6">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o barrio…" aria-label="Buscar desarrolladora"
          className={FIELD} />
        {/* En el hub: chips = LINKS a la página del barrio (filtro navegable, URL propia).
            En la página de barrio: sin chips (ya está pre-filtrado). */}
        {!barrioFijo && barrios.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {chipsComoLinks
              ? barrios.map((b) => (
                  <Link key={b} href={`/desarrolladoras-inmobiliarias-en-${BARRIO_URL[b] || b}/`}
                    className="px-4 py-2 rounded border border-outline-variant bg-white text-[13.5px] text-primary hover:border-primary transition-colors">
                    {BARRIO_LABEL[b] || b}
                  </Link>
                ))
              : (<>
                  <button type="button" onClick={() => setBarrio("")} className={`px-4 py-2 rounded border text-[13.5px] transition-colors ${barrio === "" ? "bg-primary text-white border-primary" : "border-outline-variant bg-white text-primary hover:border-primary"}`}>Todos</button>
                  {barrios.map((b) => (
                    <button key={b} type="button" onClick={() => setBarrio(barrio === b ? "" : b)}
                      className={`px-4 py-2 rounded border text-[13.5px] transition-colors ${barrio === b ? "bg-primary text-white border-primary" : "border-outline-variant bg-white text-primary hover:border-primary"}`}>
                      {BARRIO_LABEL[b] || b}
                    </button>
                  ))}
                </>)}
          </div>
        )}
      </div>

      <p className="text-[13px] text-on-surface-variant mb-4">{filtered.length} resultado{filtered.length === 1 ? "" : "s"}</p>

      <ResultsGrid>
        {filtered.map((d) => <Card key={d.id || d.slug} d={d} />)}
      </ResultsGrid>

      {filtered.length === 0 && <p className="text-center text-on-surface-variant py-10">No encontramos desarrolladoras con ese criterio.</p>}
    </section>
  );
}
