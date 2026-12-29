import { notFound, permanentRedirect } from "next/navigation";
import { inmoIndexable } from "../../../lib/indexabilidad";
import { tituloSEO, descSEO } from "../../../lib/seo";
import Link from "next/link";
import { getInmobiliariaBySlug, getInmobiliarias, getInmobiliariasExtra, featuredImage, acf } from "../../../lib/wp";
import Container from "../../_ui/Container";
import Breadcrumb from "../../_ui/Breadcrumb";
import LogoAvatar from "../../_ui/LogoAvatar";
import JsonLd from "../../_ui/JsonLd";
import ProjectCard from "../../_ui/ProjectCard";
import Badge from "../../_ui/ds/Badge";
import Stat from "../../_ui/ds/Stat";
import { mapDesarrollos } from "../../../lib/catalogo";
import { SellosChips, SellosDetalle } from "../../_ui/SellosDev";
import { sellosInmoDeNombre, conSellos } from "../../../lib/sellos";
import { sanitizarInline } from "../../../lib/sanitizar";

export const dynamicParams = !process.env.EXPORT;
export const revalidate = 600;

// Padrón público de matriculados de CUCICBA (verificación gratuita de matrícula).
const CUCICBA_URL = "https://colegioinmobiliario.org.ar/servicios/guia-de-matriculados";

// Solo pre-generamos las inmobiliarias con proyectos comercializados cargados (evita thin content).
export async function generateStaticParams() {
  const [inmo, extra] = await Promise.all([getInmobiliarias(), getInmobiliariasExtra()]);
  const dir = (inmo || []).filter((d) => d.slug && d.landeable).map((d) => ({ slug: d.slug }));
  const ext = (extra || []).filter((d) => d.slug && d.landeable).map((d) => ({ slug: d.slug }));
  // Excluir las que hoy no tienen proyectos: si se pre-renderizan, Next cachea el redirect sin
  // header Location (Google lo ve como 308 roto). Sin pre-render, el 308 sale bien formado.
  const todas = [...dir, ...ext];
  const ok = await Promise.all(todas.map(async (p) => {
    try { const r = await getInmobiliariaBySlug(p.slug); return !!(r && r.inmo && r.proyectos && r.proyectos.length); } catch { return true; }
  }));
  return todas.filter((_, i) => ok[i]);
}

export async function generateMetadata({ params }) {
  const r = await getInmobiliariaBySlug(params.slug);
  // Redirect acá (antes del streaming) para que salga un 308 real con header Location.
  if (r?.inmo && !r.proyectos?.length) permanentRedirect("/mejores-inmobiliarias-caba/");
  const nombre = r?.inmo?.nombre || "Inmobiliaria";
  const n = r?.proyectos?.length || 0;
  const cnt = {};
  for (const p of r?.proyectos || []) { const b = ((p?.title?.rendered || "").split("—")[1] || "").trim() || String(acf(p, "barrio") || "").trim(); if (b) cnt[b] = (cnt[b] || 0) + 1; }
  const barrios = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([b]) => b).slice(0, 2);
  const enB = barrios.length ? ` en ${barrios.join(" y ")}` : "";
  return {
    title: tituloSEO(n > 0
      ? `${nombre}: Proyectos en Pozo, Sucursales y Matrícula`
      : `${nombre}: Inmobiliaria, Sucursales y Matrícula (2026)`),
    description: descSEO(n > 0
      ? `${nombre} inmobiliaria: matrícula CUCICBA, barrios donde opera${enB ? " (" + barrios.join(", ") + ")" : ""} y ${n} proyecto${n === 1 ? "" : "s"} en pozo que comercializa. Consultá directo.`
      : `${nombre}: inmobiliaria en Capital Federal. Matrícula CUCICBA verificable. Análisis independiente, sin pauta.`),
    robots: inmoIndexable(params.slug, r?.inmo?.sintetica, r?.proyectos?.length || 0) ? undefined : { index: false, follow: true },
    alternates: { canonical: `/inmobiliaria/${params.slug}/` },
  };
}

function anioEntrega(p) {
  const fe = String(acf(p, "fecha_entrega") || "");
  return /^\d{6,8}$/.test(fe) ? Number(fe.slice(0, 4)) : null;
}

export default async function InmobiliariaLanding({ params }) {
  const r = await getInmobiliariaBySlug(params.slug);
  // La landing solo existe si aporta valor único (≥1 proyecto comercializado).
  // Inmobiliaria conocida que ya no comercializa proyectos → 308 al directorio (conserva señales SEO en vez de 404).
  if (r?.inmo && !r.proyectos?.length) permanentRedirect("/mejores-inmobiliarias-caba/");
  if (!r || !r.inmo || !r.proyectos.length) notFound();
  const { inmo, proyectos } = r;
  const sellos = sellosInmoDeNombre(inmo.nombre);

  const zonas = (inmo.zonas || "").split(",").map((s) => s.trim()).filter(Boolean);
  // Matrícula: solo la verificada en el padrón oficial (sello), nunca el dato sin verificar del directorio.
  const _selloMat = sellos && sellos.sellos.find((x) => x.tipo === "matricula");
  const matNum = _selloMat ? ((_selloMat.resumen.match(/N° ([0-9]+)/) || [])[1] ? "CUCICBA " + _selloMat.resumen.match(/N° ([0-9]+)/)[1] : "") : "";

  // Barrio real de cada proyecto (título "Nombre — Barrio" > ACF), nunca la zona genérica de la firma.
  const barriosProyectos = [...new Set(proyectos.map((p) => ((p?.title?.rendered || "").split("—")[1] || "").trim() || String(acf(p, "barrio") || "").trim()).filter(Boolean))];
  const barriosMostrar = proyectos.length ? barriosProyectos : zonas;
  const anios = proyectos.map(anioEntrega).filter(Boolean).sort((a, b) => a - b);
  const anioMin = anios[0] || null;
  const anioMax = anios[anios.length - 1] || null;
  const n = proyectos.length;
  const barriosTxt = barriosMostrar.length
    ? (barriosMostrar.length === 1 ? barriosMostrar[0] : barriosMostrar.slice(0, -1).join(", ") + " y " + barriosMostrar[barriosMostrar.length - 1])
    : "Capital Federal";

  const faq = [
    {
      q: `¿Qué proyectos en pozo comercializa ${inmo.nombre}?`,
      a: `Listamos ${n} proyecto${n === 1 ? "" : "s"} en pozo que ${inmo.nombre} comercializa${barriosMostrar.length ? ` en ${barriosTxt}` : ""}. Cada ficha muestra precio por m², forma de pago y avance de obra, con análisis independiente. La comercialización puede cambiar; conviene confirmarla con la firma.`,
    },
    matNum && {
      q: `¿${inmo.nombre} tiene matrícula CUCICBA?`,
      a: `Sí: verificamos la matrícula ${matNum} de ${inmo.nombre} en el padrón público oficial del colegio. Podés consultarla vos también, gratis, en la guía de matriculados de CUCICBA antes de operar.`,
    },
    barriosMostrar.length > 0 && {
      q: `¿En qué barrios opera ${inmo.nombre}?`,
      a: `Los proyectos en pozo que releva ${inmo.nombre} están en ${barriosTxt}. Podés ver el detalle de cada uno más arriba o compararlos con otros desarrollos del mismo barrio.`,
    },
    {
      q: `¿Cómo pido información de un proyecto de ${inmo.nombre}?`,
      a: `Entrá a la ficha del proyecto que te interese y usá "Quiero más info": te pasamos precios, disponibilidad y forma de pago directo de la comercializadora, sin costo.`,
    },
  ].filter(Boolean);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const inmoSchema = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: inmo.nombre,
    areaServed: barriosMostrar.length ? barriosTxt : "Ciudad Autónoma de Buenos Aires",
    ...(inmo.web ? { url: inmo.web.startsWith("http") ? inmo.web : `https://${inmo.web}` } : {}),
  };

  return (
    <>
    <header className="ds-pageheader">
      <Container className="pt-8 pb-10 md:pt-10 md:pb-14">
        <Breadcrumb
          tone="light"
          sep="/"
          sepAriaHidden={false}
          className="mb-8 md:mb-10"
          items={[
            { name: "Inicio", href: "/" },
            { name: "Inmobiliarias en CABA", href: "/mejores-inmobiliarias-caba/" },
            { name: inmo.nombre },
          ]}
        />
        <div className="flex items-start gap-5 md:gap-6">
          <LogoAvatar web={inmo.web} iniciales={inmo.iniciales} size={64} />
          <div className="min-w-0 flex-1">
            <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Inmobiliaria</p>
            <h1 className="ds-title mt-4">{inmo.nombre}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-4">
              {inmo.badge ? <Badge tone="gold">{inmo.badge}</Badge> : null}
              {zonas.slice(0, 8).map((b) => <Badge key={b} tone="outline">{b}</Badge>)}
            </div>
            {/* Solo mostramos lo verificado (sellos); nada de "no publicada". */}
            <SellosChips data={sellos} className="mt-3" />
            {inmo.espec && <p className="ds-lead mt-4"><strong className="text-primary font-semibold">Especialidad:</strong> {inmo.espec}</p>}
            {inmo.web && (
              <a href={inmo.web.startsWith("http") ? inmo.web : `https://${inmo.web}`} target="_blank" rel="nofollow noopener" className="ds-link inline-block mt-5 text-[14px]">Sitio oficial ↗</a>
            )}
          </div>
        </div>
        {/* Stats verificables */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-10 pt-6 border-t border-[#E5E0D5]">
          <Stat label={`proyecto${n === 1 ? "" : "s"} en pozo`} value={n} />
          <Stat label={barriosMostrar.length === 1 ? "barrio" : "barrios"} value={barriosMostrar.length || "—"} />
          <Stat label="entregas estimadas" value={anioMin ? (anioMin === anioMax ? anioMin : `${anioMin}–${anioMax}`) : "—"} />
          <Stat label="orden y análisis propios" value="Sin pauta" />
        </dl>
      </Container>
    </header>
    <Container as="main" className="py-12 md:py-16">
      <JsonLd data={[inmoSchema, faqSchema]} />

      {sellos && <div className="mb-10"><SellosDetalle data={sellos} /></div>}
      <p className="text-[13px] text-on-surface-variant -mt-4 mb-12">Mirá el <Link href="/ranking-inmobiliarias-confiables/" className="underline text-secondary">ranking de inmobiliarias confiables de CABA</Link>, con matrícula verificada en el padrón oficial.</p>

      <h2 className="ds-h2 mb-2">Proyectos en pozo que comercializa {inmo.nombre}</h2>
      <p className="text-[13px] text-on-surface-variant mb-6 max-w-2xl">La comercialización de un proyecto puede cambiar con el tiempo; confirmá la vigencia con la firma antes de operar.</p>

      <div className="ds-grid">
        {conSellos(mapDesarrollos(proyectos)).map((i) => (
          <ProjectCard key={i.slug} slug={i.slug} nombre={i.nombre} barrio={i.barrio} direccion={i.direccion} precioDesde={i.precioDesde} precioM2={i.precioM2} img={i.imagen} etapa={i.etapa} ambientes={i.ambientes} entrega={i.entrega} desarrolladora={i.desarrolladora} sellos={i.sellos} />
        ))}
      </div>

      {/* Contexto (independencia editorial) */}
      <div className="mt-12 max-w-3xl">
        <p className="text-body-md text-on-surface-variant leading-relaxed">
          {inmo.nombre} figura en nuestro directorio de inmobiliarias de CABA comercializando obra en pozo en {barriosTxt}. Departamentos en Pozo es un sitio de análisis independiente: ordenamos y comparamos los proyectos por criterios comprobables, no por pauta. El dato de precio y avance sale de las fichas; lo que falta, lo pedís y te lo conseguimos.
        </p>
      </div>

      {/* FAQ con schema */}
      <section className="mt-12 max-w-3xl">
        <h2 className="ds-h2 mb-5">Preguntas frecuentes sobre {inmo.nombre}</h2>
        <div className="divide-y divide-[#E5E0D5] border-y border-[#E5E0D5]">
          {faq.map((f, i) => (
            <div key={i} className="py-5">
              <h3 className="font-serif text-[18px] text-primary leading-snug">{f.q}</h3>
              <p className="text-on-surface-variant text-[14px] leading-relaxed mt-1.5">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Metodología / E-E-A-T + interlinks */}
      <section className="mt-12 max-w-3xl ds-callout">
        <h2 className="ds-h3 mb-2">Cómo analizamos las inmobiliarias</h2>
        <p className="text-[13px] text-on-surface-variant leading-relaxed">
          Relevamos la matrícula en el padrón público de CUCICBA y la cartera de proyectos en pozo de fuentes públicas y de las propias comercializadoras, y la mostramos con criterio editorial propio — sin cobrar por posición. No publicamos afirmaciones que no podamos verificar y marcamos cuando un dato falta. Análisis a cargo del equipo de Departamentos en Pozo (Demian).
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-[13px]">
          <Link href="/que-revisar-antes-de-comprar-en-pozo-checklist-due-diligence/" className="text-secondary hover:underline">Checklist antes de comprar →</Link>
          <Link href="/mejores-inmobiliarias-caba/" className="text-secondary hover:underline">Todas las inmobiliarias de CABA →</Link>
          <Link href="/desarrollos-inmobiliarios/" className="text-secondary hover:underline">Ver todos los proyectos en pozo →</Link>
        </div>
      </section>

      {/* Captación B2B: que la firma cargue su contacto y reciba los leads directo. */}
      <aside className="mt-6 max-w-3xl border border-[#E5E0D5] rounded-md bg-white p-6 md:flex md:items-center md:justify-between gap-6">
        <div>
          <h2 className="font-headline-sm text-[16px] text-primary mb-1">¿Sos {inmo.nombre}?</h2>
          <p className="text-on-surface-variant text-[13.5px]">Recibí directo las consultas de compradores por estos proyectos. Sin costo.</p>
        </div>
        <a href="/soy-inmobiliaria/" className="mt-3 md:mt-0 shrink-0 inline-flex items-center gap-2 rounded bg-primary-container text-on-primary px-5 py-2.5 font-label-caps text-label-caps uppercase tracking-wider hover:opacity-90">
          <span className="material-symbols-outlined text-[18px]">mail</span> Recibir los leads
        </a>
      </aside>
    </Container>
    </>
  );
}
