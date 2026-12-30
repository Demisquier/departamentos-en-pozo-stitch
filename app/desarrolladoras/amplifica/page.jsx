// /desarrolladoras/amplifica/ — Landing B2B "Amplificá tus leads": campañas gestionadas en Meta y Google para
// desarrolladoras e inmobiliarias. Modelo prepago: las campañas corren desde NUESTRA cuenta publicitaria; la empresa
// pide propuesta → recibe link privado de estado → paga pauta + fee → manda material → campaña activa → reporte.
import { Suspense } from "react";
import Container from "../../_ui/Container";
import Faq from "../../_ui/Faq";
import JsonLd from "../../_ui/JsonLd";
import { SITE } from "../../../lib/constants";
import FormAmplifica from "./FormAmplifica";
import CalculadoraFee from "./CalculadoraFee";
import FlujoAmplifica from "./FlujoAmplifica";
import EstimadorLeads from "../../anunciantes/EstimadorLeads";
import { PageHeader } from "../../_ui/ds";
import { getDesarrollos } from "../../../lib/wp";
import { mapDesarrollos } from "../../../lib/catalogo";

export const metadata = {
  title: { absolute: "Amplificá tus leads con Meta y Google | Departamentos en Pozo" },
  description: "Campañas en Meta y Google para proyectos en pozo, armadas con datos reales de búsqueda por barrio, precio y ambientes. Fee desde 10% de la pauta (escalonado 15%, 12% y 10%). Planes por proyecto desde USD 55. Reporte mensual.",
  alternates: { canonical: `${SITE}/desarrolladoras/amplifica/` },
};

const PASOS = [
  ["payments", "Pedís la propuesta", "Proyecto, pauta mensual y objetivo. Recibís un link privado para seguir cada paso."],
  ["tune", "Pagás y nos mandás el material", "Pauta + fee por adelantado (MercadoPago o transferencia). Sin cuentas que configurar: corre desde la nuestra."],
  ["mark_email_read", "Activamos y te llegan los leads", "Audiencias, keywords y creatividades con los datos de tu ficha. Cada consulta llega directo, con su origen."],
  ["monitoring", "Reporte y optimización", "Reporte mensual con costo por lead. Ajustamos audiencias, KW y anuncios según lo que convierte."],
];

const FAQ = [
  ["¿Tengo que crear una cuenta publicitaria?", "No. Las campañas corren desde la cuenta de Departamentos en Pozo: no tenés que configurar nada en Meta ni en Google. Pagás por adelantado la pauta del mes más el fee, y te mandamos factura."],
  ["¿La pauta se devuelve si cancelo?", "La pauta que todavía no se invirtió, sí (menos los costos bancarios). La ya invertida en Meta o Google no es reembolsable. El fee cubre la gestión del mes en curso."],
  ["¿Cuántos leads voy a recibir?", "No prometemos un número fijo: depende del producto, el precio y el presupuesto. Como referencia, el costo por lead inmobiliario en Meta en Argentina suele rondar USD 13–20; nuestro objetivo es bajarlo usando la ficha del proyecto como landing y audiencias armadas con búsquedas reales del sitio. Lo vas a ver en el reporte mensual."],
  ["¿Hay permanencia mínima?", "No. Recomendamos al menos 3 meses para que las campañas aprendan y se optimicen; si te comprometés a 3 meses, el setup de USD 150 queda a mitad de precio (USD 75). Podés pausar avisando con 15 días."],
  ["¿Cómo se calcula el fee?", "Es escalonado sobre la inversión mensual en pauta: hasta USD 2.000, 15% (mínimo USD 120/mes); de USD 2.001 a 6.000, 12%; más de USD 6.000, 10% (mínimo USD 720). Aparte, la pauta lleva los impuestos de la plataforma a costo y un 6% de costos impositivos y bancarios. A más inversión, menor porcentaje. Si el primer mes el costo por lead supera el doble del estimado, rehacemos la estrategia sin cargo y sumamos un mes de ficha destacada gratis."],
  ["¿Hay algo más chico para un solo proyecto?", "Sí. Impulso (USD 55/mes + pauta desde USD 50) y Crecimiento (USD 139/mes + pauta desde USD 150) son planes por proyecto con campaña incluida. Los ves en /anunciantes/."],
  ["¿Y si todavía no recibo consultas en el sitio?", "Amplificá funciona mejor cuando la ficha ya demostró que convierte (3 o más contactos en 30 días). Si todavía no llegaste, dejanos tus datos: completamos la ficha con más material y te avisamos cuando tengas data para arrancar."],
  ["¿Qué necesito para empezar?", "Una ficha publicada en Departamentos en Pozo y el material del proyecto: fotos, renders, un video corto o brochure. No necesitás cuentas publicitarias propias."],
];

export default async function AmplificaPage() {
  let proyectos = [];
  try { proyectos = mapDesarrollos(await getDesarrollos()).map((i) => ({ slug: i.slug, nombre: i.nombre, barrio: i.barrio || "" })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")); } catch (e) { proyectos = []; }
  const schema = { "@context": "https://schema.org", "@type": "Service", name: "Amplificá tus leads — campañas gestionadas en Meta y Google", provider: { "@type": "Organization", name: "Departamentos en Pozo", url: SITE }, areaServed: "AR", url: `${SITE}/desarrolladoras/amplifica/` };
  return (
    <div>
      <JsonLd data={schema} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Anunciantes", href: "/anunciantes/" }, { name: "Amplificá" }]}
        eyebrow="Para desarrolladoras e inmobiliarias"
        title="Duplicá tus leads con campañas en Meta y Google"
        lead="Usamos lo que sabemos de quienes buscan pozo en el sitio —barrio, precio y ambientes— para armar audiencias y keywords, y llevamos el tráfico a la ficha de tu proyecto, que ya convierte. Vos no configurás nada."
        aside={<a href="#pedido" className="inline-block rounded-lg bg-primary text-white px-6 py-3 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A04A]">Pedir propuesta</a>}
      >
        <dl className="grid grid-cols-3 gap-4 mt-8 max-w-xl">
          {[["USD 500", "pauta mínima/mes"], ["48 h", "de material a campaña activa"], ["0", "cuentas que configurar"]].map(([v, l]) => (
            <div key={l} className="border-t border-[#C9A04A] pt-3"><dt className="sr-only">{l}</dt><dd className="font-headline-sm text-[26px] text-primary leading-none">{v}</dd><dd className="text-[12.5px] text-on-surface-variant mt-1">{l}</dd></div>
          ))}
        </dl>
      </PageHeader>

      <Container className="py-14 md:py-20 max-w-6xl">
        <nav aria-label="Secciones" className="flex flex-wrap gap-2 mb-10 text-[13px]">
          {[["que-es","Qué es"],["resultados","Resultados estimados"],["para-quien","Para quién"],["como","Cómo funciona"],["necesitamos","Qué necesitamos"],["precios","Precios"],["medimos","Qué medimos"],["pedido","Pedir propuesta"]].map(([h,t]) => <a key={h} href={`#${h}`} className="rounded-full border border-outline-variant px-3 py-1.5 text-primary hover:border-[#C9A04A]">{t}</a>)}
        </nav>

        <section id="que-es" className="scroll-mt-24">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-3">Qué es</h2>
          <p className="text-[15.5px] text-on-surface-variant max-w-3xl">Un servicio de campañas gestionadas en Meta (Facebook e Instagram) y Google para proyectos en pozo. Armamos, publicamos y optimizamos los anuncios desde nuestra cuenta; los leads te llegan directo a vos, con el origen marcado. Pagás por adelantado la pauta del mes más un fee de gestión, y seguís todo desde un link privado.</p>
        </section>

        <section id="resultados" className="scroll-mt-24 mt-16" aria-labelledby="res-t">
          <p className="ds-eyebrow">Resultados estimados</p>
          <h2 id="res-t" className="font-headline-sm text-headline-sm text-primary mt-2 mb-3">De la pauta a los leads</h2>
          <p className="text-[15px] text-on-surface-variant max-w-3xl mb-8">Elegí cuánto querés invertir y te mostramos el rango de leads esperable y lo que te costaría cada uno, con el fee incluido.</p>
          <EstimadorLeads conOrganico={false} titulo="Pauta → leads → costo por lead" />
        </section>

        <section id="para-quien" className="scroll-mt-24 mt-16">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-3">Para quién</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl border-2 border-[#C9A04A]/60 p-5"><p className="font-semibold text-primary">Listo para amplificar</p><p className="text-[14px] text-on-surface-variant mt-1">Tu proyecto ya recibió 3 o más contactos en los últimos 30 días en Departamentos en Pozo. La ficha convierte: sumarle tráfico pago multiplica el resultado.</p></div>
            <div className="rounded-xl border border-outline-variant p-5 bg-surface-container-low"><p className="font-semibold text-primary">Todavía sin data</p><p className="text-[14px] text-on-surface-variant mt-1">Si aún no tenés consultas, primero mejoramos la ficha (fotos, precios, tipologías). Dejanos tus datos y te avisamos cuando tengas data para arrancar.</p></div>
          </div>
        </section>

        <section id="como" className="scroll-mt-24 mt-16" aria-labelledby="como-t">
          <p className="ds-eyebrow">Cómo funciona</p>
          <h2 id="como-t" className="font-headline-sm text-headline-sm text-primary mt-2 mb-10">Del pedido a la campaña activa en una semana</h2>
          <FlujoAmplifica />
        </section>

        <section id="necesitamos" className="scroll-mt-24 mt-16">
          <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Qué necesitamos de vos</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-outline-variant p-5"><p className="font-semibold text-primary mb-2">Datos</p><ul className="text-[14px] text-on-surface-variant space-y-1.5 list-disc pl-5">
              <li>Mail y WhatsApp donde querés recibir los leads.</li><li>Datos de facturación.</li><li>Nada más: no hace falta que crees ni compartas cuentas publicitarias.</li></ul></div>
            <div className="rounded-xl border border-outline-variant p-5"><p className="font-semibold text-primary mb-2">Material del proyecto</p><ul className="text-[14px] text-on-surface-variant space-y-1.5 list-disc pl-5">
              <li>Renders (mínimo 6) y fotos de obra.</li><li>Video vertical 9:16 de 15 a 30 segundos.</li><li>Brochure en PDF.</li><li>Lista de precios y tipologías disponibles.</li><li>Condiciones de financiación (anticipo y cuotas).</li></ul></div>
          </div>
        </section>

        <section id="precios" className="scroll-mt-24 mt-16">
        <h2 className="font-headline-sm text-headline-sm text-primary mb-4">Precios, sin letra chica</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[["15%", "Pauta hasta USD 2.000/mes. Fee mínimo USD 120."], ["12%", "Pauta de USD 2.001 a 6.000/mes."], ["10%", "Pauta de más de USD 6.000/mes. Mínimo USD 720."]].map(([v, d]) => (
            <div key={v} className="rounded-xl border-2 border-[#C9A04A]/60 p-5 text-center">
              <p className="text-[28px] font-bold text-[#0C1A36]">{v}</p><p className="text-[13.5px] text-on-surface-variant mt-1">{d}</p>
            </div>
          ))}
        </div>
        <ul className="text-[13.5px] text-on-surface-variant mt-3 space-y-1 list-disc pl-5">
          <li>Setup único USD 150: estructura de campañas, audiencias, keywords, creatividades y tracking. USD 75 si te comprometés a 3 meses.</li>
          <li>Compromiso de resultado: si el primer mes el costo por lead supera el doble del estimado, rehacemos la estrategia sin cargo y sumamos un mes de ficha destacada gratis.</li>
          <li>¿Un solo proyecto y presupuesto chico? Mirá los planes <a href="/anunciantes/#planes" className="underline decoration-[#C9A04A] underline-offset-4 text-primary">Impulso y Crecimiento</a>.</li>
          <li>Pauta mínima USD 500/mes, prepaga junto con el fee. Transferencia sin recargo; MercadoPago +8%. Precios + IVA. La pauta lleva los impuestos que cobra la plataforma (a costo, se factura el real) y un 6% de costos impositivos y bancarios. La pauta ya invertida no es reembolsable.</li>
        </ul>
        <div className="mt-5"><CalculadoraFee /></div>
        </section>

        <section id="medimos" className="scroll-mt-24 mt-16">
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
          <p className="text-[14px] text-on-surface-variant mb-4">Te respondemos en 24 h hábiles con la propuesta. No se cobra nada hasta que la aceptes.</p>
          <Suspense fallback={null}><FormAmplifica proyectos={proyectos} /></Suspense>
        </section>

      </Container>
    </div>
  );
}
