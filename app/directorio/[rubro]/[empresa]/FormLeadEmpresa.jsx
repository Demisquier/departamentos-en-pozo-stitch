"use client";
// Lead dual de empresa del directorio: "Pedir presupuesto" (form con datos de obra) + WhatsApp con gate
// (nombre + teléfono → registra el lead → abre wa.me con texto que menciona Departamentos en Pozo).
// Ambos canales postean a /api/directorio/lead/ (honeypot + rate limit; mail a la empresa + bcc contacto@).
// Si app/_ui/ds/LeadDual.jsx queda disponible, este componente puede delegar en él sin cambiar la API.
import { useState, useId } from "react";
import { Field, FIELD } from "../../../_ui/ds";

const TIPOS = ["Edificio residencial", "Casa / PH", "Oficinas / comercial", "Refacción", "Otro"];
const PLAZOS = ["Inmediato", "1 a 3 meses", "3 a 6 meses", "Más de 6 meses"];

function track(ev, p) { try { window.gtag && window.gtag("event", ev, p); } catch {} }
async function enviar(body) {
  const r = await fetch("/api/directorio/lead/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok && j.ok, status: r.status };
}

export default function FormLeadEmpresa({ rubro, empresa, nombreEmpresa, whatsapp = "" }) {
  const id = useId();
  const [modo, setModo] = useState("form"); // form | wa
  const [estado, setEstado] = useState("idle");
  const [msg, setMsg] = useState("");
  const pagina = typeof location !== "undefined" ? location.pathname : "";

  async function onSubmit(ev) {
    ev.preventDefault();
    const formEl = ev.currentTarget;
    const b = Object.fromEntries(new FormData(formEl).entries());
    if (!b.nombre || (!b.email && !b.whatsapp)) { setEstado("error"); setMsg("Completá tu nombre y un mail o WhatsApp."); return; }
    setEstado("enviando"); setMsg("");
    try {
      const r = await enviar({ ...b, canal: "form", rubro, empresa, pagina });
      if (r.ok) {
        setEstado("ok"); setMsg(`Listo. Tu pedido llegó a ${nombreEmpresa}. Te van a contactar a la brevedad.`);
        track("directorio_lead", { rubro, empresa, canal: "form" });
        formEl.reset();
      } else { setEstado("error"); setMsg(r.status === 429 ? "Esperá un momento antes de volver a enviar." : "No pudimos enviar. Probá de nuevo."); }
    } catch { setEstado("error"); setMsg("No pudimos enviar. Probá de nuevo."); }
  }

  async function onWa(ev) {
    ev.preventDefault();
    const formEl = ev.currentTarget;
    const b = Object.fromEntries(new FormData(formEl).entries());
    if (!b.nombre || !b.whatsapp) { setEstado("error"); setMsg("Dejanos tu nombre y tu WhatsApp para abrir el chat."); return; }
    setEstado("enviando"); setMsg("");
    // Abrimos la pestaña dentro del gesto del usuario (evita bloqueo de popups) y luego registramos el lead.
    const texto = `Hola ${nombreEmpresa}, soy ${b.nombre}. Los encontré en el directorio de Departamentos en Pozo y quiero hacer una consulta${b.mensaje ? `: ${b.mensaje}` : "."}`;
    const url = `https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`;
    const w = window.open(url, "_blank", "noopener");
    try { await enviar({ ...b, canal: "whatsapp", rubro, empresa, pagina }); } catch {}
    track("directorio_lead", { rubro, empresa, canal: "whatsapp" });
    if (!w) location.href = url;
    setEstado("ok"); setMsg("Abrimos WhatsApp con tu mensaje. Si no se abrió, tocá de nuevo.");
  }

  const tab = (k, label) => (
    <button type="button" role="tab" aria-selected={modo === k} onClick={() => { setModo(k); setEstado("idle"); setMsg(""); }}
      className={`flex-1 py-2.5 text-[13.5px] font-medium rounded transition-colors ${modo === k ? "bg-primary text-white" : "text-primary hover:bg-surface-container"}`}>{label}</button>
  );

  return (
    <div className="mt-5">
      {whatsapp && (
        <div role="tablist" aria-label="Cómo querés contactar" className="flex gap-1 p-1 rounded-md border border-outline-variant mb-5">
          {tab("form", "Pedir presupuesto")}{tab("wa", "WhatsApp")}
        </div>
      )}

      {modo === "form" ? (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field id={id + "n"} label="Nombre"><input id={id + "n"} name="nombre" className={FIELD} autoComplete="name" required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id={id + "m"} label="Mail"><input id={id + "m"} name="email" type="email" className={FIELD} autoComplete="email" /></Field>
            <Field id={id + "w"} label="WhatsApp"><input id={id + "w"} name="whatsapp" type="tel" className={FIELD} autoComplete="tel" /></Field>
          </div>
          <Field id={id + "o"} label="Empresa / obra (opcional)"><input id={id + "o"} name="obra" className={FIELD} autoComplete="organization" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id={id + "t"} label="Tipo de obra"><select id={id + "t"} name="tipoObra" className={FIELD} defaultValue=""><option value="">Elegí</option>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field id={id + "s"} label="m² aprox."><input id={id + "s"} name="m2" inputMode="numeric" className={FIELD} placeholder="Ej.: 1.200" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field id={id + "p"} label="Plazo"><select id={id + "p"} name="plazo" className={FIELD} defaultValue=""><option value="">Elegí</option>{PLAZOS.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field id={id + "z"} label="Zona de la obra"><input id={id + "z"} name="zona" className={FIELD} placeholder="Ej.: Palermo" /></Field>
          </div>
          <Field id={id + "c"} label="¿Qué necesitás?"><textarea id={id + "c"} name="mensaje" rows={3} className={FIELD} placeholder="Ej.: piso vinílico para 40 unidades, entrega en marzo" /></Field>
          <input type="text" name="hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <button type="submit" disabled={estado === "enviando"} className="ds-btn ds-btn--primary w-full justify-center">{estado === "enviando" ? "Enviando…" : "Pedir presupuesto"}</button>
        </form>
      ) : (
        <form onSubmit={onWa} className="space-y-4" noValidate>
          <p className="text-[13.5px] text-on-surface-variant">Dejanos tu nombre y tu WhatsApp y te abrimos el chat directo con {nombreEmpresa}.</p>
          <Field id={id + "wn"} label="Nombre"><input id={id + "wn"} name="nombre" className={FIELD} autoComplete="name" required /></Field>
          <Field id={id + "ww"} label="Tu WhatsApp"><input id={id + "ww"} name="whatsapp" type="tel" className={FIELD} autoComplete="tel" required /></Field>
          <Field id={id + "wm"} label="Consulta (opcional)"><input id={id + "wm"} name="mensaje" className={FIELD} placeholder="Ej.: precio por m² de vinílico" /></Field>
          <input type="text" name="hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <button type="submit" disabled={estado === "enviando"} className="ds-btn w-full justify-center !bg-[#1f7a4d] !text-white !border-[#1f7a4d]" data-cta="whatsapp-empresa">Abrir WhatsApp</button>
        </form>
      )}
      <p aria-live="polite" className={`mt-3 text-[13.5px] ${estado === "error" ? "text-error" : "text-on-surface-variant"}`}>{msg}</p>
      <p className="text-[12px] text-on-surface-variant mt-1">Al enviar aceptás que compartamos tus datos con {nombreEmpresa} para responder tu consulta.</p>
    </div>
  );
}
