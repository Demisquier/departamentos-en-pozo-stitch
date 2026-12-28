"use client";
// app/_ui/ds/Listado.jsx — Piezas compartidas de LISTADO (catálogo Argentina, Uruguay y cualquier
// listado de proyectos). Una sola lógica de paginación "Cargar más" + contador accesible, para que
// todos los listados se comporten igual (design system «lujo silencioso»).
//   useCargarMas(lista, { pageSize, resetKey }) → { visibles, hayMas, cargarMas, total, mostrando }
//   <CargarMas ... />  botón + estado aria-live
//   <ResultadosGrid items render />  grilla ds-grid paginada (24 por tanda por defecto)
// Nota SEO: el primer render (SSR) incluye la primera tanda; todas las fichas siguen enlazadas desde
// el sitemap, el ItemList (JSON-LD) y las landings de barrio/ciudad, así que paginar no deja huérfanas.
import { useEffect, useMemo, useRef, useState } from "react";

export const PAGE_SIZE = 24;

export function useCargarMas(lista, { pageSize = PAGE_SIZE, resetKey = "" } = {}) {
  const [n, setN] = useState(pageSize);
  const prevKey = useRef(resetKey);
  // Cuando cambian filtros/orden volvemos a la primera tanda (sin parpadeo de scroll).
  useEffect(() => {
    if (prevKey.current !== resetKey) { prevKey.current = resetKey; setN(pageSize); }
  }, [resetKey, pageSize]);
  const total = lista.length;
  const visibles = useMemo(() => lista.slice(0, n), [lista, n]);
  return {
    visibles,
    total,
    mostrando: Math.min(n, total),
    hayMas: n < total,
    cargarMas: () => setN((x) => x + pageSize),
  };
}

export function CargarMas({ mostrando, total, hayMas, onMore, etiqueta = "proyectos" }) {
  if (!total) return null;
  const pct = Math.round((mostrando / total) * 100);
  return (
    <div className="mt-12 flex flex-col items-center gap-4">
      <p className="text-[13px] text-on-surface-variant" role="status" aria-live="polite">
        Mostrando <span className="text-primary font-medium">{mostrando}</span> de {total} {etiqueta}
      </p>
      <div className="w-48 h-px bg-outline-variant relative" aria-hidden="true">
        <span className="absolute left-0 top-0 h-px bg-gold" style={{ width: pct + "%" }} />
      </div>
      {hayMas && (
        <button
          type="button"
          onClick={onMore}
          className="min-h-[48px] px-8 rounded-full border border-primary text-primary text-[14px] tracking-wide hover:bg-primary hover:text-on-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold"
        >
          Cargar más {etiqueta}
        </button>
      )}
    </div>
  );
}

/** Grilla paginada estándar. `render(item)` devuelve la card. */
export function ResultadosGrid({ items, render, resetKey = "", pageSize = PAGE_SIZE, etiqueta = "proyectos", className = "" }) {
  const p = useCargarMas(items, { pageSize, resetKey });
  return (
    <>
      <ul className={`ds-grid ${className}`} aria-label="Resultados">
        {p.visibles.map((i) => <li key={i.slug} className="list-none">{render(i)}</li>)}
      </ul>
      <CargarMas mostrando={p.mostrando} total={p.total} hayMas={p.hayMas} onMore={p.cargarMas} etiqueta={etiqueta} />
    </>
  );
}
