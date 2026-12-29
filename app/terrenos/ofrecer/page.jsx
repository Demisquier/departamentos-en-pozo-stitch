// /terrenos/ofrecer/ — Para dueños: ofrecer un terreno a desarrolladoras (→ contacto@, solo con su OK).
// Contenido que antes estaba debajo del listado en /terrenos/.
import Link from "next/link";
import Container from "../../_ui/Container";
import { PageHeader } from "../../_ui/ds";
import Faq from "../../_ui/Faq";
import JsonLd from "../../_ui/JsonLd";
import { SITE } from "../../../lib/constants";
import FormTerreno from "../FormTerreno";
import { entradasRubro, hrefRubro, rubroPorSlug } from "../../../lib/directorio";

export const metadata = {
  title: { absolute: "Vendé tu terreno a desarrolladoras en CABA y GBA | Departamentos en Pozo" },
  description: "Ofrecé tu terreno gratis y sin exclusividad a desarrolladoras que construyen en pozo. Venta o canje por m². No publicamos tus datos ni la dirección exacta.",
  alternates: { canonical: `${SITE}/terrenos/ofrecer/` },
};

const PASOS = [
  ["edit_note", "Nos dejás los datos", "Dirección, superficie y, si lo sabés, zonificación y precio pretendido. Tarda 2 minutos."],
  ["fact_check", "Lo revisamos", "Chequeamos ubicación y normativa general, y vemos qué desarrolladoras construyen hoy en esa zona."],
  ["visibility", "Lo publicamos sin tus datos", "Con tu OK, el lote aparece en el listado con barrio, m² y zonificación. Nunca mostramos tu nombre, teléfono ni la dirección exacta."],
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
];

export default async function OfrecerTerrenoPage() {
  let nDevs = 0;
  try { nDevs = (await entradasRubro("desarrolladoras")).length; } catch { nDevs = 0; }
  const urlDevs = hrefRubro(rubroPorSlug("desarrolladoras"));
  const schema = { "@context": "https://schema.org", "@type": "Service", name: "Ofrecé tu terreno a desarrolladoras", provider: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE }, areaServed: "AR", url: `${SITE}/terrenos/ofrecer/` };
  return (
    <div>
      <JsonLd data={schema} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Terrenos", href: "/terrenos/" }, { name: "Ofrecer mi terreno" }]}
        eyebrow="Para dueños"
        title="Ofrecé tu terreno a desarrolladoras"
        lead="Lo presentamos a desarrolladoras que hoy construyen en pozo, sin publicar tus datos ni la dirección exacta. Podés vender, canjear por m² del futuro edificio o conocer cuánto interés hay. Gratis y sin exclusividad."
      >
        <div className="flex flex-wrap gap-3 mt-8">
          <a href="#form" className="ds-btn ds-btn--primary">Cargar mi terreno</a>
          <Link href="/terrenos/" className="ds-btn ds-btn--secondary">Ver terrenos en venta</Link>
        </div>
      </PageHeader>
      <Container className="py-14 md:py-20 max-w-4xl">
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
              <li className="border-t border-outline-variant pt-3"><b className="text-primary font-medium">Las consultas de tu lote pasan por nosotros.</b> Si una desarrolladora se interesa, te contactamos y vos decidís si seguís.</li>
              <li className="border-t border-outline-variant pt-3"><b className="text-primary font-medium">Sin exclusividad ni costo.</b> Podés retirarlo cuando quieras respondiendo el mail.</li>
            </ul>
          </section>
        </div>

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
    </div>
  );
}
