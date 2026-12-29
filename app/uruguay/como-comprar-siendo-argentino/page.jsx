// /uruguay/como-comprar-siendo-argentino/ — Guía paso a paso para el inversor argentino.
import Link from "next/link";
import Container from "../../_ui/Container";
import PageHeaderDS from "../../_ui/PageHeader";
import JsonLd from "../../_ui/JsonLd";
import Faq from "../../_ui/Faq";
import { NavUY, AvisoUY, GridUY } from "../_ui";
import { proyectosUY, ordenar, stats, usd, SITE } from "../../../lib/uruguay";

export const metadata = {
  title: { absolute: "Cómo comprar un departamento en Uruguay siendo argentino (guía 2026)" },
  description: "Paso a paso para comprar en pozo en Montevideo o Punta del Este desde Argentina: escribano, boleto, formas de pago, ITP, gastos, Vivienda Promovida, Bienes Personales y doble imposición.",
  alternates: { canonical: `${SITE}/uruguay/como-comprar-siendo-argentino/` },
};

const F = {
  ext: "https://abogados.com.ar/adquisicion-de-un-inmueble-en-uruguay/32011",
  itp: "https://www.gub.uy/direccion-general-impositiva/comunicacion/publicaciones/impuesto-trasmisiones-patrimoniales-itp",
  pago: "https://kopelsanchez.com/formato-de-pago",
  cdi: "https://www.impo.com.uy/bases/leyes-internacional/19032-2012",
  renta: "https://cdn1.infocasas.com.uy/web/68c2ec6dd477f_informe-rentabilidad-anual-montevideo.pdf",
};

export default function ComoComprar() {
  const baratos = ordenar(proyectosUY().filter((p) => p.precioDesde)).slice(0, 6);
  const s = stats(proyectosUY());
  const pasos = [
    ["Elegí el proyecto y reservá", "Compará barrio, precio de entrada, fecha de entrega y si es Vivienda Promovida. La reserva suele ser un porcentaje bajo del precio y se firma con la desarrolladora."],
    ["Firmá el boleto o compromiso de compraventa", "En pozo se firma un boleto con el plan de pagos; la escritura llega con la entrega. Podés hacerlo a distancia con un poder otorgado en Argentina (apostillado)."],
    ["Pagá durante la obra", "Los esquemas típicos combinan reserva, cuotas durante la obra y un saldo a la entrega. Por ejemplo, una desarrolladora publica 10% de reserva, 10% en obra y 80% a la ocupación (financiable con crédito hipotecario)."],
    ["Escriturá con escribano uruguayo", "El escribano retiene el ITP (2% comprador y 2% vendedor sobre el valor de Catastro; exonerado en la primera venta de Vivienda Promovida). Sumá honorarios y gastos registrales: estimá 5–7% del precio si no hay exoneración."],
    ["Alquilá y declaralo en los dos países", "Con contrato de 12 meses o más podés acceder a la exoneración de renta de Vivienda Promovida. En Argentina, si seguís siendo residente fiscal, el inmueble va a Bienes Personales y el alquiler a Ganancias, con el convenio para evitar la doble imposición."],
  ];
  const faq = [
    ["¿Necesito residencia uruguaya para comprar?", "No. Uruguay no restringe la compra de inmuebles a extranjeros."],
    ["¿Puedo comprar sin viajar?", "Sí, con un poder a favor de alguien en Uruguay (por ejemplo, el escribano). Conviene viajar al menos a la firma del boleto o de la escritura si podés."],
    ["¿Cuánto rinde alquilar en Montevideo?", "Los informes de mercado estiman una rentabilidad bruta cercana al 6% anual (rango orientativo 5–7%), con diferencias por barrio."],
    ["¿Qué pasa con la doble imposición?", "Argentina y Uruguay tienen un convenio vigente desde 2013 que define qué país grava cada renta y permite computar lo pagado en Uruguay. Consultalo con un contador para tu caso."],
  ];
  return (
    <>
    <PageHeaderDS py="pt-8 pb-10 md:pt-10 md:pb-14">
      <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Guía · Uruguay</p>
      <h1 className="ds-title mt-4">Cómo comprar un departamento en Uruguay siendo argentino</h1>
    </PageHeaderDS>
    <Container as="main" className="py-10 md:py-12">
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": "HowTo", name: "Cómo comprar un departamento en pozo en Uruguay siendo argentino", step: pasos.map(([n, t], i) => ({ "@type": "HowToStep", position: i + 1, name: n, text: t })) },
        { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      ]} />
      <div className="mb-8"><NavUY actual="/uruguay/como-comprar-siendo-argentino/" /></div>
      <div className="max-w-3xl leading-relaxed">
        <div className="border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl">
          Un argentino puede comprar en Uruguay sin restricciones y a distancia (<a className="underline" href={F.ext} target="_blank" rel="noopener">fuente</a>). En pozo, hoy hay {s.n} proyectos relevados{s.min ? <> con precios desde {usd(s.min)}</> : null}. Lo que más cambia el negocio: si el proyecto es <Link className="underline" href="/uruguay/vivienda-promovida/">Vivienda Promovida</Link> y cómo vas a declarar el alquiler en Argentina.
        </div>
        <ol className="mt-8 space-y-5">
          {pasos.map(([n, t], i) => (
            <li key={n} className="flex gap-4"><span className="shrink-0 w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-semibold">{i + 1}</span><div><h2 className="font-semibold text-primary text-[18px]">{n}</h2><p className="text-on-surface-variant mt-1">{t}</p></div></li>
          ))}
        </ol>
        <p className="mt-6 text-[13px] text-on-surface-variant">Fuentes: <a className="underline" href={F.itp} target="_blank" rel="noopener">DGI (ITP)</a> · <a className="underline" href={F.pago} target="_blank" rel="noopener">esquema de pago publicado por Kopel Sánchez</a> · <a className="underline" href={F.cdi} target="_blank" rel="noopener">Convenio Argentina–Uruguay (Ley 19.032)</a> · <a className="underline" href={F.renta} target="_blank" rel="noopener">informe de rentabilidad Montevideo</a>.</p>
      </div>
      <h2 className="font-headline-sm text-headline-sm text-primary mt-12 mb-5">Los proyectos con precio de entrada más bajo</h2>
      <GridUY items={baratos} />
      <Faq items={faq} title="Preguntas frecuentes" />
      <AvisoUY />
    </Container>
    </>
  );
}
