// /uruguay/ — Hub: departamentos en pozo en Uruguay para inversores argentinos.
import Link from "next/link";
import { Suspense } from "react";
import BuscadorUY from "./BuscadorUY";
import Container from "../_ui/Container";
import JsonLd from "../_ui/JsonLd";
import Faq from "../_ui/Faq";
import { GridUY, NavUY, AvisoUY } from "./_ui";
import { proyectosUY, ordenar, stats, usd, CIUDADES, SITE, porCiudad, paraBuscador } from "../../lib/uruguay";

export const metadata = {
  title: { absolute: "Departamentos en Pozo en Uruguay: Montevideo y Punta del Este (2026)" },
  description: "Proyectos en pozo en Uruguay para invertir desde Argentina: Montevideo, Punta del Este y Ciudad de la Costa. Vivienda Promovida, precios desde, entrega y contacto directo con la desarrolladora.",
  alternates: { canonical: `${SITE}/uruguay/` },
};

export default function UruguayHub() {
  const todos = ordenar(proyectosUY());
  const s = stats(todos);
  const mvd = stats(porCiudad("montevideo"));
  const faq = [
    ["¿Un argentino puede comprar un departamento en pozo en Uruguay?", "Sí. Uruguay no tiene restricciones para que extranjeros compren inmuebles y la operación puede hacerse a distancia con un poder. Interviene un escribano público uruguayo. Mirá la guía para comprar siendo argentino."],
    ["¿Qué es la Vivienda Promovida?", "Es el régimen de la Ley 18.795 que da beneficios impositivos a proyectos declarados promovidos: exoneración del ITP en la primera venta y, para quien alquila, exoneración de impuestos a la renta (100% o 60% según zona o garantía) y del Impuesto al Patrimonio durante 10 años, con condiciones."],
    ["¿Cuánto cuesta entrar a un proyecto en pozo en Montevideo?", mvd.min ? `Entre los proyectos relevados en Montevideo, el precio de entrada más bajo publicado es ${usd(mvd.min)} y la mediana de los precios "desde" es ${usd(mvd.med)}. Los monoambientes de Vivienda Promovida en barrios céntricos arrancan cerca de USD 90.000–120.000.` : "Depende del barrio y la tipología: mirá cada ficha."],
    ["¿Cómo se paga un departamento en pozo en Uruguay?", "Es habitual una reserva, cuotas durante la obra y un saldo a la entrega, que puede financiarse con crédito hipotecario. Por ejemplo, Kopel Sánchez publica 10% de reserva, 10% durante la obra y 80% a la ocupación. Cada desarrolladora tiene su esquema."],
    ["¿Qué rentabilidad da alquilar en Montevideo?", "Los informes de mercado estiman una rentabilidad bruta de alquiler cercana al 6% anual en Montevideo (rango orientativo 5–7%), con diferencias por barrio."],
  ];
  const schema = [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: "Departamentos en pozo en Uruguay", url: `${SITE}/uruguay/`, about: "Proyectos inmobiliarios en pozo en Uruguay" },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return (
    <Container as="main" className="py-10 md:py-14">
      <JsonLd data={schema} />
      <p className="font-label-caps text-label-caps text-link-gold uppercase tracking-widest">Invertir en Uruguay</p>
      <h1 className="font-headline-md text-headline-md text-primary mt-2">Departamentos en pozo en Uruguay</h1>
      <div className="mt-5 border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl max-w-3xl leading-relaxed">
        Relevamos <b>{s.n} proyectos en pozo y en construcción</b> en Montevideo, Punta del Este y Ciudad de la Costa, {s.vp} de ellos bajo <Link className="underline" href="/uruguay/vivienda-promovida/">Vivienda Promovida</Link>. {s.min ? <>El precio de entrada más bajo publicado es <b>{usd(s.min)}</b>. </> : null}Datos tomados de la web de cada desarrolladora, con contacto directo y sin intermediarios.
      </div>
      

      <h2 className="font-headline-sm text-headline-sm text-primary mt-8 mb-3">Buscá tu proyecto en Uruguay</h2>
      <Suspense fallback={<GridUY items={todos} />}>
        <BuscadorUY items={paraBuscador(todos)} />
      </Suspense>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-12 mb-4">Explorá por ciudad</h2>
      <div className="grid md:grid-cols-3 gap-4 mb-4">
        {Object.entries(CIUDADES).map(([k, c]) => {
          const st = stats(porCiudad(k));
          return (
            <Link key={k} href={`/uruguay/${k}/`} className="rounded-xl border border-outline-variant p-5 hover:border-primary">
              <h2 className="font-semibold text-primary text-[18px]">{c.label}</h2>
              <p className="text-on-surface-variant text-[14px] mt-1">{st.n} proyectos{st.min ? " · desde " + usd(st.min) : ""}</p>
            </Link>
          );
        })}
      </div>


      <div className="grid md:grid-cols-2 gap-5 mt-12">
        <Link href="/uruguay/como-comprar-siendo-argentino/" className="rounded-xl bg-primary text-on-primary p-6 hover:opacity-95">
          <h2 className="font-semibold text-[18px]">Cómo comprar en Uruguay siendo argentino</h2>
          <p className="text-[14px] opacity-80 mt-1">Escribano, ITP, gastos, impuestos en Argentina y doble imposición.</p>
        </Link>
        <Link href="/uruguay/vivienda-promovida/" className="rounded-xl bg-surface-container-low p-6 border border-outline-variant hover:border-primary">
          <h2 className="font-semibold text-primary text-[18px]">Vivienda Promovida: beneficios reales</h2>
          <p className="text-[14px] text-on-surface-variant mt-1">Qué exonera la Ley 18.795, con qué condiciones y qué cambia en 2026.</p>
        </Link>
      </div>

      <Faq items={faq} title="Preguntas frecuentes" />
      <AvisoUY />
    </Container>
  );
}
