"use client";
// Tracking de campañas pagas (Amplificá). Todo gateado por env: si no hay IDs, sólo guarda la atribución.
//  1) Captura utm_* / fbclid / gclid al aterrizar → localStorage + cookie 1st-party "dpp_attr" (90 días, last-touch paid).
//  2) Envuelve window.fetch: en cada POST a /api/lead agrega { atribucion, eventId } al body y, si responde ok,
//     dispara Pixel "Lead" (event_id compartido con CAPI para dedupe) y la conversión de Google Ads.
//  3) Click en links de WhatsApp → Pixel "Contact" (Google cuenta sólo el lead, para no duplicar con el WhatsAppGate).
// Consentimiento: el Pixel de Meta se carga SÓLO si el usuario aceptó cookies (dpp_cookies_v1=aceptado);
// si acepta más tarde, se carga en ese momento (evento "dpp-consent" del CookieBanner).
// 4) PageView en cada navegación + ViewContent en fichas (proyecto AR/UY, terreno, empresa del directorio).
// 5) Lead también en /api/terrenos, /api/directorio/lead y /api/amplifica (event_id compartido con CAPI donde aplica).
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
const GADS = process.env.NEXT_PUBLIC_GADS_ID || ""; // ej. AW-123456789
const GADS_LABEL = process.env.NEXT_PUBLIC_GADS_LEAD_LABEL || "";
const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "gbraid", "wbraid"];
const LS = "dpp_attr";

function leerCookie(n) { try { const m = document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]*)")); return m ? decodeURIComponent(m[1]) : ""; } catch { return ""; } }
function rechazado() { try { return localStorage.getItem("dpp_cookies_v1") === "rechazado"; } catch { return false; } }
function aceptado() { try { return localStorage.getItem("dpp_cookies_v1") === "aceptado"; } catch { return false; } }
export function atribucionActual() {
  let a = {};
  try { a = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch {}
  if (!a.utm_source) { try { a = { ...JSON.parse(leerCookie(LS) || "{}"), ...a }; } catch {} }
  const fbp = leerCookie("_fbp"), fbc = leerCookie("_fbc");
  if (fbp) a.fbp = fbp;
  if (fbc) a.fbc = fbc; else if (a.fbclid && a.ts) a.fbc = `fb.1.${a.ts}.${a.fbclid}`;
  return a;
}

function capturar() {
  try {
    const sp = new URLSearchParams(location.search);
    const nuevo = {};
    KEYS.forEach((k) => { const v = sp.get(k); if (v) nuevo[k] = v.slice(0, 150); });
    if (!Object.keys(nuevo).length) return;
    nuevo.ts = Date.now();
    nuevo.landing = location.pathname.slice(0, 150);
    localStorage.setItem(LS, JSON.stringify(nuevo));
    document.cookie = `${LS}=${encodeURIComponent(JSON.stringify(nuevo))}; path=/; max-age=${60 * 60 * 24 * 90}; SameSite=Lax`;
  } catch {}
}

function cargarPixel() {
  if (!PIXEL || !aceptado() || window.fbq) return;
  /* eslint-disable */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq("init", PIXEL);
  window.fbq("track", "PageView");
  window.__dppPvPath = location.pathname;
}

// Fichas → ViewContent (content_ids = slug). Rutas: proyecto AR, proyecto UY, terreno, empresa del directorio.
function tipoFicha(path) {
  let m;
  if ((m = path.match(/^\/desarrollos-inmobiliarios\/([a-z0-9-]+)\/?$/))) return ["proyecto", m[1]];
  if ((m = path.match(/^\/uruguay\/proyecto\/([a-z0-9-]+)\/?$/))) return ["proyecto_uy", m[1]];
  if ((m = path.match(/^\/terrenos\/(terreno-[a-z0-9-]+)\/?$/))) return ["terreno", m[1]];
  if ((m = path.match(/^\/directorio\/[a-z0-9-]+\/([a-z0-9-]+)\/?$/))) return ["empresa", m[1]];
  return null;
}
function trackNavegacion(path) {
  if (!window.fbq) return;
  try {
    if (window.__dppPvPath !== path) { window.fbq("track", "PageView"); window.__dppPvPath = path; }
    const f = tipoFicha(path);
    if (f) window.fbq("track", "ViewContent", { content_type: f[0], content_ids: [f[1]] });
  } catch {}
}

function conversionGoogle() {
  if (!GADS || !GADS_LABEL || !window.gtag) return;
  try { window.gtag("event", "conversion", { send_to: `${GADS}/${GADS_LABEL}` }); } catch {}
}

export default function AdsTracking() {
  const path = usePathname();
  useEffect(() => { trackNavegacion(path || "/"); }, [path]);
  useEffect(() => {
    capturar();
    cargarPixel();
    trackNavegacion(location.pathname); // ViewContent de la primera página (PageView ya lo hizo cargarPixel)
    const onConsent = (e) => { if (e && e.detail === "aceptado") { cargarPixel(); trackNavegacion(location.pathname); } };
    window.addEventListener("dpp-consent", onConsent);
    if (GADS && window.gtag) {
      try {
        if (!rechazado() && localStorage.getItem("dpp_cookies_v1") === "aceptado") window.gtag("consent", "update", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" });
        window.gtag("config", GADS);
      } catch {}
    }
    // 2) fetch wrapper (una sola vez)
    if (!window.__dppFetchWrapped) {
      window.__dppFetchWrapped = true;
      const orig = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url = typeof input === "string" ? input : (input && input.url) || "";
        const esPost = init && String(init.method || "").toUpperCase() === "POST" && typeof init.body === "string";
        const esLead = esPost && /\/api\/lead\/?(\?|$)/.test(url);
        const otro = esPost && !esLead ? (url.match(/\/api\/(terrenos|directorio\/lead|amplifica)\/?(\?|$)/) || [])[1] : "";
        if (otro) {
          // Terrenos / directorio / Amplificá: agrega atribución + event_id y, si responde ok, Pixel "Lead".
          let ev = "";
          try { const b = JSON.parse(init.body); ev = "lead-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); b.atribucion = atribucionActual(); b.eventId = ev; init = { ...init, body: JSON.stringify(b) }; } catch {}
          const r2 = await orig(input, init);
          try { if (r2.ok && window.fbq) window.fbq("track", "Lead", { content_category: otro.replace("/lead", "") }, { eventID: ev }); } catch {}
          return r2;
        }
        if (!esLead) return orig(input, init);
        let eventId = "";
        let esAlerta = false;
        try {
          const b = JSON.parse(init.body);
          eventId = "lead-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
          const s = b && b.sheet ? b.sheet : {};
          esAlerta = /alerta|intake/i.test(String(s.origen || "") + " " + String(s.tipo || ""));
          b.atribucion = atribucionActual();
          b.eventId = eventId;
          init = { ...init, body: JSON.stringify(b) };
        } catch {}
        const r = await orig(input, init);
        try {
          if (r.ok && !esAlerta) {
            if (window.fbq) window.fbq("track", "Lead", {}, { eventID: eventId });
            conversionGoogle();
          }
        } catch {}
        return r;
      };
    }
    // 3) WhatsApp clicks
    const onClick = (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]');
      if (!a) return;
      try { if (window.fbq) window.fbq("track", "Contact"); } catch {} // la conversión Google se cuenta en el lead (el WhatsAppGate ya postea a /api/lead)
    };
    document.addEventListener("click", onClick, true);
    return () => { document.removeEventListener("click", onClick, true); window.removeEventListener("dpp-consent", onConsent); };
  }, []);
  return null;
}
