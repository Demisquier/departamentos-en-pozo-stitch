// /uruguay/proyecto/[slug]/ — Ficha de un proyecto en pozo en Uruguay.
import { notFound } from "next/navigation";
import Link from "next/link";
import Container from "../../../_ui/Container";
import JsonLd from "../../../_ui/JsonLd";
import Breadcrumb from "../../../_ui/Breadcrumb";
import LeadUY from "./LeadUY";
import { CardUY, AvisoUY } from "../../_ui";
import { proyectosUY, proyectoUY, usd, entregaTxt, ambTxt, SITE, CIUDADES } from "../../../../lib/uruguay";

export const dynamicParams = false;
export function generateStaticParams() { return proyectosUY().map((p) => ({ slug: p.slug })); }

export function generateMetadata({ params }) {
  const p = proyectoUY(params.slug);
  if (!p) return {};
  return {
    title: { absolute: `${p.nombre}: departamentos en pozo en ${p.barrio}, ${p.ciudad.replace(/ \(.*\)/, "")}` },
    description: `${p.nombre} de ${p.desarrolladora} en ${p.barrio}, ${p.ciudad}.${p.viviendaPromovida ? " Vivienda Promovida." : ""}${p.precioDesde ? " Desde " + usd(p.precioDesde) + "." : ""}${p.entrega ? " Entrega " + entregaTxt(p.entrega) + "." : ""} Fotos, tipologías y contacto directo.`,
    alternates: { canonical: `${SITE}/uruguay/proyecto/${p.slug}/` },
    openGraph: { images: [p.fotos[0]] },
  };
}

export default function FichaUY({ params }) {
  const p = proyectoUY(params.slug);
  if (!p) notFound();
  const ciudad = CIUDADES[p.ciudadSlug];
  const similares = proyectosUY().filter((x) => x.slug !== p.slug && x.ciudadSlug === p.ciudadSlug).slice(0, 3);
  const datos = [
    ["Precio desde", p.precioDesde ? usd(p.precioDesde) : "Consultar"],
    ["Tipologías", ambTxt(p.tipologias) || "Consultar"],
    ["Entrega", entregaTxt(p.entrega) || "Consultar"],
    ["Estado", p.estado || "—"],
    ["Vivienda Promovida", p.viviendaPromovida === true ? "Sí" : p.viviendaPromovida === false ? "No" : "A confirmar"],
    ["Desarrolladora", p.desarrolladora],
    ["Dirección", p.direccion || p.barrio],
  ];
  const schema = {
    "@context": "https://schema.org", "@type": "Residence", name: p.nombre, url: `${SITE}/uruguay/proyecto/${p.slug}/`, image: p.fotos.slice(0, 5),
    address: { "@type": "PostalAddress", streetAddress: p.direccion, addressLocality: p.ciudad, addressCountry: "UY" },
    ...(p.precioDesde ? { offers: { "@type": "Offer", price: p.precioDesde, priceCurrency: "USD" } } : {}),
  };
  return (
    <Container as="main" className="py-8 md:py-12">
      <JsonLd data={schema} />
      <Breadcrumb tone="light" className="mb-4" items={[{ name: "Inicio", href: "/" }, { name: "Uruguay", href: "/uruguay/" }, { name: ciudad ? ciudad.label : p.ciudad, href: `/uruguay/${p.ciudadSlug}/` }, { name: p.nombre }]} />
      <h1 className="font-headline-md text-headline-md text-primary">{p.nombre}</h1>
      <p className="text-on-surface-variant mt-1">{p.barrio} · {p.ciudad} · {p.desarrolladora}</p>

      <div className="grid lg:grid-cols-[1fr_360px] gap-8 mt-6">
        <div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {p.fotos.slice(0, 9).map((f, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={f} src={f} alt={`${p.nombre} — imagen ${i + 1}`} loading={i ? "lazy" : "eager"} className={`w-full object-cover rounded-lg ${i === 0 ? "col-span-2 md:col-span-3 aspect-[16/9]" : "aspect-[4/3]"}`} />
            ))}
          </div>
          <div className="mt-6 border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl leading-relaxed">{p.descripcion}</div>
          {p.amenities && <><h2 className="font-semibold text-primary text-[18px] mt-6">Amenities</h2><p className="text-on-surface-variant mt-1">{p.amenities}</p></>}
          {p.esquemaPago && <><h2 className="font-semibold text-primary text-[18px] mt-6">Forma de pago</h2><p className="text-on-surface-variant mt-1">{p.esquemaPago}</p></>}
          {p.viviendaPromovida === true && (
            <p className="mt-6 text-[14px] text-on-surface-variant">Este proyecto está declarado de Vivienda Promovida. Mirá <Link className="underline" href="/uruguay/vivienda-promovida/">qué beneficios tiene y con qué condiciones</Link>.</p>
          )}
          <p className="mt-4 text-[13px] text-on-surface-variant">Fuente: <a className="underline" href={p.fuente} target="_blank" rel="nofollow noopener">web oficial de {p.desarrolladora}</a>.</p>
        </div>
        <aside className="space-y-4">
          <dl className="rounded-xl border border-outline-variant divide-y divide-outline-variant bg-white">
            {datos.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-[14px]"><dt className="text-on-surface-variant">{k}</dt><dd className="font-medium text-primary text-right">{v}</dd></div>)}
          </dl>
          <LeadUY slug={p.slug} nombre={p.nombre} dev={p.desarrolladora} />
          <Link href="/uruguay/como-comprar-siendo-argentino/" className="block text-[14px] underline text-primary">¿Sos argentino? Cómo se compra en Uruguay →</Link>
        </aside>
      </div>

      {similares.length > 0 && (
        <section className="mt-14">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Otros proyectos en {ciudad ? ciudad.label : p.ciudad}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{similares.map((x) => <CardUY key={x.slug} p={x} />)}</div>
        </section>
      )}
      <AvisoUY />
    </Container>
  );
}
