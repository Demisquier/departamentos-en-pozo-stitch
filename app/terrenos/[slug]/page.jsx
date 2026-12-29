// /terrenos/[slug]/ — Ficha de un terreno publicado por una inmobiliaria en su sitio oficial
// (data/terrenos.json). La consulta va a la inmobiliaria que lo publica (bcc contacto@). Nunca se
// exponen emails ni datos del titular en el HTML.
import { notFound } from "next/navigation";
import Link from "next/link";
import JsonLd from "../../_ui/JsonLd";
import { Container, Breadcrumbs, Badge, Stat, ListingCard } from "../../_ui/ds";
import Galeria from "../../desarrollos-inmobiliarios/[slug]/Galeria";
import FormAvisoTerreno from "../FormAvisoTerreno";
import { SITE } from "../../../lib/constants";
import { terrenos, terrenoPorSlug, usdTxt, m2Txt, incidenciaDe, usdM2Terreno, zonasTerreno, zonaTerrenoPorSlug, paraListado } from "../../../lib/terrenos";
import { CardTerreno } from "../ListadoTerrenos";
import LandingZonaTerrenos, { metadataZona } from "../LandingZona";

export const dynamicParams = false;
export function generateStaticParams() {
  // Misma ruta para fichas ("terreno-…") y landings por zona/barrio ("almagro", "capital-federal"…).
  const t = terrenos().map((x) => ({ slug: x.slug }));
  const z = zonasTerreno().map((x) => ({ slug: x.slug }));
  const all = [...t, ...z];
  return all.length ? all : [{ slug: "_sin-terrenos" }];
}

export function generateMetadata({ params }) {
  const z = zonaTerrenoPorSlug(params.slug);
  if (z) return metadataZona(z);
  const t = terrenoPorSlug(params.slug);
  if (!t) return { robots: { index: false, follow: false } };
  const titulo = t.titulo || `Terreno en ${t.barrio}`;
  const inc = incidenciaDe(t);
  const vend = t.m2Vendibles || t.m2Construibles;
  return {
    title: { absolute: `${titulo}${t.m2 ? ` · ${Math.round(t.m2)} m²` : ""} | Terrenos para desarrollar` },
    description: `Terreno en venta en ${t.barrio}${t.zona ? ", " + t.zona : ""}.${t.m2 ? ` Lote de ${Math.round(t.m2)} m².` : ""}${t.zonificacion ? ` ${t.zonificacion}.` : ""}${vend ? ` ${Math.round(vend).toLocaleString("es-AR")} m² ${t.m2Vendibles ? "vendibles" : "construibles"} informados.` : ""} ${usdTxt(t.precioUsd)}${inc ? ` · incidencia USD ${inc.valor}/m²` : ""}.`,
    alternates: { canonical: `${SITE}/terrenos/${t.slug}/` },
    openGraph: (t.fotos || [])[0] ? { images: [t.fotos[0]] } : undefined,
  };
}

export default function FichaTerreno({ params }) {
  const z = zonaTerrenoPorSlug(params.slug);
  if (z) return <LandingZonaTerrenos z={z} />;
  const t = terrenoPorSlug(params.slug);
  if (!t) notFound();
  const titulo = t.titulo || `Terreno en ${t.barrio}`;
  const inc = incidenciaDe(t);
  const usdLote = usdM2Terreno(t);
  const ubic = [t.direccionAprox || t.barrio, t.barrio !== t.direccionAprox ? t.barrio : null, t.zona].filter(Boolean).join(" · ");
  const datos = [
    ["Superficie del lote", m2Txt(t.m2)],
    ["Frente × fondo", t.frente && t.fondo ? `${t.frente} × ${t.fondo} m` : t.frente ? `Frente ${t.frente} m` : "—"],
    ["Zonificación (Código Urbanístico)", t.zonificacion || "A confirmar"],
    ["Altura máxima informada", t.alturaMax || "—"],
    ["m² construibles", m2Txt(t.m2Construibles)],
    ["m² vendibles", m2Txt(t.m2Vendibles)],
    ["Acepta permuta / canje", t.aceptaCanje ? "Sí" : "A consultar"],
    ["Servicios", (t.servicios || []).length ? t.servicios.join(", ") : "A consultar"],
    ["Ubicación", ubic],
    ["Estado", t.estado === "reservado" ? "Reservado" : "Disponible"],
  ];
  // Coordenadas aproximadas (centro de barrio) → el mapa busca la dirección publicada por la inmobiliaria.
  const qDir = t.direccionAprox ? `${t.direccionAprox}, ${t.barrio}, ${t.zona === "CABA" ? "CABA" : t.partido || "Buenos Aires"}, Argentina` : null;
  const mapa = t.coordAprox && qDir ? `https://maps.google.com/maps?q=${encodeURIComponent(qDir)}&z=16&output=embed`
    : t.lat && t.lng ? `https://maps.google.com/maps?q=${t.lat},${t.lng}&z=16&output=embed` : null;
  const similares = terrenos()
    .filter((x) => x.slug !== t.slug)
    .map((x) => ({ x, s: (x.barrio === t.barrio ? 0 : x.zona === t.zona ? 1 : 2) * 1e7 + Math.abs((x.precioUsd || 0) - (t.precioUsd || 0)) }))
    .sort((a, b) => a.s - b.s).slice(0, 3).map((o) => o.x);
  const schema = {
    "@context": "https://schema.org", "@type": "Place", name: titulo, url: `${SITE}/terrenos/${t.slug}/`,
    description: t.descripcion || undefined, image: (t.fotos || []).slice(0, 3),
    address: { "@type": "PostalAddress", streetAddress: t.direccionAprox || undefined, addressLocality: t.barrio, addressRegion: t.zona === "CABA" ? "Ciudad Autónoma de Buenos Aires" : "Buenos Aires", addressCountry: "AR" },
    ...(t.lat && t.lng && !t.coordAprox ? { geo: { "@type": "GeoCoordinates", latitude: t.lat, longitude: t.lng } } : {}),
    ...(t.m2 ? { additionalProperty: [{ "@type": "PropertyValue", name: "Superficie del lote", value: t.m2, unitCode: "MTK" }] } : {}),
  };
  return (
    <Container as="main" className="py-6 md:py-10">
      <JsonLd data={schema} />
      <Breadcrumbs className="mb-5" items={[{ name: "Inicio", href: "/" }, { name: "Terrenos", href: "/terrenos/" }, { name: titulo }]} />
      {(t.fotos || []).length > 0 ? (
        <Galeria images={t.fotos} nombre={titulo} />
      ) : mapa ? (
        <iframe title={`Mapa: ${titulo}`} src={mapa} loading="lazy" className="w-full h-72 rounded-xl border border-outline-variant" />
      ) : null}
      {t.fotosIncompletas && <p className="text-[12px] text-on-surface-variant mt-2">La inmobiliaria publicó pocas fotos de este terreno; pedile más en la consulta.</p>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mt-8">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap gap-2 mb-3">
            <Badge tone="dark">Terreno</Badge>
            {t.zonificacion && <Badge>{t.zonificacion}</Badge>}
            {t.aceptaCanje && <Badge tone="gold">Acepta permuta</Badge>}
          </div>
          <h1 className="ds-h2 text-primary">{titulo}</h1>
          <p className="text-on-surface-variant mt-2">{ubic}</p>
          <p className="font-display-lg text-[34px] md:text-[40px] text-primary leading-none mt-5">{usdTxt(t.precioUsd)}</p>

          <dl className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8 py-6 border-y border-outline-variant">
            <Stat label="Lote" value={m2Txt(t.m2)} />
            <Stat label={t.m2Vendibles ? "Vendibles" : "Construibles"} value={m2Txt(t.m2Vendibles || t.m2Construibles)} />
            <Stat label="Incidencia" value={inc ? `USD ${inc.valor.toLocaleString("es-AR")}/m²` : "—"} />
            <Stat label="USD/m² de lote" value={usdLote ? `USD ${usdLote.toLocaleString("es-AR")}` : "—"} />
          </dl>

          {t.descripcion && (
            <section className="mt-8">
              <h2 className="ds-eyebrow mb-3">Descripción</h2>
              <p className="leading-relaxed text-on-surface">{t.descripcion}</p>
            </section>
          )}

          <section className="mt-10" aria-labelledby="calc">
            <h2 id="calc" className="ds-h2 text-primary text-[22px]">Cálculo rápido de potencial</h2>
            <div className="ds-card p-6 mt-4 grid sm:grid-cols-3 gap-6">
              <div><p className="ds-eyebrow">m² construibles</p><p className="text-primary text-[20px] mt-1">{m2Txt(t.m2Construibles)}</p><p className="text-[12px] text-on-surface-variant mt-1">Total cubierto que admite la normativa.</p></div>
              <div><p className="ds-eyebrow">m² vendibles</p><p className="text-primary text-[20px] mt-1">{m2Txt(t.m2Vendibles)}</p><p className="text-[12px] text-on-surface-variant mt-1">Lo que se puede vender (sin muros, palieres ni cocheras).</p></div>
              <div><p className="ds-eyebrow">Incidencia</p><p className="text-primary text-[20px] mt-1">{inc ? `USD ${inc.valor.toLocaleString("es-AR")}/m²` : "—"}</p><p className="text-[12px] text-on-surface-variant mt-1">{inc ? `Precio ÷ m² ${inc.base === "vendible" ? "vendibles" : "construibles (no hay vendibles informados)"}.` : "Falta precio o m² informados."}</p></div>
            </div>
            <p className="text-[12px] text-on-surface-variant mt-3">Cifras informadas por la inmobiliaria o derivadas de ellas. No reemplazan una prefactibilidad: verificá zonificación, plusvalía y afectaciones en el Código Urbanístico vigente con un profesional antes de ofertar.</p>
          </section>

          <section className="mt-10">
            <h2 className="ds-h2 text-primary text-[22px] mb-4">Datos del terreno</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-outline-variant">
              {datos.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-3 border-b border-outline-variant text-[14px]"><dt className="text-on-surface-variant">{k}</dt><dd className="font-medium text-primary text-right">{v}</dd></div>)}
            </dl>
          </section>

          {mapa && (t.fotos || []).length > 0 && (
            <section className="mt-10">
              <h2 className="ds-h2 text-primary text-[22px] mb-4">Ubicación aproximada</h2>
              <iframe title={`Mapa: ${titulo}`} src={mapa} loading="lazy" className="w-full h-72 rounded-xl border border-outline-variant" referrerPolicy="no-referrer-when-downgrade" />
            </section>
          )}

          {t.fuente && (
            <p className="text-[13px] text-on-surface-variant mt-8">
              Publicado por <strong className="text-primary">{t.contactoEmpresa || t.fuente}</strong> en su sitio oficial.{" "}
              {t.fuenteUrl && <a href={t.fuenteUrl} target="_blank" rel="nofollow noopener noreferrer" className="ds-link">Ver aviso original</a>}
            </p>
          )}
        </div>

        <aside className="lg:col-span-1 space-y-6">
          <div className="lg:sticky lg:top-24 space-y-6">
            <div id="consultar" className="ds-card p-6">
              <h2 className="text-primary text-[18px] font-semibold mb-1">Consultar por este terreno</h2>
              <p className="text-[13px] text-on-surface-variant mb-4">Tu consulta va directo a {t.contactoEmpresa || "la inmobiliaria que lo publica"}.</p>
              <FormAvisoTerreno tipo="consulta" slug={t.slug} titulo={titulo} empresaDestino={t.contactoEmpresa || t.fuente || ""} />
            </div>
            <div className="ds-card p-6">
              <h2 className="text-primary text-[16px] font-semibold mb-1">Avisame terrenos similares</h2>
              <p className="text-[13px] text-on-surface-variant mb-4">Te escribimos solo cuando entre un terreno parecido.</p>
              <FormAvisoTerreno tipo="aviso" slug={t.slug} titulo={titulo} zonaInicial={t.barrio || ""} m2Inicial={t.m2 ? String(Math.round(t.m2)) : ""} boton="Avisame similares" />
            </div>
          </div>
        </aside>
      </div>

      {similares.length > 0 && (
        <section className="mt-16" aria-labelledby="sim">
          <h2 id="sim" className="ds-h2 text-primary mb-6">Otros terrenos</h2>
          <ul className="ds-grid">
            {paraListado(similares).map((x) => <li key={x.slug} className="list-none"><CardTerreno t={x} /></li>)}
          </ul>
        </section>
      )}
      <Link href="/terrenos/" className="inline-block mt-10 ds-link">← Ver todos los terrenos</Link>
    </Container>
  );
}
