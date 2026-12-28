"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/uruguay/", "Todos los proyectos"], ["/uruguay/montevideo/", "Montevideo"], ["/uruguay/punta-del-este/", "Punta del Este"],
  ["/uruguay/ciudad-de-la-costa/", "Ciudad de la Costa"], ["/uruguay/vivienda-promovida/", "Vivienda Promovida"],
  ["/uruguay/como-comprar-siendo-argentino/", "Comprar siendo argentino"],
];

export default function NavSubUY() {
  const path = (usePathname() || "/").replace(/\/?$/, "/");
  return (
    <nav aria-label="Navegación de la sección Uruguay" className="w-full md:w-auto overflow-x-auto">
      <ul className="flex gap-1 md:gap-2 whitespace-nowrap">
        {LINKS.map(([h, l]) => {
          const on = path === h || (h !== "/uruguay/" && path.startsWith(h));
          return (
            <li key={h}>
              <Link href={h} aria-current={on ? "page" : undefined}
                className={`inline-block border-b px-1 py-1 mx-1.5 text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold ${on ? "border-gold text-primary" : "border-transparent text-on-surface-variant hover:text-primary"}`}>{l}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
