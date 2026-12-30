// /equipo-editorial/ — Quién escribe, cómo verificamos y cómo corregimos (E-E-A-T).
// Las guías enlazan acá desde su firma. Misma entidad Person/Organization que /sobre-nosotros/.
import Link from "next/link";
import { ORG_SCHEMA, ORG_REF } from "../../lib/entidad";
import { SITE } from "../../lib/constants";
import Container from "../_ui/Container";
import PageHeader from "../_ui/PageHeader";
import JsonLd from "../_ui/JsonLd";

const URL_PATH = "/equipo-editorial/";
const LINKEDIN = "https://ar.linkedin.com/in/demiansquiersky";

export const metadata = {
  title: "Equipo editorial y método | Departamentos en Pozo",
  description: "Quién escribe las guías y fichas de Departamentos en Pozo, de dónde salen los datos, cómo los verificamos, cada cuánto se actualizan y cómo pedir una corrección.",
  alternates: { canonical: `${SITE}${URL_PATH}` },
};

const PERSONA = {
  "@type": "Person",
  "@id": `${SITE}/#demian-squiersky`,
  name: "Demian Squiersky",
  jobTitle: "Fundador y editor responsable",
  description: "Más de 10 años en real estate digital. Lideró producto en los portales inmobiliarios líderes de Latinoamérica.",
  url: `${SITE}${URL_PATH}`,
  sameAs: [LINKEDIN],
  worksFor: ORG_REF,
};

const FUENTES = [
  ["Sitios oficiales de cada desarrolladora y comercializadora", "precio desde, tipologías, entrega, amenities y contacto de cada ficha."],
  ["Organismos públicos", "padrón de matriculados (CUCICBA), Central de Deudores del BCRA, Boletín Oficial y datos abiertos del Gobierno de la Ciudad."],
  ["Índice propio", "mediana de USD/m² de los proyectos con precio publicado, recalculada a diario y cerrada cada mes (ver índice de precios)."],
  ["Premios y prensa", "solo reconocimientos que podemos enlazar a la fuente que los otorga."],
];

const PROCESO = [
  ["Relevamiento", "Cada ficha nace de la fuente oficial del proyecto. No copiamos avisos de portales."],
  ["Verificación", "Precio, entrega y responsable comercial se contrastan con al menos una fuente oficial. Si un dato no se puede confirmar, no se publica o se marca como \"a confirmar\"."],
  ["Actualización", "El catálogo se revisa en ciclos semanales; los proyectos entregados o sin comercialización se dan de baja. Cada guía muestra su fecha de última actualización."],
  ["Revisión", "Toda guía pasa por una revisión editorial antes de publicarse y cuando cambia una norma, un impuesto o un dato de mercado relevante."],
];

export default function EquipoEditorial() {
  const schema = [
    { "@context": "https://schema.org", "@type": "AboutPage", name: "Equipo editorial — Departamentos en Pozo", url: `${SITE}${URL_PATH}`, about: ORG_REF },
    { ...ORG_SCHEMA, founder: { "@id": PERSONA["@id"] }, publishingPrinciples: `${SITE}${URL_PATH}`, correctionsPolicy: `${SITE}${URL_PATH}#correcciones` },
    { "@context": "https://schema.org", ...PERSONA },
  ];
  return (
    <article>
      <JsonLd data={schema} />
      <PageHeader>
        <p className="font-label-caps text-label-caps text-link-gold mb-3">EQUIPO EDITORIAL</p>
        <h1 className="font-display-lg-mobile text-display-lg-mobile md:font-display-lg md:text-display-lg max-w-4xl">Quién escribe y cómo verificamos</h1>
        <p className="text-on-primary-fixed-variant text-body-lg mt-4 max-w-2xl">Departamentos en Pozo es un portal independiente: no vendemos propiedades ni cobramos comisión por operación. Estas son las reglas con las que publicamos.</p>
      </PageHeader>

      <Container className="py-12">
        <div className="wp-content max-w-3xl">
          <h2 id="equipo">Equipo</h2>
          <p><strong>Demian Squiersky</strong> — fundador y editor responsable. Más de 10 años en real estate digital, liderando producto en los portales inmobiliarios líderes de Latinoamérica. Define la metodología, revisa las guías y responde las correcciones. <a href={LINKEDIN} target="_blank" rel="noopener noreferrer nofollow">LinkedIn</a>.</p>
          <p>Lo acompaña un equipo de relevamiento y análisis de datos que mantiene el catálogo, el <Link href="/indice-precios-pozo/">índice de precios</Link> y los <Link href="/metodologia-sellos-desarrolladoras/">sellos de confianza</Link>.</p>

          <h2 id="fuentes">De dónde salen los datos</h2>
          <ul>{FUENTES.map(([t, d]) => <li key={t}><strong>{t}:</strong> {d}</li>)}</ul>

          <h2 id="proceso">Cómo trabajamos</h2>
          <ol>{PROCESO.map(([t, d]) => <li key={t}><strong>{t}.</strong> {d}</li>)}</ol>

          <h2 id="independencia">Independencia</h2>
          <p>Ninguna empresa paga por aparecer en el catálogo, en los rankings ni en los sellos. Los espacios patrocinados (por ejemplo, empresas destacadas en el directorio) se identifican siempre como <em>patrocinado</em> y no alteran el orden de los rankings ni el contenido editorial. Las consultas de los usuarios se derivan sin costo a quien comercializa cada proyecto.</p>

          <h2 id="correcciones">Política de correcciones</h2>
          <p>Si encontrás un dato desactualizado o incorrecto, escribinos a <a href="mailto:contacto@departamentosenpozo.com.ar">contacto@departamentosenpozo.com.ar</a> con el link y la fuente. Revisamos cada pedido en un plazo de 5 días hábiles; si corresponde, corregimos y actualizamos la fecha de la página. Las desarrolladoras pueden actualizar su ficha desde el link privado de su reporte.</p>

          <h2 id="ia">Uso de inteligencia artificial</h2>
          <p>Usamos herramientas de IA para ordenar datos y redactar borradores. Ningún dato se publica sin una fuente verificable y toda guía pasa por revisión humana. Ver también <Link href="/usar-con-chatgpt-y-claude/">cómo consultar nuestros datos desde ChatGPT y Claude</Link>.</p>

          <p className="text-[13px] text-on-surface-variant">Contenido informativo. No constituye asesoramiento financiero, legal ni impositivo. Más sobre el proyecto en <Link href="/sobre-nosotros/">Sobre nosotros</Link>.</p>
        </div>
      </Container>
    </article>
  );
}
