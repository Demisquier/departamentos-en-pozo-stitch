// app/uruguay/_ui.jsx — Piezas compartidas de la sección Uruguay (Server Components).
import Link from "next/link";
import ProjectCard from "../_ui/ProjectCard";
import { usd, entregaTxt, ambTxt, ambNums } from "../../lib/uruguay";

// Misma card que el catálogo argentino (ProjectCard), adaptada: link a la ficha UY, chip de
// Vivienda Promovida, sin favorito (Mi selección es solo AR) y métricas con slug "uy-<slug>".
export function propsCardUY(p) {
  return {
    slug: p.slug, nombre: p.nombre, barrio: `${p.barrio} · ${String(p.ciudad || "").replace(/ \(.*\)/, "")}`, direccion: p.direccion,
    precioDesde: p.precioDesde || null, img: (p.fotos || [])[0] || null, etapa: p.estado || "",
    ambientes: ambTxt(p.tipologias) || "", entrega: p.entrega ? entregaTxt(p.entrega) : "", desarrolladora: p.desarrolladora || "",
    href: `/uruguay/proyecto/${p.slug}/`, badgeExtra: p.viviendaPromovida === true ? "VIVIENDA PROMOVIDA" : "", sinGuardar: true, impSlug: "uy-" + p.slug,
  };
}

// Adaptador al MISMO formato de item que el catálogo argentino (CatalogoFiltros), para que el
// listado de Uruguay use el mismo componente de filtros, orden, cards y paginación.
export const CIUDADES_UY = [["montevideo", "Montevideo"], ["punta-del-este", "Punta del Este"], ["ciudad-de-la-costa", "Ciudad de la Costa"]];
export function paraCatalogoUY(arr) {
  return arr.map((p) => {
    const ciudadCorta = String(p.ciudad || "").replace(/ \(.*\)/, "");
    const e = String(p.entrega || "");
    const nums = ambNums(p.tipologias);
    return {
      slug: p.slug, nombre: p.nombre, barrio: p.barrio || "", ciudadSlug: p.ciudadSlug,
      direccion: [p.direccion, ciudadCorta].filter(Boolean).join(", ") || ciudadCorta,
      precio: null, precioM2: null, precioDesde: p.precioDesde || null,
      imagen: (p.fotos || [])[0] || null, fotos: (p.fotos || []).slice(0, 5), etapa: p.estado || "",
      ambientes: ambTxt(p.tipologias) || "", ambientesNums: nums.map((n) => (n >= 4 ? "4" : String(n))),
      entrega: /^\d{6}$/.test(e) ? e.slice(4, 6) + "/" + e.slice(0, 4) : "",
      entregaAnio: /^\d{6}$/.test(e) ? Number(e.slice(0, 4)) : null,
      financiacion: /cuota|financ/i.test(String(p.esquemaPago || "")),
      desarrolladora: p.desarrolladora || "", sellos: [], vp: p.viviendaPromovida === true,
      lat: p.lat ?? null, lng: p.lng ?? null,
      href: `/uruguay/proyecto/${p.slug}/`, badgeExtra: p.viviendaPromovida === true ? "VIVIENDA PROMOVIDA" : "",
      sinGuardar: true, impSlug: "uy-" + p.slug,
    };
  });
}

export function CardUY({ p }) {
  return <ProjectCard {...propsCardUY(p)} />;
}

export function GridUY({ items }) {
  return <div className="ds-grid">{items.map((p) => <CardUY key={p.slug} p={p} />)}</div>;
}

export function NavUY() {
  // La navegación de la sección vive en layout.jsx (NavSubUY). Se mantiene el export por compatibilidad.
  return null;
}
function _NavUYViejo({ actual }) {
  const links = [
    ["/uruguay/", "Uruguay"], ["/uruguay/montevideo/", "Montevideo"], ["/uruguay/punta-del-este/", "Punta del Este"],
    ["/uruguay/ciudad-de-la-costa/", "Ciudad de la Costa"], ["/uruguay/vivienda-promovida/", "Vivienda Promovida"],
    ["/uruguay/como-comprar-siendo-argentino/", "Cómo comprar siendo argentino"],
  ];
  return (
    <nav aria-label="Secciones Uruguay" className="flex flex-wrap gap-2 mb-8">
      {links.map(([h, l]) => (
        <Link key={h} href={h} className={`text-[13px] px-3 py-1.5 rounded-full border ${actual === h ? "bg-primary text-on-primary border-primary" : "border-outline-variant text-primary hover:border-primary"}`}>{l}</Link>
      ))}
    </nav>
  );
}

export function AvisoUY() {
  return (
    <p className="mt-10 text-[12px] text-on-surface-variant leading-relaxed border-t border-outline-variant pt-4">
      Información relevada de las webs oficiales de cada desarrolladora. Precios y condiciones pueden cambiar: confirmalos con la desarrolladora. Los beneficios de Vivienda Promovida dependen de la declaratoria de cada proyecto. No es asesoramiento legal, impositivo ni financiero: para tu caso, consultá con un escribano uruguayo y un contador.
    </p>
  );
}
