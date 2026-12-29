"use client";
// app/_components/BottomStack.jsx — Sistema único de apilado inferior (mobile-first).
// Problema que resuelve: varias piezas fijas abajo (barra CTA de ficha/terreno/directorio,
// banner de cookies, burbuja del asesor, toast de "guardado") se pisaban entre sí.
// Cómo funciona: mide en runtime las barras fijas pegadas al borde inferior y el banner de
// cookies, y publica sus altos como variables CSS en <html>:
//   --dpp-bar-h     alto de la barra fija inferior activa (0 si no hay)
//   --dpp-cookie-h  alto del banner de cookies (0 si no está)
// Además marca <html data-dpp-modal> cuando hay un modal / bottom-sheet / mapa full-screen
// abierto, y el CSS oculta burbuja, nudge, toast y cookies mientras tanto.
// Las piezas "flotantes" (burbuja, nudge, toast, cookies) llevan data-dpp-stack y se
// posicionan con esas variables (ver globals.css → «Apilado inferior»).
// Para nuevas barras fijas: alcanza con que estén pegadas abajo (se detectan solas);
// opcionalmente se les puede poner data-dpp-bottombar para forzar la detección.
import { useEffect } from "react";

function medir() {
  const vw = window.innerWidth, vh = window.innerHeight;
  let bar = 0, cookie = 0, modal = false;
  const els = document.querySelectorAll(".fixed, [data-dpp-bottombar], [role='dialog'], #dpp-cookies");
  for (const el of els) {
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (el.id === "dpp-cookies") { cookie = Math.round(r.height); continue; }
    if (el.hasAttribute("data-dpp-stack") || el.closest("[data-dpp-stack]")) continue;
    // Modal / sheet / mapa full-screen: cubre casi todo el viewport.
    if (r.width >= vw * 0.9 && r.height >= vh * 0.8) { modal = true; continue; }
    if (el.getAttribute("aria-modal") === "true") { modal = true; continue; }
    // Barra inferior: ancha, baja, pegada al borde inferior.
    const forzada = el.hasAttribute("data-dpp-bottombar");
    if ((forzada || (r.width >= vw * 0.6 && r.height < 160)) && r.bottom >= vh - 2) bar = Math.max(bar, Math.round(r.height));
  }
  const s = document.documentElement.style;
  s.setProperty("--dpp-bar-h", bar + "px");
  s.setProperty("--dpp-cookie-h", cookie + "px");
  if (modal) document.documentElement.setAttribute("data-dpp-modal", "");
  else document.documentElement.removeAttribute("data-dpp-modal");
}

export default function BottomStack() {
  useEffect(() => {
    let raf = 0;
    const programar = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; try { medir(); } catch {} }); };
    programar();
    const t = setTimeout(programar, 700); // piezas que montan tarde (hidratación)
    const mo = new MutationObserver(programar);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", programar);
    window.addEventListener("orientationchange", programar);
    return () => {
      clearTimeout(t); mo.disconnect(); if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", programar);
      window.removeEventListener("orientationchange", programar);
    };
  }, []);
  return null;
}
