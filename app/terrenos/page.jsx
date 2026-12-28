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
import { entradasRubro, hrefRubro, rubroPorSlug } from "../../lib/directorio";

export const metadata = {
  title: { absolute: "Terrenos para desarrollar en CABA y GBA: listado y venta a desarrolladoras | Departamentos en Pozo" },
  description: "Terrenos aptos para desarrollo en CABA y GBA con filtros por zona, m², zonificación y unidades estimadas. ¿Tenés un lote? Ofrecelo gratis a desarrolladoras activas, venta o canje por m².",
  alternates: { canonical: `${SITE}/terrenos/` },
};

const PASOS = [
  ["edit_note", "Nos dejás los datos", "Dirección, superficie y, si lo sabés, zonificación y precio pretendido. Tarda 2 minutos."],
  ["fact_check", "Lo revisamos", "Chequeamos ubicación y normativa general, y vemos qué desarrolladoras construyen hoy en esa zona."],
  ["visibility", "Lo publicamos sin tus datos", "Con tu OK, el lote aparece en este listado con barrio, m² y zonificación. Nunca mostramos tu nombre, teléfono ni la dirección exacta."],
  ["handshake", "Te presentamos interesados", "Cuando una desarrolladora consulta, te contactamos a vos. Vos decidís con quién hablar y si vendés, canjeás o no avanzás."],
];

const DATOS = [
  ["Ubicación", "Dirección o esquina (solo la usamos internamente) y barrio."],
  ["Superficie", "m² del terreno y, si lo sabés, frente y fondo."],
  ["Normativa", "Zonificación o lo que permita construir (por ejemplo, según el Código Urbanístico de CABA). Opcional."],
  ["Expectativa", "Precio pretendido o si te interesa canje por m². Opcional."],
  ["Contacto", "Tu nombre, mail y teléfono, para avisarte. No se publican."],
];

const FAQ = [
  ["¿Tiene costo?", "No. Publicar o enviarnos los datos de tu terreno es gratis y sin exclusividad."],
  ["¿Comparten mis datos?", "No sin tu OK. Primero revisamos el lote y te contamos qué desarrolladoras podrían estar interesadas; recién ahí, si estás de acuerdo, hacemos la presentación."],
  ["¿Se puede canjear por departamentos?", "Sí. Muchas desarrolladoras proponen canje (te pagan con m² del futuro edificio) o una combinación de dinero y m². Indicalo en comentarios si te interesa."],
  ["¿Qué terrenos buscan las desarrolladoras?", "En general lotes en barrios con demanda de pozo y normativa que permita varios pisos. Igual mandanos el tuyo: cada desarrolladora busca cosas distintas."],
  ["¿Necesito saber la zonificación?", "No es obligatorio. Si la tenés (por ejemplo, del Código Urbanístico de CABA), ayuda a responder más rápido."],
  ["¿Publican la dirección de mi terreno?", "No. En el listado se ve el barrio, la superficie y la zonificación. La dirección exacta y tus datos de contacto quedan reservados."],
  ["¿Cuánto tarda?", "Revisamos cada lote en pocos días hábiles y te escribimos antes de publicarlo o presentarlo."],
  ["Soy desarrolladora, ¿cómo consulto?", "Desde la ficha de cada terreno, con el botón de consulta. Si no hay terrenos que encajen, dejanos zona y superficie y te avisamos."],
];

export default async function TerrenosPage() {
  const items = paraListado(terrenos());
  let nDevs = 0;
  try { nDevs = (await entradasRubro("desarrolladoras")).length; } catch { nDevs = 0; }
  const urlDevs = hrefRubro(rubroPorSlug("desarrolladoras"));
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
        <section aria-label="Para quién es" className="grid md:grid-cols-2 gap-6 mb-14">
          <div className="ds-card p-6 md:p-8">
            <span className="material-symbols-outlined text-gold" aria-hidden="true">landscape</span>
            <h2 className="ds-card__title mt-4">¿Tenés un terreno?</h2>
            <p className="text-[14.5px] leading-relaxed text-on-surface-variant mt-2">Lo mostramos a desarrolladoras que hoy construyen en pozo, sin publicar tus datos. Podés vender, canjear por departamentos del futuro edificio o simplemente conocer cuánto interés hay. Gratis y sin exclusividad.</p>
            <a href="#form" className="ds-link inline-block mt-4 text-[14px]">Ofrecer mi terreno →</a>
          </div>
          <div className="ds-card p-6 md:p-8">
            <span className="material-symbols-outlined text-gold" aria-hidden="true">domain</span>
            <h2 className="ds-card__title mt-4">¿Sos desarrolladora?</h2>
            <p className="text-[14.5px] leading-relaxed text-on-surface-variant mt-2">Encontrá lotes con superficie, zonificación y unidades estimadas. Filtrá por zona y tamaño, y consultá: nosotros hacemos el contacto con el dueño. Si no hay lo que buscás, dejanos el criterio y te avisamos.</p>
            <a href="#aviso" className="ds-link inline-block mt-4 text-[14px]">Avisame cuando haya terrenos →</a>
          </div>
        </section>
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
        <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Paso a paso</p>
        <h2 className="ds-h2 mt-3 mb-8">Cómo funciona</h2>
        <ol className="grid sm:grid-cols-2 gap-6">
          {PASOS.map(([ic, t, d], i) => (
            <li key={t} className="ds-card p-6">
              <span className="material-symbols-outlined text-gold" aria-hidden="true">{ic}</span>
              <p className="ds-card__title !text-[18px] mt-4">{i + 1}. {t}</p>
              <p className="text-[14px] leading-relaxed text-on-surface-variant mt-2">{d}</p>
            </li>
          ))}
        </ol>

        <div className="grid md:grid-cols-2 gap-10 mt-16">
          <section aria-labelledby="t-datos">
            <h2 id="t-datos" className="ds-h2">Qué datos te pedimos</h2>
            <dl className="mt-6 space-y-4">
              {DATOS.map(([t, d]) => (
                <div key={t} className="border-t border-outline-variant pt-3">
                  <dt className="text-[14.5px] font-medium text-primary">{t}</dt>
                  <dd className="text-[14px] text-on-surface-variant mt-1">{d}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-labelledby="t-despues">
            <h2 id="t-despues" className="ds-h2">Qué pasa después</h2>
            <ul className="mt-6 space-y-4 text-[14.5px] text-on-surface-variant">
              <li className="border-t border-outline-variant pt-3"><b className="text-primary font-medium">Confidencialidad.</b> No publicamos tu nombre, teléfono, mail ni la dirección exacta: solo barrio, m² y zonificación.</li>
              <li className="border-t border-outline-variant pt-3"><b className="text-primary font-medium">Nada sin tu OK.</b> Antes de publicar o presentar el lote a alguien, te confirmamos por mail.</li>
              <li className="border-t border-outline-variant pt-3"><b className="text-primary font-medium">Las consultas pasan por nosotros.</b> Si una desarrolladora se interesa, te contactamos y vos decidís si seguís.</li>
              <li className="border-t border-outline-variant pt-3"><b className="text-primary font-medium">Sin exclusividad ni costo.</b> Podés retirarlo cuando quieras respondiendo el mail.</li>
            </ul>
          </section>
        </div>

        <section aria-labelledby="t-ejemplo" className="mt-16">
          <h2 id="t-ejemplo" className="ds-h2">Así se ve una ficha de terreno</h2>
          <p className="text-on-surface-variant text-[14.5px] mt-2">Ejemplo ilustrativo para que veas qué información se publica. <b className="text-primary font-medium">No es un terreno real.</b></p>
          <div className="mt-6 ds-card p-6 md:p-8 max-w-2xl border-dashed" data-nosnippet aria-label="Ejemplo ilustrativo de ficha de terreno">
            <span className="inline-flex self-start text-[11px] uppercase tracking-[0.14em] text-link-gold">Ejemplo ilustrativo</span>
            <p className="ds-card__title mt-3">Lote en barrio de ejemplo · 400 m²</p>
            <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-[13.5px]">
              {[["Zona", "CABA"], ["Superficie", "400 m²"], ["Zonificación", "Ejemplo: corredor medio"], ["Unidades estimadas", "≈ 20 (ejemplo)"]].map(([k, v]) => (
                <div key={k}><dt className="text-on-surface-variant text-[12px] uppercase tracking-wider">{k}</dt><dd className="text-primary mt-1">{v}</dd></div>
              ))}
            </dl>
            <p className="text-[13.5px] text-on-surface-variant mt-5">Precio: a consultar · Acepta canje por m²</p>
            <p className="mt-5 pt-4 border-t border-surface-container text-[13px] text-primary">Botón «Consultar por este terreno» → la consulta llega a nosotros, no al dueño.</p>
          </div>
        </section>

        <section aria-labelledby="t-quien" className="mt-16 rounded-md border border-outline-variant bg-white p-6 md:p-8">
          <h2 id="t-quien" className="ds-h2">¿Quién compra terrenos?</h2>
          <p className="text-on-surface-variant text-[14.5px] mt-3 max-w-measure">Las desarrolladoras que construyen proyectos en pozo{nDevs ? ` — en nuestro directorio hay ${nDevs}` : ""}. Buscan lotes en barrios con demanda, con normativa que permita varios pisos, y suelen ofrecer pago en dinero, canje por m² o una combinación.</p>
          <a href={urlDevs} className="ds-link inline-block mt-4 text-[14px]">Ver el directorio de desarrolladoras →</a>
        </section>

        <section id="form" className="scroll-mt-24 mt-16 rounded-md border border-outline-variant p-6 md:p-10 bg-white">
          <h2 className="ds-h2 mb-6">Ofrecé tu terreno: datos del lote</h2>
          <FormTerreno />
        </section>
        <Faq items={FAQ} title="Preguntas frecuentes" />
      </Container>
    </main>
  );
}
