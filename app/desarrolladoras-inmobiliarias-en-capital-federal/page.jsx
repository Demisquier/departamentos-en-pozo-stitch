import Link from "next/link";
import { getPageBySlug, getRankMathSchema, getDesarrolladoras, getDesarrollos, acf, buildMeta, SITE } from "../../lib/wp";
import Container from "../_ui/Container";
import JsonLd from "../_ui/JsonLd";
import { PageHeader } from "../_ui/ds";
import ListadoDirectorio from "../directorio/ListadoDirectorio";
import { entradasRubro, zonasDe, URL_DESTACADOS, RUBROS, hrefRubro } from "../../lib/directorio";
import { BARRIO_PAGE } from "../../lib/barrios";
import { sanitizarHtml } from "../../lib/sanitizar";

// FAQ del hub para el FAQPage schema (RankMath no detecta las <h3> del contenido WP).
const HUB_FAQ = [
  ["¿Cuáles son las mejores desarrolladoras de Buenos Aires?", "No existe un ranking objetivo porque no hay datos públicos de operaciones ni satisfacción. Lo verificable es la trayectoria (obras entregadas), la estructura legal del proyecto (fideicomiso al costo, precio cerrado) y el cumplimiento de plazos. Este directorio ordena por criterios comprobables, no por opinión ni pago."],
  ["¿Qué es un fideicomiso al costo?", "Es la estructura legal más común en el pozo argentino: el comprador financia la construcción y paga el costo real de la obra más honorarios, con las cuotas en pesos ajustadas por un índice de la construcción (CAC). Traslada al comprador el riesgo de costo, a cambio de un precio de entrada menor."],
  ["¿Por qué la desarrolladora importa más que la inmobiliaria al comprar en pozo?", "Porque cuando comprás algo que todavía no existe, quien responde por la entrega en fecha, la calidad y la estructura legal es la desarrolladora, no el intermediario que te muestra la unidad. Su trayectoria es el principal mitigante del riesgo de entrega."],
  ["¿Cómo evaluar una desarrolladora antes de invertir?", "Revisá obras entregadas y cumplimiento de plazos, el tipo de fideicomiso y quién es el fiduciario, el avance de obra real, y el precio por m² frente al usado terminado de la zona. Pedí el boleto modelo y la carpeta de ventas."],
  ["¿Cobran por aparecer en este directorio?", "No. No cobramos por aparecer, no vendemos posiciones ni recibimos comisión por derivar consultas. Es un directorio de análisis independiente."],
  // AEO: preguntas con el fraseo de asistentes IA (miles de impresiones en GSC, 0 clics).
  ["¿Qué empresa constructora de departamentos tiene mejor cumplimiento de plazos?", "No existe una única mejor: el cumplimiento se mide caso por caso. Una desarrolladora confiable te muestra obras ya entregadas con la fecha prometida y la fecha real de posesión. Pedí ese historial y priorizá a quien tenga entregas verificables por sobre quien solo promete."],
  ["¿Cómo sé si una desarrolladora tiene buena reputación?", "Chequeá datos públicos, no autoreseñas: razón social, antigüedad, reclamos en Defensa del Consumidor y opiniones de compradores que ya escrituraron. Visitar una obra habitada de la misma empresa es la señal más fuerte de todas."],
  ["¿Qué desarrolladora de departamentos conviene en CABA?", "Conviene la que mejor cumple tus criterios verificables: plazos cumplidos, precio por m² razonable para el barrio, fideicomiso claro y obras entregadas. No la más publicitada. Este directorio está ordenado por esos criterios para que compares por tu cuenta."],
  ["¿Qué tengo que pedir antes de comprar en pozo para reducir el riesgo?", "Pedí la lista de obras entregadas con fechas, el pliego de especificaciones técnicas y el contrato de fideicomiso con fiduciario identificado. Recordá que quien responde por la entrega del pozo es la desarrolladora, no el portal ni el aviso."],
  ["¿Qué empresas constructoras de departamentos tienen los mejores precios?", "El mejor precio es el que resulta competitivo para el m² del barrio con una estructura de pago clara y sin costos ocultos. Compará precio por m² entre proyectos de la misma zona, revisá la forma de ajuste (CAC o dólar) y qué incluye la unidad. Un precio muy por debajo del mercado suele ser una señal de alerta, no una ganga."],
  ["¿Cómo elegir una constructora con buena ubicación de proyectos?", "Evaluá el barrio por conectividad, servicios, demanda sostenida y valorización proyectada, y confirmá que la documentación de dominio del terreno esté en regla. Una buena ubicación se refleja en la coherencia entre el precio y el entorno. En el catálogo podés filtrar desarrollos por barrio para comparar opciones concretas."],
  // AEO ampliada: preguntas de entidad/definición aún no cubiertas (dev vs constructora, escala, verificación legal, comprar directo).
  ["¿Cuántas desarrolladoras con obra en pozo hay en CABA?", "Este directorio reúne más de 190 desarrolladoras con actividad en pozo en CABA, GBA e interior, ordenadas por criterios verificables. El número real fluctúa con cada lanzamiento y cada obra que se entrega; por eso el listado se actualiza y podés filtrarlo por barrio para ver quién construye cerca tuyo."],
  ["¿Qué diferencia hay entre una desarrolladora y una constructora?", "La desarrolladora estructura el negocio: consigue el terreno, arma el fideicomiso, define el producto y comercializa las unidades. La constructora ejecuta la obra física. Muchas veces es la misma empresa o un grupo asociado, pero al comprar en pozo evaluás al equipo completo, no solo a quién levanta las paredes."],
  ["¿Conviene comprarle a una desarrolladora grande o a una boutique?", "No hay una respuesta única. Una desarrolladora grande suele dar espalda financiera y volumen de obra entregada; una boutique, cercanía y proyectos más cuidados. Lo decisivo no es el tamaño sino la trayectoria comprobable, el cumplimiento de plazos y una estructura legal clara. Evaluá esos criterios en ambos casos."],
  ["¿Cómo verifico que una desarrolladora existe legalmente?", "Pedí la razón social y el CUIT, confirmá su inscripción en los registros correspondientes y quién es el fiduciario del fideicomiso que administra tu dinero. Verificá también que el dominio del terreno esté a nombre del fideicomiso o de la empresa. Todo esto figura por escrito en la documentación del proyecto."],
  ["¿Puedo comprar en pozo directamente a la desarrolladora sin inmobiliaria?", "Sí. Podés comprar directo a la desarrolladora: es ella quien responde por la entrega, la calidad y la estructura legal, con o sin intermediario. La inmobiliaria aporta asesoramiento y comparación de opciones, pero no reemplaza el análisis de la empresa que construye. Elegí según cuánto acompañamiento necesites."],
];

// Bloque visible "cómo elegir constructora por atributo" (captura el cluster conversacional
// de IA: miles de impresiones en GSC con 0 clics para "empresas constructoras de departamentos
// con [plazos/precios/reputación/materiales/ubicación]"). Se renderiza como sección extra.
const CLUSTER_HTML = `
<h2 id="como-elegir-constructora-por-atributo">Cómo elegir una empresa constructora de departamentos según lo que priorizás</h2>
<p>No todas las <strong>empresas constructoras de departamentos</strong> son iguales, y lo que hace "buena" a una desarrolladora depende de qué estés priorizando: puede ser el cumplimiento de plazos, el precio, la reputación o la calidad de los materiales. En la práctica, "constructora" y "desarrolladora" se usan como sinónimos —aunque técnicamente la desarrolladora estructura el negocio y la constructora ejecuta la obra—, y en un proyecto en pozo lo que te importa es evaluar al equipo completo. Esta guía te muestra, atributo por atributo, en qué fijarte concretamente y qué señales objetivas distinguen a una empresa seria.</p>
<table>
  <thead><tr><th>Si priorizás…</th><th>En qué fijarte</th><th>Señales de una buena constructora</th></tr></thead>
  <tbody>
    <tr><td>Cumplimiento de plazos</td><td>Historial de obras entregadas y desvíos reales entre fecha prometida y posesión.</td><td>Lista verificable de emprendimientos terminados, avance de obra fotografiado y cláusulas de plazo con penalidades en el boleto.</td></tr>
    <tr><td>Precios competitivos</td><td>Precio por m² comparado con el barrio, forma de ajuste (CAC, dólar) y qué está incluido.</td><td>Estructura de pago clara, anticipo y cuotas sin costos ocultos, y comparables de mercado que respaldan el valor.</td></tr>
    <tr><td>Buena reputación</td><td>Trayectoria, referencias de compradores anteriores y presencia en registros y directorios.</td><td>Antigüedad demostrable, testimonios reales, ausencia de litigios graves y respuesta a reclamos.</td></tr>
    <tr><td>Calidad de materiales</td><td>Pliego de especificaciones técnicas y terminaciones prometidas por escrito.</td><td>Memoria descriptiva detallada, marcas de aberturas/sanitarios especificadas y visita a obras ya entregadas.</td></tr>
    <tr><td>Ubicación de los proyectos</td><td>Barrio, conectividad, valorización proyectada y entorno del emprendimiento.</td><td>Proyectos en zonas con demanda sostenida, dominio en regla y coherencia entre precio y ubicación.</td></tr>
    <tr><td>Experiencia y trayectoria</td><td>Cantidad de metros construidos y años en el mercado.</td><td>Portfolio con obras finalizadas verificables, equipo técnico identificable y continuidad de la marca.</td></tr>
    <tr><td>Atención al cliente</td><td>Claridad en la comunicación y respaldo posventa.</td><td>Respuestas por escrito, contrato transparente, canal de posventa formal y acompañamiento durante la obra.</td></tr>
    <tr><td>Variedad de proyectos y tipologías</td><td>Mix de unidades (monoambientes, 2 y 3 ambientes) y estado de obra disponible.</td><td>Oferta diversa en distintos barrios y etapas, con fichas técnicas completas por tipología.</td></tr>
  </tbody>
</table>
<p>La constante en todos los atributos es la misma: pedir <strong>fideicomiso</strong> con rendición de cuentas, revisar el cumplimiento de la <strong>ley de prehorizontalidad</strong> y visitar <strong>obras ya entregadas</strong> antes de firmar. En el <a href="/desarrollos-inmobiliarios/">catálogo de desarrollos inmobiliarios en pozo</a> vas a encontrar desarrolladoras con proyectos verificados; para evaluar en profundidad, leé <a href="/como-evaluar-una-desarrolladora-de-pozo-senales-de-confianza-y-red-flags/">cómo evaluar una desarrolladora de pozo</a>; y para ver avances reales, mirá los <a href="/videos-de-emprendimientos-en-pozo/">videos de emprendimientos en pozo por barrio</a>.</p>
`;

// Bloque metodología / E-E-A-T (señal de independencia y confianza para Google/IA) +
// micro-glosario para AEO (definiciones de fideicomiso, fiduciario, CAC, prehorizontalidad).
const METODOLOGIA_HTML = `
<h2 id="metodologia">Cómo armamos este directorio (y por qué es independiente)</h2>
<p>Este listado no es un ranking pago ni un puñado de reseñas. Ordenamos las desarrolladoras por criterios <strong>verificables</strong> y transparentes:</p>
<ul>
  <li><strong>Trayectoria comprobable:</strong> años en el mercado y metros entregados, cuando el dato es público. Un buen punto de partida son las <a href="/10-desarrolladoras-de-departamentos-en-pozo-con-proyectos-finalizados-en-argentina/">desarrolladoras con proyectos ya entregados en CABA</a>.</li>
  <li><strong>Estructura legal declarada:</strong> tipo de fideicomiso o esquema de comercialización del proyecto insignia. Ante la duda, aprendé <a href="/como-verificar-un-fideicomiso-inmobiliario-antes-de-comprar-en-pozo/">cómo verificar un fideicomiso antes de comprar</a>.</li>
  <li><strong>Presencia real:</strong> sitio oficial activo y proyectos identificables en barrios concretos de CABA, GBA e interior.</li>
</ul>
<p>No cobramos por aparecer, no vendemos posiciones y no recibimos comisión por derivar consultas. Los datos son de fuentes públicas y <strong>no están validados por las empresas</strong>; si detectás un error, cualquier desarrolladora puede <a href="/soy-desarrolladora/">actualizar su ficha</a>. Conocé nuestras <a href="/creditos-y-fuentes/">fuentes y créditos</a>.</p>
<h3 id="glosario-pozo">Glosario rápido del pozo</h3>
<dl>
  <dt>Fideicomiso</dt><dd>Contrato por el que un fiduciario administra el patrimonio de la obra (terreno y aportes) separado de las cuentas de la desarrolladora, y lo destina exclusivamente a construir y entregar las unidades.</dd>
  <dt>Fiduciario</dt><dd>La persona o entidad que administra el fideicomiso y responde por el buen uso de los fondos. Debe estar identificado en el contrato; es a quién le reclamás la rendición de cuentas.</dd>
  <dt>CAC</dt><dd>Índice de la Cámara Argentina de la Construcción que mide la evolución del costo de obra. Ajusta las cuotas en los fideicomisos al costo. Podés estimar su impacto con el <a href="/simulador-cuota-cac-pozo/">simulador de cuota CAC</a>.</dd>
  <dt>Prehorizontalidad</dt><dd>Régimen legal (Código Civil y Comercial, ex ley 19.724) que protege al comprador de una unidad en pozo antes de que exista el reglamento de propiedad horizontal. Repasá la <a href="/prehorizontalidad-y-ley-19724-la-proteccion-legal-al-comprar-en-pozo/">ley de prehorizontalidad</a>.</dd>
</dl>
`;

// Tabla comparativa por ESTRUCTURA LEGAL (eje no cubierto por CLUSTER_HTML, que compara
// atributos de decisión). Alto valor AEO: "fideicomiso al costo vs precio cerrado vs llave en mano".
const ESTRUCTURAS_HTML = `
<h2 id="estructuras-legales">Fideicomiso al costo, precio cerrado o llave en mano: cómo se estructura el pozo</h2>
<p>Antes de mirar la marca, entendé bajo qué esquema comprás: define quién asume el riesgo de costo y cómo se ajustan tus cuotas.</p>
<table>
  <thead><tr><th>Estructura</th><th>Cómo funciona</th><th>Quién asume el riesgo de costo</th><th>Para quién conviene</th></tr></thead>
  <tbody>
    <tr><td><strong>Fideicomiso al costo</strong></td><td>Pagás el costo real de la obra + honorarios; cuotas en pesos ajustadas por índice de la construcción (CAC).</td><td>El comprador (la cuota sube si sube el costo).</td><td>Quien busca precio de entrada bajo y tolera ajuste variable.</td></tr>
    <tr><td><strong>Precio cerrado</strong></td><td>Precio total pactado de antemano, con forma de pago definida (pesos o dólar).</td><td>La desarrolladora (absorbe el desvío de costos).</td><td>Quien prioriza previsibilidad sobre precio de entrada.</td></tr>
    <tr><td><strong>Llave en mano</strong></td><td>Comprás la unidad terminada o casi; menos exposición al riesgo de obra.</td><td>La desarrolladora, hasta la entrega.</td><td>Quien quiere mínimo riesgo y puede pagar más por m².</td></tr>
  </tbody>
</table>
<p>La estructura no reemplaza al análisis de la empresa: pedí siempre el contrato con <strong>fiduciario identificado</strong> y verificá el cumplimiento de la <a href="/prehorizontalidad-y-ley-19724-la-proteccion-legal-al-comprar-en-pozo/">ley de prehorizontalidad</a>. Profundizá en <a href="/fideicomiso-al-costo-vs-sociedad-anonima-en-pozo/">fideicomiso al costo vs. sociedad anónima</a> y estimá cuánto ajusta tu cuota con el <a href="/simulador-cuota-cac-pozo/">simulador de cuota CAC</a>. Para comparar precios por zona, mirá el <a href="/precio-departamentos-en-pozo-caba/">índice de precios del pozo por barrio</a>.</p>
<p>¿Y si algo sale mal? Conocé <a href="/que-pasa-si-quiebra-la-desarrolladora-en-pozo-como-proteger-tu-inversion/">qué pasa si quiebra la desarrolladora</a> y cómo proteger tu inversión. Podés comprar directo a la desarrolladora o con el respaldo de una de las <a href="/mejores-inmobiliarias-caba/">mejores inmobiliarias de CABA</a>. Y para no perderte los próximos proyectos, sumate a las <a href="/alertas-de-lanzamientos-en-pozo/">alertas de lanzamientos en pozo</a>.</p>
`;

// Match dev↔proyecto replicado de getDesarrolladoraBySlug (lib/content.js): cruce por
// nombre normalizado (sacando sufijos legales/genéricos) ∪ slugs curados, con blocklist de
// brokers. Se calcula en el SERVER para pasar proyectosCount/obraActiva ya resueltos a la
// card (el client NO puede importar lib/wp ni lib/catalogo sin arrastrar fs y romper el build).
const _DEV_DROP = /\b(sa|srl|group|grupo|desarrollos?|desarrolladora|developers?|construcciones?|constructora|inmobiliaria|propiedades|negocios|inversiones|inversora|proyectos?|arquitectura|arquitectos|urban|urbano|urbana|co|and|com|de|del|la|el|los|las)\b/g;
function _normDev(str) {
  return String(str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/&/g, " ").replace(/[^a-z0-9\s]/g, " ").replace(_DEV_DROP, " ").replace(/\s+/g, " ").trim();
}
const _BROKERS = new Set(["toribio achaval", "mel", "lepore", "remax", "re max", "interwin", "soldati", "tizado", "baigun", "coldwell banker", "coldwell", "bullrich", "izrastzoff", "predial", "miranda bosch", "oslan", "besso", "mikaelian", "lincoln"].map(_normDev));
const _OBRA_ACTIVA = /pozo|obra|construc/i;

// Enriquece cada dev con proyectosCount (curados ∪ match por nombre) y obraActiva
// (≥1 ficha en pozo/obra/construcción). Un solo barrido del catálogo por dev.
function enrichDevs(devs, allP) {
  return devs.map((d) => {
    const set = new Map();
    for (const p of allP) if ((d.proyectosSlug || []).includes(p.slug)) set.set(p.slug, p);
    const devN = _normDev(d.nombre);
    if (devN.length >= 3 && !_BROKERS.has(devN)) {
      for (const p of allP) {
        if (set.has(p.slug)) continue;
        const pN = _normDev(acf(p, "desarrolladora"));
        if (!pN || _BROKERS.has(pN)) continue;
        if (pN === devN || (devN.length >= 5 && pN.includes(devN)) || (pN.length >= 5 && devN.includes(pN))) set.set(p.slug, p);
      }
    }
    const proyectos = [...set.values()];
    const obraActiva = proyectos.some((p) => _OBRA_ACTIVA.test(String(acf(p, "estado_obra") ?? acf(p, "obra") ?? acf(p, "pozo_estado") ?? "")));
    return { ...d, proyectosCount: proyectos.length, obraActiva };
  });
}

export const dynamicParams = !process.env.EXPORT;
export const revalidate = 600;

// Metadata propia (antes heredaba el título genérico del layout). Usa el título/desc
// de la página WP + canonical, igual que el resto del sitio.
export async function generateMetadata() {
  const page = await getPageBySlug("desarrolladoras-inmobiliarias-en-capital-federal");
  const m = buildMeta(page, "/desarrolladoras-inmobiliarias-en-capital-federal/", "website");
  // Meta description propia (antes se derivaba del contenido).
  return {
    ...m,
    title: "Desarrolladoras Inmobiliarias y Constructoras en CABA (2026)", // SEO dic-2026: se restauró el título que rankeaba hasta el 1/12 (el cambio a "190 Desarrolladoras…" sacó "Inmobiliarias" y la página cayó de pos. 8,3 a 10,9).
    description:
      "Las mejores empresas de desarrollo inmobiliario y constructoras de Buenos Aires: 190 desarrolladoras con obras entregadas verificadas, proyectos en pozo…",
  };
}

// Hub de desarrolladoras. El contenido editorial (intro, tabla, checklist, FAQ, recursos)
// vive en WordPress. El DIRECTORIO en sí ahora sale del CPT `desarrolladora` renderizado
// server-side (DirectorioDevs). En el contenido WP dejamos el marcador <!--DIRECTORIO-->
// donde antes estaban los dos listados viejos; acá lo reemplazamos por el componente.
const MARKER = "<!--DIRECTORIO-->";

export default async function HubDesarrolladorasPage() {
  let page = null;
  try { page = await getPageBySlug("desarrolladoras-inmobiliarias-en-capital-federal"); } catch (e) { page = null; }
  const rmSchema = await getRankMathSchema("/desarrolladoras-inmobiliarias-en-capital-federal/");

  // Directorio con el formato unificado del sitio (mismas cards y filtros que /directorio/).
  let entradas = [];
  try { entradas = await entradasRubro("desarrolladoras"); } catch (e) { entradas = []; }
  const zonas = zonasDe(entradas);

  const extraSchema = [
    {
      "@context": "https://schema.org", "@type": "WebPage",
      name: "Desarrolladoras Inmobiliarias en Capital Federal 2026",
      url: SITE + "/desarrolladoras-inmobiliarias-en-capital-federal/",
      datePublished: "2026-05-14", dateModified: "2026-12-28", inLanguage: "es-AR",
    },
    {
      "@context": "https://schema.org", "@type": "ItemList", name: "Desarrolladoras inmobiliarias en Buenos Aires",
      numberOfItems: entradas.length,
      itemListElement: entradas.map((d, i) => ({
        "@type": "ListItem", position: i + 1,
        item: { "@type": "Organization", name: d.nombre, areaServed: "Ciudad Autónoma de Buenos Aires", ...(d.href ? { url: SITE + d.href } : d.web ? { url: d.web.startsWith("http") ? d.web : `https://${d.web}` } : {}) },
      })),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Directorio", item: `${SITE}/directorio/` },
        { "@type": "ListItem", position: 3, name: "Desarrolladoras en CABA", item: `${SITE}/desarrolladoras-inmobiliarias-en-capital-federal/` },
      ],
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: HUB_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ];

  // Contenido editorial de WP: antes del marcador solo está el H1 viejo (lo reemplaza el PageHeader);
  // después, la guía completa. La renderizamos debajo del directorio.
  const rawHtml = page?.content?.rendered || "";
  const html = rawHtml.replace(/<script[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi, "");
  const guia = (html.includes(MARKER) ? html.split(MARKER).slice(1).join("") : html).replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, "")
    // Ancla histórica #top-5 (sitelink de Google, ~650 impresiones/mes): va en el H2 de "las mejores desarrolladoras".
    .replace(/<h2(?![^>]*\bid=)([^>]*)>(\s*(?:<[^>]+>\s*)*¿?Cu[aá]les son las mejores desarrolladoras)/i, '<h2 id="top-5"$1>$2');
  const barrios = Object.entries(BARRIO_PAGE);
  const otros = RUBROS.filter((x) => x.slug !== "desarrolladoras");

  return (
    <>
      <JsonLd data={[...rmSchema.filter((s) => !["ItemList", "FAQPage", "BreadcrumbList"].includes(s && s["@type"])), ...extraSchema]} />
      <div>
        <PageHeader
          breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Directorio", href: "/directorio/" }, { name: "Desarrolladoras" }]}
          eyebrow="Directorio · Desarrolladoras"
          title="Desarrolladoras inmobiliarias y constructoras en Capital Federal (CABA) 2026"
          lead={`${entradas.length} desarrolladoras con actividad en pozo en CABA y GBA, ordenadas por criterios verificables: proyectos en nuestro catálogo, trayectoria y datos públicos. No cobramos por aparecer y el orden no se vende.`}
        >
          <nav aria-label="Rankings verificados" className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-[13px] text-on-surface-variant mr-1">Rankings con datos verificados:</span>
            {[["Desarrolladoras confiables", "/ranking-desarrolladoras-confiables/"], ["Con obras entregadas", "/desarrolladoras-con-obras-entregadas/"], ["Premiadas", "/desarrolladoras-premiadas/"], ["Ranking 2026", "/ranking-desarrolladoras-2026/"], ["Más grandes de Argentina", "/desarrolladoras-inmobiliarias-mas-grandes-de-argentina/"]].map(([t, h]) => (
              <Link key={h} href={h} className="inline-block text-[13px] px-3.5 py-1.5 rounded border border-outline-variant bg-white text-primary hover:border-primary transition-colors">{t}</Link>
            ))}
          </nav>
        </PageHeader>

        <Container className="py-12 md:py-16">
          {entradas.length ? (
            // id="directorio-90": ancla histórica (TocNav + sitelinks de Google: ~660 impresiones/mes antes del rediseño).
            <div id="directorio-90" className="scroll-mt-24"><ListadoDirectorio entradas={entradas} zonas={zonas} rubroNombre="Desarrolladoras" urlDestacados={URL_DESTACADOS} /></div>
          ) : (
            <p className="text-on-surface-variant">Estamos actualizando este directorio. Mientras tanto, explorá el <a href="/desarrollos-inmobiliarios/" className="ds-link">catálogo de proyectos en pozo</a>.</p>
          )}

          <nav aria-label="Desarrolladoras por barrio" className="mt-16 pt-10 border-t border-outline-variant">
            <h2 className="ds-eyebrow mb-5">Desarrolladoras por barrio</h2>
            <ul className="flex flex-wrap gap-2">
              {barrios.map(([nombre, href]) => <li key={href}><Link href={href} className="inline-block text-[13.5px] px-4 py-2 rounded border border-outline-variant bg-white text-primary hover:border-primary transition-colors">{nombre}</Link></li>)}
            </ul>
          </nav>

          {guia && (
            <section className="wp-content prose max-w-none text-body-md text-on-surface-variant mt-16" dangerouslySetInnerHTML={{ __html: sanitizarHtml(guia) }} />
          )}

          <section className="wp-content prose max-w-none text-body-md text-on-surface-variant mt-12" dangerouslySetInnerHTML={{ __html: sanitizarHtml(CLUSTER_HTML) }} />
          <section className="wp-content prose max-w-none text-body-md text-on-surface-variant mt-12" dangerouslySetInnerHTML={{ __html: sanitizarHtml(METODOLOGIA_HTML) }} />
          <section className="wp-content prose max-w-none text-body-md text-on-surface-variant mt-12" dangerouslySetInnerHTML={{ __html: sanitizarHtml(ESTRUCTURAS_HTML) }} />

          <a href="/explorar/" className="mt-12 flex items-center gap-4 rounded-md border border-outline-variant bg-white p-5 hover:border-primary transition-colors no-underline">
            <span className="shrink-0 w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center"><span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span></span>
            <span className="flex-1 block">
              <span className="block text-[16px] text-primary font-medium">¿Buscás un depto en pozo? Contáselo a Valentina.</span>
              <span className="block text-on-surface-variant text-[13.5px]">Zona, presupuesto y ambientes: te arma la lista de proyectos que encajan, gratis.</span>
            </span>
            <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">arrow_forward</span>
          </a>

          <aside className="mt-12 rounded-md border border-outline-variant p-6 md:p-8 bg-white md:flex md:items-center md:justify-between gap-6">
            <div>
              <h2 className="ds-h2">¿Sos una de estas desarrolladoras?</h2>
              <p className="text-on-surface-variant text-[14.5px] mt-2">Actualizá tu ficha, sumá un proyecto o conocé los espacios destacados del directorio.</p>
            </div>
            <div className="mt-5 md:mt-0 flex flex-wrap gap-3 shrink-0">
              <a href="/soy-desarrolladora/" className="ds-btn ds-btn--primary">Actualizar mis datos</a>
              <a href={URL_DESTACADOS} className="ds-btn">Espacios destacados</a>
            </div>
          </aside>

          <nav aria-label="Otros rubros del directorio" className="mt-16 pt-10 border-t border-outline-variant">
            <h2 className="ds-eyebrow mb-5">Otros rubros del directorio</h2>
            <ul className="flex flex-wrap gap-2">
              {otros.map((x) => <li key={x.slug}><Link href={hrefRubro(x)} className="inline-block text-[13.5px] px-4 py-2 rounded border border-outline-variant bg-white text-primary hover:border-primary transition-colors">{x.nombre}</Link></li>)}
            </ul>
          </nav>
        </Container>
      </div>
    </>
  );
}
