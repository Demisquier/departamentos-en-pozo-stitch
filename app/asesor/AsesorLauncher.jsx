"use client";
// app/asesor/AsesorLauncher.jsx — Botón flotante para abrir a Valentina.
// Se oculta en la ficha (ya tiene su CTA) y en /asesor. Visibilidad DINAMICA por scroll:
// aparece solo cuando el usuario baja >420px (deja el hero/CTAs) y se OCULTA de nuevo al
// volver arriba — asi nunca tapa los CTAs del hero. Color navy (bg-primary) para contraste.
// Posición: sistema global de apilado (.dpp-fab/.dpp-nudge) → siempre arriba de la barra CTA
// fija y del banner de cookies; se oculta con modales abiertos. Nudge re-invita cada 3 días.
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import AsesorModal from "./AsesorModal";

export default function AsesorLauncher() {
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname() || "";
  useEffect(() => { setOpen(false); }, [path]);

  // FAB global: visible en home, catálogo y fichas. Oculto SOLO donde ya hay un chat
  // propio (/asesor, /asesor-ia) o el panel Mi Plan (/mi-seleccion). Antes se ocultaba
  // también en la ficha; ahora se muestra (la ficha tiene su CTA + el FAB no molesta).
  const oculto = path.startsWith("/asesor") || path.startsWith("/mi-seleccion") || path.startsWith("/explorar");

  // Visibilidad dinamica: verdadero SOLO mientras estas debajo del hero (>420px).
  useEffect(() => {
    if (oculto) { setScrolled(false); return; }
    const onScroll = () => setScrolled(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [oculto, path]);

  // En una ficha la invitación habla de ESE proyecto y abre su chat (no saca al usuario de la ficha).
  const enFicha = /^\/desarrollos-inmobiliarios\/[^/]+\/?$/.test(path);

  // Nudge discreto: una vez visible; en ficha a los 25s (ya leyó algo), en el resto a los 8s.
  // No más de 1 cada 3 días (compartido entre páginas).
  useEffect(() => {
    if (oculto || !scrolled) return;
    try { const last = Number(localStorage.getItem("dpp_nudge_v1") || 0); if (Date.now() - last < 3 * 24 * 3600 * 1000) return; } catch {}
    const t = setTimeout(() => setNudge(true), enFicha ? 25000 : 8000);
    return () => clearTimeout(t);
  }, [oculto, scrolled, enFicha]);

  const cerrarNudge = () => { setNudge(false); try { localStorage.setItem("dpp_nudge_v1", String(Date.now())); } catch {} };
  const abrir = () => {
    cerrarNudge();
    if (enFicha) { try { window.gtag && window.gtag("event", "nudge_ficha_click"); } catch {} window.dispatchEvent(new Event("dpp-abrir-asesor-ficha")); return; }
    window.location.assign("/explorar/");
  };

  if (oculto || !scrolled) return null;

  return (
    <>
      {nudge && !open && (
        <div data-dpp-stack="" className="dpp-nudge max-w-[240px] bg-surface border border-outline-variant shadow-xl rounded-2xl rounded-br-sm p-3.5 text-[13px] text-on-surface leading-snug">
          <button type="button" onClick={cerrarNudge} aria-label="Cerrar" className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-surface border border-outline-variant text-[13px] leading-none text-on-surface-variant hover:text-primary">✕</button>
          {enFicha ? "¿Querés el precio actualizado y la disponibilidad de este proyecto? Te lo pasamos sin costo." : "¿Querés el precio y la cuota de algún proyecto? Te lo consigo en 1 minuto, gratis."}
          <button type="button" onClick={abrir} className="block mt-2 text-secondary font-medium underline hover:no-underline">Sí, dale →</button>
        </div>
      )}
      <button type="button" onClick={abrir} aria-label="¿Te ayudo a elegir? con Valentina"
        data-dpp-stack="" className="dpp-fab inline-flex items-center justify-center gap-2 rounded-full bg-primary text-white ring-1 ring-white/20 shadow-2xl w-12 h-12 md:w-auto md:h-auto md:px-4 md:py-3 hover:bg-primary/90 transition-all">
        {/* Mobile: solo ícono (no tapa el texto ni la barra fija de CTAs). Desktop: con texto. */}
        <span className="material-symbols-outlined text-[22px] text-link-gold">forum</span>
        <span className="hidden md:inline text-[13px] font-medium">¿Te ayudo a elegir?</span>
      </button>
      {open && <AsesorModal onClose={() => setOpen(false)} />}
    </>
  );
}
