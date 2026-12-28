// /terrenos/ — "Ofrecé tu terreno a desarrolladoras". Lead magnet B2B (propietarios de lotes en CABA/GBA).
// El pedido llega a contacto@ y lo presentamos a desarrolladoras activas en la zona solo con OK del titular.
import Container from "../_ui/Container";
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
      <section className="bg-[#0C1A36] text-white">
        <Container className="py-12 md:py-16 max-w-4xl">
          <p className="text-[12px] font-label-caps uppercase tracking-[0.18em] text-[#C9A04A]">Terrenos para desarrollar</p>
          <h1 className="font-headline-md text-headline-md md:text-display-lg leading-tight mt-2">Terrenos para desarrollar en CABA y GBA</h1>
          <p className="text-[17px] text-white/80 mt-4 max-w-2xl">Lotes aptos para proyectos residenciales, con superficie, zonificación y unidades estimadas. Si sos propietario, publicá el tuyo gratis: lo mostramos a desarrolladoras activas en tu zona sin compartir tus datos sin tu OK.</p>
          <div className="flex flex-wrap gap-3 mt-6">
            <a href="#form" className="inline-block rounded-lg bg-[#C9A04A] text-[#0C1A36] px-6 py-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white">Ofrecer mi terreno</a>
            <a href="#aviso" className="inline-block rounded-lg border border-white/40 text-white px-6 py-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white">Busco terrenos (desarrolladora)</a>
          </div>
        </Container>
      </section>
      <Container className="pt-10">
        {items.length > 0 ? (
          <Suspense fallback={null}><ListadoTerrenos items={items} zonas={ZONAS_TERRENO} /></Suspense>
        ) : (
          <div className="rounded-2xl border border-dashed border-outline-variant bg-surface p-8 md:p-10 grid md:grid-cols-[1fr_1fr] gap-8 items-start">
            <div>
              <span className="material-symbols-outlined text-[40px] text-link-gold" aria-hidden="true">landscape</span>
              <h2 className="font-headline-sm text-headline-sm text-primary mt-2">Estamos sumando los primeros terrenos</h2>
              <p className="text-on-surface-variant mt-2">Publicamos solo lotes con OK del titular y datos revisados (superficie, zonificación y ubicación aproximada). Todavía no hay terrenos publicados.</p>
              <ul className="mt-4 space-y-2 text-[14px] text-on-surface-variant">
                <li><b className="text-primary">¿Tenés un lote?</b> Publicalo gratis y sin exclusividad: <a href="#form" className="underline text-secondary">ofrecer mi terreno</a>.</li>
                <li><b className="text-primary">¿Sos desarrolladora?</b> Dejanos qué zona y superficie buscás y te avisamos apenas entre uno.</li>
              </ul>
            </div>
            <div id="aviso" className="scroll-mt-24 rounded-xl border border-outline-variant bg-white p-5">
              <h3 className="font-semibold text-primary text-[17px] mb-3">Avisame cuando haya terrenos</h3>
              <FormAvisoTerreno tipo="aviso" />
            </div>
          </div>
        )}
        {items.length > 0 && (
          <section id="aviso" className="scroll-mt-24 mt-10 rounded-2xl border border-outline-variant p-6 bg-surface max-w-3xl">
            <h2 className="font-headline-sm text-headline-sm text-primary mb-1">¿No encontrás lo que buscás?</h2>
            <p className="text-on-surface-variant text-[15px] mb-4">Dejanos zona y superficie y te avisamos cuando entre un terreno que coincida.</p>
            <FormAvisoTerreno tipo="aviso" />
          </section>
        )}
      </Container>
      <Container className="py-12 max-w-4xl">
        <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Cómo funciona para propietarios</h2>
        <ol className="grid sm:grid-cols-3 gap-4">
          {PASOS.map(([ic, t, d], i) => (
            <li key={t} className="rounded-xl border border-outline-variant p-5 bg-surface">
              <span className="material-symbols-outlined text-[#C9A04A]" aria-hidden="true">{ic}</span>
              <p className="font-semibold text-primary mt-2">{i + 1}. {t}</p>
              <p className="text-[14px] text-on-surface-variant mt-1">{d}</p>
            </li>
          ))}
        </ol>
        <section id="form" className="scroll-mt-24 mt-12 rounded-2xl border border-outline-variant p-6 bg-surface">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Ofrecé tu terreno: datos del lote</h2>
          <FormTerreno />
        </section>
        <Faq items={FAQ} title="Preguntas frecuentes" />
      </Container>
    </main>
  );
}
