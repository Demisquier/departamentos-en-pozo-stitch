"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import AuthButton from "../_auth/AuthButton";

const NAV = [
  // "INICIO" salió del menú: el logo ya lleva al home.
  { label: "PROYECTOS EN POZO", href: "/desarrollos-inmobiliarios/", primary: true },
];

// "Por zona" (dic-2026): reemplaza al ítem URUGUAY. Uruguay pasa a ser una zona más, junto a CABA,
// GBA y La Plata. Solo enlaza zonas con landing propia; las que aún no tienen van como "Próximamente".
const B = (k) => `/desarrollos-inmobiliarios-en-${k}/`;
const ZONAS = [
  { titulo: "Capital Federal", todos: ["Todos los barrios", "/desarrollos-inmobiliarios/"], links: [
    ["Palermo", B("palermo")], ["Belgrano", B("belgrano")], ["Caballito", B("caballito")], ["Núñez", B("nunez")],
    ["Villa Urquiza", B("villa-urquiza")], ["Recoleta", B("recoleta")], ["Colegiales", B("colegiales")],
    ["Saavedra", B("saavedra")], ["Almagro", B("almagro")], ["Puerto Madero", B("puerto-madero")],
  ] },
  { titulo: "GBA Norte", todos: ["Zona Norte", "/departamentos-en-pozo-zona-norte/"], links: [
    ["Vicente López", B("vicente-lopez")], ["Olivos", B("olivos")], ["Martínez", B("martinez")], ["San Isidro", B("san-isidro")],
    ["Nordelta", B("nordelta")], ["Tigre", B("tigre")], ["Pilar", B("pilar")],
  ] },
  { titulo: "GBA Oeste y Sur", links: [
    ["Morón", B("moron")], ["Ramos Mejía", B("ramos-mejia")], ["Avellaneda", B("avellaneda")], ["Lanús", B("lanus")],
    ["Lomas de Zamora", B("lomas-de-zamora")], ["Quilmes", B("quilmes")], ["Adrogué", B("adrogue")], ["La Plata", B("la-plata")],
  ] },
  { titulo: "Uruguay", todos: ["Todo Uruguay", "/uruguay/"], links: [
    ["Montevideo", "/uruguay/montevideo/"], ["Punta del Este", "/uruguay/punta-del-este/"], ["Ciudad de la Costa", "/uruguay/ciudad-de-la-costa/"],
    ["Vivienda Promovida", "/uruguay/vivienda-promovida/"],
  ] },
];
const PROXIMAMENTE = ["Córdoba", "Rosario", "Mendoza"];
const ZONA_HREFS = ZONAS.flatMap((z) => [...z.links.map((l) => l[1]), ...(z.todos ? [z.todos[1]] : [])]);

// "Directorios" agrupa los verticales de empresas (desarrolladoras, inmobiliarias, corralones)
// en un solo dropdown → el header queda corto y le da lugar a Inmobiliarias sin sumar ruido.
const DIRECTORIOS = [
  { label: "Todo el directorio", href: "/directorio/" },
  { label: "Desarrolladoras", href: "/desarrolladoras-inmobiliarias-en-capital-federal/" },
  { label: "Inmobiliarias", href: "/inmobiliarias-que-venden-proyectos-en-pozo/" },
  { label: "Constructoras", href: "/directorio/constructoras/" },
  { label: "Estudios de arquitectura", href: "/directorio/estudios-de-arquitectura/" },
  { label: "Pisos y revestimientos", href: "/directorio/pisos-y-revestimientos/" },
  { label: "Proveedores de obra", href: "/directorio/proveedores-de-obra/" },
  { label: "Financiación y créditos", href: "/directorio/financiacion-y-creditos/" },
  { label: "Escribanías", href: "/directorio/escribanias/" },
  { label: "Terrenos para desarrollar", href: "/terrenos/" },
];

const NAV_END = [
  { label: "HERRAMIENTAS", href: "/#herramientas", mobileOnly: true },
  // Terrenos (dic-2026): ítem propio, visible pero discreto (desktop ≥lg; en md queda en Directorios).
  { label: "TERRENOS", href: "/terrenos/", lgOnly: true },
  { label: "GUÍAS", href: "/novedades/" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [zonaOpen, setZonaOpen] = useState(false);
  const zonaRef = useRef(null);
  const zonaBtnRef = useRef(null);
  const pathname = usePathname() || "/";
  // Cerrar menús al navegar.
  useEffect(() => { setZonaOpen(false); setOpen(false); }, [pathname]);
  // Mega-menú "Por zona": Esc cierra y devuelve el foco; click afuera cierra.
  useEffect(() => {
    if (!zonaOpen) return;
    const onKey = (e) => { if (e.key === "Escape") { setZonaOpen(false); zonaBtnRef.current?.focus(); } };
    const onDown = (e) => { if (zonaRef.current && !zonaRef.current.contains(e.target)) setZonaOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [zonaOpen]);
  const norm = (s) => (String(s || "/").split("#")[0].replace(/\/+$/, "") || "/");
  const cur = norm(pathname);
  // Solo se destaca la sección donde estoy parado (o una subruta); nunca un link a un hash del home.
  const isActive = (href) => { const t = norm(href); if (t === "/") return false; return cur === t || cur.startsWith(t + "/"); };
  const dirActive = DIRECTORIOS.some((d) => isActive(d.href));
  const zonaActive = cur.startsWith("/uruguay") || cur.startsWith("/desarrollos-inmobiliarios-en-") || ZONA_HREFS.some((h) => h !== "/desarrollos-inmobiliarios/" && isActive(h));
  const linkClass = (href) => `${isActive(href) ? "text-primary border-gold" : "text-on-surface-variant border-transparent hover:text-primary"} border-b pb-1 whitespace-nowrap text-label-caps font-label-caps transition-colors duration-300`;

  return (
    <header className="bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/85 sticky top-0 z-50 border-b border-outline-variant transition-all duration-300 py-4 md:py-5">
      <div className="flex justify-between items-center gap-4 w-full px-margin-mobile md:px-margin-desktop py-0 max-w-container-max mx-auto">
        <Link href="/" className="flex items-center shrink-0" aria-label="Departamentos en Pozo — Inicio">
          {/* Logo con fondo TRANSPARENTE (se integra al fondo del header) y liviano (66KB).
              Lockup ancho → limitamos alto Y ancho máx para que nunca se coma el margen. */}
          <img
            src="/wp-content/uploads/logo-header.png"
            alt="Departamentos en Pozo"
            className="h-7 md:h-8 w-auto max-w-[150px] md:max-w-[180px] object-contain"
          />
        </Link>

        <button className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] p-2 text-primary" onClick={() => setOpen(!open)} aria-label="Abrir menú" aria-expanded={open} aria-controls="mobile-nav">
          <span className="material-symbols-outlined">menu</span>
        </button>

        <nav aria-label="Principal" className="hidden md:flex items-center gap-5 lg:gap-8">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={linkClass(n.href)}
            >
              {n.label}
            </Link>
          ))}

          {/* Por zona: mega-menú accesible (botón con aria-expanded, Esc, click afuera). */}
          <div className="relative" ref={zonaRef}>
            <button
              ref={zonaBtnRef}
              type="button"
              aria-expanded={zonaOpen}
              aria-controls="menu-zonas"
              onClick={() => setZonaOpen((v) => !v)}
              className={`inline-flex items-center gap-1 border-b pb-1 ${zonaActive || zonaOpen ? "text-primary border-gold" : "text-on-surface-variant border-transparent hover:text-primary"} whitespace-nowrap text-label-caps font-label-caps transition-colors`}
            >
              POR ZONA
              <span className={`material-symbols-outlined text-[16px] transition-transform ${zonaOpen ? "rotate-180" : ""}`} aria-hidden="true">expand_more</span>
            </button>
            {zonaOpen && (
              <div id="menu-zonas" className="absolute left-1/2 -translate-x-1/2 top-full pt-3 z-50">
                <div className="bg-white border border-outline-variant rounded-md shadow-soft w-[880px] max-w-[92vw] px-8 pt-7 pb-6">
                  <div className="grid grid-cols-4 gap-8">
                    {ZONAS.map((z) => (
                      <div key={z.titulo}>
                        <p className="text-label-caps font-label-caps text-on-surface-variant mb-3 pb-2 border-b border-outline-variant">{z.titulo}</p>
                        <ul className="space-y-1.5">
                          {z.links.map(([l, h]) => (
                            <li key={h}><Link href={h} aria-current={isActive(h) ? "page" : undefined} className={`text-[14px] leading-6 ${isActive(h) ? "text-secondary" : "text-primary"} hover:text-secondary transition-colors`}>{l}</Link></li>
                          ))}
                        </ul>
                        {z.todos && (
                          <Link href={z.todos[1]} className="inline-flex items-center gap-1 mt-3 text-[13px] text-secondary hover:underline underline-offset-4">
                            {z.todos[0]} <span className="material-symbols-outlined text-[14px]" aria-hidden="true">arrow_forward</span>
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="mt-6 pt-4 border-t border-outline-variant text-[12.5px] text-on-surface-variant">
                    Próximamente: {PROXIMAMENTE.join(" · ")}.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Directorios: dropdown (hover + focus-within, con "puente" pt-2 para no cerrarse en el gap). */}
          <div className="relative group">
            <button
              type="button"
              aria-haspopup="true"
              className={`inline-flex items-center gap-1 border-b pb-1 ${dirActive ? "text-primary border-gold" : "text-on-surface-variant border-transparent hover:text-primary"} whitespace-nowrap text-label-caps font-label-caps transition-colors`}
            >
              DIRECTORIOS
              <span className="material-symbols-outlined text-[16px] transition-transform group-hover:rotate-180" aria-hidden="true">expand_more</span>
            </button>
            <div className="absolute right-0 top-full pt-2 hidden group-hover:block group-focus-within:block">
              <div className="bg-white border border-outline-variant rounded-md shadow-soft py-3 min-w-[260px] max-h-[70vh] overflow-y-auto">
                {DIRECTORIOS.map((d) => (
                  <Link key={d.href} href={d.href} aria-current={isActive(d.href) ? "page" : undefined}
                    className={`block px-5 py-2.5 text-[14px] ${isActive(d.href) ? "text-secondary" : "text-primary"} hover:bg-surface-container-low transition-colors`}>
                    {d.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {NAV_END.filter((n) => !n.mobileOnly).map((n) => (
            <Link
              key={n.label}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={`${linkClass(n.href)}${n.lgOnly ? " hidden lg:inline" : ""}`}
            >
              {n.label}
            </Link>
          ))}

          {/* CONTACTO salió del header (pedido de producto): libera espacio. Sigue en el menú
              mobile y en el footer, así que la vía de contacto no se pierde. */}
          <Link href="/publica-tu-proyecto/" className="hidden lg:inline-flex items-center whitespace-nowrap border border-primary/70 text-primary rounded-sm px-3.5 py-1.5 text-label-caps font-label-caps hover:bg-primary hover:text-ivory transition-colors">
            PUBLICÁ TU PROYECTO
          </Link>
          <AuthButton />
        </nav>
      </div>

      {open && (
        <div id="mobile-nav" className="md:hidden bg-ivory border-t border-outline-variant absolute w-full left-0 px-margin-mobile py-6 space-y-5 shadow-soft font-label-caps text-primary max-h-[calc(100dvh-64px)] overflow-y-auto">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="block" onClick={() => setOpen(false)}>
              {n.label}
            </Link>
          ))}
          {/* Por zona (mobile): acordeón accesible. */}
          <div>
            <button type="button" aria-expanded={zonaOpen} aria-controls="menu-zonas-m" onClick={() => setZonaOpen((v) => !v)} className="w-full flex items-center justify-between">
              POR ZONA <span className={`material-symbols-outlined text-[18px] transition-transform ${zonaOpen ? "rotate-180" : ""}`} aria-hidden="true">expand_more</span>
            </button>
            {zonaOpen && (
              <div id="menu-zonas-m" className="mt-3 space-y-4 pl-1">
                {ZONAS.map((z) => (
                  <div key={z.titulo}>
                    <p className="text-on-surface-variant/70 text-[12px] tracking-wide mb-1.5">{z.titulo.toUpperCase()}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 font-body-md normal-case text-[14px]">
                      {[...(z.todos ? [z.todos] : []), ...z.links].map(([l, h]) => (
                        <Link key={h} href={h} onClick={() => setOpen(false)}>{l}</Link>
                      ))}
                    </div>
                  </div>
                ))}
                <p className="text-[12px] text-on-surface-variant normal-case">Próximamente: {PROXIMAMENTE.join(" · ")}.</p>
              </div>
            )}
          </div>
          {/* Directorios: grupo expandido inline en mobile. */}
          <div>
            <p className="text-on-surface-variant/70 text-[12px] tracking-wide mb-1.5">DIRECTORIOS</p>
            <div className="space-y-2 pl-1">
              {DIRECTORIOS.map((d) => (
                <Link key={d.href} href={d.href} className="block" onClick={() => setOpen(false)}>{d.label}</Link>
              ))}
            </div>
          </div>
          {NAV_END.map((n) => (
            <Link key={n.label} href={n.href} className="block" onClick={() => setOpen(false)}>
              {n.label}
            </Link>
          ))}
          <Link href="/publica-tu-proyecto/" className="block" onClick={() => setOpen(false)}>
            PUBLICÁ TU PROYECTO
          </Link>
          <Link href="/contacto/" className="block font-bold" onClick={() => setOpen(false)}>
            CONTACTO
          </Link>
          <div className="pt-2"><AuthButton onNavigate={() => setOpen(false)} full /></div>
        </div>
      )}
    </header>
  );
}
