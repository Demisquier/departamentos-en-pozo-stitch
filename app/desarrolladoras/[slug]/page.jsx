import { notFound } from "next/navigation";
import Link from "next/link";
import { getDesarrolladoraBySlug, getDesarrolladoras, featuredImage, acf } from "../../../lib/wp";
import Container from "../../_ui/Container";
import Breadcrumb from "../../_ui/Breadcrumb";
import LogoAvatar from "../../_ui/LogoAvatar";
import JsonLd from "../../_ui/JsonLd";
import ProjectCard from "../../_ui/ProjectCard";
import { mapDesarrollos } from "../../../lib/catalogo";
import { conSellos } from "../../../lib/sellos";
import Badge from "../../_ui/ds/Badge";
import Stat from "../../_ui/ds/Stat";
import { SellosChips, SellosDetalle } from "../../_ui/SellosDev";
import { sellosDeSlug } from "../../../lib/sellos";
import { devIndexable } from "../../../lib/indexabilidad";
import { tituloSEO, descSEO } from "../../../lib/seo";
import { sanitizarInline } from "../../../lib/sanitizar";

export const dynamicParams = !process.env.EXPORT;
export const revalidate = 600;

// Pre-generamos la landing de TODAS las desarrolladoras (con o sin proyectos cargados).
export async function generateStaticParams() {
  const devs = await getDesarrolladoras();
  return (devs || []).filter((d) => d.slug).map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }) {
  const r = await getDesarrolladoraBySlug(params.slug);
  const nombre = r?.dev?.nombre || "Desarrolladora";
  const n = r?.proyectos?.length || 0;
  // CTR (Search Console): la gente busca "{marca}" o "{marca} {barrio}" → título con cantidad,
  // barrios reales y año; descripción con lo que encuentra al hacer clic.
  const cnt = {};
  for (const p of r?.proyectos || []) { const b = barrioDe(p); if (b) cnt[b] = (cnt[b] || 0) + 1; }
  const barrios = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([b]) => b).slice(0, 2);
  const enB = barrios.length ? ` en ${barrios.join(" y ")}` : "";
  return {
    title: tituloSEO(n > 0
      ? `${nombre}: Obras, Proyectos en Pozo y Opiniones (2026)`
      : `${nombre}: Desarrolladora, Obras y Opiniones (2026)`),
    description: descSEO(n > 0
      ? `${nombre}: ${n} proyecto${n === 1 ? "" : "s"} en pozo${enB} con precio, entrega y obras verificadas. ¿Es confiable? Mirá sus sellos y contactá directo, sin intermediarios.`
      : `${nombre}: proyectos, obras entregadas y trayectoria como desarrolladora en CABA. Análisis independiente, sin pauta.`),
    // Perfil sin proyectos publicados ni sellos ni descripción propia = thin → noindex, follow (auditoría 28/12).
    robots: devIndexable(r?.dev, n) ? undefined : { index: false, follow: true },
    alternates: { canonical: `/desarrolladoras/${params.slug}/` },
  };
}

// Barrio confiable del proyecto (título "Nombre — Barrio" > ACF).
function barrioDe(p) {
  return ((p?.title?.rendered || "").split("—")[1] || "").trim() || String(acf(p, "barrio") || "").trim();
}
const n0 = (arr) => (arr || []).length > 0;

// Año de entrega desde fecha_entrega "20270901" -> 2027.
function anioEntrega(p) {
  const fe = String(acf(p, "fecha_entrega") || "");
  return /^\d{6,8}$/.test(fe) ? Number(fe.slice(0, 4)) : null;
}

export default async function DesarrolladoraLanding({ params }) {
  const r = await getDesarrolladoraBySlug(params.slug);
  if (!r || !r.dev) notFound();
  const { dev, proyectos } = r;
  const sellos = sellosDeSlug(params.slug);
  const barrios = (dev.barrios || "").split(",").map((s) => s.trim()).filter(Boolean);

  // --- Stats verificables desde los proyectos cargados (nada inventado) ---
  // Barrio real de cada proyecto: el del título ("Nombre — Barrio", mismo criterio que el catálogo)
  // y si no, el ACF. Nunca el barrio "genérico" de la desarrolladora (era la causa de textos
  // tipo "obra en Recoleta" con el proyecto en Belgrano).
  const barriosProyectos = [...new Set(proyectos.map(barrioDe).filter(Boolean))];
  const barriosMostrar = n0(proyectos) ? barriosProyectos : barrios;
  const anios = proyectos.map(anioEntrega).filter(Boolean).sort((a, b) => a - b);
  const anioMin = anios[0] || null;
  const anioMax = anios[anios.length - 1] || null;
  const n = proyectos.length;
  const barriosTxt = barriosMostrar.length
    ? (barriosMostrar.length === 1 ? barriosMostrar[0] : barriosMostrar.slice(0, -1).join(", ") + " y " + barriosMostrar[barriosMostrar.length - 1])
    : "Capital Federal";

  // --- FAQ (con schema FAQPage) — respuestas honestas, plantilladas por dato real ---
  const faq = [
    n > 0 && {
      q: `¿Qué proyectos en pozo tiene ${dev.nombre}?`,
      a: `Listamos ${n} proyecto${n === 1 ? "" : "s"} en pozo de ${dev.nombre}${barriosMostrar.length ? ` en ${barriosTxt}` : ""}. Cada ficha muestra precio por m², forma de pago y avance de obra, con análisis independiente.`,
    },
    barriosMostrar.length > 0 && {
      q: `¿En qué barrios desarrolla ${dev.nombre}?`,
      a: `Según nuestro relevamiento, ${dev.nombre} tiene obra en pozo en ${barriosTxt}. Podés ver el detalle de cada proyecto más arriba o comparar con otros desarrollos del mismo barrio.`,
    },
    {
      q: `¿Es seguro comprar en pozo con ${dev.nombre}?`,
      a: `La seguridad al comprar en pozo depende del contrato y de la trayectoria del desarrollador, no del método. Antes de firmar, verificá que exista fideicomiso con el terreno a su nombre, revisá el boleto (precio, índice de ajuste, entrega y penalidades) y pedí obras anteriores entregadas. Es nuestra recomendación general para cualquier desarrollo, incluidos los de ${dev.nombre}.`,
    },
    {
      q: `¿Cómo pido información de un proyecto de ${dev.nombre}?`,
      a: `Entrá a la ficha del proyecto que te interese y usá "Quiero más info": te pasamos precios, disponibilidad y forma de pago directo de la desarrolladora, sin costo.`,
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
            { name: "Desarrolladoras", href: "/desarrolladoras-inmobiliarias-en-capital-federal/" },
            { name: dev.nombre },
          ]}
        />
        <div className="flex items-start gap-5 md:gap-6">
          <LogoAvatar web={dev.web} iniciales={dev.iniciales} size={64} />
          <div className="min-w-0 flex-1">
            <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Desarrolladora</p>
            <h1 className="ds-title mt-4">{dev.nombre}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-4">
              {dev.badge ? <Badge tone="gold">{dev.badge}</Badge> : null}
              {barrios.map((b) => <Badge key={b} tone="outline">{b}</Badge>)}
            </div>
            <SellosChips data={sellos} className="mt-3" />
            {dev.anios ? <p className="ds-sub mt-3">{dev.anios}</p> : null}
            {dev.desc && <p className="ds-lead mt-4">{dev.desc}</p>}
            {(dev.estructura || dev.volumen) && (
              <div className="flex flex-wrap gap-x-8 gap-y-2 mt-4 text-[14px]">
                {dev.estructura && <span><strong className="text-primary font-semibold">Estructura:</strong> <span className="text-[#4A4F5A]">{dev.estructura}</span></span>}
                {dev.volumen && <span><strong className="text-primary font-semibold">Volumen:</strong> <span className="text-[#4A4F5A]">{dev.volumen}</span></span>}
              </div>
            )}
            {dev.web && (
              <a href={dev.web.startsWith("http") ? dev.web : `https://${dev.web}`} target="_blank" rel="nofollow noopener" className="ds-link inline-block mt-5 text-[14px]">Sitio oficial ↗</a>
            )}
          </div>
        </div>
        {/* Stats verificables (solo si hay proyectos cargados) */}
        {n > 0 && (
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-10 pt-6 border-t border-[#E5E0D5]">
            <Stat label={`proyecto${n === 1 ? "" : "s"} en pozo`} value={n} />
            <Stat label={barriosMostrar.length === 1 ? "barrio" : "barrios"} value={barriosMostrar.length || "—"} />
            <Stat label="entregas estimadas" value={anioMin ? (anioMin === anioMax ? anioMin : `${anioMin}–${anioMax}`) : "—"} />
            <Stat label="orden y análisis propios" value="Sin pauta" />
          </dl>
        )}
      </Container>
    </header>
    <Container as="main" className="py-12 md:py-16">
      <JsonLd data={[faqSchema]} />

      {sellos && <div className="mb-10"><SellosDetalle data={sellos} /></div>}
      <p className="text-[13px] text-on-surface-variant -mt-4 mb-12">Compará con otras empresas en el <Link href="/ranking-desarrolladoras-confiables/" className="underline text-secondary">ranking de desarrolladoras confiables</Link> y en <Link href="/desarrolladoras-con-obras-entregadas/" className="underline text-secondary">desarrolladoras con obras entregadas</Link>.</p>

      <h2 className="ds-h2 mb-6">
        {n > 0 ? `Proyectos de ${dev.nombre} en pozo` : "Proyectos"}
      </h2>

      {n > 0 ? (
        <div className="ds-grid">
          {conSellos(mapDesarrollos(proyectos)).map((i) => (
            <ProjectCard key={i.slug} slug={i.slug} nombre={i.nombre} barrio={i.barrio} direccion={i.direccion} precioDesde={i.precioDesde} precioM2={i.precioM2} img={i.imagen} etapa={i.etapa} ambientes={i.ambientes} entrega={i.entrega} desarrolladora={i.desarrolladora} sellos={i.sellos} />
          ))}
        </div>
      ) : (
        <div className="ds-empty">
          <p className="text-on-surface-variant">Todavía no cargamos proyectos en pozo de esta desarrolladora. Estamos sumando su cartera.</p>
          <Link href="/desarrollos-inmobiliarios/" className="inline-block mt-4 text-secondary hover:underline">Ver todos los proyectos en pozo →</Link>
        </div>
      )}

      {/* Contexto (independencia editorial) */}
      <div className="mt-12 max-w-3xl">
        <p className="text-body-md text-on-surface-variant leading-relaxed">
          {dev.nombre} {n > 0 ? `figura en nuestro catálogo con obra en pozo en ${barriosTxt}. ` : "todavía no tiene proyectos en pozo cargados en nuestro catálogo. "}
          Departamentos en Pozo es un sitio de análisis independiente: ordenamos y comparamos los proyectos por criterios comprobables, no por pauta. El dato de precio y avance sale de las fichas; lo que falta, lo pedís y te lo conseguimos.
        </p>
      </div>

      {/* FAQ con schema */}
      <section className="mt-12 max-w-3xl">
        <h2 className="ds-h2 mb-5">Preguntas frecuentes sobre {dev.nombre}</h2>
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
        <h2 className="ds-h3 mb-2">Cómo analizamos las desarrolladoras</h2>
        <p className="text-[13px] text-on-surface-variant leading-relaxed">
          Relevamos proyectos de fuentes públicas y de las propias comercializadoras, y los mostramos con criterio editorial propio — sin cobrar por posición. No publicamos afirmaciones que no podamos verificar y marcamos cuando un dato falta. Análisis a cargo del equipo de Departamentos en Pozo (Demian).
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-[13px]">
          <Link href="/que-revisar-antes-de-comprar-en-pozo-checklist-due-diligence/" className="text-secondary hover:underline">Checklist antes de comprar →</Link>
          <Link href="/fideicomiso-al-costo-vs-sociedad-anonima-en-pozo/" className="text-secondary hover:underline">Fideicomiso vs. SA →</Link>
          <Link href="/desarrolladoras-inmobiliarias-en-capital-federal/" className="text-secondary hover:underline">Todas las desarrolladoras →</Link>
        </div>
      </section>
    </Container>
    </>
  );
}
