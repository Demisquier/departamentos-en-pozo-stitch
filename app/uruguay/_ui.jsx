// app/uruguay/_ui.jsx — Piezas compartidas de la sección Uruguay (Server Components).
import Link from "next/link";
import ProjectCard from "../_ui/ProjectCard";
import { usd, entregaTxt, ambTxt } from "../../lib/uruguay";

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

export function CardUY({ p }) {
  return <ProjectCard {...propsCardUY(p)} />;
}

export function GridUY({ items }) {
  return <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{items.map((p) => <CardUY key={p.slug} p={p} />)}</div>;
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
