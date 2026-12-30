// /calculadora-precio-m2/ — "¿Está caro este m²?": compara una unidad contra la mediana en pozo del
// barrio (índice propio). Herramienta citable/embebible y puerta de entrada a los listados por barrio.
import Link from "next/link";
import Container from "../_ui/Container";
import { PageHeader } from "../_ui/ds";
import JsonLd from "../_ui/JsonLd";
import Faq from "../_ui/Faq";
import { SITE } from "../../lib/wp";
import { usd } from "../../lib/statsPozo";
import { indiceMensual, mesLabel } from "../../lib/indiceMensual";
import CalculadoraM2 from "./CalculadoraM2";

export const revalidate = 86400;
const URL = `${SITE}/calculadora-precio-m2/`;

export const metadata = {
  title: { absolute: "¿Está Caro Este m²? Calculadora de Precio por m² en Pozo (CABA)" },
  description: "Ingresá barrio, precio y metros y compará el USD/m² de una unidad contra la mediana de los proyectos en pozo de ese barrio. Gratis, con datos propios actualizados.",
  alternates: { canonical: URL },
};

export default async function CalculadoraPage() {
  const { actual, filas } = await indiceMensual();
  const barrios = [...filas].sort((a, b) => a.label.localeCompare(b.label, "es")).map(({ slug, label, medM2, p25, p75, n }) => ({ slug, label, medM2, p25: p25 || null, p75: p75 || null, n }));
  const g = actual.global;
  const faq = [
    ["¿Cómo sé si un departamento en pozo está caro?", `Dividí el precio total por los m² y comparalo con la mediana del barrio. En ${mesLabel(actual.mes)} la mediana general es ${usd(g.medM2)}/m². Un valor por encima no es necesariamente caro: puede reflejar mejor ubicación, amenities o una entrega más cercana.`],
    ["¿Qué m² tengo que usar?", "Los m² totales que informa la desarrolladora (cubiertos más semicubiertos y descubiertos según cómo los publique). Si podés, compará siempre con el mismo criterio entre proyectos."],
    ["¿De dónde salen las medianas?", "Del índice propio de Departamentos en Pozo: precio de lista por m² publicado en las fichas activas del catálogo. Solo usamos barrios con 3 o más proyectos con precio."],
  ];
  const schema = [
    { "@context": "https://schema.org", "@type": "WebApplication", name: "Calculadora de precio por m² en pozo", url: URL, applicationCategory: "FinanceApplication", operatingSystem: "Web",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return (
    <>
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Herramientas", href: "/#herramientas" }, { name: "¿Está caro este m²?" }]}
        eyebrow="Herramienta gratuita"
        title="¿Está caro este m²?"
        lead="Compará el precio por m² de una unidad contra la mediana de los proyectos en pozo de su barrio."
      />
      <Container as="main" className="py-10 md:py-12">
        <JsonLd data={schema} />
        <CalculadoraM2 barrios={barrios} global={{ medM2: g.medM2, p25: g.p25, p75: g.p75, nM2: g.nM2 }} />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/indice-precios-pozo/" className="inline-flex items-center min-h-[44px] px-5 rounded-md border border-outline-variant text-primary text-[14px] font-semibold hover:border-secondary">Ver el índice de precios completo</Link>
          <Link href="/simulador-cuota-cac-pozo/" className="inline-flex items-center min-h-[44px] px-5 rounded-md border border-outline-variant text-primary text-[14px] font-semibold hover:border-secondary">Simular la cuota con ajuste CAC</Link>
        </div>
        <Faq items={faq} title="Preguntas frecuentes" />
        <p className="mt-8 text-[12px] text-on-surface-variant">Referencia orientativa sobre precios de lista. No constituye asesoramiento financiero ni tasación.</p>
      </Container>
    </>
  );
}
