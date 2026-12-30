// /anunciantes/ — Media kit web para desarrolladoras, inmobiliarias y proveedores.
// Solo números reales y verificables (GA4 + panel propio). Actualizar KPIS y FECHA_DATOS cada mes.
import Container from "../_ui/Container";
import Faq from "../_ui/Faq";
import JsonLd from "../_ui/JsonLd";
import { SITE } from "../../lib/constants";
import FormAnunciantes from "./FormAnunciantes";
import EstimadorLeads from "./EstimadorLeads";
import Planes from "./Planes";
import { PageHeader } from "../_ui/ds";
import { PLANES_DEV } from "../../lib/amplifica";

export const metadata = {
  title: { absolute: "Anunciantes: publicá y medí tus leads | Departamentos en Pozo" },
  description: "Media kit para desarrolladoras e inmobiliarias: audiencia real, publicación gratis, reporte por proyecto, Destacados y campañas en Meta y Google con estimador de leads. Precios transparentes.",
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
  ["636", "fichas activas en el catálogo", "panel propio"],
];

const PRODUCTOS = [
  ["storefront", "Publicación", "Gratis", "Ficha completa con precio, entrega, tipologías y fotos. Cada consulta te llega directo.", "Estar donde se comparan proyectos en pozo, sin pagar por aviso."],
  ["insights", "Panel y reporte", "Gratis", "Impresiones, visitas, WhatsApp y leads por proyecto, comparación con tu barrio y qué mejorar.", "Saber qué ficha rinde y qué cambiar para recibir más consultas."],
  ["verified", "Insignia “Datos verificados”", "Gratis", "Confirmás tus datos y tus fichas muestran la insignia durante 6 meses.", "Más confianza del comprador en el primer contacto."],
  ["bolt", "Impulso", "USD 55/mes por proyecto + pauta desde USD 50", "Una campaña mensual en Meta hacia tu ficha, con audiencia por barrio, precio y ambientes.", "Consultas extra desde el primer mes, aunque el sitio todavía esté creciendo."],
  ["trending_up", "Crecimiento", "USD 139/mes por proyecto + pauta desde USD 150", "Meta + Google (búsqueda y remarketing), creatividades con tu material y optimización quincenal.", "Más volumen y mejor costo por consulta en proyectos que necesitan vender."],
  ["campaign", "Amplificá", "Pauta desde USD 500 + fee 15% → 12% → 10%", "Campañas a medida para lanzamientos o varios proyectos. La ficha es la landing.", "Un volumen de leads predecible, con costo por lead medido."],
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
  ["Crecés", "Si querés más consultas, sumás Impulso, Crecimiento o Amplificá. Sin permanencia mínima."],
];

const FAQ = [
  ["¿Publicar cuesta algo?", "No. Publicar tus proyectos, recibir las consultas y ver tu reporte es gratis. Solo se paga por campañas gestionadas que llevan más compradores a tus fichas."],
  ["¿Por qué cada plan trae campaña?", "Porque el sitio todavía está creciendo (unas 2.400 sesiones por mes). Para que lo que pagás tenga impacto real, cada plan corre campañas en Meta o Google hacia tus fichas. La pauta se paga aparte y va 100% a la plataforma; nosotros cobramos solo el servicio, y te mostramos el resultado en el reporte."],
  ["¿Puedo pagar para aparecer primero en el catálogo?", "No. El orden del catálogo no se vende. Los espacios pagos van etiquetados como “Destacado” y tienen un límite por página. Por eso los compradores confían en el sitio."],
  ["¿De dónde salen los números?", "Del tráfico propio del sitio (sin bots) y de Google Analytics. Si un dato no es confiable, no lo mostramos."],
  ["¿Hay permanencia?", "No. Los planes se pagan mes a mes. Si te comprometés a 3 meses accedés al precio fundador (Impulso USD 49, Crecimiento USD 129) durante esos 3 meses, y en Amplificá el setup queda a mitad de precio."],
  ["¿Y si no recibo consultas?", "Si en los primeros 60 días la campaña de Impulso o Crecimiento no generó ninguna consulta, te damos un mes extra de ficha destacada sin cargo. La pauta no se reintegra porque ya se pagó a Meta o Google."],
  ["¿Por qué no venden posición destacada sola?", "Porque con el tráfico actual una posición sola no te garantiza resultados. La activamos cuando el sitio supere 5.000 sesiones por mes; mientras tanto, lo que pagás va a campañas medibles. Los clientes de Crecimiento la reciben sin costo extra cuando se active."],
];

export default function AnunciantesPage() {
  const schema = { "@context": "https://schema.org", "@type": "WebPage", name: "Anunciantes — Departamentos en Pozo", url: `${SITE}/anunciantes/`, about: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE, email: "contacto@departamentosenpozo.com.ar" } };
  return (
    <div>
      <JsonLd data={schema} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Anunciantes" }]}
        eyebrow="Media kit · Desarrolladoras e inmobiliarias"
        title="Donde la gente compara proyectos en pozo antes de decidir"
        lead="Publicamos tu proyecto gratis, te mandamos cada consulta directo y te mostramos qué rinde cada ficha. Si querés más, cada plan pago trae su propia campaña para que el impacto sea real desde el primer mes."
        aside={<a href="#contacto" className="inline-block rounded-lg bg-primary text-white px-6 py-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A04A]">Hablemos</a>}
      >
        <p className="text-[13px] mt-5"><a href="/anunciantes/directorios/" className="text-primary underline decoration-[#C9A04A] underline-offset-4">¿Sos proveedor, constructora o estudio? Mirá el media kit de directorios →</a></p>
      </PageHeader>

      <Container className="py-14 md:py-20 max-w-6xl">
        <section aria-labelledby="audiencia">
          <p className="ds-eyebrow">Audiencia real · {FECHA_DATOS}</p>
          <h2 id="audiencia" className="font-headline-sm text-headline-sm text-primary mt-2">Números propios, sin bots</h2>
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-px bg-outline-variant mt-8 rounded-2xl overflow-hidden border border-outline-variant">
            {KPIS.map(([v, t, f]) => (
              <div key={t} className="bg-white p-6">
                <dt className="sr-only">{t}</dt>
                <dd className="font-headline-sm text-[34px] leading-none text-primary">{v}</dd>
                <dd className="text-[14px] text-on-surface-variant mt-2">{t}</dd>
                <dd className="text-[11px] uppercase tracking-wide text-[#8a6a22] mt-1">{f}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="ofrecemos" className="mt-20">
          <p className="ds-eyebrow">Productos</p>
          <h2 id="ofrecemos" className="font-headline-sm text-headline-sm text-primary mt-2">Qué ofrecemos y qué lográs con cada cosa</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
            {PRODUCTOS.map(([ic, n, p, d, l]) => (
              <article key={n} className="rounded-2xl border border-outline-variant bg-white p-6 flex flex-col">
                <span className="material-symbols-outlined text-[28px] text-[#C9A04A]" aria-hidden="true">{ic}</span>
                <h3 className="text-[18px] font-semibold text-primary mt-3">{n}</h3>
                <p className="text-[12.5px] font-semibold text-[#8a6a22] mt-1">{p}</p>
                <p className="text-[14.5px] text-on-surface-variant mt-3 flex-1">{d}</p>
                <p className="text-[13.5px] text-primary mt-4 pt-4 border-t border-outline-variant"><span className="block text-[11px] uppercase tracking-wide font-semibold text-on-surface-variant mb-1">Qué lográs</span>{l}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="planes" className="mt-20">
          <p className="ds-eyebrow">Planes</p>
          <h2 id="planes" className="font-headline-sm text-headline-sm text-primary mt-2">Cada plan pago incluye campaña</h2>
          <p className="ds-lead mt-3 max-w-3xl">Hoy el sitio recibe unas 2.000 sesiones por mes. Para que pagar tenga impacto real desde el día uno, una parte de cada plan va directo a una campaña que corremos nosotros hacia tus fichas. Te mostramos la división exacta.</p>
          <div className="mt-10"><Planes planes={PLANES_DEV} destacado="impulso" nota="Sin permanencia: se paga mes a mes. Precio fundador con compromiso de 3 meses; el descuento es sobre el servicio, la pauta se invierte completa. Garantía: si en 60 días la campaña no generó consultas, el tercer mes de servicio es bonificado." /></div>
          <p className="mt-6 rounded-xl bg-surface-container-low border-l-4 border-[#C9A04A] p-5 text-[15px] text-primary">Nunca se paga para aparecer, <b>solo para destacar.</b> Todo lo pago va etiquetado.</p>
        </section>

        <section aria-labelledby="estimador" className="mt-20">
          <p className="ds-eyebrow">Estimador</p>
          <h2 id="estimador" className="font-headline-sm text-headline-sm text-primary mt-2 mb-8">¿Cuántos leads podrías recibir?</h2>
          <EstimadorLeads />
          <p className="text-[14px] mt-4"><a href="/desarrolladoras/amplifica/" className="text-primary underline decoration-[#C9A04A] underline-offset-4">Ver cómo funciona Amplificá paso a paso →</a></p>
        </section>

        <section aria-labelledby="medimos" className="mt-20">
          <p className="ds-eyebrow">Medición</p>
          <h2 id="medimos" className="font-headline-sm text-headline-sm text-primary mt-2">Qué medimos por proyecto</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-8">
            {MEDIMOS.map(([t, d]) => (
              <li key={t} className="rounded-xl border border-outline-variant bg-white p-5"><p className="font-semibold text-primary text-[15px]">{t}</p><p className="text-[13.5px] text-on-surface-variant mt-1">{d}</p></li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="empezar" className="mt-20">
          <p className="ds-eyebrow">Cómo empezar</p>
          <h2 id="empezar" className="font-headline-sm text-headline-sm text-primary mt-2">Cuatro pasos</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
            {PASOS.map(([t, d], i) => (
              <li key={t} className="border-t border-[#C9A04A] pt-4"><span className="font-headline-sm text-[28px] text-[#C9A04A]">{String(i + 1).padStart(2, "0")}</span><p className="font-semibold text-primary mt-1">{t}</p><p className="text-[14px] text-on-surface-variant mt-1">{d}</p></li>
            ))}
          </ol>
          <p className="text-[14px] text-on-surface-variant mt-8 max-w-3xl">Material que más ayuda: 10 o más fotos o renders, video vertical de 15–30 s, brochure, lista de precios, tipologías con m², entrega, forma de pago y un WhatsApp comercial.</p>
        </section>

        <section id="contacto" aria-labelledby="contacto-t" className="mt-20 scroll-mt-24 max-w-3xl">
          <h2 id="contacto-t" className="font-headline-sm text-headline-sm text-primary mb-4">Hablemos</h2>
          <FormAnunciantes />
        </section>

        <div className="max-w-3xl"><Faq items={FAQ} title="Preguntas frecuentes" className="mt-20" /></div>
      </Container>
    </div>
  );
}
