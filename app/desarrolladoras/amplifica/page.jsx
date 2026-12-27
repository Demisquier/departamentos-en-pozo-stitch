// /desarrolladoras/amplifica/ — Landing B2B "Amplificá tus leads": campañas gestionadas en Meta y Google para
// desarrolladoras e inmobiliarias. Concierge MVP: el pedido llega a contacto@ y las campañas se arman a mano
// con plantillas (audiencias, KW, copies) a partir de los datos del sitio. Precios transparentes, sin promesas infladas.
import { Suspense } from "react";
import Container from "../../_ui/Container";
import Faq from "../../_ui/Faq";
import JsonLd from "../../_ui/JsonLd";
import { SITE } from "../../../lib/constants";
import FormAmplifica from "./FormAmplifica";
import CalculadoraFee from "./CalculadoraFee";

export const metadata = {
  title: { absolute: "Amplificá tus leads con campañas en Meta y Google | Departamentos en Pozo" },
  description: "Campañas en Meta y Google para proyectos en pozo, armadas con datos reales de búsqueda por barrio, precio y ambientes. Fee desde 15% de la pauta, fijo USD 750 en presupuestos altos. Reporte mensual.",
  alternates: { canonical: `${SITE}/desarrolladoras/amplifica/` },
};

const PASOS = [
  ["payments", "Nos contás tu presupuesto", "Proyecto, presupuesto mensual y objetivo. Si tenés videos, renders o brochure, mejor."],
  ["tune", "Armamos las campañas", "Audiencias, keywords por barrio y tipología, y creatividades con los datos de tu ficha."],
  ["mark_email_read", "Te llegan los leads", "Directo a tu mail o WhatsApp, con el origen de cada consulta (Meta, Google o el sitio)."],
  ["monitoring", "Reporte y optimización", "Reporte mensual con costo por lead. Ajustamos audiencias, KW y anuncios según lo que convierte."],
];

const FAQ = [
  ["¿Quién paga la pauta?", "La desarrolladora, directo a Meta y Google desde su propia cuenta publicitaria (nos das acceso como partner). Nosotros facturamos aparte solo el setup y el fee de gestión. Así no hay intermediación de fondos y la cuenta y su historial quedan siempre a tu nombre."],
  ["¿Cuántos leads voy a recibir?", "No prometemos un número fijo: depende del producto, el precio y el presupuesto. Como referencia, el costo por lead inmobiliario en Meta en Argentina suele rondar USD 13–20; nuestro objetivo es bajarlo usando la ficha del proyecto como landing y audiencias armadas con búsquedas reales del sitio. Lo vas a ver en el reporte mensual."],
  ["¿Hay permanencia mínima?", "No. Recomendamos al menos 3 meses para que las campañas aprendan y se optimicen; si te comprometés a 3 meses, el setup de USD 300 queda bonificado. Podés pausar avisando con 15 días."],
  ["¿Cómo se calcula el fee?", "Es escalonado sobre la inversión mensual en pauta: hasta USD 2.000, 15% (mínimo USD 150/mes); de USD 2.001 a 6.000, 12%; más de USD 6.000, fijo USD 750/mes. A más inversión, menor porcentaje."],
  ["¿Y si todavía no recibo consultas en el sitio?", "Amplificá funciona mejor cuando la ficha ya demostró que convierte (3 o más contactos en 30 días). Si todavía no llegaste, dejanos tus datos: completamos la ficha con más material y te avisamos cuando tengas data para arrancar."],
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
        <nav aria-label="Secciones" className="flex flex-wrap gap-2 mb-10 text-[13px]">
          {[["que-es","Qué es"],["para-quien","Para quién"],["como","Cómo funciona"],["necesitamos","Qué necesitamos"],["precios","Precios"],["medimos","Qué medimos"],["pedido","Pedir propuesta"]].map(([h,t]) => <a key={h} href={`#${h}`} className="rounded-full border border-outline-variant px-3 py-1.5 text-primary hover:border-[#C9A04A]">{t}</a>)}
        </nav>

        <section id="que-es" className="scroll-mt-24">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-3">Qué es</h2>
          <p className="text-[15.5px] text-on-surface-variant max-w-3xl">Un servicio de campañas gestionadas en Meta (Facebook e Instagram) y Google para proyectos en pozo. Armamos, publicamos y optimizamos los anuncios; los leads te llegan directo a vos, con el origen marcado. La pauta sale de tu cuenta publicitaria y nosotros cobramos un fee de gestión aparte.</p>
        </section>

        <section id="para-quien" className="scroll-mt-24 mt-10">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-3">Para quién</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl border-2 border-[#C9A04A]/60 p-5"><p className="font-semibold text-primary">Listo para amplificar</p><p className="text-[14px] text-on-surface-variant mt-1">Tu proyecto ya recibió 3 o más contactos en los últimos 30 días en Departamentos en Pozo. La ficha convierte: sumarle tráfico pago multiplica el resultado.</p></div>
            <div className="rounded-xl border border-outline-variant p-5 bg-surface-container-low"><p className="font-semibold text-primary">Todavía sin data</p><p className="text-[14px] text-on-surface-variant mt-1">Si aún no tenés consultas, primero mejoramos la ficha (fotos, precios, tipologías). Dejanos tus datos y te avisamos cuando tengas data para arrancar.</p></div>
          </div>
        </section>

        <section id="como" className="scroll-mt-24 mt-10">
        <h2 className="font-headline-sm text-headline-sm text-primary mb-6">Cómo funciona</h2>
        <ol className="grid sm:grid-cols-2 gap-4">
          {PASOS.map(([icon, t, d], i) => (
            <li key={t} className="rounded-xl border border-outline-variant p-5 bg-surface-container-low flex gap-3">
              <span className="material-symbols-outlined text-[24px] text-link-gold shrink-0" aria-hidden="true">{icon}</span>
              <div><p className="font-semibold text-primary"><span className="sr-only">Paso {i + 1}: </span>{t}</p><p className="text-[14px] text-on-surface-variant mt-1">{d}</p></div>
            </li>
          ))}
        </ol>
        </section>

        <section id="necesitamos" className="scroll-mt-24 mt-10">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Qué necesitamos de vos</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-outline-variant p-5"><p className="font-semibold text-primary mb-2">Accesos</p><ul className="text-[14px] text-on-surface-variant space-y-1.5 list-disc pl-5">
              <li>Acceso de partner a tu cuenta publicitaria de Meta (Business Manager).</li><li>Vinculación de tu cuenta de Google Ads a nuestra MCC.</li><li>Si no tenés cuentas, te guiamos para crearlas a tu nombre.</li><li>Mail y WhatsApp donde querés recibir los leads.</li></ul></div>
            <div className="rounded-xl border border-outline-variant p-5"><p className="font-semibold text-primary mb-2">Material del proyecto</p><ul className="text-[14px] text-on-surface-variant space-y-1.5 list-disc pl-5">
              <li>Renders (mínimo 6) y fotos de obra.</li><li>Video vertical 9:16 de 15 a 30 segundos.</li><li>Brochure en PDF.</li><li>Lista de precios y tipologías disponibles.</li><li>Condiciones de financiación (anticipo y cuotas).</li></ul></div>
          </div>
        </section>

        <section id="precios" className="scroll-mt-24 mt-10">
        <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Precios, sin letra chica</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[["15%", "Pauta hasta USD 2.000/mes. Fee mínimo USD 150."], ["12%", "Pauta de USD 2.001 a 6.000/mes."], ["USD 750", "Fijo mensual con pauta de más de USD 6.000."]].map(([v, d]) => (
            <div key={v} className="rounded-xl border-2 border-[#C9A04A]/60 p-5 text-center">
              <p className="text-[28px] font-bold text-[#0C1A36]">{v}</p><p className="text-[13.5px] text-on-surface-variant mt-1">{d}</p>
            </div>
          ))}
        </div>
        <ul className="text-[13.5px] text-on-surface-variant mt-3 space-y-1 list-disc pl-5">
          <li>Setup único USD 300: estructura de campañas, audiencias, keywords, creatividades y tracking. Bonificado si te comprometés a 3 meses.</li>
          <li>Pauta mínima USD 300/mes, pagada por vos directo a Meta y Google desde tu cuenta. Nuestro fee se factura aparte.</li>
        </ul>
        <div className="mt-5"><CalculadoraFee /></div>
        </section>

        <section id="medimos" className="scroll-mt-24 mt-10">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-3">Qué medimos y reportamos</h2>
          <div className="grid sm:grid-cols-3 gap-3 text-[14px]">
            {[["Costo por lead", "Por canal, campaña y anuncio."], ["Calidad del lead", "Tu feedback desde el panel: contactado, interesado, descartado."], ["Leads por proyecto", "Con origen (Meta, Google o el sitio) en cada mail."], ["Inversión vs. resultado", "Pauta gastada, impresiones, clics y CTR."], ["Creatividades ganadoras", "Qué imagen, video y copy convierten mejor."], ["Próximos pasos", "Qué ajustamos el mes siguiente y por qué."]].map(([t, d]) => (
              <div key={t} className="rounded-lg border border-outline-variant p-4"><p className="font-semibold text-primary">{t}</p><p className="text-on-surface-variant mt-1">{d}</p></div>
            ))}
          </div>
          <p className="text-[13px] text-on-surface-variant mt-3">Reporte mensual por mail y en tu panel privado.</p>
        </section>

        <Faq items={FAQ} title="Preguntas frecuentes" />
        <section id="pedido" className="mt-12 scroll-mt-24" aria-labelledby="pedido-t">
          <h2 id="pedido-t" className="font-headline-sm text-headline-sm text-primary mb-1">Pedí tu propuesta</h2>
          <p className="text-[14px] text-on-surface-variant mb-4">Te respondemos en 24 h hábiles. Nada se activa sin tu aprobación.</p>
          <Suspense fallback={null}><FormAmplifica /></Suspense>
        </section>

      </Container>
    </main>
  );
}
