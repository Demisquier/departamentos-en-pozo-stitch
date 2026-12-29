// /terrenos/ — Buscador de terrenos en venta, "resultados primero" (estilo portal): header compacto →
// filtros + conteo + cards (renderizadas en el servidor) → banner "¿Tenés un terreno?" → zonas → FAQ.
// Los terrenos son avisos de inmobiliarias en sus sitios oficiales; la consulta va a esa inmobiliaria
// con bcc a contacto@. El contenido para dueños vive en /terrenos/ofrecer/.
import Link from "next/link";
import Container from "../_ui/Container";
import { PageHeader } from "../_ui/ds";
import Faq from "../_ui/Faq";
import JsonLd from "../_ui/JsonLd";
import { SITE } from "../../lib/constants";
import ListadoTerrenos from "./ListadoTerrenos";
import FormAvisoTerreno from "./FormAvisoTerreno";
import { terrenos, paraListado, ZONAS_TERRENO, zonasTerreno, terrenosActualizado } from "../../lib/terrenos";

export function generateMetadata() {
  const n = terrenos().length;
  return {
    title: { absolute: `${n} terrenos en venta en CABA y GBA para desarrollar | Departamentos en Pozo` },
    description: `${n} terrenos en venta en Capital Federal y GBA publicados por inmobiliarias: precio, m², USD/m², zonificación e incidencia. Filtrá por barrio, superficie y precio, y consultá directo a la inmobiliaria.`,
    alternates: { canonical: `${SITE}/terrenos/` },
  };
}

const FAQ = [
  ["¿De dónde salen los terrenos del listado?", "De los sitios oficiales de las inmobiliarias que los comercializan (citamos el aviso original en cada ficha). Superficie, normativa y precio son los que publica cada inmobiliaria: verificalos antes de ofertar."],
  ["¿A quién le llega mi consulta?", "Directo a la inmobiliaria que publica el terreno. No cobramos comisión ni intermediamos la operación."],
  ["¿Qué es la incidencia?", "Es cuánto pagás de terreno por cada m² que vas a poder vender: precio del lote ÷ m² vendibles. Sirve para comparar lotes de distinto tamaño y normativa."],
  ["¿Qué diferencia hay entre USD/m² e incidencia?", "USD/m² divide el precio por la superficie del lote; la incidencia lo divide por los m² vendibles que permite la normativa. Para desarrollar, la incidencia es la métrica que manda."],
  ["¿Puedo pagar con departamentos (permuta)?", "Algunos dueños aceptan canje parcial por m² del futuro edificio. Usá el filtro «Permuta» o preguntalo en la consulta."],
  ["Tengo un terreno, ¿lo puedo publicar?", "Sí, gratis y sin exclusividad. Lo presentamos a desarrolladoras sin publicar tus datos. Empezá en «Ofrecer mi terreno»."],
];

export default function TerrenosPage() {
  const all = terrenos();
  const items = paraListado(all);
  const zonas = zonasTerreno();
  const act = terrenosActualizado();
  const nInmo = new Set(items.map((t) => t.fuente).filter(Boolean)).size;
  const itemList = items.length ? {
    "@context": "https://schema.org", "@type": "ItemList", name: "Terrenos en venta en CABA y GBA", numberOfItems: items.length,
    itemListElement: items.slice(0, 60).map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/terrenos/${t.slug}/`, name: t.titulo })),
  } : null;
  return (
    <div>
      <JsonLd data={[itemList].filter(Boolean)} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Terrenos" }]}
        title={`${items.length} terrenos en venta en CABA y GBA`}
        lead={`Lotes para desarrollar publicados por ${nInmo > 1 ? nInmo + " inmobiliarias" : "inmobiliarias"} en sus sitios oficiales, con precio, m², USD/m² e incidencia.${act ? ` Actualizado ${act.split("-").reverse().join("/")}.` : ""}`}
        aside={<Link href="/terrenos/ofrecer/" className="ds-btn ds-btn--secondary">¿Tenés un terreno? Ofrecelo</Link>}
      />
      <Container className="pt-8 md:pt-10">
        <div id="listado" className="scroll-mt-24">
          <ListadoTerrenos items={items} zonas={ZONAS_TERRENO} />
        </div>

        <section aria-label="Ofrecer un terreno" className="mt-14 rounded-md border border-outline-variant bg-white p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="material-symbols-outlined text-gold text-[32px]" aria-hidden="true">landscape</span>
            <div>
              <h2 className="text-primary text-[20px] font-semibold">¿Tenés un terreno? Ofrecelo</h2>
              <p className="text-[14px] text-on-surface-variant mt-1">Lo presentamos a desarrolladoras que construyen en pozo, sin publicar tus datos. Gratis y sin exclusividad.</p>
            </div>
          </div>
          <Link href="/terrenos/ofrecer/" className="ds-btn ds-btn--primary shrink-0">Ofrecer mi terreno</Link>
        </section>

        {zonas.length > 0 && (
          <nav aria-labelledby="t-zonas" className="mt-14">
            <h2 id="t-zonas" className="ds-h2 text-[22px]">Terrenos por zona</h2>
            <ul className="flex flex-wrap gap-2 mt-4">
              {zonas.map((z) => (
                <li key={z.slug}><Link href={`/terrenos/${z.slug}/`} className="ds-chip inline-flex items-center gap-1 rounded-full border border-outline-variant bg-white px-4 py-2 text-[13.5px] text-primary hover:border-primary">Terrenos en {z.nombre} <span className="text-on-surface-variant">({z.items.length})</span></Link></li>
              ))}
            </ul>
          </nav>
        )}

        <section id="aviso" className="scroll-mt-24 mt-14 rounded-md border border-outline-variant p-6 md:p-10 bg-white max-w-3xl">
          <h2 className="ds-h2 mb-2">¿No encontrás lo que buscás?</h2>
          <p className="text-on-surface-variant text-[15px] mb-4">Dejanos zona y superficie y te avisamos cuando entre un terreno que coincida.</p>
          <FormAvisoTerreno tipo="aviso" />
        </section>
      </Container>
      <Container className="py-14 md:py-20 max-w-4xl">
        <Faq items={FAQ} title="Preguntas frecuentes sobre terrenos" />
      </Container>
    </div>
  );
}
