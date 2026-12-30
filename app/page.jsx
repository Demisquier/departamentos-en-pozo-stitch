import Link from "next/link";
import { getDesarrollos, featuredImage, acf } from "../lib/wp";
import { BARRIO_PAGE, BARRIO_ORDEN, BARRIO_CATALOGO, matchBarrioCatalogo } from "../lib/barrios";
import { toNumber as num } from "../lib/format";
import { SITE, BRAND, LOGO_URL, CONTACT_EMAIL } from "../lib/constants";
import Container from "./_ui/Container";
import ProjectCard from "./_ui/ProjectCard";
import HomeBuscador from "./_ui/HomeBuscador";
import SafeImg from "./_ui/SafeImg";
import FOTOS from "../data/fotos-overrides.json";
import DestacadosHome from "./_ui/DestacadosHome";
import { mapDesarrollos } from "../lib/catalogo";
import { conSellos } from "../lib/sellos";
import JsonLd from "./_ui/JsonLd";
import MiPlanHome from "./_components/MiPlanHome";
import MiPlanInicio from "./_components/MiPlanInicio";
import { AI_FAQ } from "./_lib_geo/ai";
import EtapaNav from "./_views/EtapaNav";

// Schema de ENTIDAD para el home: consolida "Departamentos en Pozo" como Organization/WebSite
// (ancla a la que apunta cada publisher del resto del sitio) — clave para Google y buscadores IA.
const ENTITY_SCHEMA = [
  // Organization: la emite el layout en todas las páginas (lib/entidad.js); acá solo los datos extra del home.
  {
    "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE}/#organization`,
    contactPoint: { "@type": "ContactPoint", email: CONTACT_EMAIL, contactType: "customer support", areaServed: ["AR", "UY"], availableLanguage: "Spanish", url: `${SITE}/contacto/` },
    address: { "@type": "PostalAddress", addressLocality: "Ciudad Autónoma de Buenos Aires", addressRegion: "CABA", addressCountry: "AR" },
  },
  {
    "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE}/#website`,
    name: BRAND, url: `${SITE}/`, inLanguage: "es-AR",
    publisher: { "@id": `${SITE}/#organization` },
    // Sitelinks searchbox (Google) + accion de busqueda declarada para asistentes: /buscar?q=
    potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE}/buscar?q={search_term_string}` }, "query-input": "required name=search_term_string" },
  },
];

export const revalidate = 600;

// Metadata propia de la home (antes heredaba el título genérico del layout).
export const metadata = {
  title: { absolute: "Departamentos en Pozo en CABA y GBA: +600 con Precio 2026" },
  description:
    "Encontrá departamentos en pozo en CABA y GBA: +600 proyectos con precio, cuotas y entrega, de desarrolladoras verificadas. Consultá sin intermediarios.",
  alternates: { canonical: `${SITE}/` },
  openGraph: {
    type: "website",
    title: "Departamentos en Pozo en CABA y GBA: +600 con Precio 2026",
    description:
      "Directorio de desarrolladoras, proyectos en pozo, precios por m² y guías. Análisis independiente para inversores.",
    url: `${SITE}/`,
    siteName: "Departamentos en Pozo",
    locale: "es_AR",
  },
};

// Imagen real del sitio (antes era un placeholder de Stitch en lh3.googleusercontent).
const HERO_IMG = "/wp-content/uploads/2026/05/emprendimientos-pozo-ba-hero.jpg";

export default async function HomePage() {
  let items = [];
  try { items = await getDesarrollos(); } catch (e) { items = []; }

  const mapped = (items || []).map((node) => {
    const t = (node.title?.rendered || "Proyecto").replace(/&amp;/g, "&");
    const nombre = t.split("—")[0].trim() || t;
    const barrio = (t.split("—")[1] || "").trim();
    const topBarrio = barrio.startsWith("Palermo") ? "Palermo" : barrio;
    return { slug: node.slug, nombre, barrio, topBarrio, precio: num(acf(node, "precio_m2")), precioDesde: num(acf(node, "precio_desde")), img: featuredImage(node) };
  });

  // Imagen de tarjeta de barrio: priorizamos proyectos con galería verificada (fotos-overrides,
  // renders del aviso) y pasamos varias candidatas: si una no carga, SafeImg usa la siguiente.
  const nFotos = (slug) => (((FOTOS.fotos || {})[slug] || {}).galeria || []).length;
  const imgsDe = (lista) => [...lista].filter((m) => m.img).sort((a, b) => nFotos(b.slug) - nFotos(a.slug)).slice(0, 4).map((m) => m.img);

  // Destacados por PROBABILIDAD DE CONVERSIÓN (no por precio): premiamos las señales que hacen
  // que un proyecto convierta mejor — tiene foto/render, tiene precio de referencia y está en un
  // barrio con inventario profundo (más opciones = mejor experiencia y más chance de lead).
  // Armamos un POOL (~9, máx 2 por barrio para dar variedad) que DestacadosHome reordena en cliente
  // para los usuarios que reingresan, priorizando SUS barrios (perfil + guardados). Ver DestacadosHome.
  const barrioCount = {};
  mapped.forEach((m) => { const b = m.topBarrio || m.barrio; if (b) barrioCount[b] = (barrioCount[b] || 0) + 1; });
  // Destacados = proyectos con sellos verificados (desarrolladora/inmobiliaria) y buena ficha.
  let selloPor = new Map();
  try { conSellos(mapDesarrollos(items || [])).forEach((i) => { if (i.sellos && i.sellos.length) selloPor.set(i.slug, i.sellos); }); } catch (e) {}
  const scored = mapped
    .filter((x) => x.img && x.precio)
    .map((x) => ({ ...x, sellos: selloPor.get(x.slug) || null, _score: (selloPor.has(x.slug) ? 10 : 0) + 3 + 2 + Math.min(2, (barrioCount[x.topBarrio || x.barrio] || 0) / 10) }))
    .sort((a, b) => (b._score - a._score) || (b.precio - a.precio));

  const pool = [];
  const porBarrio = {};
  for (const m of scored) {
    const b = m.topBarrio || m.barrio || "";
    if ((porBarrio[b] || 0) >= 2) continue;
    porBarrio[b] = (porBarrio[b] || 0) + 1;
    pool.push(m);
    if (pool.length === 12) break;
  }
  while (pool.length < 3) {
    const extra = scored.find((x) => !pool.includes(x)) || mapped.find((x) => x.img && !pool.includes(x));
    if (!extra) break;
    pool.push(extra);
  }

  // Tiles "Desarrolladoras por barrio": links a los directorios de desarrolladoras por barrio.
  const tiles = BARRIO_ORDEN.map((b) => {
    const enBarrio = mapped.filter((m) => m.topBarrio === b);
    return { name: b, count: enBarrio.length, href: BARRIO_PAGE[b], imgs: imgsDe(enBarrio) };
  }).filter((t) => t.count > 0);

  // Tiles "Desarrollos por barrio": links a las landings de CATÁLOGO por barrio
  // (/desarrollos-inmobiliarios-en-{slug}/). Solo barrios con >=3 proyectos.
  const catTiles = Object.keys(BARRIO_CATALOGO).map((k) => {
    const en = mapped.filter((m) => matchBarrioCatalogo(m.barrio, k));
    return { slug: k, name: BARRIO_CATALOGO[k].label, count: en.length, imgs: imgsDe(en) };
  }).filter((t) => t.count >= 3).sort((a, b) => b.count - a.count);

  // Tabla "Departamentos en pozo por barrio" (SEO: ataca "departamentos en pozo" + "{barrio}" con
  // datos propios y links con anchor exacto a cada landing de barrio).
  const usd = (n) => `USD ${Math.round(n).toLocaleString("es-AR")}`;
  const tablaBarrios = catTiles.slice(0, 15).map((t) => {
    const en = mapped.filter((m) => matchBarrioCatalogo(m.barrio, t.slug));
    const desdes = en.map((m) => m.precioDesde).filter((v) => v && v > 10000).sort((a, b) => a - b);
    const m2s = en.map((m) => m.precio).filter((v) => v && v > 300).sort((a, b) => a - b);
    return { ...t, desde: desdes[0] || null, m2: m2s.length ? m2s[Math.floor(m2s.length / 2)] : null };
  });

  // Universo de barrios para el selector del hero (BarrioModal). Sacamos "barrios" que son
  // direcciones (traen números) y deduplicamos; BarrioModal los agrupa por zona.
  const barriosUniverse = Array.from(
    new Set(mapped.map((m) => m.barrio).filter((b) => b && ![...b].some((c) => c >= '0' && c <= '9')))
  ).sort((a, b) => a.localeCompare(b, 'es'));

  return (
    <>
      <JsonLd data={[...ENTITY_SCHEMA, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: AI_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]} />
      {/* Preload del hero: arranca la descarga de la imagen LCP lo antes posible. */}
      <link rel="preload" as="image" href={HERO_IMG} fetchPriority="high" />
      {/* Hero */}
      {/* QA nov-2026: Mi Plan se pinta en el cliente y empujaba el hero (CLS 0,52 en usuarios que vuelven).
          Un script inline marca <html> antes del primer pintado si hay señales de plan y se reserva el alto. */}
      <script dangerouslySetInnerHTML={{ __html: "try{var v=JSON.parse(localStorage.getItem('dpp_vistos_v1')||'[]'),c=JSON.parse(localStorage.getItem('dpp_consultas_v1')||'[]');if((v&&v.length>=3)||(c&&c.length>0))document.documentElement.classList.add('dpp-plan')}catch(e){}" }} />
      <style>{`html.dpp-plan .mi-plan-slot{min-height:744px}@media(min-width:768px){html.dpp-plan .mi-plan-slot{min-height:580px}}`}</style>
      <div className="mi-plan-slot"><MiPlanInicio /></div>
      <section className="relative h-[620px] md:h-[700px] flex items-center justify-center overflow-hidden">
        {/* Imagen LCP como <img> (no background-image): descubrible por el navegador y
            priorizable con fetchPriority. Antes tardaba ~12 s en pintar. */}
        <img src={HERO_IMG} alt="" aria-hidden="true" fetchPriority="high" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 hero-gradient" />
        <div className="relative z-10 w-full max-w-container-max px-margin-mobile md:px-margin-desktop text-center md:text-left">
          <h1 className="text-on-primary font-display-lg-mobile text-display-lg-mobile md:font-display-lg md:text-display-lg max-w-3xl mb-4">
            Departamentos en pozo en CABA y GBA
          </h1>
          <p className="text-on-primary text-body-lg font-body-lg opacity-90 max-w-2xl mb-8">
            {mapped.length} proyectos en pozo con precio, desarrolladora y entrega. Te acompañamos en tu próxima inversión o en tu nuevo hogar.
          </p>
          <div id="buscar" className="scroll-mt-24"><HomeBuscador barrios={barriosUniverse} /></div>
          {/* #203 — La caja principal es el buscador por barrio. Las otras dos formas de buscar
              (catálogo con TODOS los filtros y búsqueda conversacional con IA) quedan como LINKS
              secundarios debajo, para que no compitan visualmente con la caja ni confundan. */}
          <div className="max-w-4xl mt-4 flex flex-col sm:flex-row items-center gap-x-6 gap-y-2 text-on-primary/90">
            <Link href="/desarrollos-inmobiliarios/" className="inline-flex items-center gap-1.5 text-label-caps font-label-caps hover:text-link-gold transition-colors">
              <span className="material-symbols-outlined text-[18px]">tune</span> Buscar con todos los filtros
            </Link>
            <Link href="/explorar/" className="inline-flex items-center gap-1.5 text-label-caps font-label-caps hover:text-link-gold transition-colors">
              <span className="material-symbols-outlined text-[18px]">forum</span> Buscá conversando
            </Link>
          </div>
        </div>
      </section>


      {/* Stats Bar */}
      <section className="bg-primary-container py-6 md:py-8 border-y border-on-primary-fixed-variant">
        <Container className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            ["analytics", `${mapped.length} PROYECTOS RELEVADOS`],
            ["location_city", `${catTiles.length} BARRIOS Y ZONAS`, "#por-barrio"],
            ["verified", "ANÁLISIS INDEPENDIENTE"],
            ["savings", "SIN COSTO PARA EL COMPRADOR"],
          ].map(([ic, txt, href]) => {
            const inner = (<><span className="material-symbols-outlined text-link-gold">{ic}</span><p className="text-label-caps font-label-caps">{txt}</p></>);
            return href
              ? <a key={txt} href={href} className="flex items-center gap-3 text-on-primary hover:text-link-gold underline-offset-4 hover:underline">{inner}</a>
              : <div key={txt} className="flex items-center gap-3 text-on-primary">{inner}</div>;
          })}
        </Container>
      </section>

      <MiPlanHome />

      {/* Proyectos Destacados */}
      <Container as="section" className="ds-section">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <p className="ds-eyebrow flex items-center gap-3 mb-3"><span className="ds-rule" aria-hidden="true" />Selección</p>
            <h2 className="ds-h2 mb-2">Proyectos destacados</h2>
            <p className="ds-lead">
              Una selección de oportunidades en pozo con precio de referencia, desarrolladora y ubicación.
            </p>
          </div>
          <Link className="inline-flex items-center gap-2 min-h-[44px] text-[13px] font-semibold tracking-[0.14em] uppercase text-secondary border-b border-gold/60 hover:border-secondary whitespace-nowrap" href="/desarrollos-inmobiliarios/">
            Ver todos <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>
        <DestacadosHome
          cards={pool.map((d) => (
            <ProjectCard key={d.slug} slug={d.slug} nombre={d.nombre} barrio={d.barrio} precio={d.precio} img={d.img} sellos={d.sellos} destacado={!!d.sellos} />
          ))}
          meta={pool.map((d) => ({ slug: d.slug, barrio: d.topBarrio || d.barrio, precioDesde: d.precioDesde || null, sellado: !!d.sellos }))}
        />
      </Container>



      {/* Intención + etapa (benchmark DESI/AEstrenar dic-2026): dos puertas de entrada claras
          (vivir / invertir) y los 3 hubs por etapa de obra. */}
      <section className="ds-section bg-surface-container-low" aria-labelledby="que-buscas">
        <Container>
          <p className="ds-eyebrow flex items-center gap-3 mb-3"><span className="ds-rule" aria-hidden="true" />Empezá por acá</p>
          <h2 id="que-buscas" className="ds-h2 mb-8">¿Qué estás buscando?</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {[
              ["home", "Quiero comprar para vivir", "Proyectos por barrio, ambientes y etapa. Filtrá por cuotas y elegí cuándo querés mudarte.", "/desarrollos-inmobiliarios/", [["Entrega inmediata", "/departamentos-entrega-inmediata/"], ["En cuotas", "/departamentos-en-pozo-en-cuotas/"], ["Simulador de cuota CAC", "/simulador-cuota-cac-pozo/"]], "home_vivir"],
              ["trending_up", "Quiero invertir", "Precio por m² por barrio, rentabilidad de alquiler y cómo evaluar a la desarrolladora antes de señar.", "/invertir-en-ladrillo/", [["Índice de precios en pozo", "/indice-precios-pozo/"], ["Rentabilidad por barrio", "/rentabilidad-alquiler-caba-por-barrio/"], ["¿Está caro este m²?", "/calculadora-precio-m2/"]], "home_invertir"],
            ].map(([ic, h, p, href, links]) => (
              <div key={href} className="flex flex-col rounded-md border border-outline-variant bg-white p-6 md:p-7">
                <Link href={href} className="group">
                  <span className="material-symbols-outlined text-[30px] text-link-gold" aria-hidden="true">{ic}</span>
                  <h3 className="font-headline-sm text-[22px] text-primary mt-2 group-hover:text-secondary flex items-center gap-2">{h}<span className="material-symbols-outlined text-[20px] opacity-60 group-hover:translate-x-0.5 transition-transform" aria-hidden="true">arrow_forward</span></h3>
                  <p className="text-on-surface-variant text-body-md mt-1.5 leading-relaxed">{p}</p>
                </Link>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {links.map(([t, u]) => (
                    <li key={u}><Link href={u} className="inline-flex items-center min-h-[44px] px-4 rounded-full border border-outline-variant text-primary text-[14px] hover:border-secondary hover:text-secondary">{t}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <EtapaNav className="mt-12" />
        </Container>
      </section>

      {/* Departamentos en pozo por barrio: tabla con datos propios (señal de contenido único) */}
      <Container as="section" className="ds-section">
        <p className="ds-eyebrow flex items-center gap-3 mb-3"><span className="ds-rule" aria-hidden="true" />Datos propios</p>
        <h2 className="ds-h2 mb-3">Departamentos en pozo en CABA por barrio: precios 2026</h2>
        <p className="text-on-surface-variant max-w-3xl text-body-lg font-body-lg mb-6">
          Un departamento en pozo se compra antes o durante la construcción: pagás un anticipo y el saldo en cuotas hasta la entrega, normalmente a un precio por m² menor que el de una unidad terminada.
          Si recién empezás, leé <Link href="/invertir-en-pozo-que-es-un-departamento-en-pozo-y-que-significa-en-la-practica/" className="text-secondary underline underline-offset-2">qué significa comprar un departamento en pozo</Link> y
          {" "}<Link href="/anticipo-sena-y-reserva-en-pozo-cuanto-se-paga-al-inicio/" className="text-secondary underline underline-offset-2">cuánto se paga de anticipo</Link>. Estos son los barrios con más proyectos relevados:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-md">
            <thead className="bg-surface-container-low text-primary">
              <tr><th className="px-4 py-3">Barrio</th><th className="px-4 py-3">Proyectos en pozo</th><th className="px-4 py-3">Precio desde</th><th className="px-4 py-3">Mediana USD/m²</th></tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {tablaBarrios.map((b) => (
                <tr key={b.slug}>
                  <td className="px-4 py-3"><Link href={`/desarrollos-inmobiliarios-en-${b.slug}/`} className="text-secondary hover:underline">Departamentos en pozo en {b.name}</Link></td>
                  <td className="px-4 py-3">{b.count}</td>
                  <td className="px-4 py-3">{b.desde ? usd(b.desde) : "—"}</td>
                  <td className="px-4 py-3">{b.m2 ? usd(b.m2) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[12px] text-on-surface-variant mt-3">Fuente: relevamiento propio de {mapped.length} proyectos en pozo publicados. Precios de referencia informados por cada desarrolladora; se actualizan con cada cambio de lista. Ver el <Link href="/desarrollos-inmobiliarios/" className="underline">catálogo completo de desarrollos inmobiliarios en pozo</Link>.</p>
      </Container>

      {/* Desarrollos por barrio: catálogo de PROYECTOS por barrio */}
      <section id="por-barrio" className="ds-section bg-surface-container-low scroll-mt-20">
        <Container>
          <p className="ds-eyebrow flex items-center justify-center gap-3 mb-3"><span className="ds-rule" aria-hidden="true" />Catálogo</p>
          <h2 className="ds-h2 mb-2 text-center">Desarrollos por barrio</h2>
          <p className="ds-lead text-center mx-auto mb-10">
            Explorá el catálogo de proyectos en pozo barrio por barrio, con precio, desarrolladora y entrega.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {catTiles.map((b) => (
              <Link key={b.slug} href={`/desarrollos-inmobiliarios-en-${b.slug}/`} className="relative group h-44 md:h-56 rounded-md overflow-hidden block">
                <div className="absolute inset-0 bg-primary-container" />
                <SafeImg srcs={b.imgs} alt={b.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-primary/55 group-hover:bg-primary/40 transition-all duration-300" />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-2">
                  <h3 className="font-headline-sm text-headline-sm">{b.name}</h3>
                  <p className="text-label-caps font-label-caps opacity-90 uppercase text-[12px]">{b.count} {b.count === 1 ? "proyecto" : "proyectos"}</p>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Desarrolladoras por barrio: directorios de EMPRESAS por barrio */}
      <section className="ds-section">
        <Container>
          <p className="ds-eyebrow flex items-center justify-center gap-3 mb-3"><span className="ds-rule" aria-hidden="true" />Directorio</p>
          <h2 className="ds-h2 mb-2 text-center">Desarrolladoras por barrio</h2>
          <p className="ds-lead text-center mx-auto mb-10">
            Directorio de las desarrolladoras con obra en cada barrio, para revisar quién construye antes de comprar.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {tiles.map((b) => (
              <Link key={b.name} href={b.href} className="relative group h-44 md:h-56 rounded-md overflow-hidden block">
                <div className="absolute inset-0 bg-primary-container" />
                <SafeImg srcs={b.imgs} alt={b.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-primary/55 group-hover:bg-primary/40 transition-all duration-300" />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-2">
                  <h3 className="font-headline-sm text-headline-sm">{b.name}</h3>
                  <p className="text-label-caps font-label-caps opacity-90 uppercase text-[12px]">Ver desarrolladoras</p>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Herramientas y directorios */}
      <section id="herramientas" className="ds-section scroll-mt-24">
        <Container>
          <p className="ds-eyebrow flex items-center justify-center gap-3 mb-3"><span className="ds-rule" aria-hidden="true" />Herramientas</p>
          <h2 className="ds-h2 mb-2 text-center">Comprá en pozo con información verificada</h2>
          <p className="ds-lead text-center mx-auto mb-10">
            Antes de señar, mirá quién construye y quién vende. Lo verificamos con fuentes públicas, sin pauta.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Protagonista: el diferencial del sitio */}
            <Link href="/ranking-desarrolladoras-confiables/" className="group sm:col-span-2 lg:col-span-2 lg:row-span-3 flex flex-col justify-between rounded-md p-7 md:p-9 bg-primary-container text-on-primary hover:opacity-95 transition-opacity">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-label-caps uppercase tracking-widest text-link-gold"><span className="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>Lo más consultado</span>
                <h3 className="font-headline-md text-[26px] md:text-[32px] serif mt-3 leading-tight">Ranking de desarrolladoras confiables</h3>
                <p className="mt-3 text-[15px] md:text-body-lg opacity-90 max-w-xl">Obras entregadas confirmadas por prensa, premios a obra construida y situación en el BCRA. Cada dato con su fuente y fecha de verificación.</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 font-label-caps text-label-caps text-link-gold">VER EL RANKING <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform" aria-hidden="true">arrow_forward</span></span>
            </Link>
            {[
              ["verified_user", "Inmobiliarias confiables", "Matrícula verificada en el padrón oficial y reconocimientos del sector.", "/ranking-inmobiliarias-confiables/"],
              ["notifications_active", "Alertas de lanzamientos", "Te avisamos por email cuando aparece un proyecto que encaja con tu búsqueda.", "/alertas-de-lanzamientos-en-pozo/"],
              ["location_on", "Terrenos para desarrollar", "Lotes en venta en CABA y GBA con superficie, zona y potencial constructivo.", "/terrenos/"],
            ].map(([ic, h, p, href]) => (
              <Link key={href} href={href} className="group block bg-white border border-outline-variant rounded-md p-6 hover:border-secondary transition-colors">
                <span className="material-symbols-outlined text-3xl text-link-gold">{ic}</span>
                <h3 className="font-headline-sm text-[19px] text-primary mt-3 group-hover:text-secondary transition-colors flex items-center gap-2">
                  {h}
                  <span className="material-symbols-outlined text-[18px] opacity-60 group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
                </h3>
                <p className="text-on-surface-variant text-body-md mt-1.5 leading-relaxed">{p}</p>
              </Link>
            ))}
          </div>
          <nav aria-label="Más herramientas" className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            <span className="font-label-caps text-label-caps text-on-surface-variant mr-1">MÁS HERRAMIENTAS:</span>
            {[
              ["Precio m² en pozo por barrio", "/precio-departamentos-en-pozo-caba/"],
              ["Índice de precios en pozo", "/indice-precios-pozo/"],
              ["¿Está caro este m²?", "/calculadora-precio-m2/"],
              ["Departamentos en pozo en cuotas", "/departamentos-en-pozo-en-cuotas/"],
              ["Inmobiliarias que venden pozo", "/inmobiliarias-que-venden-proyectos-en-pozo/"],
              ["Monoambientes en pozo", "/monoambientes-en-pozo/"],
              ["Pozo en Zona Norte", "/departamentos-en-pozo-zona-norte/"],
              ["En construcción y próximos a entregar", "/departamentos-en-construccion/"],
              ["Rentabilidad por barrio", "/rentabilidad-alquiler-caba-por-barrio/"],
              ["Invertir en ladrillo", "/invertir-en-ladrillo/"],
              ["Simulador de cuota CAC", "/simulador-cuota-cac-pozo/"],
              ["Terrenos en venta", "/terrenos/"],
              ["Desarrolladoras en CABA", "/desarrolladoras-inmobiliarias-en-capital-federal/"],
              ["Inmobiliarias en CABA", "/mejores-inmobiliarias-caba/"],
              ["Invertir desde el exterior", "/invertir-desde-el-exterior/"],
              ["Guías para comprar en pozo", "/novedades/"],
            ].map(([t, href]) => (
              <Link key={href} href={href} className="inline-flex items-center min-h-[44px] px-4 rounded-full border border-outline-variant bg-white text-primary text-[14px] hover:border-secondary hover:text-secondary">{t}</Link>
            ))}
          </nav>
        </Container>
      </section>

      {/* Value Props */}
      <Container as="section" className="ds-section border-t border-outline-variant">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 text-center md:text-left">
          {[
            ["verified_user", "Análisis independiente", "No somos inmobiliaria. Evaluamos proyectos con datos y track record real."],
            ["apartment", "Desarrolladoras reales", "Priorizamos empresas con obras finalizadas y solidez comprobada."],
            ["map", "Cobertura CABA", "Relevamos barrio por barrio para traerte las mejores oportunidades."],
            ["currency_exchange", "Sin costo adicional", "Nuestro análisis es informativo y sin costo para el inversor final."],
          ].map(([ic, h, p]) => (
            <div key={h} className="space-y-3">
              <span className="material-symbols-outlined text-4xl text-link-gold">{ic}</span>
              <h3 className="font-headline-sm text-headline-sm text-primary">{h}</h3>
              <p className="text-on-surface-variant text-body-md font-body-md leading-relaxed">{p}</p>
            </div>
          ))}
        </div>
      </Container>

      {/* FAQ visible (respuestas directas, citables por buscadores e IA) — misma fuente que FAQPage y /ai/faq.json */}
      <Container as="section" className="pb-16 md:pb-24">
        <p className="ds-eyebrow flex items-center gap-3 mb-3"><span className="ds-rule" aria-hidden="true" />Preguntas frecuentes</p>
        <h2 className="ds-h2 mb-6">Preguntas frecuentes sobre comprar en pozo</h2>
        <div className="divide-y divide-outline-variant border-y border-outline-variant">
          {AI_FAQ.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="cursor-pointer list-none flex justify-between items-center gap-4 font-headline-sm text-[17px] text-primary">
                {f.q}<span className="material-symbols-outlined text-link-gold group-open:rotate-180 transition-transform">expand_more</span>
              </summary>
              <p className="mt-3 text-on-surface-variant text-body-md leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </>
  );
}
