// /credito-hipotecario-para-comprar-en-pozo/ — Landing informativa sobre la línea de crédito
// hipotecario UVA del Banco Ciudad para comprar departamentos en pozo (hipoteca divisible).
// Fuentes: micrositio oficial del banco + notas de prensa (nov-2026). Las condiciones cambian:
// siempre remitimos a confirmar en el banco. No es asesoramiento financiero.
import Link from "next/link";
import Container from "../_ui/Container";
import PageHeaderDS from "../_ui/PageHeader";
import JsonLd from "../_ui/JsonLd";
import Faq from "../_ui/Faq";
import AlertaCTA from "../_ui/AlertaCTA";
import { SITE } from "../../lib/wp";

export const revalidate = 86400;
const URL = `${SITE}/credito-hipotecario-para-comprar-en-pozo/`;
const BANCO = "https://bancociudad.com.ar/institucional/micrositio/Hipotecarios_DepartamentosPozo";

export const metadata = {
  title: { absolute: "Crédito Hipotecario para Comprar en Pozo: cómo funciona (2026)" },
  description:
    "La línea UVA del Banco Ciudad para comprar departamentos en pozo en CABA: cuánto financia, plazos, cómo se desembolsa durante la obra, requisitos y qué…",
  alternates: { canonical: URL },
};

const FAQ = [
  ["¿Se puede comprar un departamento en pozo con crédito hipotecario?", "Sí. Desde fines de 2026 el Banco Ciudad ofrece una línea UVA para comprar en pozo en CABA mediante hipoteca divisible: el banco financia una parte y la desembolsa a medida que avanza la obra. Solo aplica a proyectos que el banco aprobó previamente."],
  ["¿Cuánto financia el Banco Ciudad para comprar en pozo?", "Según el micrositio del banco, hasta el 75% del valor del departamento, con un tope de $300 millones y plazos de 10, 15 o 20 años. Algunas notas de prensa mencionan otros topes y plazos, por eso conviene confirmar las condiciones vigentes directamente con el banco."],
  ["¿Qué tasa tiene?", "Las notas de prensa coinciden en una tasa fija de alrededor del 9,5% nominal anual más ajuste por UVA. La tasa exacta depende del perfil del cliente y de las condiciones vigentes al momento de pedirlo."],
  ["¿Sirve para cualquier proyecto en pozo?", "No. El proyecto tiene que estar aprobado por el banco (la desarrolladora presenta el emprendimiento para que sea elegible). Antes de reservar, preguntale a quien comercializa si el proyecto califica para la línea del Banco Ciudad."],
  ["¿Qué requisitos piden?", "Ser mayor de 18 años, que el crédito termine antes de los 70 años, que sea vivienda única y permanente y que la cuota no supere una parte de los ingresos (la prensa menciona alrededor del 22%). En relación de dependencia suele pedirse cobrar el sueldo en el banco."],
  ["¿Conviene más que pagar en cuotas a la desarrolladora?", "Depende del caso. Las cuotas con la desarrolladora suelen ajustar por CAC durante la obra; el crédito ajusta por UVA y alarga el plazo. Compará el costo total y el riesgo de cada esquema con tu contador antes de decidir."],
];

export default function CreditoPozoPage() {
  const schema = [
    {
      "@context": "https://schema.org", "@type": "Article",
      headline: "Crédito hipotecario para comprar en pozo: cómo funciona",
      author: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE },
      publisher: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE },
      dateModified: "2026-12-01", mainEntityOfPage: URL,
    },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return (
    <>
    <PageHeaderDS py="pt-8 pb-10 md:pt-10 md:pb-14" className="max-w-4xl">
        <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Financiación · actualizado dic 2026</p>
        <h1 className="ds-title mt-4">Crédito hipotecario para comprar en pozo</h1>
    </PageHeaderDS>
    <Container as="main" className="py-10 md:py-12 max-w-4xl">
      <JsonLd data={schema} />

      <div id="respuesta" className="mt-6 border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl">
        <p className="text-body-lg text-primary">
          <strong>Respuesta rápida:</strong> el Banco Ciudad tiene una línea de crédito hipotecario UVA para comprar
          departamentos en pozo en CABA. Según el banco, financia <strong>hasta el 75%</strong> del valor, con un tope de
          <strong> $300 millones</strong> y plazos de <strong>10, 15 o 20 años</strong>, y desembolsa a medida que avanza la
          obra. Solo aplica a proyectos aprobados por el banco.
        </p>
      </div>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-10 mb-3">Cómo funciona la hipoteca divisible en pozo</h2>
      <ol className="list-decimal pl-5 space-y-2 text-body-md text-on-surface-variant">
        <li>La desarrolladora presenta el proyecto al banco y, si lo aprueba, el emprendimiento queda habilitado para la línea.</li>
        <li>Vos pagás el anticipo (la parte que no financia el banco, en general el 25%).</li>
        <li>El banco desembolsa el crédito por etapas, contra certificados de avance de obra.</li>
        <li>Al escriturar, la hipoteca queda sobre tu unidad (por eso se llama divisible: el edificio se divide en hipotecas por unidad).</li>
      </ol>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-10 mb-3">Condiciones informadas</h2>
      <div className="overflow-x-auto border border-outline-variant rounded-xl">
        <table className="w-full text-[14px]">
          <tbody>
            {[
              ["Financiación", "Hasta el 75% del valor del departamento"],
              ["Monto máximo", "Hasta $300 millones (micrositio del banco; la prensa mencionó $200 millones al lanzamiento)"],
              ["Plazo", "10, 15 o 20 años (micrositio del banco)"],
              ["Tasa", "Fija, alrededor del 9,5% TNA + UVA (según prensa)"],
              ["Destino", "Vivienda única y permanente, en proyectos aprobados por el banco"],
              ["Relación cuota-ingreso", "Alrededor del 22% de los ingresos netos (según prensa)"],
            ].map(([k, v]) => (
              <tr key={k} className="border-t first:border-t-0 border-outline-variant">
                <td className="px-3 py-2 font-medium text-primary whitespace-nowrap">{k}</td>
                <td className="px-3 py-2 text-on-surface-variant">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[12.5px] text-on-surface-variant mt-2">
        Condiciones informadas a diciembre de 2026. Pueden cambiar: confirmalas en el{" "}
        <a href={BANCO} target="_blank" rel="noopener nofollow" className="underline">micrositio del Banco Ciudad</a> antes de decidir.
        Información general, no constituye asesoramiento financiero.
      </p>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-10 mb-3">Antes de reservar, preguntá esto</h2>
      <ul className="list-disc pl-5 space-y-2 text-body-md text-on-surface-variant">
        <li>¿El proyecto está aprobado para la línea en pozo del Banco Ciudad?</li>
        <li>¿Qué parte se paga con anticipo y qué parte financia el banco, y en qué momentos se desembolsa?</li>
        <li>¿Cómo se combina con el plan de cuotas de la desarrolladora (CAC) si no calificás o si el crédito tarda?</li>
        <li>¿Cuál es la fecha de entrega comprometida y qué pasa si la obra se atrasa?</li>
      </ul>

      <div className="mt-10 grid md:grid-cols-3 gap-4">
        {[
          ["Proyectos en pozo en CABA", "/desarrollos-inmobiliarios/", "Filtrá por barrio, precio y entrega"],
          ["Departamentos en pozo en cuotas", "/departamentos-en-pozo-en-cuotas/", "Anticipo + cuotas con la desarrolladora"],
          ["Pozo vs. crédito hipotecario UVA", "/pozo-vs-credito-hipotecario-uva-2026/", "Qué conviene según tu caso"],
        ].map(([t, h, d]) => (
          <Link key={h} href={h} className="block rounded-xl border border-outline-variant p-4 hover:border-link-gold">
            <p className="font-semibold text-primary">{t} →</p><p className="text-[13px] text-on-surface-variant mt-1">{d}</p>
          </Link>
        ))}
      </div>

      <Faq items={FAQ} title="Preguntas frecuentes" />
      <div className="mt-12"><AlertaCTA fuente="credito-pozo" /></div>
    </Container>
    </>
  );
}
