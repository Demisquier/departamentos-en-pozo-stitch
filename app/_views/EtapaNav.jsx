// app/_views/EtapaNav.jsx — Bloque "Elegí según la etapa" (home + landings por etapa).
// Mismos 3 hubs en todos lados: interlinking consistente entre etapas (patrón AEstrenar).
import Link from "next/link";

export const ETAPAS = [
  { key: "pozo", href: "/departamentos-en-pozo-puro/", titulo: "En pozo", sub: "Obra sin iniciar o recién empezada. Precio más bajo y más cuotas; plazo más largo.", icon: "architecture" },
  { key: "construccion", href: "/departamentos-en-construccion/", titulo: "En construcción", sub: "Estructura en marcha. Menos incertidumbre y menos tiempo hasta la posesión.", icon: "construction" },
  { key: "inmediata", href: "/departamentos-entrega-inmediata/", titulo: "Entrega inmediata", sub: "Terminados o a punto de entregar. Te mudás o alquilás ya; menos financiación.", icon: "event_available" },
];

export default function EtapaNav({ actual, titulo = "Elegí según la etapa de obra", className = "" }) {
  return (
    <nav aria-label="Proyectos por etapa de obra" className={className}>
      {titulo && <h2 className="font-headline-sm text-headline-sm text-primary mb-4">{titulo}</h2>}
      <ul className="grid gap-4 md:grid-cols-3">
        {ETAPAS.map((e) => (
          <li key={e.key}>
            <Link href={e.href} aria-current={actual === e.key ? "page" : undefined}
              className={`group flex h-full flex-col rounded-md border p-5 transition-colors ${actual === e.key ? "border-secondary bg-surface-container-low" : "border-outline-variant bg-white hover:border-secondary"}`}>
              <span className="material-symbols-outlined text-[28px] text-link-gold" aria-hidden="true">{e.icon}</span>
              <span className="mt-2 font-headline-sm text-[19px] text-primary group-hover:text-secondary">{e.titulo}</span>
              <span className="mt-1 text-[14px] leading-relaxed text-on-surface-variant">{e.sub}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
