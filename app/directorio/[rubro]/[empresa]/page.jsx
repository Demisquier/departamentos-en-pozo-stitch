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
  const schema = {
    "@context": "https://schema.org",
    "@type": e.showroom ? "LocalBusiness" : "Organization",
    name: e.nombre, url: web || `${SITE}/directorio/${r.slug}/${e.slug}/`,
    ...(e.descLarga || e.desc ? { description: e.descLarga || e.desc } : {}),
    ...(e.showroom ? { address: { "@type": "PostalAddress", streetAddress: e.showroom, addressCountry: "AR" } } : {}),
    ...(e.zona ? { areaServed: e.zona } : {}),
    knowsAbout: e.servicios || [],
  };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Directorio", item: `${SITE}/directorio/` },
    { "@type": "ListItem", position: 2, name: r.nombre, item: `${SITE}${hrefRubro(r)}` },
    { "@type": "ListItem", position: 3, name: e.nombre },
  ] };
  const datos = [
    ["Rubro", r.nombre],
    e.zona && ["Zona", e.zona],
    e.showroom && ["Showroom", e.showroom],
    e.mayorista && ["Venta a constructoras", "Sí, atiende obras y desarrolladoras"],
    web && ["Web oficial", <a key="w" href={web} target="_blank" rel="noopener nofollow" className="ds-link">{dominio(e.web)}</a>],
    proys.length > 0 && ["En el catálogo", `${proys.length} ${proys.length === 1 ? "proyecto" : "proyectos"}`],
  ].filter(Boolean);

  return (
    <>
      <JsonLd data={[schema, crumbs]} />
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
            {(e.servicios || []).slice(0, 4).map((s) => <Badge key={s}>{s}</Badge>)}
          </div>
        </div>
      </PageHeader>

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

            {e.patrocinado && e.galeria && e.galeria.length > 0 && (
              <section aria-labelledby="galeria" className="mt-14">
                <h2 id="galeria" className="ds-h2">Obras y productos</h2>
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

          <aside className="lg:sticky lg:top-24 self-start rounded-md border border-outline-variant bg-white p-6 md:p-7" aria-labelledby="contacto-empresa">
            <h2 id="contacto-empresa" className="font-headline-sm text-[21px] text-primary">Contactar a {e.nombre}</h2>
            <p className="text-[13.5px] text-on-surface-variant mt-1.5">Pedí presupuesto o información para tu obra. Respondemos o derivamos tu consulta en 48 h hábiles.</p>
            <FormLeadEmpresa rubro={r.slug} empresa={e.slug} nombreEmpresa={e.nombre} />
          </aside>
        </div>
        <p className="text-[12.5px] text-on-surface-variant mt-16 max-w-measure">Datos de fuentes públicas{e.fuente ? ` (${e.fuente})` : ""}. Departamentos en Pozo es un directorio independiente: verificá condiciones, precios y disponibilidad con la empresa antes de contratar.</p>
      </Container>
    </>
  );
}
