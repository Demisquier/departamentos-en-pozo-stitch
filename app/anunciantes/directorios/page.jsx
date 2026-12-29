// /anunciantes/directorios/ — Media kit para proveedores, constructoras, estudios y servicios del directorio B2B.
// Honesto: el directorio es nuevo y el tráfico del sitio todavía es chico; la exposición garantizada viene de la campaña incluida.
import Container from "../../_ui/Container";
import Faq from "../../_ui/Faq";
import JsonLd from "../../_ui/JsonLd";
import { PageHeader } from "../../_ui/ds";
import { SITE } from "../../../lib/constants";
import { PLANES_DIR, PANEL } from "../../../lib/amplifica";
import { RUBROS } from "../../../lib/directorio";
import FormAnunciantes from "../FormAnunciantes";
import Planes from "../Planes";
import EstimadorExposicion from "./EstimadorExposicion";

export const metadata = {
  title: { absolute: "Anunciá en el directorio B2B | Departamentos en Pozo" },
  description: "Media kit para constructoras, estudios de arquitectura, corralones, escribanías y proveedores: perfil premium, destacado por rubro y campañas a desarrolladoras incluidas. Precio fundador.",
  alternates: { canonical: `${SITE}/anunciantes/directorios/` },
  robots: { index: true, follow: true },
};

const AUDIENCIA = [
  [String(PANEL.sesiones28d.toLocaleString("es-AR")), "sesiones en 28 días en todo el sitio", "GA4"],
  ["190", "desarrolladoras en el directorio", "directorio"],
  ["352", "inmobiliarias que comercializan pozo", "directorio"],
  ["636", "proyectos en pozo activos", "catálogo"],
];

const POR_QUE = [
  ["groups", "Audiencia de compra", "Quien entra a un directorio de proveedores de obra está armando o comprando un proyecto: desarrolladoras, constructoras y compradores en pozo."],
  ["campaign", "Campaña incluida", "Como el directorio es nuevo, cada plan pago incluye pauta que corremos nosotros a desarrolladoras y constructoras. La exposición no depende solo del tráfico orgánico."],
  ["sell", "Leads B2B directos", "Las consultas te llegan por mail o WhatsApp, sin intermediarios. Medimos visitas y contactos de tu perfil."],
  ["workspace_premium", "Precio fundador", "Con compromiso de 3 meses: Perfil Pro USD 24 y Destacado USD 59. Los primeros de cada rubro lo mantienen 12 meses."],
];

const FAQ = [
  ["¿Cuánto tráfico tiene el directorio?", `Es una sección nueva: hoy el sitio completo recibe unas ${PANEL.sesiones28d.toLocaleString("es-AR")} sesiones en 28 días. Por eso cada plan pago incluye una campaña: la exposición garantizada viene de la pauta, y el tráfico orgánico se suma a medida que el directorio posiciona en Google.`],
  ["¿Qué significa “Destacado”?", "Tu empresa aparece entre los primeros 3 lugares de su rubro con la etiqueta “Destacado · patrocinado”. Hay como máximo 3 por rubro."],
  ["¿Cómo se usa la pauta incluida?", "La invertimos en Meta o LinkedIn con segmentación a desarrolladoras, constructoras y profesionales del sector, llevando el tráfico a tu perfil. Te informamos impresiones, visitas y contactos reales cada mes."],
  ["¿Hay permanencia?", "No. Se paga mes a mes. El precio fundador pide 3 meses de compromiso y se mantiene 12 meses mientras sigas activo. El descuento es sobre el servicio: la pauta se invierte completa."],
  ["¿Por qué tan accesible?", "Queremos que muchas empresas del sector estén y que vean resultados medibles para renovar. Cuando el directorio tenga más tráfico propio, los precios de lista van a acompañar ese valor; quien entra como fundador lo mantiene."],
];

export default function AnunciantesDirectorios() {
  const schema = { "@context": "https://schema.org", "@type": "WebPage", name: "Anunciantes del directorio — Departamentos en Pozo", url: `${SITE}/anunciantes/directorios/` };
  return (
    <div>
      <JsonLd data={schema} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Anunciantes", href: "/anunciantes/" }, { name: "Directorios" }]}
        eyebrow="Media kit · Proveedores, constructoras y estudios"
        title="Llegá a las desarrolladoras que están armando su próximo proyecto"
        lead="Un directorio B2B por rubro dentro del sitio especializado en pozo. Perfil premium, destacado por rubro y una campaña incluida en cada plan para que la exposición sea real desde el primer mes."
        aside={<a href="#contacto" className="inline-block rounded-lg bg-primary text-white px-6 py-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A04A]">Reservar mi lugar</a>}
      >
        <p className="text-[13px] mt-5"><a href="/anunciantes/" className="text-primary underline decoration-[#C9A04A] underline-offset-4">¿Sos desarrolladora o inmobiliaria? Mirá el media kit de proyectos →</a></p>
      </PageHeader>

      <Container className="py-14 md:py-20 max-w-6xl">
        <section aria-labelledby="aud">
          <p className="ds-eyebrow">Audiencia · {PANEL.fecha}</p>
          <h2 id="aud" className="font-headline-sm text-headline-sm text-primary mt-2">Dónde vas a estar</h2>
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-px bg-outline-variant mt-8 rounded-2xl overflow-hidden border border-outline-variant">
            {AUDIENCIA.map(([v, t, f]) => (
              <div key={t} className="bg-white p-6"><dt className="sr-only">{t}</dt><dd className="font-headline-sm text-[32px] leading-none text-primary">{v}</dd><dd className="text-[14px] text-on-surface-variant mt-2">{t}</dd><dd className="text-[11px] uppercase tracking-wide text-[#8a6a22] mt-1">{f}</dd></div>
            ))}
          </dl>
          <p className="text-[13px] text-on-surface-variant mt-3">Las sesiones son del sitio completo, no solo del directorio, que es una sección nueva.</p>
        </section>

        <section aria-labelledby="pq" className="mt-20">
          <p className="ds-eyebrow">Por qué</p>
          <h2 id="pq" className="font-headline-sm text-headline-sm text-primary mt-2">Qué lográs</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
            {POR_QUE.map(([ic, t, d]) => (
              <article key={t} className="rounded-2xl border border-outline-variant bg-white p-6"><span className="material-symbols-outlined text-[28px] text-[#C9A04A]" aria-hidden="true">{ic}</span><h3 className="font-semibold text-primary mt-3">{t}</h3><p className="text-[14px] text-on-surface-variant mt-2">{d}</p></article>
            ))}
          </div>
        </section>

        <section aria-labelledby="rubros" className="mt-20">
          <p className="ds-eyebrow">Rubros</p>
          <h2 id="rubros" className="font-headline-sm text-headline-sm text-primary mt-2">Elegí tu rubro</h2>
          <ul className="flex flex-wrap gap-2 mt-6">
            {RUBROS.map((r) => <li key={r.slug}><a href={`/directorio/${r.slug}/`} className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-white px-4 py-2 text-[14px] text-primary hover:border-[#C9A04A]"><span className="material-symbols-outlined text-[18px] text-[#C9A04A]" aria-hidden="true">{r.icon}</span>{r.nombre}</a></li>)}
          </ul>
        </section>

        <section aria-labelledby="planes" className="mt-20">
          <p className="ds-eyebrow">Planes · precio fundador</p>
          <h2 id="planes" className="font-headline-sm text-headline-sm text-primary mt-2">Cada plan pago incluye campaña</h2>
          <div className="mt-10"><Planes planes={PLANES_DIR} destacado="destacado" nota="Mes a mes, sin permanencia. Precio fundador con 3 meses de compromiso, congelado 12 meses. Máximo 3 destacados por rubro. Hoy el valor principal es la campaña incluida; la posición suma a medida que crece el tráfico." /></div>
        </section>

        <section aria-labelledby="est" className="mt-20">
          <p className="ds-eyebrow">Estimador</p>
          <h2 id="est" className="font-headline-sm text-headline-sm text-primary mt-2 mb-8">¿Cuánta exposición te da la campaña?</h2>
          <EstimadorExposicion />
        </section>

        <section id="contacto" aria-labelledby="ct" className="mt-20 scroll-mt-24 max-w-3xl">
          <h2 id="ct" className="font-headline-sm text-headline-sm text-primary mb-4">Reservá tu lugar en el rubro</h2>
          <FormAnunciantes tipoInicial="Proveedor / servicio" interesInicial="Directorio destacado" />
        </section>

        <div className="max-w-3xl"><Faq items={FAQ} title="Preguntas frecuentes" className="mt-20" /></div>
      </Container>
    </div>
  );
}
