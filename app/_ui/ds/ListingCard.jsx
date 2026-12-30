// app/_ui/ds/ListingCard.jsx — Card ÚNICA del sitio (proyectos AR/UY, empresas del directorio, terrenos).
// Misma anatomía en todos los listados: media 4:3 (o logo) → título serif → subtítulo → ≤3 metadatos →
// pie con kicker+valor y CTA. Lo específico de cada vertical entra por props, no por estilos propios.
//
//   href, external (abre fuera, rel nofollow), newTab, dataAttrs ({ "data-imp-slug": … })
//   media: { src, alt, fallbacks?: [urls] } | ReactNode (p.ej. LogoAvatar)  · mediaFallback: ReactNode (también se muestra si TODAS las fotos fallan)
//   badges: ReactNode (esq. sup. izq.) · badgeRight: ReactNode · overlay: ReactNode (p.ej. GuardarBtn)
//   title, subtitle (string|node), description (≤2 líneas), meta: [{ icon, label }] (máx. 3), kicker, value, cta (default "Ver")
//   fine: línea final chica (desarrolladora, web) · extra: nodo bajo el pie (sellos)
//   featured: filete oro superior + borde cálido (destacados / patrocinados)
//   variant: "media" (foto 4:3, default) | "entity" (logo + nombre en fila, sin foto)
import Link from "next/link";
import SafeImg from "../SafeImg";

export default function ListingCard({
  href, external, newTab, dataAttrs = {},
  media, mediaFallback, badges, badgeRight, overlay,
  title, titleAs: T = "h3", subtitle, description, meta = [], kicker, value, cta = "Ver", fine, extra,
  featured, variant = "media", className = "",
}) {
  const meta3 = (meta || []).filter(Boolean).slice(0, 3);
  const isEntity = variant === "entity";
  const mediaNode = isEntity ? null : (
    <div className="ds-card__media">
      {media && media.src
        ? <SafeImg srcs={[media.src, ...(Array.isArray(media.fallbacks) ? media.fallbacks : [])]} alt={media.alt || ""}
            placeholder={mediaFallback || <div className="w-full h-full bg-gradient-to-br from-primary to-[#1A2647]" />} />
        : (mediaFallback || <div className="w-full h-full bg-gradient-to-br from-primary to-[#1A2647]" />)}
      {badges && <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5 z-[3]">{badges}</div>}
      {badgeRight && <div className="absolute top-3.5 right-3.5 z-[3]">{badgeRight}</div>}
      {overlay}
    </div>
  );
  const body = (
    <div className="ds-card__body">
      {isEntity ? (
        <div className="flex items-start gap-4">
          {media}
          <div className="min-w-0">
            <T className="ds-card__title !text-[19px] [overflow-wrap:anywhere]">{title}</T>
            {subtitle && <p className="ds-card__sub line-clamp-1">{subtitle}</p>}
          </div>
        </div>
      ) : (
        <>
          <T className="ds-card__title">{title}</T>
          {subtitle && <p className="ds-card__sub line-clamp-1">{subtitle}</p>}
        </>
      )}
      {isEntity && badges && <div className="mt-3 flex flex-wrap gap-1.5">{badges}</div>}
      {description && <p className="mt-4 text-[13.5px] leading-relaxed text-on-surface-variant line-clamp-2">{description}</p>}
      {meta3.length > 0 && (
        <ul className="ds-card__meta">
          {meta3.map((m, i) => (
            <li key={i} className="flex items-center gap-1.5 min-w-0">
              {m.icon && <span className="material-symbols-outlined text-[16px] text-gold" aria-hidden="true">{m.icon}</span>}
              <span className="truncate">{m.label}</span>
            </li>
          ))}
        </ul>
      )}
      {(kicker || value || cta) ? (
        <div className="ds-card__foot">
          <div className="min-w-0">
            {kicker && <span className="ds-card__kicker">{kicker}</span>}
            {value && <span className="ds-card__price">{value}</span>}
          </div>
          {cta && href && <span className="ds-card__cta">{cta} <span aria-hidden="true">→</span></span>}
        </div>
      ) : null}
      {fine && <p className="ds-card__fine">{fine}</p>}
      {extra}
    </div>
  );
  const cls = `ds-card group ${featured ? "ds-card--featured" : ""} ${className}`;
  if (!href) return <article className={cls} {...dataAttrs}>{mediaNode}{body}</article>;
  if (external) {
    return <a href={href} target="_blank" rel="nofollow noopener" className={`${cls} focus:outline-none focus-visible:ring-2 focus-visible:ring-gold`} {...dataAttrs}>{mediaNode}{body}</a>;
  }
  return (
    <Link href={href} {...(newTab ? { target: "_blank", rel: "noopener" } : {})} className={`${cls} focus:outline-none focus-visible:ring-2 focus-visible:ring-gold`} {...dataAttrs}>
      {mediaNode}{body}
    </Link>
  );
}
