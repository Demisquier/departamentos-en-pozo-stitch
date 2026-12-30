// /prensa/ — Sala de prensa: datos citables del índice de pozo (se actualizan solos), descarga CSV,
// descripción del portal y contacto. Pensada para periodistas: todo lo que necesitan en una página.
import Link from "next/link";
import Container from "../_ui/Container";
import PageHeaderDS from "../_ui/PageHeader";
import JsonLd from "../_ui/JsonLd";
import { SITE } from "../../lib/wp";
import { catalogoConSellos, statsPorBarrio, statsGlobal, statsEntradaPorBarrio, usd, mesAnio } from "../../lib/statsPozo";

export const revalidate = 86400;
const URL = `${SITE}/prensa/`;

export const metadata = {
  title: { absolute: "Prensa: datos del mercado de departamentos en pozo" },
  description: "Sala de prensa de Departamentos en Pozo: índice mensual de precio por m² en pozo por barrio de CABA, datos citables, descarga en CSV y contacto para…",
  alternates: { canonical: URL },
};

export default async function PrensaPage() {
  const items = await catalogoConSellos();
  const g = statsGlobal(items);
  const mes = mesAnio();
  const conM2 = statsPorBarrio(items).filter((f) => f.medM2).sort((a, b) => a.medM2 - b.medM2);
  const barato = conM2[0], caro = conM2[conM2.length - 1];
  const entrada = statsEntradaPorBarrio(items).filter((f) => f.a2).sort((a, b) => b.a2.n - a.a2.n).slice(0, 3);
  const total = items.length;

  const datos = [
    `En ${mes}, un departamento en pozo en CABA y GBA cotiza una mediana de ${usd(g.medM2)} por m² (la mitad de los proyectos entre ${usd(g.p25)} y ${usd(g.p75)}), sobre ${g.nM2} proyectos con precio publicado.`,
    `El "precio desde" mediano de un proyecto en pozo es ${usd(g.medDesde)}.`,
    barato && caro ? `La zona más accesible para comprar en pozo es ${barato.label} (${usd(barato.medM2)}/m²) y la más cara ${caro.label} (${usd(caro.medM2)}/m²), entre zonas con 3 o más proyectos con precio.` : "",
    ...entrada.map((f) => `Entrar a un 2 ambientes en pozo en ${f.label} cuesta un precio de entrada mediano de ${usd(f.a2.med)} (${f.a2.n} proyectos).`),
    `Departamentos en Pozo releva ${total} proyectos en pozo activos en CABA y GBA.`,
  ].filter(Boolean);

  const schema = {
    "@context": "https://schema.org", "@type": "WebPage", name: "Sala de prensa — Departamentos en Pozo", url: URL,
    publisher: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE, email: "contacto@departamentosenpozo.com.ar" },
  };

  return (
    <>
    <PageHeaderDS py="pt-8 pb-10 md:pt-10 md:pb-14" className="max-w-4xl">
        <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Prensa · {mes}</p>
        <h1 className="ds-title mt-4">Datos del mercado de departamentos en pozo</h1>
        <p className="ds-lead mt-4">
          Departamentos en Pozo es un portal independiente que releva proyectos en pozo de CABA y GBA y publica un índice propio de precio por m² en pozo por barrio, un dato que hoy no publica ningún otro portal. Los números de esta página se actualizan automáticamente con el catálogo. Pueden citarse mencionando la fuente: <b>Departamentos en Pozo (departamentosenpozo.com.ar)</b>.
        </p>
    </PageHeaderDS>
    <Container as="main" className="py-10 md:py-12 max-w-4xl">
      <JsonLd data={schema} />

      <h2 className="font-headline-sm text-headline-sm text-primary mt-10">Datos citables de {mes}</h2>
      <ul className="mt-4 space-y-3">
        {datos.map((d, i) => (
          <li key={i} className="border-l-4 border-link-gold bg-surface-container-low p-4 rounded-r-xl leading-relaxed">{d}</li>
        ))}
      </ul>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-10">Tablas y descargas</h2>
      <ul className="mt-4 list-disc pl-6 space-y-2">
        <li><Link className="underline" href="/precio-departamentos-en-pozo-caba/">Índice completo: precio por m² en pozo por barrio</Link> (tabla, rango y metodología).</li>
        <li><Link className="underline" href="/precio-departamentos-en-pozo-caba/#precio-por-ambientes">Cuánto cuesta entrar en pozo según ambientes, por barrio</Link>.</li>
        <li><Link className="underline" href="/indice-precios-pozo/">Índice mensual de precios en pozo</Link>: serie histórica, variación mes a mes, cómo citar y <a className="underline" href="/indice-precios-pozo/datos.csv">CSV de la serie</a>.</li>
        <li><a className="underline" href="/prensa/indice.csv">Descargar el índice en CSV</a> (barrio, mediana USD/m², rango, precio desde, cantidad de proyectos).</li>
      </ul>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-10">Metodología en una línea</h2>
      <p className="mt-3 text-on-surface-variant leading-relaxed">
        Usamos el precio de lista por m² y el &quot;precio desde&quot; que publica la desarrolladora o la comercializadora en cada proyecto activo, agrupados por barrio, con la mediana (no el promedio) para que un proyecto de lujo no distorsione el dato. Solo se informan barrios con 3 o más proyectos con precio.
      </p>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-10">Contacto para periodistas</h2>
      <p className="mt-3 text-on-surface-variant leading-relaxed">
        Armamos cortes especiales a pedido (por barrio, por ambientes, por fecha de entrega o por desarrolladora). Escribinos a{" "}
        <a className="underline" href="mailto:contacto@departamentosenpozo.com.ar?subject=Consulta%20de%20prensa">contacto@departamentosenpozo.com.ar</a> con el asunto &quot;Prensa&quot;.
      </p>
    </Container>
    </>
  );
}
