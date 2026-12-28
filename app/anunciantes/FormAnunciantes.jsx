"use client";
// Formulario comercial del media kit. Envía a /api/anunciantes/ (sólo llega a contacto@).
import { useState, useId } from "react";

const TIPOS = ["Desarrolladora", "Inmobiliaria", "Proveedor / servicio", "Constructora", "Estudio de arquitectura", "Otro"];
const INTERESES = ["Publicar proyectos", "Reporte / panel", "Destacados", "Amplificá (Meta/Google)", "Directorio: perfil premium", "Directorio destacado", "Otro"];

export default function FormAnunciantes({ tipoInicial = "Desarrolladora", interesInicial = "Publicar proyectos" }) {
  const id = useId();
  const [f, setF] = useState({ empresa: "", nombre: "", email: "", whatsapp: "", tipo: tipoInicial, interes: interesInicial, mensaje: "", web: "" });
  const [estado, setEstado] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const enviar = async (e) => {
    e.preventDefault();
    setEstado("enviando");
    const origen = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("utm_source") || "web") : "web";
    try {
      const r = await fetch("/api/anunciantes/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, origen }) });
      setEstado(r.ok ? "ok" : r.status === 429 ? "espera" : "error");
      if (r.ok && typeof window !== "undefined" && window.gtag) window.gtag("event", "anunciantes_consulta", { interes: f.interes, tipo: f.tipo });
    } catch (err) { setEstado("error"); }
  };
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  const campo = (k, label, props = {}) => (<div><label htmlFor={id + k} className={lab}>{label}</label><input id={id + k} className={inp} value={f[k]} onChange={set(k)} {...props} /></div>);
  const sel = (k, label, opts) => (<div><label htmlFor={id + k} className={lab}>{label}</label><select id={id + k} className={inp} value={f[k]} onChange={set(k)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></div>);
  if (estado === "ok") return (
    <div role="status" aria-live="polite" className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-center">
      <p className="font-semibold text-primary text-[18px]">¡Gracias! Recibimos tu consulta.</p>
      <p className="text-on-surface-variant text-[14px] mt-1">Te respondemos en 24 h hábiles.</p>
    </div>
  );
  return (
    <form onSubmit={enviar} className="rounded-xl border border-outline-variant bg-surface p-5 md:p-6 space-y-4" aria-describedby={id + "st"}>
      <div className="grid sm:grid-cols-2 gap-4">
        {campo("empresa", "Empresa", { required: true, autoComplete: "organization" })}
        {campo("nombre", "Tu nombre", { required: true, autoComplete: "name" })}
        {campo("email", "Mail", { required: true, type: "email", autoComplete: "email" })}
        {campo("whatsapp", "WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "+54 9 11 …" })}
        {sel("tipo", "Sos", TIPOS)}
        {sel("interes", "Te interesa", INTERESES)}
      </div>
      <div><label htmlFor={id + "mensaje"} className={lab}>Mensaje (opcional)</label>
        <textarea id={id + "mensaje"} rows={3} className={inp} value={f.mensaje} onChange={set("mensaje")} placeholder="Proyectos, zona, qué te gustaría lograr" /></div>
      <div className="hidden" aria-hidden="true"><label>Web<input tabIndex={-1} autoComplete="off" value={f.web} onChange={set("web")} /></label></div>
      <button type="submit" disabled={estado === "enviando"} className="w-full sm:w-auto rounded-lg bg-primary text-on-primary px-6 py-3 text-[15px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold disabled:opacity-60">
        {estado === "enviando" ? "Enviando…" : "Quiero que me contacten"}
      </button>
      <p id={id + "st"} role="status" aria-live="polite" className="text-[13px]">
        {estado === "error" ? "No se pudo enviar. Escribinos a contacto@departamentosenpozo.com.ar" : estado === "espera" ? "Ya recibimos un envío hace instantes. Probá en 30 segundos." : ""}
      </p>
    </form>
  );
}
