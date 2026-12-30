// app/_ui/ProjectCard.jsx — Card de proyecto / desarrollo en pozo (Server Component).
// dic-2026: renderiza sobre ListingCard (design system «lujo silencioso»); API de props sin cambios.
// UNA sola versión de la card que estaba reescrita a mano en la home (destacados) y en el
// catálogo (CatalogoFiltros). Render byte-idéntico a ambas; los campos opcionales (ambientes,
// entrega, desarrolladora) sólo aparecen si vienen — igual que en el markup original.
//   Props: { slug, nombre, barrio, direccion?, precio?(number), img?, etapa?, ambientes?, entrega?, desarrolladora? }
// Nota: las cards de /desarrolladoras/[slug] y de la página de barrio NO usan este componente
// (tienen estructura/estilos propios: bg-white, h-56, formato de precio distinto) → siguen inline.
import GuardarBtn from "../_auth/GuardarBtn";
import ListingCard from "./ds/ListingCard";
import Badge from "./ds/Badge";

function devLine(desarrolladora) {
  const d = String(desarrolladora || "").trim();
  if (!d) return null;
  // "Dev (\u2026 comercializa X)" / "Dev (com. X)" \u2192 separa desarrolladora y comercializadora.
  // Acepta "com", "com." y "comercializa", con o sin ":" y un prefijo opcional "\u2026; ".
  const m = d.match(/^(.*?)\s*\(\s*(?:[^)]*?;\s*)?com(?:ercializa|\.)?\s*:?\s*(.+?)\)\s*$/i);
  if (m) {
    const dev = m[1].trim(); const com = m[2].trim();
    if (!dev || /^a\s*confirmar$/i.test(dev)) return com ? "Comercializa: " + com : null;
    return "Desarrolla: " + dev + " \u00b7 Comercializa: " + com;
  }
  // "Comercializa X" suelto (sin desarrolladora) \u2192 es la inmobiliaria, no el dev.
  const mc = d.match(/^com(?:ercializa|\.)?\s*:?\s*(.+)$/i);
  if (mc) return "Comercializa: " + mc[1].trim();
  if (/^a\s*confirmar$/i.test(d)) return null;
  return "Desarrolla: " + d;
}

export default function ProjectCard({
  slug,
  nombre,
  barrio,
  direccion,
  precio,        // legacy: valor /m² (se sigue aceptando; equivale a precioM2)
  precioDesde,   // precio TOTAL "desde" (héroe cuando existe)
  precioM2,      // valor de referencia por m²
  img,
  imgs,          // fotos alternativas: si `img` no carga se prueba la siguiente (sin hosting propio)
  etapa,
  ambientes,
  entrega,
  desarrolladora,
  destacado,     // slot destacado (monetizable) → badge + prioridad de orden
  sellos,        // tipos de sello verificados de la desarrolladora/inmobiliaria (opcional)
  nuevaPestana,  // abrir en pestaña nueva (se usa desde el catálogo filtrado para no perder los filtros)
  href,          // URL de la ficha (default: /desarrollos-inmobiliarios/{slug}/). Uruguay: /uruguay/proyecto/{slug}/
  badgeExtra,    // chip adicional sobre la foto (ej. "VIVIENDA PROMOVIDA")
  sinGuardar,    // oculta el botón favorito (Mi selección solo soporta fichas AR)
  impSlug,       // slug para métricas de impresión (default: slug)
}) {
  const m2 = precioM2 ?? precio;  // compat con llamadas viejas
  // Dato denormalizado que guarda el botón favorito (lo consume /mi-seleccion sin releer catálogo).
  const card = { slug, nombre, barrio, direccion, precio, precioDesde, precioM2, img, etapa, ambientes, entrega, desarrolladora };
  // Precio: héroe = total "desde"; si no hay, referencia /m²; si no, "Consultar".
  const kicker = precioDesde ? "Desde" : m2 ? "Referencia" : "Precio";
  const value = precioDesde
    ? `USD ${precioDesde.toLocaleString("es-AR")}`
    : m2 ? <>USD {m2.toLocaleString("es-AR")}<span className="text-[13px] text-on-surface-variant font-sans"> /m²</span></>
    : <span className="text-on-surface-variant">Consultar</span>;
  return (
    <ListingCard
      href={href || `/desarrollos-inmobiliarios/${slug}/`}
      newTab={nuevaPestana}
      dataAttrs={{ "data-imp-slug": impSlug || slug }}
      featured={destacado}
      media={img ? { src: img, alt: `${nombre} — ${barrio}`, fallbacks: (imgs || []).filter((u) => u && u !== img).slice(0, 3) } : null}
      mediaFallback={
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary to-[#1A2647] text-on-primary">
          <span className="material-symbols-outlined text-3xl text-gold-light" aria-hidden="true">apartment</span>
          <span className="font-label-caps text-[12px] tracking-[0.18em] opacity-90">{barrio || "En pozo"}</span>
          <span className="text-[12px] opacity-70">Render en preparación</span>
        </div>
      }
      badges={<>
        <Badge tone="dark">En pozo</Badge>
        {destacado && <Badge tone="gold">Destacado</Badge>}
        {badgeExtra && <Badge>{badgeExtra}</Badge>}
      </>}
      overlay={!sinGuardar ? <GuardarBtn card={card} /> : null}
      title={nombre}
      subtitle={barrio || direccion}
      meta={[
        ambientes && { icon: "apartment", label: ambientes },
        entrega && { icon: "event_available", label: `Entrega ${entrega}` },
      ]}
      kicker={kicker}
      value={value}
      cta="Ver"
      fine={devLine(desarrolladora)}
      extra={sellos && sellos.length > 0 ? (
        <p className="relative group/sello mt-3 inline-flex self-start items-center gap-1.5 text-[12px] font-label-caps uppercase tracking-[0.14em] text-primary cursor-help">
          <span className="material-symbols-outlined icon-fill text-[15px] text-gold" aria-hidden="true">verified</span>Sello de confianza
          <span role="tooltip" className="pointer-events-none absolute left-0 bottom-full mb-2 z-20 w-64 normal-case tracking-normal font-body-md text-[12px] leading-snug text-white bg-primary rounded px-3 py-2 shadow-soft opacity-0 group-hover/sello:opacity-100 transition-opacity">
            Verificamos con fuentes públicas a quien desarrolla o comercializa este proyecto: obras entregadas, premios, situación en el BCRA o matrícula. Entrá a la ficha para ver el detalle y las fuentes.
          </span>
        </p>
      ) : null}
    />
  );
}
