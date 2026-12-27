// /terrenos/ — "Ofrecé tu terreno a desarrolladoras". Lead magnet B2B (propietarios de lotes en CABA/GBA).
// El pedido llega a contacto@ y lo presentamos a desarrolladoras activas en la zona solo con OK del titular.
import Container from "../_ui/Container";
import Faq from "../_ui/Faq";
import JsonLd from "../_ui/JsonLd";
import { SITE } from "../../lib/constants";
import FormTerreno from "./FormTerreno";

export const metadata = {
  title: { absolute: "Vendé tu terreno a una desarrolladora en CABA y GBA | Departamentos en Pozo" },
  description: "¿Tenés un lote en CABA o GBA? Ofrecelo a desarrolladoras que hoy construyen en tu zona. Gratis, sin exclusividad y sin compartir tus datos sin tu OK. Venta o canje por m².",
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
  const schema = { "@context": "https://schema.org", "@type": "Service", name: "Ofrecé tu terreno a desarrolladoras", provider: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE }, areaServed: "AR", url: `${SITE}/terrenos/` };
  return (
    <main>
      <JsonLd data={schema} />
      <section className="bg-[#0C1A36] text-white">
        <Container className="py-12 md:py-16 max-w-4xl">
          <p className="text-[12px] font-label-caps uppercase tracking-[0.18em] text-[#C9A04A]">Para propietarios de lotes</p>
          <h1 className="font-headline-md text-headline-md md:text-display-lg leading-tight mt-2">Ofrecé tu terreno a desarrolladoras que construyen en tu zona</h1>
          <p className="text-[17px] text-white/80 mt-4 max-w-2xl">Seguimos cientos de proyectos en pozo en CABA y GBA y sabemos quién está comprando tierra. Dejanos los datos de tu lote: gratis, sin exclusividad y sin compartir nada sin tu OK.</p>
          <a href="#form" className="inline-block mt-6 rounded-lg bg-[#C9A04A] text-[#0C1A36] px-6 py-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white">Enviar mi terreno</a>
        </Container>
      </section>
      <Container className="py-12 max-w-4xl">
        <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Cómo funciona</h2>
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
          <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Datos del terreno</h2>
          <FormTerreno />
        </section>
        <Faq items={FAQ} title="Preguntas frecuentes" />
      </Container>
    </main>
  );
}
