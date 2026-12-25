// app/uruguay/_ui.jsx — Piezas compartidas de la sección Uruguay (Server Components).
import Link from "next/link";
import { usd, entregaTxt, ambTxt } from "../../lib/uruguay";

export function CardUY({ p }) {
  return (
    <Link href={`/uruguay/proyecto/${p.slug}/`} className="group block rounded-xl overflow-hidden border border-outline-variant bg-white hover:shadow-lg transition-shadow">
      <div className="aspect-[4/3] bg-surface-container-low overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.fotos[0]} alt={`${p.nombre}, proyecto en pozo en ${p.barrio}, ${p.ciudad}`} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
      </div>
      <div className="p-4">
        <div className="flex flex-wrap gap-2 mb-2">
          {p.viviendaPromovida === true && <span className="text-[11px] font-semibold uppercase tracking-wide bg-link-gold/15 text-primary px-2 py-0.5 rounded">Vivienda Promovida</span>}
          {p.estado && <span className="text-[11px] uppercase tracking-wide bg-surface-container-low text-on-surface-variant px-2 py-0.5 rounded">{p.estado}</span>}
        </div>
        <h3 className="font-semibold text-primary text-[17px] leading-snug">{p.nombre}</h3>
        <p className="text-on-surface-variant text-[14px]">{p.barrio} · {p.ciudad}</p>
        <p className="mt-2 text-[15px] font-semibold text-primary">{p.precioDesde ? "Desde " + usd(p.precioDesde) : "Precio: consultar"}</p>
        <p className="text-[13px] text-on-surface-variant">{[ambTxt(p.tipologias), p.entrega ? "Entrega " + entregaTxt(p.entrega) : "", p.desarrolladora].filter(Boolean).join(" · ")}</p>
      </div>
    </Link>
  );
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
