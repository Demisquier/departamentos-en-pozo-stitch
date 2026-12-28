// /anunciantes/ — Media kit web para desarrolladoras, inmobiliarias y proveedores.
// Solo números reales y verificables (GA4 + panel propio). Actualizar KPIS y FECHA_DATOS cada mes.
import Container from "../_ui/Container";
import Faq from "../_ui/Faq";
import JsonLd from "../_ui/JsonLd";
import { SITE } from "../../lib/constants";
import FormAnunciantes from "./FormAnunciantes";

export const metadata = {
  title: { absolute: "Anunciantes: publicá tus proyectos en pozo y medí tus leads | Departamentos en Pozo" },
  description: "Media kit para desarrolladoras e inmobiliarias: audiencia real, publicación gratis, reporte por proyecto, Destacados, campañas en Meta y Google y directorio destacado. Precios transparentes.",
  alternates: { canonical: `${SITE}/anunciantes/` },
  robots: { index: true, follow: true },
};

const FECHA_DATOS = "diciembre 2026";
const KPIS = [
  ["2.022", "sesiones en 28 días", "GA4"],
  ["2.840", "visitas a fichas de proyecto", "30 días"],
  ["96", "leads enviados directo a quien vende", "30 días"],
  ["18.574", "veces que un proyecto se vio en un listado", "30 días"],
  ["65%", "del tráfico llega desde Google", "GA4"],
  ["+790", "proyectos publicados en Argentina y Uruguay", "catálogo"],
];

const PRODUCTOS = [
  ["Publicación", "Gratis", "Ficha completa de cada proyecto. Cada consulta te llega directo por mail o WhatsApp, sin intermediarios."],
  ["Panel y reporte", "Gratis", "Impresiones, visitas, WhatsApp y leads por proyecto, comparación con tu barrio y qué mejorar."],
  ["Insignia “Datos verificados”", "Gratis", "Confirmás tus datos y tus fichas muestran la insignia durante 6 meses."],
  ["Destacados", "USD 99–149 por proyecto/mes", "Posición destacada y etiquetada en los listados de tu barrio y en la home."],
  ["Amplificá tus leads", "Fee 15% · 12% · fijo USD 750", "Campañas en Meta y Google con nuestra data de demanda. La ficha es la landing. Setup USD 300."],
  ["Directorio destacado", "USD 49–99/mes", "Tu empresa primera en su rubro del directorio, con la etiqueta “Destacado”."],
];

const MEDIMOS = [
  ["Impresiones", "Cuántas veces tu proyecto se vio en un listado."],
  ["Visitas", "Aperturas de la ficha, comparadas con tu barrio."],
  ["Contactos", "Formularios, chat y WhatsApp."],
  ["Conversión", "Qué porcentaje de las visitas termina en contacto."],
  ["Calidad", "Puntaje de 0 a 100 con lo que le falta a cada ficha."],
];

const PASOS = [
  ["Escribinos", "Completá el formulario o mandá un mail a contacto@departamentosenpozo.com.ar."],
  ["Publicamos", "Cargamos o actualizamos tus fichas con el material de tu web. Gratis."],
  ["Medimos", "Te mandamos tu link privado al reporte cuando haya datos para mostrar."],
  ["Crecés", "Si querés más, elegís Destacados o Amplificá. Sin permanencia mínima."],
];

const FAQ = [
  ["¿Publicar cuesta algo?", "No. Publicar tus proyectos, recibir las consultas y ver tu reporte es gratis. Solo se paga para destacar o para campañas gestionadas."],
  ["¿Puedo pagar para aparecer primero en el catálogo?", "No. El orden del catálogo no se vende. Los espacios pagos van etiquetados como “Destacado” y tienen un límite por página. Por eso los compradores confían en el sitio."],
  ["¿De dónde salen los números?", "Del tráfico propio del sitio (sin bots) y de Google Analytics. Si un dato no es confiable, no lo mostramos."],
  ["¿Hay permanencia?", "No. Destacados y directorio se pagan mes a mes. En Amplificá recomendamos 3 meses para que las campañas aprendan, y con ese compromiso el setup queda bonificado."],
];

export default function AnunciantesPage() {
  const schema = { "@context": "https://schema.org", "@type": "WebPage", name: "Anunciantes — Departamentos en Pozo", url: `${SITE}/anunciantes/`, about: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE, email: "contacto@departamentosenpozo.com.ar" } };
  return (
    <main>
      <JsonLd data={schema} />
      <section className="bg-[#0C1A36] text-white">
        <Container className="py-14 md:py-20 max-w-5xl">
          <p className="text-[12px] font-label-caps uppercase tracking-[0.18em] text-[#C9A04A]">Para desarrolladoras, inmobiliarias y proveedores</p>
          <h1 className="font-headline-md text-headline-md md:text-display-lg leading-tight mt-3 max-w-3xl">Donde la gente compara proyectos en pozo antes de decidir</h1>
          <p className="text-[17px] text-white/80 mt-5 max-w-2xl">Publicamos tu proyecto gratis, te mandamos cada consulta directo y te mostramos qué rinde cada ficha.</p>
          <a href="#contacto" className="inline-block mt-7 rounded-lg bg-[#C9A04A] text-[#0C1A36] px-6 py-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white">Hablemos</a>
        </Container>
      </section>

      <Container className="py-14 max-w-5xl">
        <section aria-labelledby="audiencia">
          <h2 id="audiencia" className="font-headline-sm text-headline-sm text-primary">Audiencia real</h2>
          <p className="text-[14px] text-on-surface-variant mt-1">Datos propios del sitio, sin bots · {FECHA_DATOS}</p>
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">
            {KPIS.map(([v, t, f]) => (
              <div key={t} className="rounded-xl border border-outline-variant p-5">
                <dt className="sr-only">{t}</dt>
                <dd className="font-headline-sm text-[30px] leading-none text-primary">{v}</dd>
                <dd className="text-[14px] text-on-surface-variant mt-2">{t}</dd>
                <dd className="text-[11px] uppercase tracking-wide text-[#8a6a22] mt-1">{f}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="ofrecemos" className="mt-16">
          <h2 id="ofrecemos" className="font-headline-sm text-headline-sm text-primary">Qué ofrecemos</h2>
          <div className="grid md:grid-cols-2 gap-4 mt-6">
            {PRODUCTOS.map(([n, p, d]) => (
              <article key={n} className="rounded-xl border border-outline-variant p-5">
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                  <h3 className="text-[17px] font-semibold text-primary">{n}</h3>
                  <span className="text-[13px] font-semibold text-[#8a6a22]">{p}</span>
                </div>
                <p className="text-[14.5px] text-on-surface-variant mt-2">{d}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 rounded-xl bg-surface-container-low border-l-4 border-[#C9A04A] p-5 text-[15px] text-primary">Nunca se paga para aparecer, <b>solo para destacar.</b> Todo lo pago va etiquetado.</p>
          <p className="text-[14px] mt-3"><a href="/desarrolladoras/amplifica/" className="text-primary underline decoration-[#C9A04A] underline-offset-4">Ver cómo funciona Amplificá</a></p>
        </section>

        <section aria-labelledby="medimos" className="mt-16">
          <h2 id="medimos" className="font-headline-sm text-headline-sm text-primary">Qué medimos por proyecto</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-6">
            {MEDIMOS.map(([t, d]) => (
              <li key={t} className="rounded-xl border border-outline-variant p-4"><p className="font-semibold text-primary text-[15px]">{t}</p><p className="text-[13.5px] text-on-surface-variant mt-1">{d}</p></li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="empezar" className="mt-16">
          <h2 id="empezar" className="font-headline-sm text-headline-sm text-primary">Cómo empezar</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            {PASOS.map(([t, d], i) => (
              <li key={t} className="border-t-2 border-[#C9A04A] pt-3"><span className="font-headline-sm text-[22px] text-[#C9A04A]">{i + 1}</span><p className="font-semibold text-primary mt-1">{t}</p><p className="text-[14px] text-on-surface-variant mt-1">{d}</p></li>
            ))}
          </ol>
          <p className="text-[14px] text-on-surface-variant mt-6">Material que más ayuda: 10 o más fotos o renders, video vertical de 15–30 s, brochure, lista de precios, tipologías con m², entrega, forma de pago y un WhatsApp comercial.</p>
        </section>

        <section id="contacto" aria-labelledby="contacto-t" className="mt-16 scroll-mt-24 max-w-3xl">
          <h2 id="contacto-t" className="font-headline-sm text-headline-sm text-primary mb-4">Hablemos</h2>
          <FormAnunciantes />
        </section>

        <div className="max-w-3xl"><Faq items={FAQ} title="Preguntas frecuentes" className="mt-16" /></div>
      </Container>
    </main>
  );
}
