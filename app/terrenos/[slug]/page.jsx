// /terrenos/[slug]/ — Ficha de un terreno publicado (data/terrenos.json). Nunca muestra el contacto
// del titular: la consulta llega a contacto@ y la presentamos con su OK.
import { notFound } from "next/navigation";
import Link from "next/link";
import Container from "../../_ui/Container";
import JsonLd from "../../_ui/JsonLd";
import Breadcrumb from "../../_ui/Breadcrumb";
import Galeria from "../../desarrollos-inmobiliarios/[slug]/Galeria";
import FormAvisoTerreno from "../FormAvisoTerreno";
import { SITE } from "../../../lib/constants";
import { terrenos, terrenoPorSlug, usdTxt } from "../../../lib/terrenos";

export const dynamicParams = false;
export function generateStaticParams() {
  const t = terrenos();
  // Sin terrenos publicados, Next igual necesita al menos una ruta: devolvemos un placeholder que da 404.
  return t.length ? t.map((x) => ({ slug: x.slug })) : [{ slug: "_sin-terrenos" }];
}

export function generateMetadata({ params }) {
  const t = terrenoPorSlug(params.slug);
  if (!t) return { robots: { index: false, follow: false } };
  const titulo = t.titulo || `Terreno en ${t.barrio}`;
  return {
    title: { absolute: `${titulo}${t.m2 ? ` · ${t.m2} m²` : ""} | Terrenos para desarrollar` },
    description: `${titulo} en ${t.barrio}${t.zona ? ", " + t.zona : ""}.${t.m2 ? ` Lote de ${t.m2} m².` : ""}${t.zonificacion ? ` Zonificación ${t.zonificacion}.` : ""}${t.unidadesEstimadas ? ` Apto para ~${t.unidadesEstimadas} unidades.` : ""} ${t.precioUsd ? usdTxt(t.precioUsd) : "Precio a consultar"}.`,
    alternates: { canonical: `${SITE}/terrenos/${t.slug}/` },
  };
}

export default function FichaTerreno({ params }) {
  const t = terrenoPorSlug(params.slug);
  if (!t) notFound();
  const titulo = t.titulo || `Terreno en ${t.barrio}`;
  const datos = [
    ["Precio", usdTxt(t.precioUsd)],
    ["Superficie del lote", t.m2 ? `${Number(t.m2).toLocaleString("es-AR")} m²` : "—"],
    ["Medidas", t.frente && t.fondo ? `${t.frente} × ${t.fondo} m` : "—"],
    ["Zonificación", t.zonificacion || "A confirmar"],
    ["FOT", t.fot || "—"],
    ["m² construibles (estimado)", t.m2Construibles ? `${Number(t.m2Construibles).toLocaleString("es-AR")} m²` : "—"],
    ["Unidades estimadas", t.unidadesEstimadas || "—"],
    ["Acepta canje por m²", t.aceptaCanje ? "Sí" : "A consultar"],
    ["Ubicación", [t.direccionAprox || t.barrio, t.zona].filter(Boolean).join(", ")],
    ["Estado", t.estado === "reservado" ? "Reservado" : "Disponible"],
  ];
  const mapa = t.lat && t.lng ? `https://maps.google.com/maps?q=${t.lat},${t.lng}&z=15&output=embed` : null;
  const schema = {
    "@context": "https://schema.org", "@type": "Place", name: titulo, url: `${SITE}/terrenos/${t.slug}/`,
    address: { "@type": "PostalAddress", addressLocality: t.barrio, addressRegion: t.zona, addressCountry: "AR" },
    ...(t.lat && t.lng ? { geo: { "@type": "GeoCoordinates", latitude: t.lat, longitude: t.lng } } : {}),
  };
  return (
    <Container as="main" className="py-6 md:py-8">
      <JsonLd data={schema} />
      <Breadcrumb tone="light" className="mb-4" items={[{ name: "Inicio", href: "/" }, { name: "Terrenos", href: "/terrenos/" }, { name: titulo }]} />
      {(t.fotos || []).length > 0 && <Galeria images={t.fotos} nombre={titulo} />}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-4">
        <div className="lg:col-span-2">
          <p className="font-display-lg text-display-lg text-primary leading-none">{usdTxt(t.precioUsd)}</p>
          <h1 className="font-headline-sm text-headline-sm text-primary mt-2">{titulo}</h1>
          <p className="text-on-surface-variant mt-1">{[t.direccionAprox || t.barrio, t.zona].filter(Boolean).join(" · ")}</p>
          {t.descripcion && <div className="mt-6 border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl leading-relaxed">{t.descripcion}</div>}
          <h2 className="font-headline-sm text-headline-sm text-primary mt-8 mb-3">Datos del terreno</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-outline-variant">
            {datos.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-3 border-b border-outline-variant text-[14px]"><dt className="text-on-surface-variant">{k}</dt><dd className="font-medium text-primary text-right">{v}</dd></div>)}
          </dl>
          <p className="text-[12px] text-on-surface-variant mt-3">Unidades y m² construibles son estimaciones según superficie y zonificación declaradas. Verificá la normativa vigente con un profesional antes de ofertar.</p>
          {mapa && (
            <>
              <h2 className="font-headline-sm text-headline-sm text-primary mt-8 mb-3">Ubicación aproximada</h2>
              <iframe title={`Mapa: ${titulo}`} src={mapa} loading="lazy" className="w-full h-72 rounded-xl border border-outline-variant" referrerPolicy="no-referrer-when-downgrade" />
            </>
          )}
        </div>
        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-24 rounded-xl border border-outline-variant bg-surface p-5">
            <h2 className="font-semibold text-primary text-[17px] mb-1">Consultar por este terreno</h2>
            <p className="text-[13px] text-on-surface-variant mb-4">Tu consulta llega a Departamentos en Pozo y se la presentamos al titular. No publicamos sus datos.</p>
            <FormAvisoTerreno tipo="consulta" slug={t.slug} titulo={titulo} />
          </div>
          <Link href="/terrenos/" className="block mt-4 text-[14px] underline text-primary">← Ver todos los terrenos</Link>
        </aside>
      </div>
    </Container>
  );
}
