"use client";
// Formulario de consulta a una empresa del directorio → /api/directorio/lead/ (honeypot + rate limit).
import { useState, useId } from "react";
import { Field, FIELD } from "../../../_ui/ds";

export default function FormLeadEmpresa({ rubro, empresa, nombreEmpresa }) {
  const id = useId();
  const [estado, setEstado] = useState("idle"); // idle | enviando | ok | error
  const [msg, setMsg] = useState("");
  async function onSubmit(ev) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const b = Object.fromEntries(f.entries());
    if (!b.nombre || (!b.email && !b.whatsapp)) { setEstado("error"); setMsg("Completá tu nombre y un mail o WhatsApp."); return; }
    setEstado("enviando"); setMsg("");
    try {
      const r = await fetch("/api/directorio/lead/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, rubro, empresa, pagina: typeof location !== "undefined" ? location.pathname : "" }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        setEstado("ok"); setMsg(`Listo. Tu consulta llegó a ${nombreEmpresa}. Te van a contactar a la brevedad.`);
        try { window.gtag && window.gtag("event", "directorio_lead", { rubro, empresa }); } catch {}
        ev.currentTarget && ev.currentTarget.reset && ev.currentTarget.reset();
      } else { setEstado("error"); setMsg(r.status === 429 ? "Esperá un momento antes de volver a enviar." : "No pudimos enviar. Probá de nuevo."); }
    } catch { setEstado("error"); setMsg("No pudimos enviar. Probá de nuevo."); }
  }
  return (
    <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
      <Field id={id + "n"} label="Nombre"><input id={id + "n"} name="nombre" className={FIELD} autoComplete="name" required /></Field>
      <Field id={id + "e"} label="Empresa / obra (opcional)"><input id={id + "e"} name="obra" className={FIELD} autoComplete="organization" /></Field>
      <Field id={id + "m"} label="Mail"><input id={id + "m"} name="email" type="email" className={FIELD} autoComplete="email" /></Field>
      <Field id={id + "w"} label="WhatsApp"><input id={id + "w"} name="whatsapp" type="tel" className={FIELD} autoComplete="tel" /></Field>
      <Field id={id + "c"} label="¿Qué necesitás?"><textarea id={id + "c"} name="mensaje" rows={3} className={FIELD} placeholder="Ej.: presupuesto para 40 unidades, entrega en marzo" /></Field>
      <input type="text" name="hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <button type="submit" disabled={estado === "enviando"} className="ds-btn ds-btn--primary w-full justify-center">{estado === "enviando" ? "Enviando…" : "Enviar consulta"}</button>
      <p aria-live="polite" className={`text-[13.5px] ${estado === "error" ? "text-error" : "text-on-surface-variant"}`}>{msg}</p>
      <p className="text-[12px] text-on-surface-variant">Al enviar aceptás que compartamos tus datos con {nombreEmpresa} para responder tu consulta.</p>
    </form>
  );
}
