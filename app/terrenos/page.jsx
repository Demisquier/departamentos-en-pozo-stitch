// /terrenos/ — "Ofrecé tu terreno a desarrolladoras". Lead magnet B2B (propietarios de lotes en CABA/GBA).
// El pedido llega a contacto@ y lo presentamos a desarrolladoras activas en la zona solo con OK del titular.
import Container from "../_ui/Container";
import { PageHeader } from "../_ui/ds";
import Faq from "../_ui/Faq";
import JsonLd from "../_ui/JsonLd";
import { SITE } from "../../lib/constants";
import { Suspense } from "react";
import FormTerreno from "./FormTerreno";
import ListadoTerrenos from "./ListadoTerrenos";
import FormAvisoTerreno from "./FormAvisoTerreno";
import { terrenos, paraListado, ZONAS_TERRENO } from "../../lib/terrenos";

export const metadata = {
  title: { absolute: "Terrenos para desarrollar en CABA y GBA: listado y venta a desarrolladoras | Departamentos en Pozo" },
  description: "Terrenos aptos para desarrollo en CABA y GBA con filtros por zona, m², zonificación y unidades estimadas. ¿Tenés un lote? Ofrecelo gratis a desarrolladoras activas, venta o canje por m².",
  alternates: { canonical: `${SITE}/terrenos/` },
};

const PASOS = [
  ["edit_note", "Nos dejás los datos", "Dirección, superficie y, si lo sabés, zonificación y precio pretendido."],
  ["fact_check", "Lo revisamos", "Chequeamos ubicación y normativa general, y vemos qué desarrolladoras construyen hoy en la zona."],
  ["handshake", "Te presentamos", "Con tu OK, acercamos el lote a desarrolladoras activas. Vos decidís con quién avanzar."],
];

const FAQ = [
  ["¿Tiene costo?", "No. Publicar o enviarnos los datos de tu terreno es gratis y sin exclusividad."],
  ["¿Comparten mis datos?", "No sin tu OK. Primero revisamos el lote y te contamos qué desarrolladoras podrían estar interesadas; recién ahí, si estás de acuerdo, hacemos la presentación."],
  ["¿Se puede canjear por departamentos?", "Sí. Muchas desarrolladoras proponen canje (te pagan con m² del futuro edificio) o una combinación de dinero y m². Indicalo en comentarios si te interesa."],
  ["¿Qué terrenos buscan las desarrolladoras?", "En general lotes en barrios con demanda de pozo y normativa que permita varios pisos. Igual mandanos el tuyo: cada desarrolladora busca cosas distintas."],
  ["¿Necesito saber la zonificación?", "No es obligatorio. Si la tenés (por ejemplo, del Código Urbanístico de CABA), ayuda a responder más rápido."],
];

export default function TerrenosPage() {
  const items = paraListado(terrenos());
  const schema = { "@context": "https://schema.org", "@type": "Service", name: "Ofrecé tu terreno a desarrolladoras", provider: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE }, areaServed: "AR", url: `${SITE}/terrenos/` };
  const itemList = items.length ? { "@context": "https://schema.org", "@type": "ItemList", name: "Terrenos para desarrollar", itemListElement: items.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/terrenos/${t.slug}/`, name: t.titulo })) } : null;
  return (
    <main>
      <JsonLd data={[schema, itemList].filter(Boolean)} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Terrenos" }]}
        eyebrow="Terrenos para desarrollar"
        title="Terrenos para desarrollar en CABA y GBA"
        lead="Lotes aptos para proyectos residenciales, con superficie, zonificación y unidades estimadas. Si sos propietario, publicá el tuyo gratis: lo mostramos a desarrolladoras activas en tu zona sin compartir tus datos sin tu OK."
      >
        <div className="flex flex-wrap gap-3 mt-8">
          <a href="#form" className="ds-btn ds-btn--primary">Ofrecer mi terreno</a>
          <a href="#aviso" className="ds-btn ds-btn--secondary">Busco terrenos</a>
        </div>
      </PageHeader>
      <Container className="pt-12 md:pt-16">
        {items.length > 0 ? (
          <Suspense fallback={null}><ListadoTerrenos items={items} zonas={ZONAS_TERRENO} /></Suspense>
        ) : (
          <div className="ds-empty !text-left p-8 md:p-12 grid md:grid-cols-[1fr_1fr] gap-10 items-start">
            <div>
              <span className="material-symbols-outlined text-[36px] text-gold" aria-hidden="true">landscape</span>
              <h2 className="ds-h2 mt-3">Estamos sumando los primeros terrenos</h2>
              <p className="text-on-surface-variant mt-2">Publicamos solo lotes con OK del titular y datos revisados (superficie, zonificación y ubicación aproximada). Todavía no hay terrenos publicados.</p>
              <ul className="mt-4 space-y-2 text-[14px] text-on-surface-variant">
                <li><b className="text-primary">¿Tenés un lote?</b> Publicalo gratis y sin exclusividad: <a href="#form" className="ds-link">ofrecer mi terreno</a>.</li>
                <li><b className="text-primary">¿Sos desarrolladora?</b> Dejanos qué zona y superficie buscás y te avisamos apenas entre uno.</li>
              </ul>
            </div>
            <div id="aviso" className="scroll-mt-24 rounded-md border border-outline-variant bg-ivory p-6">
              <h3 className="font-semibold text-primary text-[17px] mb-3">Avisame cuando haya terrenos</h3>
              <FormAvisoTerreno tipo="aviso" />
            </div>
          </div>
        )}
        {items.length > 0 && (
          <section id="aviso" className="scroll-mt-24 mt-16 rounded-md border border-outline-variant p-6 md:p-10 bg-white max-w-3xl">
            <h2 className="ds-h2 mb-2">¿No encontrás lo que buscás?</h2>
            <p className="text-on-surface-variant text-[15px] mb-4">Dejanos zona y superficie y te avisamos cuando entre un terreno que coincida.</p>
            <FormAvisoTerreno tipo="aviso" />
          </section>
        )}
      </Container>
      <Container className="py-16 md:py-24 max-w-4xl">
        <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Propietarios</p>
        <h2 className="ds-h2 mt-3 mb-8">Cómo funciona</h2>
        <ol className="grid sm:grid-cols-3 gap-6">
          {PASOS.map(([ic, t, d], i) => (
            <li key={t} className="ds-card p-6">
              <span className="material-symbols-outlined text-gold" aria-hidden="true">{ic}</span>
              <p className="ds-card__title !text-[18px] mt-4">{i + 1}. {t}</p>
              <p className="text-[14px] leading-relaxed text-on-surface-variant mt-2">{d}</p>
            </li>
          ))}
        </ol>
        <section id="form" className="scroll-mt-24 mt-16 rounded-md border border-outline-variant p-6 md:p-10 bg-white">
          <h2 className="ds-h2 mb-6">Ofrecé tu terreno: datos del lote</h2>
          <FormTerreno />
        </section>
        <Faq items={FAQ} title="Preguntas frecuentes" />
      </Container>
    </main>
  );
}
