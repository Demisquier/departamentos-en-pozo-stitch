import { tituloSEO } from "../../../../lib/seo";
// /uruguay/proyecto/[slug]/ — Ficha de un proyecto en pozo en Uruguay.
// Misma lógica y componentes que la ficha argentina (/desarrollos-inmobiliarios/[slug]/): galería con
// lightbox, precio héroe, datos y características, CTAs (asesor que capta el lead + WhatsApp si la
// desarrolladora tiene número propio), barra fija móvil y carrusel de similares. Adaptado a Uruguay:
// precios en USD, chip de Vivienda Promovida y leads ruteados con el slug "uy-<slug>" (data/ruteo-leads.json).
import { notFound } from "next/navigation";
import Link from "next/link";
import Container from "../../../_ui/Container";
import JsonLd from "../../../_ui/JsonLd";
import Breadcrumb from "../../../_ui/Breadcrumb";
import Galeria from "../../../desarrollos-inmobiliarios/[slug]/Galeria";
import AccionesFicha from "../../../desarrollos-inmobiliarios/[slug]/AccionesFicha";
import CTAContextual from "../../../desarrollos-inmobiliarios/[slug]/CTAContextual";
import ProyectosSimilares from "../../../desarrollos-inmobiliarios/[slug]/ProyectosSimilares";
import { AvisoUY, propsCardUY } from "../../_ui";
import { waParaDev } from "../../../../lib/wa";
import { proyectosUY, proyectoUY, usd, entregaTxt, ambTxt, SITE, CIUDADES } from "../../../../lib/uruguay";

export const dynamicParams = false;
export function generateStaticParams() { return proyectosUY().map((p) => ({ slug: p.slug })); }

export function generateMetadata({ params }) {
  const p = proyectoUY(params.slug);
  if (!p) return {};
  return {
    title: { absolute: tituloSEO(`${p.nombre}: departamentos en pozo en ${p.barrio}, ${p.ciudad.replace(/ \(.*\)/, "")}`) },
    description: `${p.nombre} de ${p.desarrolladora} en ${p.barrio}, ${p.ciudad}.${p.viviendaPromovida ? " Vivienda Promovida." : ""}${p.precioDesde ? " Desde " + usd(p.precioDesde) + "." : ""}${p.entrega ? " Entrega " + entregaTxt(p.entrega) + "." : ""} Fotos, tipologías y contacto directo.`,
    alternates: { canonical: `${SITE}/uruguay/proyecto/${p.slug}/` },
    openGraph: { images: (p.fotos || []).slice(0, 1) },
  };
}

function etapaIdxDe(estado) {
  const s = String(estado || "").toLowerCase();
  if (/termin|entreg|estrenar/.test(s)) return 2;
  if (/constru|obra/.test(s)) return 1;
  return 0;
}

export default function FichaUY({ params }) {
  const p = proyectoUY(params.slug);
  if (!p) notFound();
  const ciudad = CIUDADES[p.ciudadSlug];
  const ciudadLabel = ciudad ? ciudad.label : p.ciudad;
  const slugLead = "uy-" + p.slug;            // ruteo de leads: data/ruteo-leads.json → slugs["uy-<slug>"]
  const precioHeroLabel = p.precioDesde ? `Desde ${usd(p.precioDesde)}` : "Precio: consultar";
  const entrega = entregaTxt(p.entrega) || "";
  const amb = ambTxt(p.tipologias) || "";
  const etapaIdx = etapaIdxDe(p.estado);
  const vp = p.viviendaPromovida === true;
  const wa = waParaDev(p.desarrolladora);      // solo se usa si es el WhatsApp propio de la desarrolladora
  const direccion = [p.direccion || p.barrio, ciudadLabel].filter(Boolean).join(", ");

  const resumen = [
    amb && { icon: "apartment", label: amb },
    entrega && { icon: "event_available", label: `Entrega ${entrega}` },
    p.estado && { icon: "construction", label: p.estado },
    vp && { icon: "verified", label: "Vivienda Promovida" },
  ].filter(Boolean);

  const datos = [
    ["Precio desde", p.precioDesde ? usd(p.precioDesde) : "Consultar"],
    ["Tipologías", amb || "Consultar"],
    ["Entrega", entrega || "Consultar"],
    ["Estado", p.estado || "A confirmar"],
    ["Vivienda Promovida", vp ? "Sí" : p.viviendaPromovida === false ? "No" : "A confirmar"],
    ["Desarrolladora", p.desarrolladora || "—"],
    ["Ciudad", ciudadLabel],
    ["Barrio", p.barrio || "—"],
    ["Dirección", p.direccion || "—"],
  ];

  const resumenIA = [
    `${p.nombre} es un proyecto en pozo de ${p.desarrolladora || "una desarrolladora uruguaya"} en ${p.barrio}, ${ciudadLabel}.`,
    p.precioDesde ? `Precios desde ${usd(p.precioDesde)}.` : "",
    amb ? `Unidades de ${amb.replace(/\.$/, "")}.` : "",
    entrega ? `Entrega estimada: ${entrega}.` : "",
    vp ? "Está declarado de Vivienda Promovida." : "",
  ].filter(Boolean).join(" ");

  const similares = proyectosUY()
    .filter((x) => x.slug !== p.slug)
    .map((x) => ({ x, s: (x.ciudadSlug === p.ciudadSlug ? 2 : 0) + (x.barrio === p.barrio ? 1 : 0) + (p.precioDesde && x.precioDesde ? Math.max(0, 1 - Math.abs(x.precioDesde - p.precioDesde) / p.precioDesde) : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, 10)
    .map(({ x }) => { const c = propsCardUY(x); return { ...c, imagen: c.img }; });

  const schema = {
    "@context": "https://schema.org", "@type": "Residence", name: p.nombre, url: `${SITE}/uruguay/proyecto/${p.slug}/`, image: (p.fotos || []).slice(0, 5),
    description: resumenIA,
    address: { "@type": "PostalAddress", streetAddress: p.direccion, addressLocality: p.ciudad, addressCountry: "UY" },
    ...(p.precioDesde ? { offers: { "@type": "Offer", price: p.precioDesde, priceCurrency: "USD", availability: "https://schema.org/PreOrder", url: `${SITE}/uruguay/proyecto/${p.slug}/` } } : {}),
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Uruguay", item: `${SITE}/uruguay/` },
      { "@type": "ListItem", position: 3, name: ciudadLabel, item: `${SITE}/uruguay/${p.ciudadSlug}/` },
      { "@type": "ListItem", position: 4, name: p.nombre, item: `${SITE}/uruguay/proyecto/${p.slug}/` },
    ],
  };

  return (
    <>
      <JsonLd data={[schema, breadcrumbSchema]} />
      <Container as="main" className="pt-8 md:pt-10 pb-28">
        <Breadcrumb tone="light" sep="/" sepAriaHidden={false} className="mb-4"
          items={[{ name: "Inicio", href: "/" }, { name: "Uruguay", href: "/uruguay/" }, { name: ciudadLabel, href: `/uruguay/${p.ciudadSlug}/` }, { name: p.nombre }]} />

        <Galeria images={p.fotos || []} nombre={p.nombre} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-16 mt-10 md:mt-12">
          <div className="lg:col-span-2">
            <div className="border-b border-outline-variant pb-10 mb-10">
              {/* Jerarquía (dic-2026): nombre + ubicación primero, después precio — igual que la ficha AR. */}
              <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Proyecto en pozo · {ciudadLabel}</p>
              <h1 className="ds-title mt-4">{p.nombre}</h1>
              <p className="text-body-md text-on-surface-variant flex items-center gap-1.5 mt-3">
                <span className="material-symbols-outlined text-[18px] text-gold" aria-hidden="true">location_on</span>{direccion}
              </p>
              <div className="mt-8 flex flex-wrap items-end gap-x-8 gap-y-3">
                <div>
                  <span className="ds-stat__label">Precio</span>
                  <span id="precio-hero" className="block mt-1.5 font-headline-md text-[30px] md:text-[34px] leading-none text-primary">{precioHeroLabel}</span>
                </div>
                {vp && <span className="ds-badge ds-badge--gold">Vivienda Promovida</span>}
              </div>
              <p id="resumen-ia" className="mt-6 text-[15px] leading-relaxed text-on-surface-variant max-w-[68ch]">{resumenIA}</p>
              {resumen.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4">
                  {resumen.map((r, i) => (
                    <div key={r.label} className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px] text-link-gold" aria-hidden="true">{r.icon}</span>
                      <span className="text-body-md text-primary font-medium">{r.label}</span>
                      {i < resumen.length - 1 && <span className="text-outline-variant ml-3 hidden sm:inline" aria-hidden="true">|</span>}
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-0 mt-5 max-w-md" aria-label={`Etapa: ${["En pozo", "En construcción", "Terminado"][etapaIdx]}`}>
                {["En pozo", "En construcción", "Terminado"].map((label, i) => (
                  <div key={label} className="flex items-center flex-1 last:flex-none">
                    <div className="flex flex-col items-center gap-1">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[13px] ${i <= etapaIdx ? "bg-link-gold text-primary" : "bg-surface-container-high text-on-surface-variant"}`}>
                        {i < etapaIdx ? <span className="material-symbols-outlined text-[15px]">check</span> : i + 1}
                      </span>
                      <span className={`text-[11px] whitespace-nowrap ${i === etapaIdx ? "text-primary font-medium" : "text-on-surface-variant"}`}>{label}</span>
                    </div>
                    {i < 2 && <span className={`h-px flex-1 mx-1 -mt-4 ${i < etapaIdx ? "bg-link-gold" : "bg-outline-variant"}`} />}
                  </div>
                ))}
              </div>
            </div>

            {p.descripcion && (
              <div className="mb-14">
                <h2 className="ds-h2 mb-3">Sobre el proyecto</h2>
                <div className="border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl leading-relaxed text-on-surface">{p.descripcion}</div>
              </div>
            )}

            <div className="mb-14">
              <h2 className="ds-h2 mb-4">Datos y características</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-outline-variant">
                {datos.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-3 border-b border-outline-variant text-[14px]">
                    <dt className="text-on-surface-variant">{k}</dt><dd className="font-medium text-primary text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4">
                <CTAContextual nombre={p.nombre} slug={slugLead} barrio={p.barrio} precio={p.precioDesde || null} pedido={`precios y disponibilidad actualizados de ${p.nombre}`} label="Pedir precios y disponibilidad" icon="forum" />
              </div>
            </div>

            {p.amenities && (
              <div className="mb-14">
                <h2 className="ds-h2 mb-3">Amenities</h2>
                <ul className="flex flex-wrap gap-2">
                  {String(p.amenities).split(/,\s*|\s·\s/).filter(Boolean).map((a) => (
                    <li key={a} className="text-[13px] px-3 py-1.5 rounded-full border border-outline-variant text-primary bg-surface">{a}</li>
                  ))}
                </ul>
              </div>
            )}

            {p.esquemaPago && (
              <div className="mb-14">
                <h2 className="ds-h2 mb-3">Forma de pago</h2>
                <p className="text-on-surface-variant leading-relaxed">{p.esquemaPago}</p>
                <div className="mt-3">
                  <CTAContextual nombre={p.nombre} slug={slugLead} barrio={p.barrio} precio={p.precioDesde || null} pedido={`el plan de pagos y la financiación de ${p.nombre}`} label="Consultar financiación" icon="payments" />
                </div>
              </div>
            )}

            <div className="mb-14 rounded-md border border-outline-variant p-6 md:p-8 bg-white">
              <h2 className="ds-h2 !text-[21px] mb-2">Comprar en Uruguay siendo argentino</h2>
              <p className="text-[14px] text-on-surface-variant">
                {vp ? <>Este proyecto está declarado de Vivienda Promovida: mirá <Link className="underline text-secondary" href="/uruguay/vivienda-promovida/">qué beneficios tiene y con qué condiciones</Link>. </> : null}
                Cómo se escritura, qué impuestos se pagan y cómo se gira el dinero: <Link className="underline text-secondary" href="/uruguay/como-comprar-siendo-argentino/">guía paso a paso</Link>.
              </p>
            </div>

            {p.fuente && <p className="text-[13px] text-on-surface-variant">Fuente: <a className="underline" href={p.fuente} target="_blank" rel="nofollow noopener">web oficial de {p.desarrolladora}</a>.</p>}
          </div>

          <aside className="lg:col-span-1">
            <AccionesFicha
              slug={slugLead}
              nombre={`${p.nombre} (Uruguay)`}
              precioHeroLabel={precioHeroLabel}
              precioDesdeNum={p.precioDesde || null}
              refM2Label={null}
              cuotaEstim={null}
              anticipoLabel={null}
              entrega={entrega || "A confirmar"}
              cuotas={null}
              ajuste={null}
              comparableNum={null}
              waPhone={wa.esDelDev ? wa.phone : null}
              waEsDelDev={wa.esDelDev}
              soloWhatsApp={false}
              barrio={p.barrio}
              dev={p.desarrolladora || ""}
            />
          </aside>
        </div>

        <ProyectosSimilares items={similares} barrio={p.barrio} sinExplorar titulo={`Otros proyectos en pozo en Uruguay`} />
        <AvisoUY />
      </Container>
    </>
  );
}
