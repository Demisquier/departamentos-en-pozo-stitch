// /directorio/ — Hub del directorio B2B del ecosistema del pozo, por rubro. Solo datos reales:
// los rubros todavía sin empresas cargadas muestran un CTA "Sumá tu empresa".
import Link from "next/link";
import Container from "../_ui/Container";
import JsonLd from "../_ui/JsonLd";
import Breadcrumb from "../_ui/Breadcrumb";
import Faq from "../_ui/Faq";
import { SITE } from "../../lib/constants";
import { resumenRubros, RUBROS } from "../../lib/directorio";
import FormDirectorio from "./FormDirectorio";

export const metadata = {
  title: { absolute: "Directorio del real estate en pozo: desarrolladoras, inmobiliarias y proveedores | Departamentos en Pozo" },
  description: "Directorio de empresas del ecosistema de departamentos en pozo en CABA y GBA: desarrolladoras, inmobiliarias que comercializan pozo, corralones y proveedores de obra. Filtrá por zona.",
  alternates: { canonical: `${SITE}/directorio/` },
};

const FAQ = [
  ["¿Cómo se arma el directorio?", "Con empresas reales que aparecen en nuestro catálogo de proyectos en pozo o que relevamos de fuentes públicas. No inventamos fichas: si un rubro todavía no tiene empresas, lo decimos."],
  ["¿Tiene costo aparecer?", "No. Aparecer es gratis. Ofrecemos además hasta 3 espacios destacados por rubro, siempre etiquetados como patrocinados."],
  ["¿El orden se puede comprar?", "No. El orden del listado es por relevancia (proyectos en el catálogo y datos completos). Lo pago solo ocupa los espacios marcados como «Destacado · patrocinado»."],
  ["¿Cómo corrijo los datos de mi empresa?", "Completá el formulario de esta página eligiendo «Corregir mis datos» y lo revisamos en 48 h hábiles."],
];

export default async function DirectorioHub() {
  const rubros = await resumenRubros();
  const total = rubros.reduce((a, r) => a + r.n, 0);
  const schema = {
    "@context": "https://schema.org", "@type": "CollectionPage", name: "Directorio del real estate en pozo", url: `${SITE}/directorio/`,
    hasPart: rubros.filter((r) => r.n > 0).map((r) => ({ "@type": "CollectionPage", name: r.nombre, url: `${SITE}/directorio/${r.slug}/` })),
  };
  return (
    <main>
      <JsonLd data={schema} />
      <section className="bg-[#0C1A36] text-white">
        <Container className="py-12 md:py-14">
          <Breadcrumb tone="dark" className="mb-4" items={[{ name: "Inicio", href: "/" }, { name: "Directorio" }]} />
          <p className="text-[12px] font-label-caps uppercase tracking-[0.18em] text-[#C9A04A]">Directorio B2B</p>
          <h1 className="font-headline-md text-headline-md md:text-display-lg leading-tight mt-2 max-w-3xl">El ecosistema del pozo, por rubro</h1>
          <p className="text-[17px] text-white/80 mt-4 max-w-2xl">{total.toLocaleString("es-AR")} empresas reales de CABA y GBA: quién desarrolla, quién comercializa y quién provee. Filtrá por zona y entrá a cada ficha.</p>
        </Container>
      </section>
      <Container className="py-10">
        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {rubros.map((r) => (
            <li key={r.slug}>
              <Link href={`/directorio/${r.slug}/`} className="group flex flex-col h-full rounded-xl border border-outline-variant bg-surface p-5 hover:shadow-lg hover:border-link-gold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold">
                <span className="w-11 h-11 rounded-lg bg-[#0C1A36] text-[#C9A04A] flex items-center justify-center"><span className="material-symbols-outlined" aria-hidden="true">{r.icon}</span></span>
                <h2 className="font-semibold text-primary text-[17px] mt-3">{r.nombre}</h2>
                <p className="text-[13.5px] text-on-surface-variant mt-1 flex-1">{r.corto}</p>
                <p className="mt-3 text-[13px] font-semibold text-primary">{r.n > 0 ? `${r.n} ${r.n === 1 ? "empresa" : "empresas"}` : "Sumá tu empresa"} <span className="text-secondary">→</span></p>
              </Link>
            </li>
          ))}
        </ul>
        <section id="sumate" className="scroll-mt-24 mt-12 rounded-2xl border border-outline-variant p-6 bg-surface">
          <h2 className="font-headline-sm text-headline-sm text-primary">¿Tu empresa no está? ¿Querés destacarla?</h2>
          <p className="text-on-surface-variant text-[15px] mt-1 mb-5">Aparecer es gratis. También hay hasta 3 espacios destacados por rubro, siempre etiquetados como patrocinados.</p>
          <FormDirectorio rubros={RUBROS} />
        </section>
        <Faq items={FAQ} title="Preguntas frecuentes" />
      </Container>
    </main>
  );
}
