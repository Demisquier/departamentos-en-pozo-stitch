import { tituloSEO } from "../../../lib/seo";
// /uruguay/[ciudad]/ — Montevideo, Punta del Este, Ciudad de la Costa (con agrupación por barrio).
// Mismo listado que el catálogo argentino (CatalogoFiltros region="uy"): filtros, orden, cards y paginación.
import { notFound } from "next/navigation";
import Link from "next/link";
import Container from "../../_ui/Container";
import JsonLd from "../../_ui/JsonLd";
import { PageHeader } from "../../_ui/ds";
import CatalogoFiltros from "../../desarrollos-inmobiliarios/CatalogoFiltros";
import { AvisoUY, paraCatalogoUY, CIUDADES_UY } from "../_ui";
import { CIUDADES, porCiudad, ordenar, stats, usd, SITE } from "../../../lib/uruguay";

export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(CIUDADES).map((ciudad) => ({ ciudad })); }

export function generateMetadata({ params }) {
  const c = CIUDADES[params.ciudad];
  if (!c) return {};
  const st = stats(porCiudad(params.ciudad));
  return {
    title: { absolute: tituloSEO(`${c.h1}: ${st.n} proyectos${st.min ? " desde " + usd(st.min) : ""} (2026)`) },
    description: `${st.n} proyectos en pozo y en construcción en ${c.label}${st.vp ? `, ${st.vp} de Vivienda Promovida` : ""}. Precio desde, entrega, tipologías y contacto directo con la desarrolladora.`,
    alternates: { canonical: `${SITE}/uruguay/${params.ciudad}/` },
  };
}

export default function CiudadUY({ params }) {
  const c = CIUDADES[params.ciudad];
  if (!c) notFound();
  const items = ordenar(porCiudad(params.ciudad));
  const st = stats(items);
  const barrios = {};
  for (const p of items) (barrios[p.barrio] = barrios[p.barrio] || []).push(p);
  const grupos = Object.entries(barrios).sort((a, b) => b[1].length - a[1].length);
  return (
    <div>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: c.h1, itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/uruguay/proyecto/${p.slug}/`, name: p.nombre })) }} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Uruguay", href: "/uruguay/" }, { name: c.label }]}
        eyebrow="Uruguay"
        title={c.h1}
        lead={<>{c.intro} Hoy relevamos <strong className="text-primary font-medium">{st.n} proyectos</strong>{st.min ? <> con precios desde <strong className="text-primary font-medium">{usd(st.min)}</strong> (mediana de los precios de entrada: {usd(st.med)})</> : null}.</>}
      />
      <Container className="py-10 md:py-14">
        <CatalogoFiltros items={paraCatalogoUY(items)} region="uy" ciudadFija={params.ciudad} ciudades={CIUDADES_UY} mapCenter={[-34.9, -56.16]} />

        <section className="mt-24 pt-12 border-t border-outline-variant">
          <h2 className="ds-h2 mb-6">Proyectos por barrio</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {grupos.map(([b, arr]) => (
              <section key={b} className="ds-card p-6">
                <h3 className="ds-card__title">Departamentos en pozo en {b} <span className="text-on-surface-variant font-normal text-[14px]">({arr.length})</span></h3>
                <ul className="mt-3 space-y-1.5">
                  {arr.map((p) => (
                    <li key={p.slug}><Link className="ds-link text-[14px]" href={`/uruguay/proyecto/${p.slug}/`}>{p.nombre}</Link> <span className="text-[13px] text-on-surface-variant">{p.precioDesde ? "· desde " + usd(p.precioDesde) : "· consultar"}</span></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
        <AvisoUY />
      </Container>
    </div>
  );
}
