"use client";
// app/_ui/ds/LeadDual.jsx — Bloque de contacto estándar del sitio: FORMULARIO (mail) + WHATSAPP (gate).
// Mismo look & feel que la tarjeta de contacto de las fichas (sidebar) y el MISMO WhatsAppGate
// (captura nombre + WhatsApp antes de abrir wa.me). Se usa en fichas AR/UY, directorio y terrenos.
//
// Props:
//   destino   { tipo: 'proyecto' | 'empresa' | 'terreno', slug }   (obligatorio)
//   titulo    nombre de lo que se consulta (proyecto / empresa / terreno)   (obligatorio)
//   apiPath   endpoint del formulario. "/api/lead" (default) → pipeline de leads con ruteo por slug
//             (postLead + dedup). Cualquier otro → POST JSON { nombre, email, whatsapp, comentarios,
//             mensaje, canal, destino, origen, [honeypotField]: "", ...extra }.
//   waNumber  WhatsApp propio de la empresa/dev (solo dígitos, con país). Si falta, el botón igual se
//             muestra: captura el lead y se lo pasamos para que te escriban (nunca a una línea del sitio).
//   extra     objeto que se suma al payload (p.ej. { tipo: "consulta", slug } para /api/terrenos).
//   honeypotField  nombre del campo trampa que espera el endpoint (default "hp"; terrenos usa "web").
//   quien     a quién le llega ("The Flooring Company") — copy de consentimiento y éxito.
//   origen    etiqueta del origen ("Directorio", "Terreno", "Ficha") — va al Sheet / mail / GA4.
//   barrio, precio  contexto opcional (proyectos: alertas post-lead).
//   barMobile true → además renderiza la barra fija inferior mobile (Consultar + WhatsApp).
//   compacto  true → sin título ni bajada (para embeber en cards).
// Eventos GA4: lead_form_start, lead (form) · wa_click, wa_lead (WhatsApp) — con { origen, tipo, slug }.
import { useState, useEffect, useRef, useId } from "react";
import { track } from "../../../lib/track";
import { postLead } from "../../../lib/leadOnce";
import WhatsAppGate from "../../desarrollos-inmobiliarios/[slug]/WhatsAppGate";

const ORIGEN_DEF = { proyecto: "Ficha", empresa: "Directorio", terreno: "Terreno" };

export default function LeadDual({
  destino, titulo, apiPath = "/api/lead", waNumber = null, extra = null, honeypotField = "hp",
  quien = null, origen = null, barrio = "", precio = null, barMobile = false, compacto = false,
  cta = "QUIERO QUE ME CONTACTEN", className = "",
}) {
  const tipo = (destino && destino.tipo) || "proyecto";
  const slug = (destino && destino.slug) || "";
  const org = origen || ORIGEN_DEF[tipo] || "Sitio";
  const uid = useId();
  const formRef = useRef(null);
  const [f, setF] = useState({ nombre: "", whatsapp: "", email: "", comentarios: "" });
  const [hp, setHp] = useState("");
  const [st, setSt] = useState(""); // "" | enviando | ok | error
  const [err, setErr] = useState("");
  const started = useRef(false);
  const waDigits = String(waNumber || "").replace(/\D/g, "");

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem("dpp_perfil_v1") || "{}");
      setF((x) => ({ ...x, nombre: x.nombre || p.nombre || "", whatsapp: x.whatsapp || p.whatsapp || "", email: x.email || p.email || "" }));
    } catch {}
  }, []);

  const set = (k) => (e) => {
    if (!started.current) { started.current = true; track("lead_form_start", { origen: org, tipo, slug }); }
    setF((x) => ({ ...x, [k]: e.target.value }));
  };

  // Envío común (form y WhatsApp). canal: "form" | "whatsapp".
  async function enviarLead(datos, canal) {
    const nombre = String(datos.nombre || "").trim();
    const whatsapp = String(datos.whatsapp || "").trim();
    const email = String(datos.email || "").trim();
    const comentarios = String(datos.comentarios || "").trim();
    const mensaje = (canal === "whatsapp" ? "Consulta por WhatsApp — " : "Consulta — ") + titulo + (comentarios ? ": " + comentarios : "");
    try {
      const prev = JSON.parse(localStorage.getItem("dpp_perfil_v1") || "{}");
      localStorage.setItem("dpp_perfil_v1", JSON.stringify({ ...prev, nombre, whatsapp, email }));
    } catch {}
    if (apiPath === "/api/lead") {
      const sheet = {
        origen: org + (canal === "whatsapp" ? " · WhatsApp" : " · Formulario"), tipo: canal === "whatsapp" ? "whatsapp" : "contacto",
        nombre, whatsapp, email, proyecto: titulo, proyectoSlug: slug, desarrolladora: quien || "", mensaje,
      };
      const r = await postLead({ sheet });
      if (r && r.ok === false) throw new Error("lead");
      return;
    }
    const body = { nombre, email, whatsapp, comentarios, mensaje, canal, destino: { tipo, slug }, origen: org, titulo, [honeypotField]: hp, ...(extra || {}) };
    const r = await fetch(apiPath, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error("http " + r.status);
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (st === "enviando") return;
    if (hp) { setSt("ok"); return; } // bot: fingimos éxito
    const okContacto = f.email.includes("@") || f.whatsapp.replace(/\D/g, "").length >= 8;
    if (f.nombre.trim().length < 2 || !okContacto) { setErr("Necesitamos tu nombre y un WhatsApp o email para responderte."); return; }
    setErr(""); setSt("enviando");
    try {
      await enviarLead(f, "form");
      track("lead", { origen: org, tipo, slug, canal: "form", proyecto: titulo });
      setSt("ok");
    } catch { setSt("error"); }
  }

  const inputCls = "w-full mt-1 px-3 py-2.5 min-h-[44px] border border-outline-variant rounded-lg text-[14px] outline-none focus:border-secondary bg-white";
  const waProps = {
    phone: waDigits || null, esDelDev: !!waDigits, nombre: titulo, slug, barrio, dev: quien || "", precio,
    fallback: true, origen: org + " · WhatsApp", alertaPostLead: tipo === "proyecto",
    quienContacta: quien || null, onSubmitLead: (form) => enviarLead(form, "whatsapp"),
  };

  return (
    <>
      <div id={"contacto-" + (slug || "lead")} className={"scroll-mt-24 border border-outline-variant rounded-md p-6 md:p-7 bg-white shadow-soft " + className}>
        {!compacto && (
          <>
            <p className="ds-stat__label">Contacto directo</p>
            <p className="font-headline-sm text-[20px] leading-snug text-primary mt-2">Consultá por {titulo}</p>
            <p className="text-[12px] text-on-surface-variant mt-2 mb-4 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px] text-green-700" aria-hidden="true">bolt</span>
              Sin costo · Te responde{quien ? ` ${quien}` : " el responsable"} por WhatsApp o email
            </p>
          </>
        )}
        {st === "ok" ? (
          <div className="text-center py-3" role="status" aria-live="polite">
            <span className="material-symbols-outlined text-[40px] text-green-700" aria-hidden="true">check_circle</span>
            <p className="font-headline-sm text-[18px] text-primary mt-1">¡Listo, lo tomamos!</p>
            <p className="text-[13px] text-on-surface-variant mt-1">Le pasamos tu consulta{quien ? <> a <strong>{quien}</strong></> : null}. Te van a contactar por WhatsApp o email.</p>
          </div>
        ) : (
          <form ref={formRef} onSubmit={onSubmit} className="space-y-3" noValidate>
            <label className="block" htmlFor={uid + "n"}>
              <span className="text-[12px] text-on-surface-variant">Nombre</span>
              <input id={uid + "n"} autoComplete="name" value={f.nombre} onChange={set("nombre")} placeholder="Tu nombre" className={inputCls} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <label className="block" htmlFor={uid + "w"}>
                <span className="text-[12px] text-on-surface-variant">WhatsApp</span>
                <input id={uid + "w"} type="tel" inputMode="tel" autoComplete="tel" value={f.whatsapp} onChange={set("whatsapp")} placeholder="+54 9 11 …" className={inputCls} />
              </label>
              <label className="block" htmlFor={uid + "e"}>
                <span className="text-[12px] text-on-surface-variant">Email</span>
                <input id={uid + "e"} type="email" autoComplete="email" value={f.email} onChange={set("email")} placeholder="tu@email.com" className={inputCls} />
              </label>
            </div>
            <label className="block" htmlFor={uid + "c"}>
              <span className="text-[12px] text-on-surface-variant">Consulta <span className="opacity-60">(opcional)</span></span>
              <textarea id={uid + "c"} rows={2} value={f.comentarios} onChange={set("comentarios")} placeholder="Contanos qué necesitás" className={inputCls + " resize-y"} />
            </label>
            {/* Honeypot: invisible para personas, los bots lo completan. */}
            <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
              <label>No completar<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} name={honeypotField} /></label>
            </div>
            {err && <p className="text-[13px] text-red-700" role="alert">{err}</p>}
            {st === "error" && <p className="text-[13px] text-red-700" role="alert">No se pudo enviar. Probá de nuevo o escribinos a contacto@departamentosenpozo.com.ar.</p>}
            <button type="submit" disabled={st === "enviando"}
              className="w-full py-3.5 min-h-[48px] bg-primary-container text-on-primary rounded font-label-caps text-label-caps tracking-widest hover:opacity-90 transition-all flex justify-center items-center gap-2 disabled:opacity-60">
              {st === "enviando" ? "ENVIANDO…" : cta}
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">send</span>
            </button>
          </form>
        )}
        <WhatsAppGate {...waProps} variant="full" />
        <p className="text-[11.5px] text-on-surface-variant leading-relaxed mt-3">
          Al enviar, aceptás que compartamos tus datos con {quien || "el responsable"} para que te contacte. Ver <a href="/politica-de-privacidad/" className="underline hover:text-secondary">política de privacidad</a>.
        </p>
      </div>

      {barMobile && (
        <div data-dpp-bottombar className="fixed bottom-0 left-0 w-full z-[60] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] bg-surface/95 backdrop-blur-md border-t border-outline-variant lg:hidden flex gap-2">
          <button type="button"
            onClick={() => { track("cta_bar_click", { origen: org, tipo, slug }); const el = document.getElementById("contacto-" + (slug || "lead")); if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); setTimeout(() => { try { el.querySelector("input")?.focus({ preventScroll: true }); } catch {} }, 450); } }}
            className="flex-1 px-4 py-3.5 min-h-[48px] bg-primary-container text-on-primary rounded font-label-caps text-label-caps tracking-widest shadow-lg flex items-center justify-center gap-2">
            CONSULTAR
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">mail</span>
          </button>
          <WhatsAppGate {...waProps} variant="bar" />
        </div>
      )}
    </>
  );
}
