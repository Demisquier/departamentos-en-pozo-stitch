// /directorio/ — Hub del directorio B2B del ecosistema del pozo, por rubro. Solo datos reales:
// los rubros todavía sin empresas cargadas muestran un CTA "Sumá tu empresa".
import Link from "next/link";
import Container from "../_ui/Container";
import JsonLd from "../_ui/JsonLd";
import { PageHeader } from "../_ui/ds";
import Faq from "../_ui/Faq";
import { SITE } from "../../lib/constants";
import { resumenRubros, RUBROS, hrefRubro, URL_DESTACADOS } from "../../lib/directorio";
import FormDirectorio from "./FormDirectorio";

export const metadata = {
  title: { absolute: "Directorio del real estate en pozo | Departamentos en Pozo" },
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
    hasPart: rubros.filter((r) => r.n > 0).map((r) => ({ "@type": "CollectionPage", name: r.nombre, url: `${SITE}${hrefRubro(r)}` })),
  };
  return (
    <div>
      <JsonLd data={schema} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Directorio" }]}
        eyebrow="Directorio B2B"
        title="El ecosistema del pozo, por rubro"
        lead={`${total.toLocaleString("es-AR")} empresas reales: quién desarrolla, quién construye, quién proyecta, quién comercializa y quién provee. Filtrá por zona y entrá a cada ficha.`}
      />
      <Container className="py-12 md:py-16">
        <section aria-labelledby="para-obra" className="mb-14">
          <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Para constructoras y desarrolladoras</p>
          <h2 id="para-obra" className="ds-h2 mt-3">Lo que más se busca para una obra</h2>
          <ul className="mt-6 grid md:grid-cols-3 gap-6">
            {[
              ["pisos-y-revestimientos", "Pisos y revestimientos", "Madera, porcelanato, cerámicos, vinílicos/SPC y deck. Fabricantes y proveedores que venden a obra."],
              ["constructoras", "Constructoras", "Empresas con obra residencial identificable en CABA y GBA."],
              ["proveedores-de-obra", "Proveedores de obra", "Sanitarios, grifería, aberturas, seco, cemento, acero y ascensores."],
            ].map(([slug, t, d]) => {
              const r = rubros.find((x) => x.slug === slug);
              return (
                <li key={slug}>
                  <Link href={`/directorio/${slug}/`} className="ds-card group p-6 md:p-7 h-full border-gold/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                    <span className="ds-card__title">{t}</span>
                    <span className="block text-[13.5px] leading-relaxed text-on-surface-variant mt-2 flex-1">{d}</span>
                    <span className="mt-6 pt-4 border-t border-surface-container flex items-center justify-between text-[13px] text-primary"><span>{r && r.n ? `${r.n} empresas` : "Ver"}</span><span className="ds-card__cta">→</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        <h2 className="ds-eyebrow mb-6">Todos los rubros</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {rubros.map((r) => (
            <li key={r.slug}>
              <Link href={hrefRubro(r)} className="ds-card group p-6 md:p-7 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                <span className="w-11 h-11 rounded border border-outline-variant text-gold flex items-center justify-center"><span className="material-symbols-outlined" aria-hidden="true">{r.icon}</span></span>
                <h2 className="ds-card__title mt-5">{r.nombre}</h2>
                <p className="text-[13.5px] leading-relaxed text-on-surface-variant mt-2 flex-1">{r.corto}</p>
                <p className="mt-6 pt-4 border-t border-surface-container flex items-center justify-between text-[13px] text-primary"><span>{r.n > 0 ? `${r.n} ${r.n === 1 ? "empresa" : "empresas"}` : "Sumá tu empresa"}</span><span className="ds-card__cta">Ver →</span></p>
              </Link>
            </li>
          ))}
        </ul>
        <section id="sumate" className="scroll-mt-24 mt-20 md:mt-24 rounded-md border border-outline-variant p-6 md:p-10 bg-white">
          <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Para empresas</p>
          <h2 className="ds-h2 mt-3">¿Tu empresa no está? ¿Querés destacarla?</h2>
          <p className="text-on-surface-variant text-[15px] mt-2 mb-8 max-w-measure">Aparecer es gratis. También hay hasta 3 espacios destacados por rubro, siempre etiquetados como patrocinados.</p>
          <FormDirectorio rubros={RUBROS} />
          <p className="text-[13.5px] text-on-surface-variant mt-6">¿Querés ver cómo funcionan los espacios destacados? <a href={URL_DESTACADOS} className="ds-link">Planes para directorios</a>.</p>
        </section>
        <Faq items={FAQ} title="Preguntas frecuentes" />
      </Container>
    </div>
  );
}
