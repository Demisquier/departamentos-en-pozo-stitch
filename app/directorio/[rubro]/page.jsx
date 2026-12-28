// /directorio/[rubro]/ — Listado visual de un rubro con filtros (zona, nombre, orden) y espacios
// patrocinados etiquetados. Los rubros que ya tenían página propia (desarrolladoras, inmobiliarias,
// corralones) siguen funcionando en su URL histórica y esta página apunta su canonical ahí para no
// competir en Google con ella.
import { notFound } from "next/navigation";
import Link from "next/link";
import Container from "../../_ui/Container";
import JsonLd from "../../_ui/JsonLd";
import { PageHeader } from "../../_ui/ds";
import Faq from "../../_ui/Faq";
import { SITE } from "../../../lib/constants";
import { RUBROS, rubroPorSlug, entradasRubro, zonasDe } from "../../../lib/directorio";
import ListadoDirectorio from "../ListadoDirectorio";
import FormDirectorio from "../FormDirectorio";

export const dynamicParams = false;
export function generateStaticParams() { return RUBROS.map((r) => ({ rubro: r.slug })); }

export async function generateMetadata({ params }) {
  const r = rubroPorSlug(params.rubro);
  if (!r) return {};
  const n = (await entradasRubro(r.slug)).length;
  return {
    title: { absolute: `${r.nombre}${n ? ` (${n})` : ""}: directorio para proyectos en pozo | Departamentos en Pozo` },
    description: `${r.corto} Directorio con filtros por zona${n ? `: ${n} empresas` : ""}. Sumá o destacá tu empresa.`,
    alternates: { canonical: r.legacy ? `${SITE}${r.legacy}` : `${SITE}/directorio/${r.slug}/` },
    ...(n ? {} : { robots: { index: false, follow: true } }),
  };
}

function faqDe(r, n) {
  return [
    [`¿Cómo se elige qué ${r.nombre.toLowerCase()} aparecen?`, n ? "Son empresas reales: aparecen en nuestro catálogo de proyectos en pozo o las relevamos de fuentes públicas. El orden es por relevancia, no se vende." : "Todavía estamos armando este rubro con empresas verificadas. Si tu empresa encaja, sumala con el formulario."],
    ["¿Qué significa «Destacado · patrocinado»?", "Es un espacio pago (máximo 3 por rubro) que siempre va etiquetado. No cambia el orden del resto del listado."],
    ["¿Cómo aparezco o corrijo mis datos?", "Con el formulario de esta página. Lo revisamos en 48 h hábiles. Aparecer es gratis."],
  ];
}

export default async function RubroPage({ params }) {
  const r = rubroPorSlug(params.rubro);
  if (!r) notFound();
  const entradas = await entradasRubro(r.slug);
  const zonas = zonasDe(entradas);
  const otros = RUBROS.filter((x) => x.slug !== r.slug);
  const itemList = entradas.length ? {
    "@context": "https://schema.org", "@type": "ItemList", name: r.nombre, numberOfItems: entradas.length,
    itemListElement: entradas.slice(0, 50).map((e, i) => ({ "@type": "ListItem", position: i + 1, name: e.nombre, ...(e.href ? { url: `${SITE}${e.href}` } : e.web ? { url: e.web } : {}) })),
  } : null;
  const faq = faqDe(r, entradas.length);
  const faqSchema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <main>
      <JsonLd data={[itemList, faqSchema].filter(Boolean)} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Directorio", href: "/directorio/" }, { name: r.nombre }]}
        eyebrow="Directorio"
        title={r.nombre}
        lead={`${r.corto}${entradas.length ? ` ${entradas.length} empresas.` : ""}`}
      >
        {r.legacy && <p className="text-[14px] text-on-surface-variant mt-3">También podés ver la <Link href={r.legacy} className="ds-link">guía completa de {r.nombre.toLowerCase()}</Link>.</p>}
      </PageHeader>
      <Container className="py-12 md:py-16">
        {entradas.length ? (
          <ListadoDirectorio entradas={entradas} zonas={zonas} rubroNombre={r.nombre} />
        ) : (
          <div className="ds-empty">
            <span className="material-symbols-outlined text-[36px] text-gold" aria-hidden="true">{r.icon}</span>
            <h2 className="ds-h2 mt-3">Estamos armando este rubro</h2>
            <p className="text-on-surface-variant mt-2 max-w-xl mx-auto">Todavía no publicamos {r.nombre.toLowerCase()} porque solo sumamos empresas verificadas. Si la tuya trabaja con desarrolladoras de CABA o GBA, sumala gratis.</p>
            <a href="#sumate" className="ds-btn ds-btn--primary mt-6">Sumá tu empresa</a>
          </div>
        )}
        <section id="sumate" className="scroll-mt-24 mt-20 md:mt-24 rounded-md border border-outline-variant p-6 md:p-10 bg-white">
          <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Para empresas</p>
          <h2 className="ds-h2 mt-3">Quiero aparecer o destacar mi empresa</h2>
          <p className="text-on-surface-variant text-[15px] mt-2 mb-8 max-w-measure">Aparecer es gratis. Hay hasta 3 espacios destacados por rubro, siempre etiquetados como patrocinados.</p>
          <FormDirectorio rubro={r.slug} rubros={RUBROS} />
        </section>
        <Faq items={faq} title="Preguntas frecuentes" />
        <nav aria-label="Otros rubros del directorio" className="mt-20 pt-10 border-t border-outline-variant">
          <h2 className="ds-eyebrow mb-5">Otros rubros</h2>
          <ul className="flex flex-wrap gap-2">
            {otros.map((x) => <li key={x.slug}><Link href={`/directorio/${x.slug}/`} className="inline-block text-[13.5px] px-4 py-2 rounded border border-outline-variant bg-white text-primary hover:border-primary transition-colors">{x.nombre}</Link></li>)}
          </ul>
        </nav>
      </Container>
    </main>
  );
}
