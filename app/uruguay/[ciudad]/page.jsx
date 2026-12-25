// /uruguay/[ciudad]/ — Montevideo, Punta del Este, Ciudad de la Costa (con agrupación por barrio).
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BuscadorUY from "../BuscadorUY";
import Container from "../../_ui/Container";
import JsonLd from "../../_ui/JsonLd";
import Breadcrumb from "../../_ui/Breadcrumb";
import { GridUY, NavUY, AvisoUY } from "../_ui";
import { CIUDADES, porCiudad, ordenar, stats, usd, SITE, paraBuscador } from "../../../lib/uruguay";

export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(CIUDADES).map((ciudad) => ({ ciudad })); }

export function generateMetadata({ params }) {
  const c = CIUDADES[params.ciudad];
  if (!c) return {};
  const st = stats(porCiudad(params.ciudad));
  return {
    title: { absolute: `${c.h1}: ${st.n} proyectos${st.min ? " desde " + usd(st.min) : ""} (2026)` },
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
    <Container as="main" className="py-10 md:py-14">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: c.h1, itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/uruguay/proyecto/${p.slug}/`, name: p.nombre })) }} />
      <Breadcrumb tone="light" className="mb-4" items={[{ name: "Inicio", href: "/" }, { name: "Uruguay", href: "/uruguay/" }, { name: c.label }]} />
      <h1 className="font-headline-md text-headline-md text-primary">{c.h1}</h1>
      <div className="mt-5 border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl max-w-3xl leading-relaxed">
        {c.intro} Hoy relevamos <b>{st.n} proyectos</b>{st.min ? <> con precios desde <b>{usd(st.min)}</b> (mediana de los precios de entrada: {usd(st.med)})</> : null}.
      </div>
      <div className="mt-8">
        <Suspense fallback={<GridUY items={items} />}>
          <BuscadorUY items={paraBuscador(items)} ciudadFija={params.ciudad} />
        </Suspense>
      </div>
      <h2 className="font-headline-sm text-headline-sm text-primary mt-14 mb-2">Proyectos por barrio</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {grupos.map(([b, arr]) => (
          <section key={b} className="rounded-xl border border-outline-variant p-4">
            <h3 className="font-semibold text-[17px] text-primary">Departamentos en pozo en {b} <span className="text-on-surface-variant font-normal">({arr.length})</span></h3>
            <ul className="mt-2 space-y-1">
              {arr.map((p) => (
                <li key={p.slug}><a className="text-[14px] text-primary underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold rounded" href={`/uruguay/proyecto/${p.slug}/`}>{p.nombre}</a> <span className="text-[13px] text-on-surface-variant">{p.precioDesde ? "· desde " + usd(p.precioDesde) : "· consultar"}</span></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <AvisoUY />
    </Container>
  );
}
