// /terrenos/[slug]/ — Ficha de un terreno publicado por una inmobiliaria en su sitio oficial
// (data/terrenos.json). Misma anatomía que la ficha de proyecto (galería → encabezado + precio →
// datos clave → contenido → sidebar de contacto sticky), adaptada a desarrolladoras: bloque
// "Potencial para desarrollar" (normativa, m² construibles/vendibles, incidencia vs barrio, venta
// potencial con el m² en pozo del barrio, proyectos y desarrolladoras activas en la zona).
// Contacto: LeadDual (formulario + WhatsApp) → /api/terrenos/ → la inmobiliaria que publica (bcc
// contacto@). Nunca se exponen emails ni datos del titular en el HTML.
import { notFound } from "next/navigation";
import Link from "next/link";
import JsonLd from "../../_ui/JsonLd";
import { Container, Breadcrumbs, Badge, Stat, ListingCard, LeadDual } from "../../_ui/ds";
import Galeria from "../../desarrollos-inmobiliarios/[slug]/Galeria";
import FormAvisoTerreno from "../FormAvisoTerreno";
import { SITE } from "../../../lib/constants";
import {
  terrenos, terrenoPorSlug, usdTxt, m2Txt, usdM2Terreno, zonasTerreno, zonaTerrenoPorSlug, paraListado,
  potencialTerreno, COEF, FUENTE_NORMATIVA, slugZona, MIN_ZONA,
} from "../../../lib/terrenos";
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

const n = (v) => Math.round(v).toLocaleString("es-AR");
const dec = (v) => String(v).replace(".", ",");

export async function generateMetadata({ params }) {
  const z = zonaTerrenoPorSlug(params.slug);
  if (z) return metadataZona(z);
  const t = terrenoPorSlug(params.slug);
  if (!t) return { robots: { index: false, follow: false } };
  const titulo = t.titulo || `Terreno en ${t.barrio}`;
  const p = await potencialTerreno(t);
  const vend = p.vendibles;
  return {
    title: { absolute: `${titulo}${t.m2 ? ` · ${Math.round(t.m2)} m²` : ""} | Terrenos para desarrollar` },
    description: `Terreno en venta en ${t.barrio}${t.zona ? ", " + t.zona : ""}.${t.m2 ? ` Lote de ${Math.round(t.m2)} m².` : ""}${t.zonificacion ? ` ${t.zonificacion}.` : ""}${vend ? ` ${n(vend)} m² vendibles ${p.base === "estimado" ? "estimados" : "informados"}.` : ""} ${usdTxt(t.precioUsd)}${p.incidencia ? ` · incidencia USD ${n(p.incidencia)}/m²` : ""}. Potencial de desarrollo y proyectos en pozo de la zona.`,
    alternates: { canonical: `${SITE}/terrenos/${t.slug}/` },
    openGraph: (t.fotos || [])[0] ? { images: [t.fotos[0]] } : undefined,
  };
}

const TONO = {
  verde: "bg-emerald-50 border-emerald-200 text-emerald-900",
  ambar: "bg-amber-50 border-amber-200 text-amber-900",
  rojo: "bg-rose-50 border-rose-200 text-rose-900",
};
const BASE_TXT = {
  publicado: "Informado por la inmobiliaria (prefactibilidad publicada).",
  derivado: "Construibles informados por la inmobiliaria; vendibles estimados al 75%.",
  estimado: "Estimado por Departamentos en Pozo según la altura de la zonificación (ver fórmula).",
  fot: "Estimado con el FOT informado por la inmobiliaria (lote × FOT) y 75% vendible.",
};

function Dato({ k, v, nota }) {
  return (
    <div className="py-3 border-b border-outline-variant">
      <dt className="text-[12px] uppercase tracking-wide text-on-surface-variant">{k}</dt>
      <dd className="text-primary text-[18px] mt-0.5 leading-snug">{v}</dd>
      {nota && <p className="text-[12px] text-on-surface-variant mt-1">{nota}</p>}
    </div>
  );
}

export default async function FichaTerreno({ params }) {
  const z = zonaTerrenoPorSlug(params.slug);
  if (z) return <LandingZonaTerrenos z={z} />;
  const t = terrenoPorSlug(params.slug);
  if (!t) notFound();
  const titulo = t.titulo || `Terreno en ${t.barrio}`;
  const p = await potencialTerreno(t);
  const usdLote = usdM2Terreno(t);
  const ubic = [t.direccionAprox || t.barrio, t.barrio !== t.direccionAprox ? t.barrio : null, t.zona === "CABA" ? "CABA" : t.partido || t.zona].filter(Boolean).join(" · ");
  const zonaLanding = zonasTerreno().find((x) => x.tipo === "barrio" && x.slug === slugZona(t.barrio));
  const datos = [
    ["Superficie del lote", m2Txt(t.m2)],
    ["Frente × fondo", t.frente && t.fondo ? `${dec(t.frente)} × ${dec(t.fondo)} m` : t.frente ? `Frente ${dec(t.frente)} m` : "—"],
    ["Zonificación", t.zonificacion ? `${t.zonificacion}${t.zonificacionInferida ? " (estimada por altura)" : ""}` : "A confirmar"],
    ["Altura máxima informada", t.alturaMax || (p.norma ? `${String(p.norma.altura).replace(".", ",")} m (según zonificación)` : "—")],
    ["m² construibles", p.construibles ? `${m2Txt(p.construibles)}${p.base === "publicado" && t.m2Construibles ? "" : " (est.)"}` : "—"],
    ["m² vendibles", p.vendibles ? `${m2Txt(p.vendibles)}${p.base === "publicado" ? "" : " (est.)"}` : "—"],
    ["Acepta permuta / canje", t.aceptaCanje ? "Sí" : "A consultar"],
    ["Servicios", (t.servicios || []).length ? t.servicios.join(", ") : "A consultar"],
    ["Ubicación", ubic],
    ["Estado", t.estado === "reservado" ? "Reservado" : "Disponible"],
  ];
  const qDir = t.direccionAprox ? `${t.direccionAprox}, ${t.barrio}, ${t.zona === "CABA" ? "CABA" : t.partido || "Buenos Aires"}, Argentina` : null;
  const mapa = t.lat && t.lng && !t.coordAprox ? `https://maps.google.com/maps?q=${t.lat},${t.lng}&z=16&output=embed`
    : qDir ? `https://maps.google.com/maps?q=${encodeURIComponent(qDir)}&z=16&output=embed` : null;
  const similares = terrenos()
    .filter((x) => x.slug !== t.slug)
    .map((x) => ({ x, s: (x.barrio === t.barrio ? 0 : x.zona === t.zona ? 1 : 2) * 1e7 + Math.abs((x.precioUsd || 0) - (t.precioUsd || 0)) }))
    .sort((a, b) => a.s - b.s).slice(0, 3).map((o) => o.x);
  const quien = t.contactoEmpresa || t.fuente || "la inmobiliaria que lo publica";
  const schema = {
    "@context": "https://schema.org", "@type": "Place", name: titulo, url: `${SITE}/terrenos/${t.slug}/`,
    description: t.descripcion || undefined, image: (t.fotos || []).slice(0, 3),
    address: { "@type": "PostalAddress", streetAddress: t.direccionAprox || undefined, addressLocality: t.barrio, addressRegion: t.zona === "CABA" ? "Ciudad Autónoma de Buenos Aires" : "Buenos Aires", addressCountry: "AR" },
    ...(t.lat && t.lng && !t.coordAprox ? { geo: { "@type": "GeoCoordinates", latitude: t.lat, longitude: t.lng } } : {}),
    ...(t.m2 ? { additionalProperty: [{ "@type": "PropertyValue", name: "Superficie del lote", value: t.m2, unitCode: "MTK" }] } : {}),
  };
  const crumbs = [{ name: "Inicio", href: "/" }, { name: "Terrenos", href: "/terrenos/" }];
  if (zonaLanding && zonaLanding.items.length >= MIN_ZONA) crumbs.push({ name: t.barrio, href: `/terrenos/${zonaLanding.slug}/` });
  crumbs.push({ name: titulo });

  return (
    <Container as="main" className="py-6 md:py-10 pb-28 lg:pb-10">
      <JsonLd data={schema} />
      <Breadcrumbs className="mb-5" items={crumbs} />
      {(t.fotos || []).length > 0 ? (
        <Galeria images={t.fotos} nombre={titulo} />
      ) : mapa ? (
        <iframe title={`Mapa: ${titulo}`} src={mapa} loading="lazy" className="w-full h-72 rounded-xl border border-outline-variant" />
      ) : null}
      {t.fotosIncompletas && (t.fotos || []).length > 0 && <p className="text-[12px] text-on-surface-variant mt-2">La inmobiliaria publicó pocas fotos de este terreno; pedile más en la consulta.</p>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mt-8">
        <div className="lg:col-span-2 min-w-0">
          <div className="flex flex-wrap gap-2 mb-3">
            <Badge tone="dark">Terreno para desarrollar</Badge>
            {t.zonificacion && <Badge>{t.zonificacion}</Badge>}
            {t.aceptaCanje && <Badge tone="gold">Acepta permuta</Badge>}
          </div>
          <h1 className="ds-h2 text-primary">{titulo}</h1>
          <p className="text-on-surface-variant mt-2">{ubic}</p>
          <p className="font-display-lg text-[34px] md:text-[40px] text-primary leading-none mt-5">{usdTxt(t.precioUsd)}</p>

          <dl className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8 py-6 border-y border-outline-variant">
            <Stat label="Lote" value={m2Txt(t.m2)} />
            <Stat label={p.base === "publicado" ? "Vendibles" : "Vendibles (est.)"} value={m2Txt(p.vendibles)} />
            <Stat label="Incidencia" value={p.incidencia ? `USD ${n(p.incidencia)}/m²` : "—"} />
            <Stat label="USD/m² de lote" value={usdLote ? `USD ${n(usdLote)}` : "—"} />
          </dl>

          {/* ── POTENCIAL PARA DESARROLLAR ─────────────────────────────────────────────── */}
          <section className="mt-10" aria-labelledby="potencial">
            <p className="ds-eyebrow">Para desarrolladoras</p>
            <h2 id="potencial" className="ds-h2 text-primary text-[24px] mt-1">Potencial para desarrollar</h2>
            <p className="text-[13px] text-on-surface-variant mt-2 max-w-2xl">Estimación orientativa con datos publicados y nuestro índice de precios en pozo. No reemplaza un estudio de factibilidad.</p>

            <div className="grid sm:grid-cols-2 gap-x-10 mt-5">
              <dl>
                <Dato k="Normativa" v={p.norma ? `${p.norma.codigo} · ${p.norma.nombre}` : t.zonificacion || "A confirmar con la inmobiliaria"}
                  nota={p.norma ? `Plano límite de referencia ${String(p.norma.altura).replace(".", ",")} m (${p.norma.plantas}).${t.zonificacionInferida ? " Zonificación estimada a partir de la altura publicada." : ""}` : t.zona === "CABA" ? "Sin zonificación informada: abajo hay escenarios por zona." : "Fuera de CABA rige el código del municipio (FOT/FOS)."} />
                <Dato k="m² construibles" v={p.construibles ? m2Txt(p.construibles) : "—"} nota={p.base ? BASE_TXT[p.base] : null} />
                <Dato k="m² vendibles" v={p.vendibles ? m2Txt(p.vendibles) : "—"} />
              </dl>
              <dl>
                <Dato k="Incidencia del terreno" v={p.incidencia ? `USD ${n(p.incidencia)} por m² vendible` : "—"}
                  nota={p.incTipica ? `Mediana de los terrenos publicados en ${p.incAmbito}: USD ${n(p.incTipica)}/m² (${p.incTipicaN} avisos).${p.incidencia ? (p.incidencia < p.incTipica ? " Este terreno está por debajo." : " Este terreno está por encima.") : ""}` : null} />
                <Dato k={`m² nuevo en pozo en ${p.m2PozoAmbito || t.barrio}`} v={p.m2Pozo ? `USD ${n(p.m2Pozo)}/m²` : "Sin muestra suficiente"}
                  nota={p.m2Pozo ? `Mediana de ${p.nPozo} proyectos en pozo con USD/m² publicado en nuestro catálogo${p.m2PozoAmbito !== t.barrio ? ` (en ${t.barrio} hay menos de 3 con precio por m²; usamos la mediana de ${p.m2PozoAmbito})` : ""}.` : "Necesitamos ≥3 proyectos con precio por m² en la zona."} />
                <Dato k="Venta potencial (bruta)" v={p.ingreso ? usdTxt(p.ingreso) : "—"} nota={p.ingreso ? `m² vendibles × m² en pozo ${p.m2PozoAmbito === t.barrio ? "del barrio" : "de " + p.m2PozoAmbito + " (referencial: el precio real del barrio puede diferir)"}. Sin descontar costos, impuestos ni comisiones.` : null} />
              </dl>
            </div>

            {p.semaforo && (
              <div className={`mt-6 rounded-md border p-5 ${TONO[p.semaforo.tono]}`} role="note">
                <p className="text-[12px] uppercase tracking-wide opacity-80">Terreno / venta potencial</p>
                <p className="text-[22px] font-display-lg leading-tight mt-1">{Math.round(p.ratio * 100)}% · {p.semaforo.label}</p>
                <p className="text-[14px] mt-1.5">{p.semaforo.txt}</p>
                <p className="text-[12px] mt-2 opacity-80">Referencia: hasta 18% holgado · 18–25% rango de mercado · más de 25% exigente.</p>
              </div>
            )}

            {p.escenarios && (
              <div className="mt-6 overflow-x-auto">
                <p className="text-[14px] text-primary font-medium mb-2">Escenarios según zonificación (el aviso no la informa)</p>
                <table className="w-full text-[14px] border-collapse min-w-[520px]">
                  <thead><tr className="text-left text-[12px] uppercase tracking-wide text-on-surface-variant border-b border-outline-variant">
                    <th className="py-2 pr-3 font-normal">Si fuera…</th><th className="py-2 pr-3 font-normal">Altura</th><th className="py-2 pr-3 font-normal">Construibles</th><th className="py-2 pr-3 font-normal">Vendibles</th><th className="py-2 font-normal">Incidencia</th>
                  </tr></thead>
                  <tbody>{p.escenarios.map((e) => (
                    <tr key={e.codigo} className="border-b border-outline-variant">
                      <td className="py-2.5 pr-3 text-primary">{e.codigo}</td><td className="py-2.5 pr-3">{String(e.altura).replace(".", ",")} m · {e.plantas}</td>
                      <td className="py-2.5 pr-3">{m2Txt(e.construibles)}</td><td className="py-2.5 pr-3">{m2Txt(e.vendibles)}</td><td className="py-2.5">{e.incidencia ? `USD ${n(e.incidencia)}/m²` : "—"}</td>
                    </tr>))}</tbody>
                </table>
              </div>
            )}

            <details className="mt-5 text-[13px] text-on-surface-variant">
              <summary className="cursor-pointer text-primary">Cómo calculamos</summary>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>m² construibles estimados = lote × {String(COEF.ocupacion).replace(".", ",")} (ocupación media por planta hasta la Línea de Frente Interno) × (plantas + {String(COEF.retiro).replace(".", ",")} de retiro).</li>
                <li>m² vendibles = construibles × {String(COEF.vendible).replace(".", ",")} (descuenta muros, circulación y espacios comunes).</li>
                <li>Incidencia = precio pedido ÷ m² vendibles. Venta potencial = m² vendibles × mediana del m² en pozo del barrio.</li>
                <li>Normativa: <a href={FUENTE_NORMATIVA.url} target="_blank" rel="noopener noreferrer" className="ds-link">{FUENTE_NORMATIVA.texto}</a>. Verificá la plancheta, afectaciones, APH y plusvalía (Ley 6.062) en <a href={FUENTE_NORMATIVA.ciudad3d} target="_blank" rel="noopener noreferrer" className="ds-link">Ciudad 3D</a>.</li>
              </ul>
            </details>
            <p className="text-[12px] text-on-surface-variant mt-3"><strong>Estimación orientativa, no reemplaza estudio de factibilidad.</strong> Consultá con un arquitecto o agrimensor antes de ofertar.</p>
          </section>

          {t.descripcion && (
            <section className="mt-12">
              <h2 className="ds-eyebrow mb-3">Descripción</h2>
              <p className="leading-relaxed text-on-surface">{t.descripcion}</p>
            </section>
          )}

          <section className="mt-10">
            <h2 className="ds-h2 text-primary text-[22px] mb-4">Datos del terreno</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-outline-variant">
              {datos.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-3 border-b border-outline-variant text-[14px]"><dt className="text-on-surface-variant">{k}</dt><dd className="font-medium text-primary text-right">{v}</dd></div>)}
            </dl>
          </section>

          {mapa && (t.fotos || []).length > 0 && (
            <section className="mt-10">
              <h2 className="ds-h2 text-primary text-[22px] mb-4">Ubicación {t.coordAprox ? "aproximada" : ""}</h2>
              <iframe title={`Mapa: ${titulo}`} src={mapa} loading="lazy" className="w-full h-72 rounded-xl border border-outline-variant" referrerPolicy="no-referrer-when-downgrade" />
            </section>
          )}

          {p.cercanos.length > 0 && (
            <section className="mt-12" aria-labelledby="cerca">
              <h2 id="cerca" className="ds-h2 text-primary text-[22px]">Proyectos en pozo en {t.barrio}</h2>
              <p className="text-[13px] text-on-surface-variant mt-1 mb-5">{p.nProyectosBarrio} proyectos en pozo o construcción en el barrio según nuestro catálogo: la competencia directa de lo que se construya acá.</p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {p.cercanos.map((c) => (
                  <li key={c.slug} className="list-none">
                    <ListingCard href={`/desarrollos-inmobiliarios/${c.slug}/`} media={c.imagen ? { src: c.imagen, alt: c.nombre } : null}
                      badges={<Badge tone="dark">{c.etapa}</Badge>} title={c.nombre}
                      subtitle={[c.barrio, c.km != null ? `a ${String(c.km).replace(".", ",")} km` : null].filter(Boolean).join(" · ")}
                      meta={[c.entrega && { icon: "event", label: `Entrega ${c.entrega}` }]} kicker="Precio" value={c.precioLabel} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.desarrolladoras.length > 0 && (
            <section className="mt-10" aria-labelledby="devs">
              <h2 id="devs" className="ds-h2 text-primary text-[22px] mb-4">Desarrolladoras activas en {t.barrio}</h2>
              <ul className="flex flex-wrap gap-2">
                {p.desarrolladoras.map((d) => (
                  <li key={d.nombre} className="list-none">
                    {d.href
                      ? <Link href={d.href} className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full border border-outline-variant text-[13px] text-primary hover:border-secondary">{d.nombre}<span className="text-on-surface-variant">· {d.proyectos}</span></Link>
                      : <span className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full border border-outline-variant text-[13px] text-primary">{d.nombre}<span className="text-on-surface-variant">· {d.proyectos}</span></span>}
                  </li>
                ))}
              </ul>
              <p className="text-[12px] text-on-surface-variant mt-3">Cantidad de proyectos en pozo de cada una en el barrio. <Link href="/desarrolladoras-inmobiliarias-en-capital-federal/" className="ds-link">Ver directorio de desarrolladoras</Link>.</p>
            </section>
          )}

          {t.fuente && (
            <p className="text-[13px] text-on-surface-variant mt-10">
              Publicado por <strong className="text-primary">{quien}</strong> en su sitio oficial{t.verificado ? ` · verificado el ${t.verificado.split("-").reverse().join("/")}` : ""}.{" "}
              {t.fuenteUrl && <a href={t.fuenteUrl} target="_blank" rel="nofollow noopener noreferrer" className="ds-link">Ver aviso original</a>}
            </p>
          )}
        </div>

        <aside className="lg:col-span-1 min-w-0">
          <div className="lg:sticky lg:top-24 space-y-6">
            <LeadDual
              destino={{ tipo: "terreno", slug: t.slug }} titulo={titulo} apiPath="/api/terrenos/"
              extra={{ tipo: "consulta", slug: t.slug }} honeypotField="web" waNumber={t.contactoWhatsapp || null}
              quien={t.contactoEmpresa || t.fuente || null} origen="Terreno" barMobile cta="CONSULTAR POR ESTE TERRENO"
            />
            <div className="border border-outline-variant rounded-md p-6 bg-white">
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
      <div className="flex flex-wrap gap-x-6 gap-y-2 mt-10">
        <Link href="/terrenos/" className="ds-link">← Ver todos los terrenos</Link>
        {zonaLanding && <Link href={`/terrenos/${zonaLanding.slug}/`} className="ds-link">Terrenos en {t.barrio}</Link>}
        <Link href="/terrenos/ofrecer/" className="ds-link">¿Tenés un terreno? Ofrecelo a desarrolladoras</Link>
      </div>
    </Container>
  );
}
