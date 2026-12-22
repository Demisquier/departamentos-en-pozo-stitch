// /uruguay/[ciudad]/ — Montevideo, Punta del Este, Ciudad de la Costa (con agrupación por barrio).
import { notFound } from "next/navigation";
import Container from "../../_ui/Container";
import JsonLd from "../../_ui/JsonLd";
import Breadcrumb from "../../_ui/Breadcrumb";
import { GridUY, NavUY, AvisoUY } from "../_ui";
import { CIUDADES, porCiudad, ordenar, stats, usd, SITE } from "../../../lib/uruguay";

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
      <div className="mt-8"><NavUY actual={`/uruguay/${params.ciudad}/`} /></div>
      {grupos.map(([b, arr]) => (
        <section key={b} className="mb-12">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Departamentos en pozo en {b}{params.ciudad === "montevideo" ? ", Montevideo" : ""} ({arr.length})</h2>
          <GridUY items={arr} />
        </section>
      ))}
      <AvisoUY />
    </Container>
  );
}
