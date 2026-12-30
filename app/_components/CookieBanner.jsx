"use client";
// Banner de cookies + Google Consent Mode v2.
// Criterio: Argentina no exige opt-in previo para analítica → por defecto se mide (no perdemos
// datos de growth) y el usuario puede rechazar. Para visitantes de la UE/UK/CH el default es
// "denied" (lo define el script de GA en layout.jsx) hasta que acepten. Publicidad: siempre denied
// salvo que acepte.
// UX (auditoría 28/12): en mobile es UNA barra compacta que se apoya ENCIMA de cualquier barra
// fija inferior (CTA de la ficha, BottomNav) en vez de taparla. Mide esas barras en runtime.
import { useEffect, useState } from "react";

const KEY = "dpp_cookies_v1";

export default function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (!localStorage.getItem(KEY)) setShow(true); } catch {}
  }, []);
  if (!show) return null;

  const elegir = (v) => {
    try { localStorage.setItem(KEY, v); } catch {}
    try { window.gtag && window.gtag("consent", "update", { analytics_storage: v === "aceptado" ? "granted" : "denied", ad_storage: v === "aceptado" ? "granted" : "denied", ad_user_data: v === "aceptado" ? "granted" : "denied", ad_personalization: v === "aceptado" ? "granted" : "denied" }); } catch {}
    try { window.dispatchEvent(new CustomEvent("dpp-consent", { detail: v })); } catch {}
    setShow(false);
  };

  return (
    <div id="dpp-cookies" role="region" aria-label="Aviso de cookies"
      data-dpp-stack=""
      className="dpp-cookies border-t md:border border-outline-variant bg-surface/95 backdrop-blur md:rounded-lg shadow-[0_-2px_12px_rgba(11,21,48,0.08)] md:shadow-lg px-3 py-2 md:p-4">
      <div className="flex items-center gap-2 md:block">
        <p className="flex-1 text-[12px] md:text-[13px] text-on-surface leading-snug">
          <span className="md:hidden">Usamos cookies de analítica. </span>
          <span className="hidden md:inline">Usamos cookies de analítica para entender cómo se usa el sitio y mejorarlo. No usamos cookies publicitarias sin tu permiso. </span>
          <a href="/politica-de-privacidad/" className="underline text-secondary whitespace-nowrap">Más info</a>
        </p>
        <div className="flex gap-2 md:mt-3 md:justify-end shrink-0">
          <button type="button" onClick={() => elegir("rechazado")} className="min-h-[44px] px-3 md:px-4 rounded border border-outline-variant text-[13px] text-primary hover:bg-surface-container">Rechazar</button>
          <button type="button" onClick={() => elegir("aceptado")} className="min-h-[44px] px-3 md:px-4 rounded bg-primary-container text-on-primary text-[13px] font-medium hover:opacity-90">Aceptar</button>
        </div>
      </div>
    </div>
  );
}
