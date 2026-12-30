// /indice-precios-pozo/ — Índice mensual de precios en pozo (serie histórica + variación mensual).
// Complementa (no reemplaza) /precio-departamentos-en-pozo-caba/: aquella página responde "cuánto
// cuesta hoy por barrio" (keyword); esta es el índice fechado para citar: corte mensual, variación,
// metodología, descarga CSV y "cómo citar". Patrón AEstrenar (benchmark dic-2026).
import Link from "next/link";
import Container from "../_ui/Container";
import { PageHeader } from "../_ui/ds";
import JsonLd from "../_ui/JsonLd";
import Faq from "../_ui/Faq";
import AlertaCTA from "../_ui/AlertaCTA";
import { SITE } from "../../lib/wp";
import { usd } from "../../lib/statsPozo";
import { indiceMensual, mesLabel, fmtVar, MIN_MUESTRA } from "../../lib/indiceMensual";

export const revalidate = 86400; // el corte del mes en curso se refresca a diario; los meses cerrados no cambian
const URL = `${SITE}/indice-precios-pozo/`;

export async function generateMetadata() {
  const { actual } = await indiceMensual();
  const mes = mesLabel(actual.mes);
  return {
    title: { absolute: `Índice de Precios de Departamentos en Pozo · ${mes.charAt(0).toUpperCase() + mes.slice(1)}` },
    description: `Índice mensual propio: mediana ${usd(actual.global.medM2)}/m² en pozo en CABA y GBA (${actual.global.nM2} proyectos con precio publicado). Serie histórica, variación mensual por barrio, metodología y descarga CSV.`,
    alternates: { canonical: URL },
  };
}

function Barras({ filas }) {
  if (!filas.length) return null;
  const max = Math.max(...filas.map((f) => f.p75 || f.medM2));
  const h = 30, w = 640, izq = 128, der = 70;
  const x = (v) => izq + ((w - izq - der) * v) / max;
  return (
    <figure className="mt-6">
      <svg viewBox={`0 0 ${w} ${filas.length * h + 10}`} role="img" aria-label="Mediana de USD por m² en pozo por barrio" className="w-full h-auto">
        {filas.map((f, i) => {
          const y = i * h + 6;
          return (
            <g key={f.slug}>
              <text x={izq - 8} y={y + 15} textAnchor="end" fontSize="12" fill="currentColor" className="text-on-surface-variant">{f.label}</text>
              {f.p25 && f.p75 && <line x1={x(f.p25)} x2={x(f.p75)} y1={y + 11} y2={y + 11} stroke="#C9A96E" strokeWidth="2" opacity="0.55" />}
              <rect x={izq} y={y + 4} width={Math.max(2, x(f.medM2) - izq)} height="14" rx="2" fill="#0F1B3D" />
              <text x={x(f.medM2) + 6} y={y + 15} fontSize="12" fill="currentColor">{Math.round(f.medM2).toLocaleString("es-AR")}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-[12px] text-on-surface-variant mt-2">Barra: mediana USD/m². Línea dorada: rango P25–P75 (cuando hay 4 o más proyectos con precio).</figcaption>
    </figure>
  );
}

export default async function IndicePozoPage() {
  const { actual, previo, serie, filas, variacionGlobal } = await indiceMensual();
  const mes = mesLabel(actual.mes);
  const g = actual.global;
  const cita = `Departamentos en Pozo (${mes}). Índice de precios de departamentos en pozo. ${URL}`;

  const faq = [
    ["¿Qué mide el índice de precios en pozo?", `La mediana del precio de lista por m² (en dólares) de los proyectos en pozo y en construcción que relevamos en CABA y GBA. En ${mes}: ${usd(g.medM2)}/m², con la mitad de los proyectos entre ${usd(g.p25)} y ${usd(g.p75)}.`],
    ["¿Cada cuánto se actualiza?", "El dato del mes en curso se recalcula todos los días con el catálogo. El primer día de cada mes se guarda el corte del mes anterior, que ya no cambia: así se arma la serie histórica y la variación mensual."],
    ["¿Por qué mediana y no promedio?", "Porque un solo proyecto de lujo movería mucho el promedio. La mediana es el valor del medio: la mitad de los proyectos cotiza por debajo y la otra mitad por encima."],
    ["¿Puedo usar estos datos en una nota o informe?", "Sí, citando la fuente con link. Abajo está el texto sugerido para citar y la descarga en CSV con la serie completa."],
  ];

  const schema = [
    {
      "@context": "https://schema.org", "@type": "Dataset",
      name: "Índice de precios de departamentos en pozo — CABA y GBA",
      description: `Serie mensual de la mediana del USD/m² de lista en proyectos en pozo, total y por barrio (barrios con ${MIN_MUESTRA}+ proyectos con precio). Fuente: catálogo de Departamentos en Pozo.`,
      url: URL, license: "https://creativecommons.org/licenses/by/4.0/", isAccessibleForFree: true,
      creator: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE },
      dateModified: actual.corte, temporalCoverage: `${serie[0]?.mes || actual.mes}/${actual.mes}`,
      spatialCoverage: { "@type": "Place", name: "Ciudad Autónoma de Buenos Aires y Gran Buenos Aires, Argentina" },
      variableMeasured: "Mediana del precio de lista en USD por m²",
      distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE}/indice-precios-pozo/datos.csv` }],
    },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];

  return (
    <>
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Índice de precios en pozo" }]}
        eyebrow={`Índice mensual · corte ${new Date(actual.corte + "T12:00:00").toLocaleDateString("es-AR")}`}
        title="Índice de precios de departamentos en pozo"
        lead={`Mediana del precio por m² en pozo en CABA y GBA, mes a mes. Datos propios sobre ${g.nTotal} proyectos relevados, ${g.nM2} con USD/m² publicado.`}
      />
      <Container as="main" className="py-10 md:py-12 max-w-5xl">
        <JsonLd data={schema} />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Mediana USD/m²", usd(g.medM2)],
            ["Variación vs mes anterior", previo ? fmtVar(variacionGlobal) : "—"],
            ["Rango P25–P75", `${usd(g.p25)} – ${usd(g.p75)}`.replace(/USD /g, "")],
            ["Muestra", `${g.nM2} proyectos`],
          ].map(([k, v]) => (
            <div key={k} className="border border-outline-variant rounded-md p-4 bg-white">
              <p className="text-[12px] uppercase tracking-[0.12em] text-on-surface-variant">{k}</p>
              <p className="font-headline-sm text-[22px] text-primary mt-1">{v}</p>
            </div>
          ))}
        </div>

        <div id="respuesta" className="mt-8 border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl">
          <p className="text-body-lg text-primary">
            <strong>Dato de {mes}:</strong> el m² en pozo en CABA y GBA cotiza una mediana de <strong>{usd(g.medM2)}</strong>
            {previo ? <> ({fmtVar(variacionGlobal)} frente a {mesLabel(previo.mes)}, {usd(previo.global.medM2)})</> : null}.
            El "precio desde" mediano de un proyecto es {usd(g.medDesde)}. {actual.parcial ? "Dato parcial del mes en curso." : ""}
          </p>
        </div>

        <h2 className="font-headline-sm text-headline-sm text-primary mt-12 mb-1">Mediana por barrio</h2>
        <p className="text-on-surface-variant text-[14px]">Barrios y zonas con al menos {MIN_MUESTRA} proyectos con USD/m² publicado. Las muestras por barrio son chicas: tomalas como referencia.</p>
        <Barras filas={filas} />

        <div className="mt-6 overflow-x-auto border border-outline-variant rounded-xl">
          <table className="w-full text-[14px]">
            <thead className="bg-surface-container-low text-on-surface-variant">
              <tr>{["Barrio", `Mediana ${mes}`, "Mes anterior", "Variación", "Rango P25–P75", "Muestra"].map((h) => <th key={h} className="text-left font-medium px-3 py-2 whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.slug} id={f.slug} className="border-t border-outline-variant">
                  <td className="px-3 py-2"><Link href={`/desarrollos-inmobiliarios-en-${f.slug}/`} className="text-primary font-medium hover:underline">{f.label}</Link></td>
                  <td className="px-3 py-2 whitespace-nowrap">{usd(f.medM2)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{f.anterior ? usd(f.anterior) : "—"}</td>
                  <td className={`px-3 py-2 whitespace-nowrap ${f.variacion > 0 ? "text-[#8A5A00]" : f.variacion < 0 ? "text-[#1F5F3F]" : ""}`}>{fmtVar(f.variacion)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{f.p25 && f.p75 ? `${usd(f.p25)} – ${usd(f.p75)}` : "—"}</td>
                  <td className="px-3 py-2">{f.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[13px] text-on-surface-variant">¿Querés el detalle por barrio con precio de entrada por ambientes? Mirá el <Link href="/precio-departamentos-en-pozo-caba/" className="text-secondary underline">precio de departamentos en pozo en CABA por barrio</Link>.</p>

        <h2 className="font-headline-sm text-headline-sm text-primary mt-12 mb-3">Serie histórica</h2>
        <div className="overflow-x-auto border border-outline-variant rounded-xl max-w-3xl">
          <table className="w-full text-[14px]">
            <thead className="bg-surface-container-low text-on-surface-variant">
              <tr>{["Mes", "Mediana USD/m²", "Rango P25–P75", "Proyectos con precio", "Corte"].map((h) => <th key={h} className="text-left font-medium px-3 py-2 whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {[...serie].reverse().map((m) => (
                <tr key={m.mes} className="border-t border-outline-variant">
                  <td className="px-3 py-2 capitalize">{mesLabel(m.mes)}{m.parcial ? " (parcial)" : ""}</td>
                  <td className="px-3 py-2">{usd(m.global.medM2)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{usd(m.global.p25)} – {usd(m.global.p75)}</td>
                  <td className="px-3 py-2">{m.global.nM2}</td>
                  <td className="px-3 py-2">{new Date(m.corte + "T12:00:00").toLocaleDateString("es-AR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a href="/indice-precios-pozo/datos.csv" className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-md bg-primary text-on-primary text-[14px] font-semibold">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>Descargar CSV (serie completa)
          </a>
          <Link href="/calculadora-precio-m2/" className="inline-flex items-center min-h-[44px] px-5 rounded-md border border-outline-variant text-primary text-[14px] font-semibold hover:border-secondary">¿Está caro este m²? Calculalo</Link>
          <Link href="/prensa/" className="inline-flex items-center min-h-[44px] px-5 rounded-md border border-outline-variant text-primary text-[14px] font-semibold hover:border-secondary">Sala de prensa</Link>
        </div>

        <section id="metodologia" className="mt-12">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-3">Metodología</h2>
          <ul className="list-disc pl-5 space-y-2 text-on-surface-variant max-w-3xl">
            <li><b>Fuente:</b> precio de lista por m² publicado por la desarrolladora o la comercializadora en cada ficha activa de nuestro catálogo (proyectos en pozo y en construcción de CABA y GBA).</li>
            <li><b>Estadístico:</b> mediana (no promedio). El rango es el intervalo intercuartil (P25–P75).</li>
            <li><b>Filtros:</b> se descartan valores fuera de USD 400–20.000/m². Por barrio, solo se publica la mediana si hay {MIN_MUESTRA} o más proyectos con precio.</li>
            <li><b>Corte:</b> el mes en curso se recalcula a diario (dato parcial). El primer día de cada mes se cierra el corte del mes anterior y queda fijo en la serie.</li>
            <li><b>Límites:</b> es precio de lista, no de cierre; no ajusta por calidad, amenities ni plan de pagos. No constituye asesoramiento financiero.</li>
          </ul>
        </section>

        <section id="como-citar" className="mt-10 border border-outline-variant rounded-md p-5 bg-surface-container-low max-w-3xl">
          <h2 className="font-headline-sm text-[19px] text-primary">Cómo citar</h2>
          <p className="mt-2 text-[14px] text-on-surface-variant">Podés usar estos datos citando la fuente con link (licencia CC BY 4.0):</p>
          <p className="mt-3 font-mono text-[13px] bg-white border border-outline-variant rounded p-3 [overflow-wrap:anywhere]">{cita}</p>
          <p className="mt-3 text-[13px] text-on-surface-variant">Consultas de prensa: <a href="mailto:contacto@departamentosenpozo.com.ar" className="text-secondary underline">contacto@departamentosenpozo.com.ar</a></p>
        </section>

        <Faq items={faq} title="Preguntas frecuentes sobre el índice" />
        <div className="mt-10"><AlertaCTA titulo="Recibí el índice y los lanzamientos de tu zona" fuente="indice-pozo" /></div>
      </Container>
    </>
  );
}
