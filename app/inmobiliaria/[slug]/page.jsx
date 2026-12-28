import { notFound, permanentRedirect } from "next/navigation";
import { tituloSEO, descSEO } from "../../../lib/seo";
import Link from "next/link";
import { getInmobiliariaBySlug, getInmobiliarias, getInmobiliariasExtra, featuredImage, acf } from "../../../lib/wp";
import Container from "../../_ui/Container";
import Breadcrumb from "../../_ui/Breadcrumb";
import LogoAvatar from "../../_ui/LogoAvatar";
import JsonLd from "../../_ui/JsonLd";
import { SellosChips, SellosDetalle } from "../../_ui/SellosDev";
import { sellosInmoDeNombre } from "../../../lib/sellos";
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
    robots: (r?.inmo?.sintetica && (r?.proyectos?.length || 0) < 2) ? { index: false, follow: true } : undefined,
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
    <Container as="main" className="py-10 md:py-14">
      <JsonLd data={[inmoSchema, faqSchema]} />
      <Breadcrumb
        tone="light"
        sep="/"
        sepAriaHidden={false}
        className="mb-6"
        items={[
          { name: "Inicio", href: "/" },
          { name: "Inmobiliarias en CABA", href: "/mejores-inmobiliarias-caba/" },
          { name: inmo.nombre },
        ]}
      />

      {/* Cabecera inmobiliaria */}
      <header className="flex items-start gap-5 border-b border-outline-variant pb-8 mb-8">
        <LogoAvatar web={inmo.web} iniciales={inmo.iniciales} size={64} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline-md text-headline-md md:text-display-lg text-primary leading-tight">{inmo.nombre}</h1>
            {inmo.badge ? <span className="text-[12px] font-label-caps uppercase tracking-wider bg-link-gold/15 text-secondary px-2.5 py-1 rounded-lg">{inmo.badge}</span> : null}
          </div>
          {/* Solo mostramos lo verificado (sellos); nada de "no publicada". */}
          <SellosChips data={sellos} className="mt-2" />
          {zonas.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {zonas.slice(0, 8).map((b) => <span key={b} className="text-[12px] bg-surface-container text-primary rounded-lg px-2.5 py-1">{b}</span>)}
            </div>
          )}
          {inmo.espec && <p className="text-body-md text-on-surface-variant mt-4 max-w-2xl leading-relaxed"><strong className="text-primary">Especialidad:</strong> {inmo.espec}</p>}
          {inmo.web && (
            <a href={inmo.web.startsWith("http") ? inmo.web : `https://${inmo.web}`} target="_blank" rel="nofollow noopener" className="inline-block mt-4 text-[14px] text-secondary hover:underline">Sitio oficial ↗</a>
          )}
        </div>
      </header>

      {sellos && <div className="mb-10"><SellosDetalle data={sellos} /></div>}
      <p className="text-[13px] text-on-surface-variant -mt-6 mb-10">Mirá el <Link href="/ranking-inmobiliarias-confiables/" className="underline text-secondary">ranking de inmobiliarias confiables de CABA</Link>, con matrícula verificada en el padrón oficial.</p>

      {/* Stats verificables */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
        {[
          [n, `proyecto${n === 1 ? "" : "s"} en pozo`],
          [barriosMostrar.length || "—", barriosMostrar.length === 1 ? "barrio" : "barrios"],
          [anioMin ? (anioMin === anioMax ? anioMin : `${anioMin}–${anioMax}`) : "—", "entregas estimadas"],
          ["Sin pauta", "orden y análisis propios"],
        ].map(([v, l], i) => (
          <div key={i} className="rounded-xl border border-outline-variant p-4">
            <div className="font-headline-md text-headline-md text-primary leading-none">{v}</div>
            <div className="text-[12px] text-on-surface-variant mt-1">{l}</div>
          </div>
        ))}
      </div>

      <h2 className="font-headline-sm text-headline-sm text-primary mb-2">Proyectos en pozo que comercializa {inmo.nombre}</h2>
      <p className="text-[13px] text-on-surface-variant mb-6 max-w-2xl">La comercialización de un proyecto puede cambiar con el tiempo; confirmá la vigencia con la firma antes de operar.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter">
        {proyectos.map((p) => {
          const img = featuredImage(p);
          const nombre = p.title?.rendered || "";
          const barrio = ((p?.title?.rendered || "").split("—")[1] || "").trim() || acf(p, "barrio") || acf(p, "direccion") || "";
          const precio = acf(p, "precio_m2");
            const precioDesdeCard = acf(p, "precio_desde");
          const fe = String(acf(p, "fecha_entrega") || "");
          const entrega = /^\d{6}$/.test(fe) ? `${fe.slice(4, 6)}/${fe.slice(0, 4)}` : (/^\d{8}$/.test(fe) ? `${fe.slice(4, 6)}/${fe.slice(0, 4)}` : fe);
          return (
            <Link key={p.slug} href={`/desarrollos-inmobiliarios/${p.slug}/`} className="group flex flex-col bg-surface border border-outline-variant rounded-xl overflow-hidden hover:shadow-lg transition-all">
              <div className="relative aspect-[4/3] overflow-hidden bg-surface-container-high">
                {img ? <img src={img} alt={nombre} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <div className="w-full h-full flex items-center justify-center"><span className="material-symbols-outlined text-outline-variant text-4xl">image</span></div>}
                <span className="absolute top-3 left-3 bg-primary/90 text-white px-2.5 py-1 rounded font-label-caps text-[12px] tracking-widest">EN POZO</span>
              </div>
              <div className="p-5 flex flex-col flex-1">
                <h3 className="font-headline-sm text-headline-sm text-primary leading-tight" dangerouslySetInnerHTML={{ __html: sanitizarInline(nombre) }} />
                {barrio && <p className="text-on-surface-variant text-[13px] mt-1">{barrio}</p>}
                <div className="mt-4 pt-4 border-t border-outline-variant flex items-end justify-between">
                  <div>
                    <span className="font-label-caps text-[12px] tracking-widest text-on-surface-variant block">DESDE</span>
                    {precio ? <span className="text-primary font-headline-sm text-headline-sm">USD {String(precio).replace(/[^\d]/g, "")}<span className="text-[13px] text-on-surface-variant"> /m²</span></span> : (precioDesdeCard ? <span className="text-primary font-headline-sm text-headline-sm">USD {Number(String(precioDesdeCard).replace(/[^\d]/g, "")).toLocaleString("es-AR")}</span> : <span className="text-on-surface-variant font-headline-sm text-headline-sm">Consultar</span>)}
                  </div>
                  {entrega && <span className="text-[12px] text-on-surface-variant">Entrega {entrega}</span>}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Contexto (independencia editorial) */}
      <div className="mt-12 max-w-3xl">
        <p className="text-body-md text-on-surface-variant leading-relaxed">
          {inmo.nombre} figura en nuestro directorio de inmobiliarias de CABA comercializando obra en pozo en {barriosTxt}. Departamentos en Pozo es un sitio de análisis independiente: ordenamos y comparamos los proyectos por criterios comprobables, no por pauta. El dato de precio y avance sale de las fichas; lo que falta, lo pedís y te lo conseguimos.
        </p>
      </div>

      {/* FAQ con schema */}
      <section className="mt-12 max-w-3xl">
        <h2 className="font-headline-sm text-headline-sm text-primary mb-5">Preguntas frecuentes sobre {inmo.nombre}</h2>
        <div className="divide-y divide-outline-variant border-y border-outline-variant">
          {faq.map((f, i) => (
            <div key={i} className="py-4">
              <h3 className="font-medium text-primary text-[15px]">{f.q}</h3>
              <p className="text-on-surface-variant text-[14px] leading-relaxed mt-1.5">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Metodología / E-E-A-T + interlinks */}
      <section className="mt-10 max-w-3xl rounded-xl bg-surface-container-low border border-outline-variant p-6">
        <h2 className="font-headline-sm text-[16px] text-primary mb-2">Cómo analizamos las inmobiliarias</h2>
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
      <aside className="mt-6 max-w-3xl border border-outline-variant rounded-xl p-5 md:flex md:items-center md:justify-between gap-6">
        <div>
          <h2 className="font-headline-sm text-[16px] text-primary mb-1">¿Sos {inmo.nombre}?</h2>
          <p className="text-on-surface-variant text-[13.5px]">Recibí directo las consultas de compradores por estos proyectos. Sin costo.</p>
        </div>
        <a href="/soy-inmobiliaria/" className="mt-3 md:mt-0 shrink-0 inline-flex items-center gap-2 rounded bg-primary-container text-on-primary px-5 py-2.5 font-label-caps text-label-caps uppercase tracking-wider hover:opacity-90">
          <span className="material-symbols-outlined text-[18px]">mail</span> Recibir los leads
        </a>
      </aside>
    </Container>
  );
}
