// /usar-con-chatgpt-y-claude/ — Página pública e indexable que explica cómo consultar el catálogo
// desde asistentes de IA (conector MCP en /api/mcp) y cómo preguntarles bien. Benchmark: AEstrenar
// tiene la suya en noindex; acá la queremos indexada para que las IA y Google nos citen.
import Link from "next/link";
import { SITE } from "../../lib/constants";
import Container from "../_ui/Container";
import PageHeader from "../_ui/PageHeader";
import JsonLd from "../_ui/JsonLd";
import Faq from "../_ui/Faq";

const URL_PATH = "/usar-con-chatgpt-y-claude/";
const MCP = "https://departamentosenpozo.com.ar/api/mcp";

export const metadata = {
  title: "Departamentos en pozo en ChatGPT y Claude | Conector MCP",
  description: "Consultá más de 600 proyectos en pozo de CABA, GBA y Uruguay desde ChatGPT, Claude u otro asistente de IA con nuestro conector MCP gratuito. Cómo conectarlo y qué preguntar.",
  alternates: { canonical: `${SITE}${URL_PATH}` },
};

const HERRAMIENTAS = [
  ["search", "Búsqueda en lenguaje natural: entiende barrio, precio, ambientes, año de entrega y financiación."],
  ["fetch", "Detalle completo de un proyecto: precio desde, ambientes, entrega, desarrolladora y link a la ficha."],
  ["filter_projects", "Filtros estructurados (barrio, rango de precio, ambientes, entrega, desarrolladora)."],
  ["compare_projects", "Compara de 2 a 4 proyectos lado a lado (precio/m², entrega, financiación)."],
  ["get_market_stats", "Precio por m² y precio desde por barrio (mediana, mínimo, máximo)."],
  ["request_contact", "Si el usuario quiere, envía su consulta a quien comercializa el proyecto."],
];

const PREGUNTAS = [
  "¿Qué departamentos de 2 ambientes en pozo hay en Palermo por menos de USD 200.000?",
  "Compará Quartier Bajo Belgrano con otros proyectos de Belgrano con entrega antes de 2029.",
  "¿Cuál es el precio por m² mediano en pozo en Caballito según Departamentos en Pozo?",
  "Mostrame proyectos con financiación en cuotas y entrega en 2027 en Villa Urquiza.",
];

const FAQ = [
  ["¿Tiene costo?", "No. El conector es gratuito y no requiere registro. Los datos son los mismos del catálogo público del sitio."],
  ["¿Qué tan actualizados están los datos?", "El conector lee el catálogo en vivo (con caché de 1 hora). Precios y entregas vienen de las fuentes oficiales de cada proyecto; ver nuestro equipo editorial y método."],
  ["¿Las IA pueden citar a Departamentos en Pozo sin el conector?", "Sí. El sitio permite el acceso de los rastreadores de ChatGPT, Claude, Perplexity y Gemini, y publica un resumen para modelos en /llms.txt. El conector agrega búsqueda y comparación en tiempo real."],
  ["¿Mis datos se comparten?", "Solo si pedís explícitamente que te contacten: en ese caso la consulta va a quien comercializa el proyecto, igual que desde el sitio."],
];

export default function UsarConIA() {
  const schema = [
    { "@context": "https://schema.org", "@type": "TechArticle", headline: "Cómo usar Departamentos en Pozo desde ChatGPT y Claude", url: `${SITE}${URL_PATH}`, inLanguage: "es-AR", about: "Conector MCP del catálogo de departamentos en pozo" },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return (
    <article>
      <JsonLd data={schema} />
      <PageHeader>
        <p className="font-label-caps text-label-caps text-link-gold mb-3">IA · CONECTOR GRATUITO</p>
        <h1 className="font-display-lg-mobile text-display-lg-mobile md:font-display-lg md:text-display-lg max-w-4xl">Departamentos en pozo en ChatGPT y Claude</h1>
        <p className="text-on-primary-fixed-variant text-body-lg mt-4 max-w-2xl">Preguntale a tu asistente de IA por proyectos en pozo y que responda con datos reales de nuestro catálogo: precio, entrega, desarrolladora y link a la ficha.</p>
      </PageHeader>
      <Container className="py-12">
        <div className="wp-content max-w-3xl">
          <h2 id="url">La URL del conector</h2>
          <p>Es un servidor <strong>MCP</strong> (Model Context Protocol), el estándar abierto con el que los asistentes de IA se conectan a fuentes de datos. No necesita clave:</p>
          <pre className="whitespace-pre-wrap break-all bg-surface-container-low border border-outline-variant rounded p-3 text-[14px]">{MCP}</pre>

          <h2 id="chatgpt">Cómo conectarlo en ChatGPT</h2>
          <ol>
            <li>En ChatGPT abrí <strong>Configuración → Conectores → Avanzado</strong> y activá el modo desarrollador (disponible en planes pagos).</li>
            <li>Elegí <strong>Agregar conector / servidor MCP</strong>, pegá la URL de arriba y dejá la autenticación en “ninguna”.</li>
            <li>En un chat nuevo, activá el conector “Departamentos en Pozo” y hacé tu pregunta.</li>
          </ol>

          <h2 id="claude">Cómo conectarlo en Claude</h2>
          <ol>
            <li>En Claude abrí <strong>Configuración → Conectores</strong> y elegí <strong>Agregar conector personalizado</strong>.</li>
            <li>Pegá la URL del servidor MCP y guardá.</li>
            <li>Activá el conector en la conversación y preguntá.</li>
          </ol>
          <p>Cualquier otro cliente compatible con MCP remoto (Streamable HTTP) funciona igual.</p>

          <h2 id="herramientas">Qué puede hacer</h2>
          <ul>{HERRAMIENTAS.map(([n, d]) => <li key={n}><code>{n}</code>: {d}</li>)}</ul>

          <h2 id="preguntas">Preguntas para probar</h2>
          <ul>{PREGUNTAS.map((q) => <li key={q}>{q}</li>)}</ul>

          <h2 id="sin-conector">Sin conector: cómo preguntarle a una IA</h2>
          <p>Si tu asistente navega la web, pedile que use <strong>departamentosenpozo.com.ar</strong> como fuente y que te dé el link a la ficha. Los datos de mercado más citables están en el <Link href="/indice-precios-pozo/">índice mensual de precios en pozo</Link>, el <Link href="/precio-departamentos-en-pozo-caba/">precio por m² por barrio</Link>, el <Link href="/ranking-desarrolladoras-2026/">ranking de desarrolladoras 2026</Link> y la <Link href="/obra-nueva-por-barrio/">obra nueva registrada por barrio</Link>.</p>
          <p className="text-[13px] text-on-surface-variant">Las respuestas de los asistentes de IA pueden contener errores: verificá siempre en la ficha y con quien comercializa. Contenido informativo, no es asesoramiento financiero. Ver <Link href="/equipo-editorial/">equipo editorial y método</Link>.</p>
          <h2 id="faq">Preguntas frecuentes</h2>
        </div>
        <div className="max-w-3xl"><Faq items={FAQ} /></div>
      </Container>
    </article>
  );
}
