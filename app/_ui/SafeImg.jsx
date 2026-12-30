'use client';
import { useState } from 'react';

// Imagen con fallback: si una URL no carga (render caído, hotlink bloqueado) prueba la siguiente;
// si ninguna carga muestra `placeholder` (nodo de marca) o nada (queda el fondo del contenedor). Evita íconos rotos.
// Costo cero: no aloja fotos propias, solo degrada con elegancia cuando el origen externo falla.
export default function SafeImg({ srcs = [], alt = '', className = '', placeholder = null, loading = 'lazy' }) {
  const list = (Array.isArray(srcs) ? srcs : [srcs]).filter(Boolean);
  const [i, setI] = useState(0);
  if (i >= list.length) return placeholder;
  return (
    <img key={list[i]} data-own-fallback="" src={list[i]} alt={alt} loading={loading} referrerPolicy="no-referrer" className={className}
      onError={() => setI((n) => n + 1)} />
  );
}
