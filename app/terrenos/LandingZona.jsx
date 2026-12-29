// Landing SEO por zona/barrio: /terrenos/{slug}/ (p. ej. /terrenos/almagro/, /terrenos/capital-federal/).
// Server component: mismo buscador que /terrenos/ (cards en el HTML), filtrado a la zona, + resumen
// con datos reales (rango de precio, USD/m² mediano) + ItemList schema + links a otras zonas.
import Link from "next/link";
import Container from "../_ui/Container";
import { PageHeader } from "../_ui/ds";
import JsonLd from "../_ui/JsonLd";
import { SITE } from "../../lib/constants";
import ListadoTerrenos from "./ListadoTerrenos";
import { paraListado, zonasTerreno, ZONAS_TERRENO, usdTxt } from "../../lib/terrenos";

const mediana = (a) => { const s = a.filter(Boolean).sort((x, y) => x - y); if (!s.length) return null; const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

function resumen(items) {
  const precios = items.map((t) => t.precio).filter(Boolean);
  const usdm2 = mediana(items.map((t) => t.usdM2));
  const m2 = mediana(items.map((t) => t.m2));
  const inmos = [...new Set(items.map((t) => t.fuente).filter(Boolean))];
  return { min: precios.length ? Math.min(...precios) : null, max: precios.length ? Math.max(...precios) : null, usdm2, m2, inmos };
}

export function metadataZona(z) {
  const items = paraListado(z.items);
  const r = resumen(items);
  return {
    title: { absolute: `${z.titulo} | Departamentos en Pozo` },
    description: `${items.length} terrenos en venta en ${z.nombre}${r.min ? ` desde ${usdTxt(r.min)}` : ""}${r.usdm2 ? `, USD ${r.usdm2.toLocaleString("es-AR")}/m² mediano` : ""}. Precio, m², zonificación e incidencia; consultá directo a la inmobiliaria.`,
    alternates: { canonical: `${SITE}/terrenos/${z.slug}/` },
  };
}

export default function LandingZonaTerrenos({ z }) {
  const items = paraListado(z.items);
  const r = resumen(items);
  const otras = zonasTerreno().filter((o) => o.slug !== z.slug);
  const lugar = z.nombre;
  const itemList = {
    "@context": "https://schema.org", "@type": "ItemList", name: z.titulo, numberOfItems: items.length,
    itemListElement: items.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/terrenos/${t.slug}/`, name: t.titulo })),
  };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
    { "@type": "ListItem", position: 2, name: "Terrenos", item: `${SITE}/terrenos/` },
    { "@type": "ListItem", position: 3, name: z.nombre, item: `${SITE}/terrenos/${z.slug}/` },
  ] };
  const fijo = z.tipo === "barrio" ? { zona: true, barrio: true } : { zona: true };
  return (
    <div>
      <JsonLd data={[itemList, crumbs]} />
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Terrenos", href: "/terrenos/" }, { name: z.nombre }]}
        title={z.titulo}
        lead={`${items.length} terrenos en venta en ${lugar}${r.min ? `, de ${usdTxt(r.min)} a ${usdTxt(r.max)}` : ""}${r.usdm2 ? `; valor mediano USD ${r.usdm2.toLocaleString("es-AR")}/m² de lote` : ""}. Publicados por ${r.inmos.length > 1 ? r.inmos.join(" y ") : r.inmos[0] || "inmobiliarias"} en sus sitios oficiales.`}
        aside={<Link href="/terrenos/ofrecer/" className="ds-btn ds-btn--secondary">¿Tenés un terreno en {z.nombre}? Ofrecelo</Link>}
      />
      <Container className="pt-8 md:pt-10">
        <ListadoTerrenos items={items} zonas={ZONAS_TERRENO} fijo={fijo} lugar={lugar} />

        <section aria-labelledby="t-datos" className="mt-14 grid sm:grid-cols-3 gap-4">
          <h2 id="t-datos" className="sr-only">Datos de terrenos en {z.nombre}</h2>
          <div className="ds-card p-6"><p className="ds-eyebrow">Terrenos publicados</p><p className="text-primary text-[26px] mt-1">{items.length}</p></div>
          <div className="ds-card p-6"><p className="ds-eyebrow">USD/m² de lote (mediana)</p><p className="text-primary text-[26px] mt-1">{r.usdm2 ? `USD ${r.usdm2.toLocaleString("es-AR")}` : "—"}</p></div>
          <div className="ds-card p-6"><p className="ds-eyebrow">Superficie típica</p><p className="text-primary text-[26px] mt-1">{r.m2 ? `${Math.round(r.m2).toLocaleString("es-AR")} m²` : "—"}</p></div>
        </section>
        <p className="text-[12px] text-on-surface-variant mt-3">Calculado sobre los avisos publicados hoy en este listado; no es una tasación. Verificá normativa, plusvalía y dominio con un profesional antes de ofertar.</p>

        {otras.length > 0 && (
          <nav aria-labelledby="t-otras" className="mt-14 pb-16">
            <h2 id="t-otras" className="ds-h2 text-[22px]">Terrenos en otras zonas</h2>
            <ul className="flex flex-wrap gap-2 mt-4">
              <li><Link href="/terrenos/" className="inline-flex items-center rounded-full border border-outline-variant bg-white px-4 py-2 text-[13.5px] text-primary hover:border-primary">Todos los terrenos</Link></li>
              {otras.map((o) => (
                <li key={o.slug}><Link href={`/terrenos/${o.slug}/`} className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-white px-4 py-2 text-[13.5px] text-primary hover:border-primary">{o.nombre} <span className="text-on-surface-variant">({o.items.length})</span></Link></li>
              ))}
            </ul>
          </nav>
        )}
      </Container>
    </div>
  );
}
