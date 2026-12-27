"use client";
// Formulario "Amplificá tus leads". Prefill de empresa con ?e={slug}. Envía a /api/amplifica/ (sólo llega a contacto@).
import { useState, useId, useEffect } from "react";
import { useSearchParams } from "next/navigation";

const PRESUPUESTOS = [["300-1000", "USD 300 – 1.000"], ["1000-2000", "USD 1.000 – 2.000"], ["2000-6000", "USD 2.000 – 6.000"], ["6000+", "Más de USD 6.000"]];
const CANALES = ["Meta", "Google", "Ambos"];
const OBJETIVOS = ["Más leads", "Leads más calificados", "Lanzamiento"];
const titulo = (s) => String(s || "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 80);

export default function FormAmplifica() {
  const sp = useSearchParams();
  const id = useId();
  const [f, setF] = useState({ empresa: "", nombre: "", email: "", whatsapp: "", proyectos: "", presupuesto: "300-1000", canales: "Ambos", objetivo: "Más leads", material: "", comentarios: "", web: "" });
  const [estado, setEstado] = useState("");
  useEffect(() => { const e = sp && sp.get("e"); if (e) setF((x) => (x.empresa ? x : { ...x, empresa: titulo(e) })); }, [sp]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const enviar = async (e) => {
    e.preventDefault();
    setEstado("enviando");
    const origen = [sp && sp.get("utm_source"), sp && sp.get("e")].filter(Boolean).join(" · ") || "web";
    try {
      const r = await fetch("/api/amplifica/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, origen }) });
      setEstado(r.ok ? "ok" : r.status === 429 ? "espera" : "error");
      if (r.ok && typeof window !== "undefined" && window.gtag) window.gtag("event", "amplifica_solicitud", { presupuesto: f.presupuesto, canales: f.canales });
    } catch (err) { setEstado("error"); }
  };
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  const campo = (k, label, props = {}) => (
    <div><label htmlFor={id + k} className={lab}>{label}</label><input id={id + k} className={inp} value={f[k]} onChange={set(k)} {...props} /></div>
  );
  const sel = (k, label, opts) => (
    <div><label htmlFor={id + k} className={lab}>{label}</label>
      <select id={id + k} className={inp} value={f[k]} onChange={set(k)}>{opts.map((o) => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>)}</select></div>
  );
  if (estado === "ok") return (
    <div role="status" aria-live="polite" className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-center">
      <p className="font-semibold text-primary text-[18px]">¡Recibimos tu pedido!</p>
      <p className="text-on-surface-variant text-[14px] mt-1">Te respondemos en 24 h hábiles con una propuesta concreta para tus proyectos.</p>
    </div>
  );
  return (
    <form onSubmit={enviar} className="rounded-xl border border-outline-variant bg-surface p-5 md:p-6 space-y-4" aria-describedby={id + "st"}>
      <div className="grid sm:grid-cols-2 gap-4">
        {campo("empresa", "Desarrolladora / inmobiliaria", { required: true, autoComplete: "organization" })}
        {campo("nombre", "Tu nombre", { required: true, autoComplete: "name" })}
        {campo("email", "Mail", { required: true, type: "email", autoComplete: "email" })}
        {campo("whatsapp", "WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "+54 9 11 …" })}
      </div>
      {campo("proyectos", "Proyecto(s) a promocionar", { required: true, placeholder: "Ej.: Torre X (Palermo), Edificio Y (Caballito)" })}
      <div className="grid sm:grid-cols-3 gap-4">
        {sel("presupuesto", "Presupuesto mensual de pauta", PRESUPUESTOS)}
        {sel("canales", "Canales", CANALES)}
        {sel("objetivo", "Objetivo", OBJETIVOS)}
      </div>
      <div><label htmlFor={id + "material"} className={lab}>Links a material (videos, renders, brochure)</label>
        <textarea id={id + "material"} rows={3} className={inp} value={f.material} onChange={set("material")} placeholder="Drive, Dropbox, YouTube o web del proyecto" /></div>
      <div><label htmlFor={id + "comentarios"} className={lab}>Comentarios</label>
        <textarea id={id + "comentarios"} rows={2} className={inp} value={f.comentarios} onChange={set("comentarios")} /></div>
      <div className="hidden" aria-hidden="true"><label>Web<input tabIndex={-1} autoComplete="off" value={f.web} onChange={set("web")} /></label></div>
      <button type="submit" disabled={estado === "enviando"} className="w-full sm:w-auto rounded-lg bg-primary text-on-primary px-6 py-3 text-[15px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold disabled:opacity-60">
        {estado === "enviando" ? "Enviando…" : "Quiero amplificar mis leads"}
      </button>
      <p id={id + "st"} role="status" aria-live="polite" className="text-[13px]">
        {estado === "error" ? "No se pudo enviar. Escribinos a contacto@departamentosenpozo.com.ar" : estado === "espera" ? "Ya recibimos un envío hace instantes. Probá en 30 segundos." : ""}
      </p>
    </form>
  );
}
