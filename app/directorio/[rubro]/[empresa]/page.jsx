// /directorio/[rubro]/[empresa]/ — Landing de cada empresa del directorio (rubros sin landing previa:
// constructoras, estudios, pisos, proveedores, financiación, escribanías, corralones).
// Contacto vía formulario → mail a la empresa (si tenemos su mail) o a contacto@, siempre con copia a contacto@.
// Empresas con pocos datos: noindex (la página existe igual para recibir consultas).
import { notFound } from "next/navigation";
import Link from "next/link";
import Container from "../../../_ui/Container";
import JsonLd from "../../../_ui/JsonLd";
import LogoAvatar from "../../../_ui/LogoAvatar";
import { PageHeader, Badge, ResultsGrid, ListingCard } from "../../../_ui/ds";
import { SITE } from "../../../../lib/constants";
import { rubroPorSlug, getEmpresa, paramsEmpresas, empresaIndexable, entradasRubro, hrefRubro, URL_DESTACADOS } from "../../../../lib/directorio";
import FormLeadEmpresa from "./FormLeadEmpresa";

export const dynamicParams = false;
export async function generateStaticParams() { return paramsEmpresas(); }

const dominio = (w) => { try { return new URL(w.startsWith("http") ? w : `https://${w}`).hostname.replace(/^www\./, ""); } catch { return ""; } };

export async function generateMetadata({ params }) {
  const r = rubroPorSlug(params.rubro);
  const e = await getEmpresa(params.rubro, params.empresa);
  if (!r || !e) return {};
  const serv = (e.servicios || []).slice(0, 3).join(", ");
  return {
    title: { absolute: `${e.nombre}: ${r.nombre.toLowerCase()}${e.zona ? ` en ${e.zona.split("·")[0].trim()}` : ""} | Directorio` },
    description: `${e.nombre}${serv ? ` — ${serv}` : ""}. ${e.descLarga || e.desc || r.corto}`.slice(0, 158),
    alternates: { canonical: `${SITE}/directorio/${r.slug}/${e.slug}/` },
    ...(empresaIndexable(e) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function EmpresaPage({ params }) {
  const r = rubroPorSlug(params.rubro);
  const e = await getEmpresa(params.rubro, params.empresa);
  if (!r || !e) notFound();
  const web = e.web ? (e.web.startsWith("http") ? e.web : `https://${e.web}`) : null;
  const otros = (await entradasRubro(r.slug)).filter((x) => x.slug !== e.slug).slice(0, 3);
  const proys = e.proyectosCatalogo || [];
  const portada = e.portada || (e.galeria && e.galeria[0] ? (e.galeria[0].src || e.galeria[0]) : "");
  const schema = {
    "@context": "https://schema.org",
    "@type": e.showroom ? "LocalBusiness" : "Organization",
    name: e.nombre, url: web || `${SITE}/directorio/${r.slug}/${e.slug}/`,
    ...(e.descLarga || e.desc ? { description: e.descLarga || e.desc } : {}),
    ...(e.showroom ? { address: { "@type": "PostalAddress", streetAddress: e.showroom, addressCountry: "AR" } } : {}),
    ...(e.zona ? { areaServed: e.zona } : {}),
    ...(e.telefono ? { telephone: e.telefono } : {}),
    ...(e.fundacion ? { foundingDate: String(e.fundacion) } : {}),
    ...(e.portada || (e.galeria || [])[0] ? { image: e.portada || (e.galeria[0].src || e.galeria[0]) } : {}),
    ...((e.showrooms || []).length ? { department: e.showrooms.map((x) => ({ "@type": "LocalBusiness", name: `${e.nombre} — ${x.nombre}`, address: { "@type": "PostalAddress", streetAddress: x.direccion, addressCountry: "AR" }, ...(x.horarios ? { description: x.horarios } : {}) })) } : {}),
    knowsAbout: e.servicios || [],
  };
  const faqs = [
    [`¿Cómo pido presupuesto a ${e.nombre}?`, `Completá el formulario "Pedir presupuesto" de esta página con el tipo de obra, los m² y el plazo. La consulta llega directo a ${e.nombre}${e.whatsapp ? " y también podés escribirles por WhatsApp desde el mismo recuadro" : ""}.`],
    (e.showrooms || []).length > 0 && [`¿Dónde están los showrooms de ${e.nombre}?`, e.showrooms.map((x) => `${x.nombre}: ${x.direccion}${x.horarios ? ` (${x.horarios})` : ""}`).join(". ") + "."],
    e.mayorista && [`¿${e.nombre} atiende a constructoras y desarrolladoras?`, `Sí. ${e.paraObras || `${e.nombre} vende a obras y desarrolladoras; indicá en el formulario la cantidad de unidades o m² para recibir una cotización por volumen.`}`],
    [`¿Departamentos en Pozo cobra por la consulta?`, "No. El contacto es gratuito para quien consulta; tus datos se comparten solo con la empresa para responderte."],
  ].filter(Boolean);
  const faqSchema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Directorio", item: `${SITE}/directorio/` },
    { "@type": "ListItem", position: 2, name: r.nombre, item: `${SITE}${hrefRubro(r)}` },
    { "@type": "ListItem", position: 3, name: e.nombre },
  ] };
  const datos = [
    ["Rubro", r.nombre],
    e.zona && ["Zona", e.zona],
    e.showroom && !(e.showrooms || []).length && ["Showroom", e.showroom],
    e.fundacion && ["Desde", String(e.fundacion)],
    e.telefono && ["Teléfono", <a key="t" href={`tel:${e.telefono.replace(/[^\d+]/g, "")}`} className="ds-link">{e.telefono}</a>],
    e.horarios && ["Horario de atención", e.horarios],
    e.mayorista && ["Venta a constructoras", "Sí, atiende obras y desarrolladoras"],
    web && ["Web oficial", <a key="w" href={web} target="_blank" rel="noopener nofollow" className="ds-link">{dominio(e.web)}</a>],
    proys.length > 0 && ["En el catálogo", `${proys.length} ${proys.length === 1 ? "proyecto" : "proyectos"}`],
  ].filter(Boolean);

  return (
    <>
      <JsonLd data={[schema, crumbs, faqSchema]} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Directorio", href: "/directorio/" }, { name: r.nombre, href: hrefRubro(r) }, { name: e.nombre }]}
        eyebrow={r.nombre}
        title={e.nombre}
        lead={e.descLarga || e.desc || r.corto}
      >
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <LogoAvatar web={e.web} iniciales={e.iniciales} size={64} />
          <div className="flex flex-wrap gap-2">
            {e.patrocinado && <Badge tone="gold">Destacado · patrocinado</Badge>}
            {e.actualizado && <Badge>Datos de su sitio oficial · actualizado {e.actualizado}</Badge>}
          </div>
        </div>
        {(e.whatsapp || e.telefono) && (
          <div className="mt-5 flex flex-wrap gap-3 lg:hidden">
            <a href="#contacto-empresa" className="ds-btn ds-btn--primary">Pedir presupuesto</a>
            {e.whatsapp && <a href="#contacto-empresa" className="ds-btn" data-cta="whatsapp-empresa-top">WhatsApp</a>}
          </div>
        )}
      </PageHeader>

      {portada && (
        <div className="bg-surface">
          <Container className="pt-8">
            <div className="relative aspect-[16/7] md:aspect-[21/8] overflow-hidden rounded-md border border-outline-variant bg-surface-container">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={portada} alt={`${e.nombre} — imagen principal`} className="absolute inset-0 w-full h-full object-cover" fetchPriority="high" />
            </div>
          </Container>
        </div>
      )}
      {(e.cifras || []).length > 0 && (
        <Container className="pt-8">
          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-outline-variant border border-outline-variant rounded-md overflow-hidden">
            {e.cifras.slice(0, 5).map(([v, l]) => (
              <li key={l} className="bg-white px-5 py-4"><p className="font-headline-sm text-[22px] text-primary leading-tight">{v}</p><p className="text-[12.5px] text-on-surface-variant mt-1">{l}</p></li>
            ))}
          </ul>
        </Container>
      )}

      <Container className="py-12 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div>
            <section aria-labelledby="datos">
              <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Ficha</p>
              <h2 id="datos" className="ds-h2 mt-3">Datos de {e.nombre}</h2>
              <dl className="mt-6 grid sm:grid-cols-2 gap-x-8 gap-y-6">
                {datos.map(([k, v]) => (
                  <div key={k} className="border-t border-outline-variant pt-4">
                    <dt className="ds-eyebrow">{k}</dt>
                    <dd className="text-[15px] text-primary mt-1.5">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {(e.servicios || []).length > 0 && (
              <section aria-labelledby="servicios" className="mt-14">
                <h2 id="servicios" className="ds-h2">Productos y servicios</h2>
                <ul className="mt-5 flex flex-wrap gap-2">{e.servicios.map((x) => <li key={x}><Badge>{x}</Badge></li>)}</ul>
                {e.paraObras && <p className="mt-5 text-[15px] text-on-surface-variant max-w-measure"><strong className="text-primary font-medium">Para obras y desarrolladoras:</strong> {e.paraObras}</p>}
                {e.zona && <p className="mt-3 text-[14px] text-on-surface-variant">Zona de cobertura: {e.zona}</p>}
              </section>
            )}

            {(e.showrooms || []).length > 0 && (
              <section aria-labelledby="showrooms" className="mt-14">
                <h2 id="showrooms" className="ds-h2">Showrooms y puntos de atención</h2>
                <ul className="mt-6 grid sm:grid-cols-2 gap-4">
                  {e.showrooms.map((x) => (
                    <li key={x.nombre} className="rounded-md border border-outline-variant bg-white p-5">
                      <p className="text-[15.5px] text-primary font-medium">{x.nombre}</p>
                      <p className="text-[14px] text-on-surface-variant mt-1">{x.direccion}</p>
                      {x.horarios && <p className="text-[13.5px] text-on-surface-variant mt-2">{x.horarios}</p>}
                      {x.mapa && <a href={x.mapa} target="_blank" rel="noopener nofollow" className="ds-link inline-block mt-3 text-[14px]">Cómo llegar →</a>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {((e.certificaciones || []).length > 0 || (e.obras || []).length > 0) && (
              <section aria-labelledby="respaldo" className="mt-14 grid sm:grid-cols-2 gap-8">
                {(e.certificaciones || []).length > 0 && (
                  <div>
                    <h2 id="respaldo" className="ds-h2">Certificaciones</h2>
                    <ul className="mt-4 space-y-2 text-[15px] text-primary">{e.certificaciones.map((c) => <li key={c} className="border-t border-outline-variant pt-2">{c}</li>)}</ul>
                  </div>
                )}
                {(e.obras || []).length > 0 && (
                  <div>
                    <h2 id={(e.certificaciones || []).length ? "obras" : "respaldo"} className="ds-h2">Obras y clientes</h2>
                    <ul className="mt-4 space-y-2 text-[15px] text-primary">{e.obras.map((c) => <li key={c} className="border-t border-outline-variant pt-2">{c}</li>)}</ul>
                    <p className="text-[12px] text-on-surface-variant mt-3">Según publica la empresa en su sitio.</p>
                  </div>
                )}
              </section>
            )}

            {e.galeria && e.galeria.length > 1 && (
              <section aria-labelledby="galeria" className="mt-14">
                <h2 id="galeria" className="ds-h2">Galería</h2>
                <ul className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-4">
                  {e.galeria.slice(0, 6).map((g, i) => (
                    <li key={i} className="aspect-[4/3] overflow-hidden rounded border border-outline-variant">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={g.src || g} alt={g.alt || `${e.nombre} — imagen ${i + 1}`} loading="lazy" className="w-full h-full object-cover" />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {proys.length > 0 && (
              <section aria-labelledby="proyectos" className="mt-14">
                <h2 id="proyectos" className="ds-h2">Proyectos en pozo relacionados</h2>
                <p className="text-on-surface-variant text-[14.5px] mt-2">Proyectos de nuestro catálogo donde figura {e.nombre}.</p>
                <ul className="mt-5 divide-y divide-outline-variant border-y border-outline-variant">
                  {proys.slice(0, 12).map((p) => (
                    <li key={p.slug}><Link href={`/desarrollos-inmobiliarios/${p.slug}/`} className="flex items-center justify-between py-3.5 text-[15px] text-primary hover:underline underline-offset-4">{p.nombre}<span aria-hidden="true">→</span></Link></li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="faq" className="mt-14">
              <h2 id="faq" className="ds-h2">Preguntas frecuentes</h2>
              <div className="mt-5 divide-y divide-outline-variant border-y border-outline-variant">
                {faqs.map(([q, a]) => (
                  <details key={q} className="group py-4">
                    <summary className="cursor-pointer list-none flex justify-between gap-4 text-[15.5px] text-primary">{q}<span aria-hidden="true" className="transition-transform group-open:rotate-45">+</span></summary>
                    <p className="mt-3 text-[14.5px] text-on-surface-variant max-w-measure">{a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section aria-labelledby="reclamar" className="mt-14 rounded-md border border-dashed border-gold/60 bg-white p-6 md:p-8">
              <p className="text-[12px] uppercase tracking-[0.14em] text-link-gold">Para la empresa</p>
              <h2 id="reclamar" className="ds-h2 mt-2">¿Sos {e.nombre}? Reclamá tu perfil o destacate</h2>
              <p className="text-on-surface-variant text-[14.5px] mt-2 max-w-measure">Actualizá tus datos, sumá fotos de obras y recibí consultas de desarrolladoras y constructoras. Con el perfil destacado aparecés primero en {r.nombre.toLowerCase()} y sumás una campaña para llegar a quienes están armando un proyecto.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={`${URL_DESTACADOS}?rubro=${r.slug}&empresa=${encodeURIComponent(e.nombre)}`} className="ds-btn ds-btn--primary">Ver planes</a>
                <a href={`${hrefRubro(r)}#sumate`} className="ds-btn">Corregir mis datos</a>
              </div>
            </section>

            {otros.length > 0 && (
              <section aria-labelledby="otros" className="mt-14">
                <h2 id="otros" className="ds-h2">Otras empresas de {r.nombre.toLowerCase()}</h2>
                <ResultsGrid className="mt-6">
                  {otros.map((o) => (
                    <li key={o.slug}>
                      <ListingCard variant="entity" href={o.href} media={<LogoAvatar web={o.web} iniciales={o.iniciales} size={48} />}
                        title={o.nombre} subtitle={o.zona || null} meta={(o.servicios || []).slice(0, 2).map((s) => ({ label: s }))} cta="Ver" />
                    </li>
                  ))}
                </ResultsGrid>
                <p className="mt-6"><Link href={hrefRubro(r)} className="ds-link">Ver todo el directorio de {r.nombre.toLowerCase()} →</Link></p>
              </section>
            )}
          </div>

          <aside id="contacto-empresa-box" className="lg:sticky lg:top-24 self-start rounded-md border border-outline-variant bg-white p-6 md:p-7 scroll-mt-24" aria-labelledby="contacto-empresa">
            <h2 id="contacto-empresa" className="scroll-mt-28 font-headline-sm text-[21px] text-primary">Contactar a {e.nombre}</h2>
            <p className="text-[13.5px] text-on-surface-variant mt-1.5">{e.whatsapp ? "Pedí presupuesto con los datos de tu obra o escribiles por WhatsApp." : "Pedí presupuesto o información para tu obra. Tu consulta llega a la empresa."}</p>
            <FormLeadEmpresa rubro={r.slug} empresa={e.slug} nombreEmpresa={e.nombre} whatsapp={e.whatsapp || ""} />
          </aside>
        </div>
        <p className="text-[12.5px] text-on-surface-variant mt-16 max-w-measure">{e.actualizado ? `Última verificación: ${e.actualizado}. ` : ""}Datos de fuentes públicas{e.fuente ? ` (${e.fuente})` : ""}. Departamentos en Pozo es un directorio independiente: verificá condiciones, precios y disponibilidad con la empresa antes de contratar.</p>
      </Container>
    </>
  );
}
