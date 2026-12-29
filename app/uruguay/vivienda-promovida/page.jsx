// /uruguay/vivienda-promovida/ — Guía de la Ley 18.795 con fuentes oficiales + proyectos promovidos.
import Link from "next/link";
import Container from "../../_ui/Container";
import PageHeaderDS from "../../_ui/PageHeader";
import JsonLd from "../../_ui/JsonLd";
import Faq from "../../_ui/Faq";
import { GridUY, NavUY, AvisoUY } from "../_ui";
import { proyectosUY, ordenar, SITE } from "../../../lib/uruguay";

export const metadata = {
  title: { absolute: "Vivienda Promovida en Uruguay (Ley 18.795): guía 2026" },
  description: "Qué exonera la Ley de Vivienda Promovida en Uruguay: ITP en la primera venta, IRPF/IRNR al alquilar (100% o 60%) e Impuesto al Patrimonio, con sus condiciones. Proyectos promovidos en pozo en Montevideo y Punta del Este.",
  alternates: { canonical: `${SITE}/uruguay/vivienda-promovida/` },
};

const F = {
  ley: "https://www.impo.com.uy/bases/leyes/18795-2011/4",
  itp: "https://www.impo.com.uy/bases/decretos/355-2011/10",
  renta: "https://www.impo.com.uy/bases/decretos/355-2011/12",
  d129: "https://www.impo.com.uy/bases/decretos-originales/129-2020",
  mvot: "https://www.gub.uy/presidencia/comunicacion/noticias/ley-vivienda-promovida-sera-modificada-para-favorecer-familias-ingr",
};

export default function ViviendaPromovida() {
  const vp = ordenar(proyectosUY().filter((p) => p.viviendaPromovida === true));
  const faq = [
    ["¿Un argentino no residente puede aprovechar la Vivienda Promovida?", "Sí. Los beneficios son del inmueble y del inversor que alquila: el decreto reglamentario incluye expresamente el IRNR, el impuesto que pagan los no residentes sobre el alquiler."],
    ["¿Se exonera el 100% del impuesto al alquiler?", "Depende. Es 100% si la vivienda está en las zonas definidas por el Ministerio de Vivienda y Economía, o si se alquila con el Fondo de Garantía de Alquileres u otra garantía habilitada; en el resto de los casos es 60%. Aplica durante el año de fin de obra y los 9 siguientes."],
    ["¿Puedo alquilar por temporada (Airbnb) y mantener los beneficios?", "No. Los beneficios por alquiler aplican a vivienda permanente con contratos de 12 meses o más."],
    ["¿Qué pasa con el Impuesto al Patrimonio?", "Queda exonerado durante 10 años, siempre que la vivienda haya estado alquilada al menos 6 meses en cada año."],
    ["¿Va a cambiar la ley?", "En agosto de 2025 el Ministerio de Vivienda anunció cambios (tope de unidades por proyecto, foco en ingresos medios y medio-bajos). Al cierre de 2026 no encontramos el decreto publicado: los proyectos ya declarados mantienen su declaratoria, pero conviene confirmarlo con la desarrolladora y un escribano."],
  ];
  return (
    <>
    <PageHeaderDS py="pt-8 pb-10 md:pt-10 md:pb-14">
        <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Guía · Uruguay</p>
        <h1 className="ds-title mt-4">Vivienda Promovida en Uruguay: qué beneficios tiene de verdad</h1>
    </PageHeaderDS>
    <Container as="main" className="py-10 md:py-12">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />
      <div className="mb-8"><NavUY actual="/uruguay/vivienda-promovida/" /></div>
      <div className="max-w-3xl space-y-5 leading-relaxed text-on-surface">
        <p>La <a className="underline" href={F.ley} target="_blank" rel="noopener">Ley 18.795</a> (2011) creó un régimen de beneficios impositivos para proyectos de vivienda declarados promovidos. Es la razón por la que gran parte de la oferta en pozo de Montevideo se concentra en barrios como Cordón, Centro, Tres Cruces y La Blanqueada. Muchas publicidades lo resumen como &quot;10 años sin impuestos&quot;; la letra fina es más matizada.</p>
        <h2 className="font-headline-sm text-headline-sm text-primary pt-2">Los beneficios, uno por uno</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li><b>ITP en la compra:</b> la primera venta de una vivienda promovida está exonerada del Impuesto a las Transmisiones Patrimoniales para comprador y vendedor (<a className="underline" href={F.itp} target="_blank" rel="noopener">Decreto 355/011, art. 10</a>).</li>
          <li><b>Impuesto a la renta del alquiler (IRPF, IRAE o IRNR):</b> exonerado durante el año de fin de obra y los 9 siguientes. Al <b>100%</b> en zonas definidas o con garantía habilitada (Fondo de Garantía de Alquileres u otras); al <b>60%</b> en el resto (<a className="underline" href={F.renta} target="_blank" rel="noopener">Decreto 355/011, art. 12</a>).</li>
          <li><b>Impuesto al Patrimonio:</b> exonerado durante el mismo período, si la vivienda estuvo alquilada al menos 6 meses en cada año.</li>
          <li><b>Condición clave:</b> alquiler como vivienda permanente con contratos de 12 meses o más. El alquiler temporario no entra.</li>
          <li><b>Monoambientes:</b> desde 2020 se permiten unidades de 25 a 40 m² en proyectos promovidos (<a className="underline" href={F.d129} target="_blank" rel="noopener">Decreto 129/020</a>), por eso hay mucha oferta de monoambientes para renta.</li>
        </ul>
        <h2 className="font-headline-sm text-headline-sm text-primary pt-2">Qué puede cambiar</h2>
        <p>En agosto de 2025 el gobierno <a className="underline" href={F.mvot} target="_blank" rel="noopener">anunció una reforma</a>: tope de 100 unidades por proyecto, foco en familias de ingresos medios y comercialización vía llamados del Ministerio de Vivienda. A diciembre de 2026 no encontramos el decreto publicado. Los proyectos ya declarados mantienen su declaratoria, pero confirmalo siempre antes de reservar.</p>
        <p>¿Sos argentino? Mirá también <Link className="underline" href="/uruguay/como-comprar-siendo-argentino/">cómo se compra en Uruguay y qué impuestos pagás en Argentina</Link>.</p>
      </div>
      <h2 className="font-headline-sm text-headline-sm text-primary mt-12 mb-5">Proyectos de Vivienda Promovida en pozo ({vp.length})</h2>
      <GridUY items={vp} />
      <Faq items={faq} title="Preguntas frecuentes" />
      <AvisoUY />
    </Container>
    </>
  );
}
