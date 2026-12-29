import { tituloSEO } from "../../../../lib/seo";
// /uruguay/proyecto/[slug]/ — Ficha de un proyecto en pozo en Uruguay.
// Paridad total con la ficha argentina (dic-2026): MISMO árbol de componentes (FichaBloques.jsx),
// mismo orden de secciones e ids (ficha-*), mismos métodos de lead: formulario/asesor (mail) +
// WhatsApp con captura (WhatsAppGate). Adaptado a Uruguay: precios en USD, chip de Vivienda Promovida,
// contexto de precio vs la mediana de la ciudad y leads ruteados con el slug "uy-<slug>"
// (data/ruteo-leads.json). Los bloques sin dato se ocultan solos.
import { notFound } from "next/navigation";
import Link from "next/link";
import Container from "../../../_ui/Container";
import JsonLd from "../../../_ui/JsonLd";
import Breadcrumb from "../../../_ui/Breadcrumb";
import AlertaCTA from "../../../_ui/AlertaCTA";
import IntakeLauncher from "../../../_ui/IntakeLauncher";
import GuardarBtn from "../../../_auth/GuardarBtn";
import Galeria from "../../../desarrollos-inmobiliarios/[slug]/Galeria";
import AccionesFicha from "../../../desarrollos-inmobiliarios/[slug]/AccionesFicha";
import CTAContextual from "../../../desarrollos-inmobiliarios/[slug]/CTAContextual";
import EsquemaPago from "../../../desarrollos-inmobiliarios/[slug]/EsquemaPago";
import ProyectosSimilares from "../../../desarrollos-inmobiliarios/[slug]/ProyectosSimilares";
import {
  EtapaStepper, ResumenChips, PrecioHero, VeredictoFicha, DatosGrupos, UbicacionMapa, Destacado,
  SobreProyecto, ChecklistFicha, FaqFicha, DisclaimerFicha, mapSrcDe, faqSchemaDe,
} from "../../../desarrollos-inmobiliarios/[slug]/FichaBloques";
import { AvisoUY, propsCardUY } from "../../_ui";
import { waParaDev } from "../../../../lib/wa";
import { proyectosUY, proyectoUY, usd, entregaTxt, ambTxt, SITE, CIUDADES, stats } from "../../../../lib/uruguay";

export const dynamicParams = false;
export function generateStaticParams() { return proyectosUY().map((p) => ({ slug: p.slug })); }

export function generateMetadata({ params }) {
  const p = proyectoUY(params.slug);
  if (!p) return {};
  return {
    title: { absolute: tituloSEO(`${p.nombre}: departamentos en pozo en ${p.barrio}, ${p.ciudad.replace(/ \(.*\)/, "")}`) },
    description: `${p.nombre} de ${p.desarrolladora} en ${p.barrio}, ${p.ciudad}.${p.viviendaPromovida ? " Vivienda Promovida." : ""}${p.precioDesde ? " Desde " + usd(p.precioDesde) + "." : ""}${p.entrega ? " Entrega " + entregaTxt(p.entrega) + "." : ""} Fotos, tipologías y contacto directo.`,
    alternates: { canonical: `${SITE}/uruguay/proyecto/${p.slug}/` },
    openGraph: { images: (p.fotos || []).slice(0, 1) },
  };
}

function etapaIdxDe(estado) {
  const s = String(estado || "").toLowerCase();
  if (/termin|entreg|estrenar/.test(s)) return 2;
  if (/constru|obra/.test(s)) return 1;
  return 0;
}

export default function FichaUY({ params }) {
  const p = proyectoUY(params.slug);
  if (!p) notFound();
  const ciudad = CIUDADES[p.ciudadSlug];
  const ciudadLabel = ciudad ? ciudad.label : p.ciudad;
  const ciudadCorta = String(ciudadLabel).replace(/ \(.*\)/, "");
  const slugLead = "uy-" + p.slug;            // ruteo de leads: data/ruteo-leads.json → slugs["uy-<slug>"]
  const nombre = p.nombre;
  const precio = p.precioDesde || null;
  const precioHeroLabel = precio ? `Desde ${usd(precio)}` : "Precio: consultar";
  const entrega = entregaTxt(p.entrega) || "";
  const amb = ambTxt(p.tipologias) || "";
  const etapaIdx = etapaIdxDe(p.estado);
  const vp = p.viviendaPromovida === true;
  const dev = p.desarrolladora || "";
  const wa = waParaDev(dev);                   // WhatsApp propio de la desarrolladora; si no hay, el gate captura y rutea por mail
  const direccion = [p.direccion || p.barrio, ciudadLabel].filter(Boolean).join(", ");
  const amenities = String(p.amenities || "").split(/,\s*|\s·\s/).map((x) => x.trim()).filter(Boolean);
  const href = `/uruguay/proyecto/${p.slug}/`;

  // Contexto de precio: precio de entrada vs la mediana de la ciudad (solo con ≥3 proyectos con precio).
  const pares = proyectosUY().filter((x) => x.ciudadSlug === p.ciudadSlug && x.precioDesde);
  const st = stats(pares);
  const precioCtx = precio && pares.length >= 3 && st.med ? {
    median: st.med, n: pares.length, min: pares.reduce((m, x) => Math.min(m, x.precioDesde), Infinity),
    max: pares.reduce((m, x) => Math.max(m, x.precioDesde), 0), diffPct: Math.round(((precio - st.med) / st.med) * 100),
  } : null;

  const resumen = [
    amb && { icon: "apartment", label: amb },
    entrega && { icon: "event_available", label: `Entrega ${entrega}` },
    { icon: "location_on", label: p.barrio || ciudadCorta },
    vp && { icon: "verified", label: "Vivienda Promovida" },
  ].filter(Boolean);

  const resumenIA = [
    `${nombre} es un proyecto de departamentos en pozo en ${p.barrio}, ${ciudadLabel} (Uruguay)${dev ? `, desarrollado por ${dev}` : ""}.`,
    precio ? `Precio desde ${usd(precio)}.` : "",
    precioCtx ? (precioCtx.diffPct <= -3
      ? `Su precio de entrada está ${Math.abs(precioCtx.diffPct)}% por debajo de la mediana de ${ciudadCorta} (${usd(precioCtx.median)} en ${precioCtx.n} proyectos relevados).`
      : precioCtx.diffPct >= 3
        ? `Su precio de entrada está ${precioCtx.diffPct}% por encima de la mediana de ${ciudadCorta} (${usd(precioCtx.median)} en ${precioCtx.n} proyectos relevados).`
        : `Su precio de entrada está en línea con la mediana de ${ciudadCorta} (${usd(precioCtx.median)} en ${precioCtx.n} proyectos relevados).`) : "",
    amb ? `Unidades de ${amb.replace(/\bamb\.?$/, "ambientes")}.` : "",
    entrega ? `Entrega estimada: ${entrega}.` : "",
    vp ? "Está declarado de Vivienda Promovida (Ley 18.795)." : "",
    `Datos relevados por Departamentos en Pozo, actualizados a ${new Date().toLocaleDateString("es-AR", { month: "long", year: "numeric" })}.`,
  ].filter(Boolean).join(" ");

  // Datos y características: mismos 3 grupos que la ficha AR.
  const grupoDesarrollo = [
    ["Desarrolladora", dev || null],
    ["Entrega estimada", entrega || null],
    ["Tipologías", amb || null],
    ["Estado", p.estado || null],
  ].filter(([, v]) => v);
  const grupoFinanciacion = [
    ["Precio desde (total)", precio ? usd(precio) : null],
    ["Moneda", "USD"],
    ["Vivienda Promovida", vp ? "Sí" : p.viviendaPromovida === false ? "No" : null],
    ["Mediana de la ciudad", precioCtx ? usd(precioCtx.median) : null],
  ].filter(([, v]) => v);
  const grupoUbicacion = [
    ["Dirección", p.direccion || null],
    ["Barrio", p.barrio || null],
    ["Ciudad", ciudadLabel, `/uruguay/${p.ciudadSlug}/`],
    ["País", "Uruguay"],
  ].filter(([, v]) => v);

  const dueItems = [
    { k: "Desarrolladora identificada", ok: !!dev, pedido: "saber quién desarrolla y su trayectoria" },
    { k: "Precio y forma de pago", ok: !!precio, pedido: "el precio actualizado y la forma de pago" },
    { k: "Esquema de pagos durante la obra", ok: !!p.esquemaPago, pedido: "el plan de pagos y si se puede financiar con crédito hipotecario" },
    { k: "Cronograma y fecha de entrega", ok: !!entrega, pedido: "el cronograma de obra y la fecha de entrega" },
    { k: "Tipologías y superficies", ok: !!amb, pedido: "el detalle de tipologías y superficies" },
    { k: "Régimen (Vivienda Promovida / común)", ok: p.viviendaPromovida === true || p.viviendaPromovida === false, pedido: "si el proyecto está en Vivienda Promovida y qué beneficios aplica" },
  ];

  const veredicto = (() => {
    const para = [], fuerte = [], verificar = [];
    if (vp) para.push("el inversor que busca los beneficios fiscales de Vivienda Promovida");
    if (precioCtx && precioCtx.diffPct <= -3) para.push(`quien busca entrar por debajo de la mediana de ${ciudadCorta}`);
    if (p.esquemaPago) para.push("quien necesita pagar en etapas durante la obra");
    if (!para.length) para.push("inversores argentinos que diversifican en Uruguay y hacen su propia due diligence");
    if (precioCtx && precioCtx.diffPct <= -3) fuerte.push(`entra ${Math.abs(precioCtx.diffPct)}% por debajo de la mediana de ${ciudadCorta}`);
    else if (vp) fuerte.push("está acogido a Vivienda Promovida (exoneraciones de impuestos para el comprador inversor)");
    else if (precio) fuerte.push("publica precio de entrada, algo que muchos proyectos en pozo no muestran");
    const falt = dueItems.filter((x) => !x.ok).map((x) => x.k.toLowerCase());
    if (falt.length) verificar.push(`todavía faltan datos por confirmar: ${falt.slice(0, 3).join(", ")}`);
    else verificar.push("confirmá la escritura, el esquema de pagos y el plazo de entrega antes de firmar");
    return { para, fuerte, verificar };
  })();

  const faqs = [
    { q: `¿Cuánto cuesta ${nombre}?`, a: precio ? `El precio publicado de ${nombre} arranca en ${usd(precio)}.${precioCtx ? ` La mediana de ${ciudadCorta} es ${usd(precioCtx.median)} (${precioCtx.n} proyectos relevados).` : ""} Los valores varían según piso, orientación y avance de obra; pedí el precio actualizado a la desarrolladora.` : `${nombre} no publica un precio de lista. Podés pedir el valor actualizado y la forma de pago a la desarrolladora desde el sitio.` },
    dev && { q: `¿Quién desarrolla ${nombre}?`, a: `${nombre} es desarrollado por ${dev}. Verificar la trayectoria de la desarrolladora (obras anteriores entregadas) es clave al comprar en pozo.` },
    entrega && { q: `¿Cuándo se entrega ${nombre}?`, a: `La entrega estimada de ${nombre} es ${entrega}.${p.estado ? ` Estado de obra: ${p.estado}.` : ""} En pozo el plazo puede ajustarse; conviene confirmar el cronograma antes de firmar.` },
    { q: `¿Dónde está ${nombre}?`, a: `${nombre} está en ${p.barrio}, ${ciudadLabel}, Uruguay${p.direccion ? ` (${p.direccion})` : ""}.` },
    amb && { q: `¿Qué tipologías tiene ${nombre}?`, a: `${nombre} ofrece unidades de ${amb.replace(/\bamb\.?$/, "ambientes")}.${amenities.length ? ` Entre sus amenities: ${amenities.slice(0, 5).join(", ")}.` : ""}` },
    p.esquemaPago && { q: `¿Cómo se paga ${nombre}?`, a: p.esquemaPago },
    { q: `¿${nombre} es Vivienda Promovida?`, a: vp ? `Sí. ${nombre} está declarado de Vivienda Promovida (Ley 18.795), lo que da exoneraciones impositivas al comprador que alquila la unidad. Confirmá las condiciones vigentes con la desarrolladora.` : p.viviendaPromovida === false ? `No, ${nombre} no está en el régimen de Vivienda Promovida.` : `No tenemos confirmado el régimen de ${nombre}. Podés pedir el dato a la desarrolladora desde esta ficha.` },
    { q: `¿Puedo comprar ${nombre} siendo argentino?`, a: `Sí. Los extranjeros pueden comprar propiedades en Uruguay sin restricciones. Necesitás escribano uruguayo y transferir los fondos desde una cuenta a tu nombre; mirá la guía paso a paso en Departamentos en Pozo.` },
  ].filter(Boolean);

  const similares = proyectosUY()
    .filter((x) => x.slug !== p.slug)
    .map((x) => ({ x, s: (x.ciudadSlug === p.ciudadSlug ? 2 : 0) + (x.barrio === p.barrio ? 1 : 0) + (precio && x.precioDesde ? Math.max(0, 1 - Math.abs(x.precioDesde - precio) / precio) : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, 10)
    .map(({ x }) => { const c = propsCardUY(x); return { ...c, imagen: c.img }; });

  const schema = {
    "@context": "https://schema.org", "@type": precio ? "Product" : "Residence", name: nombre, url: `${SITE}${href}`, image: (p.fotos || []).slice(0, 5),
    description: resumenIA,
    ...(dev ? { brand: { "@type": "Organization", name: dev } } : {}),
    speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "#precio-hero", "#resumen-ia"] },
    address: { "@type": "PostalAddress", streetAddress: p.direccion, addressLocality: p.ciudad, addressCountry: "UY" },
    ...(precio ? { offers: { "@type": "Offer", price: precio, priceCurrency: "USD", availability: "https://schema.org/PreOrder", url: `${SITE}${href}` } } : {}),
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Uruguay", item: `${SITE}/uruguay/` },
      { "@type": "ListItem", position: 3, name: ciudadLabel, item: `${SITE}/uruguay/${p.ciudadSlug}/` },
      { "@type": "ListItem", position: 4, name: nombre, item: `${SITE}${href}` },
    ],
  };
  const faqSchema = faqSchemaDe(faqs);

  return (
    <>
      <JsonLd data={[schema, breadcrumbSchema, faqSchema].filter(Boolean)} />
      <Container as="main" className="py-6 md:py-8 pb-28">
        <Breadcrumb tone="light" sep="/" sepAriaHidden={false} className="mb-4"
          items={[{ name: "Inicio", href: "/" }, { name: "Uruguay", href: "/uruguay/" }, { name: ciudadLabel, href: `/uruguay/${p.ciudadSlug}/` }, { name: nombre }]} />

        <Galeria images={p.fotos || []} nombre={nombre} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-16 mt-10 md:mt-12">
          <div className="lg:col-span-2">
            <div id="ficha-hero" className="border-b border-outline-variant pb-10 mb-10">
              <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Proyecto en pozo · {p.barrio ? `${p.barrio}, ` : ""}{ciudadCorta}</p>
              <h1 className="ds-title mt-4">{nombre}</h1>
              <p className="text-body-md text-on-surface-variant flex items-center gap-1.5 mt-3">
                <span className="material-symbols-outlined text-[18px] text-gold" aria-hidden="true">location_on</span>{direccion}
              </p>
              <PrecioHero precioHeroLabel={precioHeroLabel} badge={vp ? <span className="ds-badge ds-badge--gold">Vivienda Promovida</span> : null} />
              <p id="resumen-ia" className="mt-6 text-[15px] leading-relaxed text-on-surface-variant max-w-[68ch]">{resumenIA}</p>
              {vp && (
                <p className="hidden lg:flex mt-4 items-center gap-2">
                  <span className="ds-badge ds-badge--gold">Vivienda Promovida</span>
                  <Link href="/uruguay/vivienda-promovida/" className="text-[13px] text-secondary hover:underline">Qué beneficios tiene →</Link>
                </p>
              )}
              <ResumenChips items={resumen} />
              <EtapaStepper etapaIdx={etapaIdx} />
            </div>

            <VeredictoFicha veredicto={veredicto} nombre={nombre} slug={slugLead} barrio={p.barrio} precio={precio} />

            {precioCtx ? (
              <div id="ficha-precio-contexto" className="mb-14 rounded-md border border-outline-variant bg-white p-6 md:p-8">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 className="ds-h2">Este precio, en contexto</h2>
                  <span className={`text-[12px] font-label-caps uppercase tracking-wider px-2.5 py-1 rounded-md shrink-0 ${precioCtx.diffPct <= -3 ? "bg-green-700/10 text-green-800" : precioCtx.diffPct >= 8 ? "bg-link-gold/15 text-secondary" : "bg-surface-container text-on-surface-variant"}`}>
                    {precioCtx.diffPct <= -3 ? `${Math.abs(precioCtx.diffPct)}% bajo la mediana` : precioCtx.diffPct >= 3 ? "Segmento alto de la ciudad" : "En línea con la ciudad"}
                  </span>
                </div>
                <p className="text-body-md text-on-surface-variant">
                  Con un precio de entrada de <strong className="text-primary">{usd(precio)}</strong>, este proyecto se ubica
                  {precioCtx.diffPct <= -3 ? " por debajo de " : precioCtx.diffPct >= 3 ? " por sobre " : " en línea con "}
                  la mediana de <strong className="text-primary">{usd(precioCtx.median)}</strong> de {precioCtx.n} proyectos en pozo relevados en {ciudadCorta}.
                </p>
                <div className="mt-4">
                  <div className="relative h-2 rounded-full bg-surface-container-high">
                    {(() => {
                      const lo = precioCtx.min, hi = precioCtx.max;
                      const pos = hi > lo ? ((precio - lo) / (hi - lo)) * 100 : 50;
                      const medPos = hi > lo ? ((precioCtx.median - lo) / (hi - lo)) * 100 : 50;
                      return (<>
                        <span className="absolute top-1/2 -translate-y-1/2 w-px h-3 bg-on-surface-variant/50" style={{ left: `${medPos}%` }} />
                        <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-link-gold border-2 border-surface shadow" style={{ left: `${pos}%` }} />
                      </>);
                    })()}
                  </div>
                  <div className="flex justify-between text-[12px] text-on-surface-variant mt-1.5">
                    <span>{usd(precioCtx.min)}</span><span>mediana {ciudadCorta}</span><span>{usd(precioCtx.max)}</span>
                  </div>
                </div>
                <p className="text-[12px] text-on-surface-variant mt-3">Referencia sobre precios de entrada publicados (no por m²); el valor final depende de tipología, piso y avance de obra.</p>
                <div className="mt-3">
                  <CTAContextual nombre={nombre} slug={slugLead} barrio={p.barrio} precio={precio} pedido={`un análisis de si el precio de ${nombre} es conveniente en ${ciudadCorta}`} label="Pedir análisis de precio" icon="query_stats" />
                </div>
              </div>
            ) : null}

            <DatosGrupos grupos={[
              { titulo: "Desarrollo", icon: "apartment", filas: grupoDesarrollo },
              { titulo: "Financiación", icon: "payments", filas: grupoFinanciacion },
              { titulo: "Ubicación", icon: "location_on", filas: grupoUbicacion },
            ]} />

            <UbicacionMapa nombre={nombre} mapSrc={mapSrcDe({ direccion: [p.direccion, p.barrio, ciudadCorta, "Uruguay"].filter(Boolean).join(", ") })} />

            <EsquemaPago pasos={null} textoLibre={p.esquemaPago || null} />

            <Destacado amenities={amenities} />

            <SobreProyecto>
              {p.descripcion
                ? <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{p.descripcion}</p>
                : <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{nombre} es un proyecto en pozo en {p.barrio}, {ciudadLabel}. Pedí la memoria descriptiva y los planos a la desarrolladora desde esta ficha.</p>}
            </SobreProyecto>

            <div id="ficha-uy-guia" className="mb-14 rounded-md border border-outline-variant p-6 md:p-8 bg-white">
              <h2 className="ds-h2 !text-[21px] mb-2">Comprar en Uruguay siendo argentino</h2>
              <p className="text-[14px] text-on-surface-variant">
                {vp ? <>Este proyecto está declarado de Vivienda Promovida: mirá <Link className="underline text-secondary" href="/uruguay/vivienda-promovida/">qué beneficios tiene y con qué condiciones</Link>. </> : null}
                Cómo se escritura, qué impuestos se pagan y cómo se gira el dinero: <Link className="underline text-secondary" href="/uruguay/como-comprar-siendo-argentino/">guía paso a paso</Link>.
              </p>
            </div>

            <div id="ficha-alerta">
              <AlertaCTA
                variant="soft"
                fuente="ficha-uy"
                contexto={p.barrio ? `${p.barrio} (${ciudadCorta})` : ciudadCorta}
                presupuesto={precio ? String(Math.round((precio * 1.15) / 1000) * 1000) : ""}
                referencia={`${nombre} (Uruguay)`}
                titulo={`Avisame si salen unidades nuevas o proyectos parecidos en ${ciudadCorta}`}
                texto={`Te escribimos sólo si hay novedades de ${nombre} o un lanzamiento parecido en ${ciudadCorta}. Sin spam, baja con un clic.`}
                cta="Avisame"
              />
            </div>

            <ChecklistFicha items={dueItems} nombre={nombre} slug={slugLead} barrio={p.barrio} precio={precio} guias={false} />

            <FaqFicha nombre={nombre} faqs={faqs} />

            <DisclaimerFicha />
            {p.fuente && <p className="text-[12px] text-on-surface-variant mt-2">Fuente: <a className="underline" href={p.fuente} target="_blank" rel="nofollow noopener">web oficial de {dev || "la desarrolladora"}</a>.</p>}

            <IntakeLauncher variant="banner" />
          </div>

          <aside className="lg:col-span-1">
            <AccionesFicha
              slug={slugLead}
              nombre={`${nombre} (Uruguay)`}
              precioHeroLabel={precioHeroLabel}
              precioDesdeNum={precio}
              refM2Label={null}
              cuotaEstim={null}
              anticipoLabel={null}
              entrega={entrega || "A confirmar"}
              cuotas={p.esquemaPago ? "Ver plan de pago" : null}
              ajuste={null}
              comparableNum={null}
              waPhone={wa.phone}
              waEsDelDev={wa.esDelDev}
              soloWhatsApp={false}
              barrio={p.barrio}
              dev={dev}
            />
            <GuardarBtn
              variant="full"
              className="w-full mt-3"
              card={{ slug: slugLead, nombre, barrio: p.barrio, precioDesde: precio, img: (p.fotos || [])[0] || "", etapa: p.estado, entrega, desarrolladora: dev, href }}
            />
          </aside>
        </div>

        <div id="ficha-similares"><ProyectosSimilares items={similares} barrio={p.barrio} sinExplorar titulo="Otros proyectos en pozo en Uruguay" /></div>
        <AvisoUY />
      </Container>
    </>
  );
}
