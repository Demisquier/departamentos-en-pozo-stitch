// app/_views/EtapaView.jsx — Landing por etapa de obra (pozo puro / entrega inmediata).
// Misma anatomía DS: PageHeader → respuesta rápida → grilla con "Cargar más" → tabla por barrio →
// "Elegí según la etapa" → FAQ (FAQPage) → alerta. /departamentos-en-construccion/ ya existía y se
// conserva tal cual (rankea); estas dos la completan y se enlazan entre sí.
import Link from "next/link";
import Container from "../_ui/Container";
import { PageHeader } from "../_ui/ds";
import JsonLd from "../_ui/JsonLd";
import Faq from "../_ui/Faq";
import AlertaCTA from "../_ui/AlertaCTA";
import EtapaGrid from "./EtapaGrid";
import EtapaNav from "./EtapaNav";
import { SITE } from "../../lib/wp";
import { statsPorBarrio, usd, mesAnio } from "../../lib/statsPozo";

// Orden: sellados > con foto > con precio (fichas más completas arriba).
export const ordenarEtapa = (arr) => [...arr].sort((a, b) =>
  (Number(!!(b.sellos && b.sellos.length)) - Number(!!(a.sellos && a.sellos.length)))
  || (Number(!!b.imagen) - Number(!!a.imagen))
  || (Number(!!b.precioDesde) - Number(!!a.precioDesde)));

// Solo los campos que usa la card (payload liviano al cliente).
const liviano = (i) => ({ slug: i.slug, nombre: i.nombre, barrio: i.barrio, direccion: i.direccion || null, precioDesde: i.precioDesde || null,
  precioM2: i.precioM2 || null, imagen: i.imagen || null, etapa: i.etapa, ambientes: i.ambientes || null, entrega: i.entrega || null,
  desarrolladora: i.desarrolladora || null, sellos: i.sellos || null });

export default function EtapaView({ etapaKey, path, eyebrow, h1, lead, respuesta, items, faq, filtroCatalogo, alerta }) {
  const url = `${SITE}${path}`;
  const lista = ordenarEtapa(items);
  const porBarrio = statsPorBarrio(items, 2).sort((a, b) => b.n - a.n).slice(0, 15);
  const schema = [
    { "@context": "https://schema.org", "@type": "ItemList", name: h1, numberOfItems: lista.length,
      itemListElement: lista.slice(0, 24).map((i, k) => ({ "@type": "ListItem", position: k + 1, url: `${SITE}/desarrollos-inmobiliarios/${i.slug}/`, name: i.nombre })) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return (
    <>
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Proyectos", href: "/desarrollos-inmobiliarios/" }, { name: eyebrow }]}
        eyebrow={`${eyebrow} · ${mesAnio()}`}
        title={h1}
        lead={lead}
      />
      <Container as="main" className="py-10 md:py-12">
        <JsonLd data={schema} />
        <div id="respuesta" className="border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl max-w-4xl">
          <p className="text-body-lg text-primary"><strong>Respuesta rápida:</strong> {respuesta}</p>
        </div>

        <div className="mt-10 mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-headline-sm text-headline-sm text-primary">{lista.length} proyectos</h2>
          {filtroCatalogo && <Link href={`/desarrollos-inmobiliarios/?etapa=${encodeURIComponent(filtroCatalogo)}`} className="text-secondary font-medium hover:underline min-h-[44px] inline-flex items-center">Filtrar por barrio, precio y ambientes →</Link>}
        </div>
        <EtapaGrid items={lista.map(liviano)} />

        {porBarrio.length > 0 && (
          <section className="mt-12">
            <h2 className="font-headline-sm text-headline-sm text-primary mb-3">Por barrio</h2>
            <div className="overflow-x-auto border border-outline-variant rounded-xl max-w-4xl">
              <table className="w-full text-[14px]">
                <thead className="bg-surface-container-low text-on-surface-variant"><tr>{["Barrio", "Proyectos", "Precio desde", "Mediana USD/m²"].map((h) => <th key={h} className="text-left font-medium px-3 py-2 whitespace-nowrap">{h}</th>)}</tr></thead>
                <tbody>{porBarrio.map((f) => (
                  <tr key={f.slug} className="border-t border-outline-variant">
                    <td className="px-3 py-2"><Link href={`/desarrollos-inmobiliarios-en-${f.slug}/`} className="text-primary font-medium hover:underline">{f.label}</Link></td>
                    <td className="px-3 py-2">{f.n}</td><td className="px-3 py-2 whitespace-nowrap">{usd(f.minDesde)}</td><td className="px-3 py-2 whitespace-nowrap">{usd(f.medM2)}</td>
                  </tr>))}</tbody>
              </table>
            </div>
          </section>
        )}

        <EtapaNav actual={etapaKey} className="mt-12" />

        <div className="mt-8 grid md:grid-cols-3 gap-4">
          {[["Índice de precios en pozo", "/indice-precios-pozo/"], ["¿Está caro este m²? Calculadora", "/calculadora-precio-m2/"], ["Ranking de desarrolladoras confiables", "/ranking-desarrolladoras-confiables/"]].map(([t, h]) => (
            <Link key={h} href={h} className="block rounded-md border border-outline-variant p-4 hover:border-secondary font-semibold text-primary min-h-[44px]">{t} →</Link>
          ))}
        </div>

        <Faq items={faq} title="Preguntas frecuentes" />
        <div className="mt-10"><AlertaCTA titulo={alerta} fuente={`etapa-${etapaKey}`} /></div>
      </Container>
    </>
  );
}
