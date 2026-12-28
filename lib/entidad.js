/** lib/entidad.js — Entidad única de la marca (GEO / Knowledge Graph).
 *  Mismo @id, nombre, descripción y sameAs en todas las plantillas (auditoría 28/12/2026). */
import { SITE, BRAND, LOGO_URL } from "./constants";

export const ORG_ID = `${SITE}/#organization`;
export const ORG_SAMEAS = [
  "https://www.linkedin.com/company/144533011/",
  "https://medium.com/@contacto_86481",
];
export const ORG_DESC = "Buscador independiente de departamentos en pozo (preventa) en Argentina y Uruguay: proyectos con precio, desarrolladoras verificadas, índice de precios por m² y guías.";

/** Organization completa (layout: una vez por página). */
export const ORG_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORG_ID,
  name: BRAND,
  alternateName: "Departamentos en Pozo — Argentina y Uruguay",
  url: `${SITE}/`,
  logo: { "@type": "ImageObject", url: LOGO_URL },
  description: ORG_DESC,
  areaServed: [{ "@type": "Country", name: "Argentina" }, { "@type": "Country", name: "Uruguay" }],
  sameAs: ORG_SAMEAS,
};

/** Referencia corta para publisher/author/creator. */
export const ORG_REF = { "@type": "Organization", "@id": ORG_ID, name: BRAND, url: `${SITE}/` };
