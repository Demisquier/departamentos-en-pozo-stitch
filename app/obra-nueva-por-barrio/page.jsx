// /obra-nueva-por-barrio/ — Obra nueva registrada en CABA por barrio y año (datos abiertos GCBA).
// Se alimenta de data/obra-nueva-barrio.json (scripts/actualizar-obra-nueva.mjs). Sin datos
// queda en noindex para no publicar una página vacía.
import Link from "next/link";
import { SITE } from "../../lib/constants";
import { BARRIO_CATALOGO } from "../../lib/barrios";
import Container from "../_ui/Container";
import PageHeader from "../_ui/PageHeader";
import JsonLd from "../_ui/JsonLd";
import Faq from "../_ui/Faq";
import DATA from "../../data/obra-nueva-barrio.json";

const URL_PATH = "/obra-nueva-por-barrio/";
const hay = Array.isArray(DATA?.barrios) && DATA.barrios.length > 0;
const fmt = (n) => Math.round(n || 0).toLocaleString("es-AR");
const slugDe = (b) => String(b).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const metadata = {
  title: "Obra nueva en CABA por barrio: m² registrados por año",
  description: "Cuántos metros cuadrados de obra nueva se registran por barrio en la Ciudad de Buenos Aires, año por año, con datos abiertos del Gobierno de la Ciudad. Dónde se está construyendo.",
  alternates: { canonical: `${SITE}${URL_PATH}` },
  ...(hay ? {} : { robots: { index: false, follow: true } }),
};

const FAQ = [
  ["¿De dónde salen estos datos?", "Del dataset abierto “Obras registradas” de la Dirección General Registro de Obras y Catastro del Gobierno de la Ciudad. Filtramos las obras nuevas (sin ampliaciones ni demoliciones) y sumamos expedientes y metros cuadrados por barrio y año."],
  ["¿Más obra registrada significa más departamentos en pozo?", "En general sí, con rezago: una obra registrada hoy suele salir a la venta en pozo en los meses siguientes. También anticipa más oferta futura en el barrio, algo a tener en cuenta para reventa y alquiler."],
  ["¿Cada cuánto se actualiza?", "Cuando el Gobierno de la Ciudad publica una nueva versión del dataset. La fecha de corte figura arriba de la tabla."],
];

export default function ObraNuevaPage() {
  const anios = DATA.anios || [];
  const ult = anios.at(-1), prev = anios.at(-2);
  const top = (DATA.barrios || []).slice(0, 30);
  const max = Math.max(1, ...top.map((b) => b.porAnio?.[ult]?.m2 || 0));
  const total = (y) => (DATA.barrios || []).reduce((s, b) => s + (b.porAnio?.[y]?.m2 || 0), 0);
  const schema = [
    { "@context": "https://schema.org", "@type": "Dataset", name: "Obra nueva registrada en CABA por barrio y año", description: metadata.description, url: `${SITE}${URL_PATH}`, isBasedOn: DATA._fuente, license: "https://creativecommons.org/licenses/by/2.5/ar/", creator: { "@type": "Organization", name: "Departamentos en Pozo", url: `${SITE}/` }, ...(DATA._actualizado ? { dateModified: DATA._actualizado } : {}), spatialCoverage: "Ciudad Autónoma de Buenos Aires", ...(anios.length ? { temporalCoverage: `${anios[0]}/${ult}` } : {}) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return (
    <article>
      <JsonLd data={schema} />
      <PageHeader>
        <p className="font-label-caps text-label-caps text-link-gold mb-3">DATOS ABIERTOS · CABA</p>
        <h1 className="font-display-lg-mobile text-display-lg-mobile md:font-display-lg md:text-display-lg max-w-4xl">Obra nueva registrada por barrio</h1>
        <p className="text-on-primary-fixed-variant text-body-lg mt-4 max-w-2xl">Dónde se está construyendo en la Ciudad: metros cuadrados de obra nueva registrados por barrio y año.</p>
        {DATA._actualizado && <p className="text-on-primary-fixed-variant text-[13px] mt-3 opacity-80">Corte: {DATA._actualizado} · Fuente: Gobierno de la Ciudad de Buenos Aires</p>}
      </PageHeader>
      <Container className="py-12">
        {hay ? (
          <>
            {prev && (
              <p className="max-w-3xl text-body-lg text-on-surface mb-8">En {ult} se registraron <strong>{fmt(total(ult))} m²</strong> de obra nueva en CABA{total(prev) ? <>, {total(ult) >= total(prev) ? "un aumento" : "una baja"} de {fmt(Math.abs((total(ult) / total(prev) - 1) * 100))}% frente a {prev}</> : null}.</p>
            )}
            <div className="overflow-x-auto border border-outline-variant rounded-lg">
              <table className="w-full text-[14px]">
                <thead className="bg-surface-container-low text-left">
                  <tr><th className="p-3">Barrio</th>{anios.map((y) => <th key={y} className="p-3 text-right">{y} (m²)</th>)}<th className="p-3 min-w-[140px]">{ult}</th></tr>
                </thead>
                <tbody>
                  {top.map((b) => { const s = slugDe(b.barrio); const link = BARRIO_CATALOGO[s] ? `/desarrollos-inmobiliarios-en-${s}/` : null; return (
                    <tr key={b.barrio} className="border-t border-outline-variant">
                      <td className="p-3 font-medium">{link ? <Link href={link} className="text-secondary hover:underline">{b.barrio}</Link> : b.barrio}</td>
                      {anios.map((y) => <td key={y} className="p-3 text-right tabular-nums">{fmt(b.porAnio?.[y]?.m2)}</td>)}
                      <td className="p-3"><span className="block h-2 bg-link-gold rounded" style={{ width: `${Math.max(2, ((b.porAnio?.[ult]?.m2 || 0) / max) * 100)}%` }} /></td>
                    </tr>); })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="max-w-3xl text-on-surface-variant">Estamos procesando la última versión del dataset oficial. Mientras tanto, mirá el <Link href="/indice-precios-pozo/" className="text-secondary hover:underline">índice de precios en pozo</Link> y los <Link href="/departamentos-en-construccion/" className="text-secondary hover:underline">proyectos en construcción</Link>.</p>
        )}
        <div className="wp-content max-w-3xl mt-12">
          <h2 id="metodologia">Metodología</h2>
          <p>Tomamos el dataset <a href={DATA._fuente} target="_blank" rel="noopener noreferrer">Obras registradas</a> del Gobierno de la Ciudad, nos quedamos con las obras nuevas y sumamos expedientes y superficie por barrio y año de registro. Mostramos los últimos años completos disponibles. Licencia de los datos: {DATA._licencia}.</p>
          <h2 id="como-leerlo">Cómo leerlo si vas a comprar en pozo</h2>
          <p>Un barrio con mucha obra nueva registrada va a tener más oferta de departamentos a estrenar en los próximos años: más opciones para elegir, pero también más competencia a la hora de revender o alquilar. Cruzalo con el <Link href="/precio-departamentos-en-pozo-caba/">precio por m² en pozo por barrio</Link> y la <Link href="/rentabilidad-alquiler-caba-por-barrio/">rentabilidad del alquiler</Link>.</p>
          <h2 id="faq">Preguntas frecuentes</h2>
        </div>
        <div className="max-w-3xl"><Faq items={FAQ} /></div>
      </Container>
    </article>
  );
}
