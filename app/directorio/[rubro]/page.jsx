// /directorio/[rubro]/ — Listado visual de un rubro con filtros (zona, nombre, orden) y espacios
// patrocinados etiquetados. Los rubros que ya tenían página propia (desarrolladoras, inmobiliarias,
// corralones) siguen funcionando en su URL histórica y esta página apunta su canonical ahí para no
// competir en Google con ella.
import { notFound } from "next/navigation";
import Link from "next/link";
import Container from "../../_ui/Container";
import JsonLd from "../../_ui/JsonLd";
import Breadcrumb from "../../_ui/Breadcrumb";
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
      <section className="bg-[#0C1A36] text-white">
        <Container className="py-10 md:py-12">
          <Breadcrumb tone="dark" className="mb-4" items={[{ name: "Inicio", href: "/" }, { name: "Directorio", href: "/directorio/" }, { name: r.nombre }]} />
          <p className="text-[12px] font-label-caps uppercase tracking-[0.18em] text-[#C9A04A] flex items-center gap-2"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">{r.icon}</span>Directorio</p>
          <h1 className="font-headline-md text-headline-md md:text-display-lg leading-tight mt-2">{r.nombre}</h1>
          <p className="text-[16px] text-white/80 mt-3 max-w-2xl">{r.corto}{entradas.length ? ` ${entradas.length} empresas.` : ""}</p>
          {r.legacy && <p className="text-[13px] text-white/60 mt-2">También podés ver la <Link href={r.legacy} className="underline text-white">guía completa de {r.nombre.toLowerCase()}</Link>.</p>}
        </Container>
      </section>
      <Container className="py-8">
        {entradas.length ? (
          <ListadoDirectorio entradas={entradas} zonas={zonas} rubroNombre={r.nombre} />
        ) : (
          <div className="rounded-2xl border border-dashed border-outline-variant p-8 text-center bg-surface">
            <span className="material-symbols-outlined text-[40px] text-link-gold" aria-hidden="true">{r.icon}</span>
            <h2 className="font-headline-sm text-headline-sm text-primary mt-2">Estamos armando este rubro</h2>
            <p className="text-on-surface-variant mt-2 max-w-xl mx-auto">Todavía no publicamos {r.nombre.toLowerCase()} porque solo sumamos empresas verificadas. Si la tuya trabaja con desarrolladoras de CABA o GBA, sumala gratis.</p>
            <a href="#sumate" className="inline-block mt-5 rounded-lg bg-[#C9A04A] text-[#0C1A36] px-6 py-3 font-semibold">Sumá tu empresa</a>
          </div>
        )}
        <section id="sumate" className="scroll-mt-24 mt-12 rounded-2xl border border-outline-variant p-6 bg-surface">
          <h2 className="font-headline-sm text-headline-sm text-primary">Quiero aparecer o destacar mi empresa</h2>
          <p className="text-on-surface-variant text-[15px] mt-1 mb-5">Aparecer es gratis. Hay hasta 3 espacios destacados por rubro, siempre etiquetados como patrocinados.</p>
          <FormDirectorio rubro={r.slug} rubros={RUBROS} />
        </section>
        <Faq items={faq} title="Preguntas frecuentes" />
        <nav aria-label="Otros rubros del directorio" className="mt-12">
          <h2 className="font-semibold text-primary text-[17px] mb-3">Otros rubros</h2>
          <ul className="flex flex-wrap gap-2">
            {otros.map((x) => <li key={x.slug}><Link href={`/directorio/${x.slug}/`} className="inline-block text-[13px] px-3 py-1.5 rounded-full border border-outline-variant text-primary hover:border-primary">{x.nombre}</Link></li>)}
          </ul>
        </nav>
      </Container>
    </main>
  );
}
