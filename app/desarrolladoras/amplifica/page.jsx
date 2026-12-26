// /desarrolladoras/amplifica/ — Landing B2B "Amplificá tus leads": campañas gestionadas en Meta y Google para
// desarrolladoras e inmobiliarias. Concierge MVP: el pedido llega a contacto@ y las campañas se arman a mano
// con plantillas (audiencias, KW, copies) a partir de los datos del sitio. Precios transparentes, sin promesas infladas.
import { Suspense } from "react";
import Container from "../../_ui/Container";
import Faq from "../../_ui/Faq";
import JsonLd from "../../_ui/JsonLd";
import { SITE } from "../../../lib/constants";
import FormAmplifica from "./FormAmplifica";

export const metadata = {
  title: { absolute: "Amplificá tus leads con campañas en Meta y Google | Departamentos en Pozo" },
  description: "Campañas en Meta y Google para proyectos en pozo, armadas con datos reales de búsqueda por barrio, precio y ambientes. Setup USD 300 + 15% de la inversión. Reporte mensual.",
  alternates: { canonical: `${SITE}/desarrolladoras/amplifica/` },
};

const PASOS = [
  ["payments", "Nos contás tu presupuesto", "Proyecto, presupuesto mensual y objetivo. Si tenés videos, renders o brochure, mejor."],
  ["tune", "Armamos las campañas", "Audiencias, keywords por barrio y tipología, y creatividades con los datos de tu ficha."],
  ["mark_email_read", "Te llegan los leads", "Directo a tu mail o WhatsApp, con el origen de cada consulta (Meta, Google o el sitio)."],
  ["monitoring", "Reporte y optimización", "Reporte mensual con costo por lead. Ajustamos audiencias, KW y anuncios según lo que convierte."],
];

const FAQ = [
  ["¿Quién paga la pauta?", "La desarrolladora, directo a Meta y Google desde su propia cuenta publicitaria (nos das acceso como partner). Nosotros facturamos solo el setup y el fee de gestión. Así no hay intermediación de fondos y la cuenta y su historial quedan siempre a tu nombre."],
  ["¿Cuántos leads voy a recibir?", "No prometemos un número fijo: depende del producto, el precio y el presupuesto. Como referencia, el costo por lead inmobiliario en Meta en Argentina suele rondar USD 13–20; nuestro objetivo es bajarlo usando la ficha del proyecto como landing y audiencias armadas con búsquedas reales del sitio. Lo vas a ver en el reporte mensual."],
  ["¿Hay permanencia mínima?", "No. Recomendamos al menos 3 meses para que las campañas aprendan y se optimicen, pero podés pausar cuando quieras avisando con 15 días."],
  ["¿Qué necesito para empezar?", "Una ficha publicada en Departamentos en Pozo, una cuenta publicitaria de Meta y/o Google (si no tenés, te ayudamos a crearla) y el material del proyecto: fotos, renders, videos o brochure."],
];

export default function AmplificaPage() {
  const schema = { "@context": "https://schema.org", "@type": "Service", name: "Amplificá tus leads — campañas gestionadas en Meta y Google", provider: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE }, areaServed: "AR", url: `${SITE}/desarrolladoras/amplifica/` };
  return (
    <main>
      <JsonLd data={schema} />
      <section className="bg-[#0C1A36] text-white">
        <Container className="py-12 md:py-16 max-w-4xl">
          <p className="text-[12px] font-label-caps uppercase tracking-[0.18em] text-[#C9A04A]">Para desarrolladoras e inmobiliarias</p>
          <h1 className="font-headline-md text-headline-md md:text-display-lg leading-tight mt-2">Duplicá tus leads con campañas en Meta y Google</h1>
          <p className="text-[17px] text-white/80 mt-4 max-w-2xl">Usamos lo que sabemos de quienes buscan pozo en el sitio —barrio, precio y ambientes— para armar audiencias y keywords, y llevamos el tráfico a la ficha de tu proyecto, que ya convierte.</p>
          <a href="#pedido" className="inline-block mt-6 rounded-lg bg-[#C9A04A] text-[#0C1A36] px-6 py-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white">Pedir propuesta</a>
        </Container>
      </section>

      <Container className="py-12 max-w-4xl">
        <h2 className="font-headline-sm text-headline-sm text-primary mb-6">Cómo funciona</h2>
        <ol className="grid sm:grid-cols-2 gap-4">
          {PASOS.map(([icon, t, d], i) => (
            <li key={t} className="rounded-xl border border-outline-variant p-5 bg-surface-container-low flex gap-3">
              <span className="material-symbols-outlined text-[24px] text-link-gold shrink-0" aria-hidden="true">{icon}</span>
              <div><p className="font-semibold text-primary"><span className="sr-only">Paso {i + 1}: </span>{t}</p><p className="text-[14px] text-on-surface-variant mt-1">{d}</p></div>
            </li>
          ))}
        </ol>

        <h2 className="font-headline-sm text-headline-sm text-primary mt-12 mb-4">Precio, sin letra chica</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[["USD 300", "Setup único: estructura de campañas, audiencias, KW, creatividades y tracking."], ["15%", "Fee mensual de gestión sobre la inversión en pauta."], ["USD 250/mes", "Inversión mínima en pauta, pagada por vos directo a Meta / Google."]].map(([v, d]) => (
            <div key={v} className="rounded-xl border-2 border-[#C9A04A]/60 p-5 text-center">
              <p className="text-[28px] font-bold text-[#0C1A36]">{v}</p><p className="text-[13.5px] text-on-surface-variant mt-1">{d}</p>
            </div>
          ))}
        </div>
        <p className="text-[13px] text-on-surface-variant mt-3">Ejemplo: con USD 600/mes de pauta, el fee es USD 90/mes. Sin permanencia.</p>

        <section id="pedido" className="mt-12 scroll-mt-24" aria-labelledby="pedido-t">
          <h2 id="pedido-t" className="font-headline-sm text-headline-sm text-primary mb-1">Pedí tu propuesta</h2>
          <p className="text-[14px] text-on-surface-variant mb-4">Te respondemos en 24 h hábiles. Nada se activa sin tu aprobación.</p>
          <Suspense fallback={null}><FormAmplifica /></Suspense>
        </section>

        <Faq items={FAQ} title="Preguntas frecuentes" />
      </Container>
    </main>
  );
}
