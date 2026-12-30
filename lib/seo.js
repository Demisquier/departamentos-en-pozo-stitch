/** lib/seo.js — Helpers de SEO / metadata (Next Metadata + JSON-LD).
 *  buildMeta arma el objeto `metadata` (title/description/canonical/OG/twitter);
 *  articleSchema y breadcrumbSchema emiten JSON-LD schema.org. Formas de salida
 *  idénticas a las que vivían en lib/wp.js → sin cambios de SEO.
 */
import { SITE, BRAND, LOGO_URL } from "./constants";
import { stripHtml } from "./format";
import { featuredImage } from "./content";

/** Title ≤ max (Google corta ~60): saca el sufijo de marca y, si sigue largo, corta en el
 *  último separador (":", "|", "—", "(") o en límite de palabra. */
export function tituloSEO(t, max = 60) {
  t = String(t || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  t = t.replace(/\s*[|—–-]\s*Departamentos en Pozo\s*$/i, "").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1);
  const sep = Math.max(cut.lastIndexOf(" | "), cut.lastIndexOf(": "), cut.lastIndexOf(" — "), cut.lastIndexOf(" ("));
  if (sep >= 30) return t.slice(0, sep).replace(/[\s:|—(-]+$/, "").trim();
  return cut.replace(/\s+\S*$/, "").replace(/[\s,;:|—(-]+$/, "").trim();
}
/** Meta description ≤ max (155) en límite de palabra, con "…". */
export function descSEO(d, max = 155) {
  d = String(d || "").replace(/\s+/g, " ").trim();
  if (d.length <= max) return d;
  return d.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[\s,;:.(-]+$/, "") + "…";
}

export function metaDescription(node) {
  let d = stripHtml(node?.excerpt?.rendered) || stripHtml(node?.content?.rendered);
  if (!d) return "";
  return descSEO(d);
}
export function buildMeta(node, pathq, type = "website") {
  const rawTitle = stripHtml(node?.title?.rendered);
  // _seoTitle/_seoDesc: overrides de CTR por slug (data/posts-seo-overrides.json), sin tocar el H1.
  const title = tituloSEO(node?._seoTitle || (rawTitle ? `${rawTitle} | ${BRAND}` : `${BRAND} | Inversiones Inmobiliarias en Buenos Aires`));
  const description = descSEO(node?._seoDesc || metaDescription(node) ||
    "Análisis independiente de inversión en departamentos en pozo (preventa) en Argentina y Uruguay.");
  const url = SITE + (pathq || "/");
  const img = featuredImage(node, "jpg"); // OG/schema en JPG: máxima compatibilidad (WhatsApp)
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: type === "article" ? "article" : "website",
      title, description, url, siteName: BRAND, locale: "es_AR",
      images: img ? [{ url: img }] : undefined,
    },
    twitter: {
      card: img ? "summary_large_image" : "summary",
      title, description, images: img ? [img] : undefined,
    },
  };
}
export function articleSchema(node, pathq) {
  const headline = stripHtml(node?.title?.rendered);
  const img = featuredImage(node, "jpg"); // OG/schema en JPG: máxima compatibilidad (WhatsApp)
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline,
    description: metaDescription(node),
    datePublished: node?.date,
    dateModified: node?.modified || node?.date,
    image: img ? [img] : undefined,
    mainEntityOfPage: { "@type": "WebPage", "@id": SITE + (pathq || "/"), reviewedBy: { "@type": "Person", "@id": `${SITE}/#demian-squiersky`, name: "Demian Squiersky" }, ...(node?.modified ? { lastReviewed: String(node.modified).slice(0, 10) } : {}) },
    // E-E-A-T: autor identificable (equipo liderado por Demian Squiersky) con perfil
    // verificable. Vincula el contenido → autor → credenciales (LinkedIn + /sobre-nosotros/).
    author: {
      "@type": "Person",
      name: "Demian Squiersky",
      jobTitle: "Líder de producto · Análisis de real estate",
      description: "Más de 10 años en real estate digital. Lideró producto en los portales inmobiliarios líderes de Latinoamérica.",
      "@id": `${SITE}/#demian-squiersky`,
      url: `${SITE}/equipo-editorial/`,
      sameAs: ["https://ar.linkedin.com/in/demiansquiersky"],
      worksFor: { "@type": "Organization", name: BRAND, url: `${SITE}/` },
    },
    publisher: {
      "@type": "Organization",
      name: BRAND,
      logo: { "@type": "ImageObject", url: LOGO_URL },
    },
  };
}

// BreadcrumbList JSON-LD (Inicio › Guías › {título}).
export function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url ? SITE + it.url : undefined,
    })),
  };
}
