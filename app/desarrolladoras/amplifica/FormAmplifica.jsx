"use client";
// Formulario "Amplificá tus leads": crea la solicitud (POST /api/amplifica/) y devuelve el link privado de estado.
// Proyecto con autocompletado del catálogo (datalist nativo: accesible por teclado y lector de pantalla). Prefill de empresa con ?e={slug}.
import { useState, useId, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { feeServicio, costoPauta, PAUTA_MINIMA_TOTAL as PAUTA_MINIMA } from "../../../lib/amplifica";

const CANALES = ["Ambos", "Meta", "Google"];
const OBJETIVOS = ["Más leads", "Leads más calificados", "Lanzamiento"];
const titulo = (s) => String(s || "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 80);
const usd = (v) => "USD " + Math.round(v || 0).toLocaleString("es-AR");

export default function FormAmplifica({ proyectos = [] }) {
  const sp = useSearchParams();
  const id = useId();
  const t0 = useRef(Date.now());
  const [f, setF] = useState({ empresa: "", nombre: "", email: "", whatsapp: "", proyecto: "", presupuesto: "1000", canales: "Ambos", objetivo: "Más leads", material: "", comentarios: "", terminos: false, web: "" });
  const [estado, setEstado] = useState("");
  const [err, setErr] = useState({});
  const [res, setRes] = useState(null);
  const porNombre = useMemo(() => new Map(proyectos.map((p) => [`${p.nombre} · ${p.barrio}`, p.slug])), [proyectos]);
  useEffect(() => { const e = sp && sp.get("e"); if (e) setF((x) => (x.empresa ? x : { ...x, empresa: titulo(e) })); }, [sp]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const fee = feeServicio(Number(f.presupuesto) || 0);

  const enviar = async (e) => {
    e.preventDefault();
    setEstado("enviando"); setErr({});
    const origen = [sp && sp.get("utm_source"), sp && sp.get("e")].filter(Boolean).join(" · ") || "web";
    try {
      const r = await fetch("/api/amplifica/", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, presupuesto: Number(f.presupuesto), proyectoSlug: porNombre.get(f.proyecto) || "", origen, t0: t0.current }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        setRes(j); setEstado("ok");
        if (typeof window !== "undefined" && window.gtag) window.gtag("event", "amplifica_solicitud", { presupuesto: Number(f.presupuesto), canales: f.canales });
      } else if (r.status === 400 && j.errores) {
        setErr(j.errores); setEstado("datos");
        setTimeout(() => { const k = Object.keys(j.errores)[0]; document.getElementById(id + k)?.focus(); }, 30);
      } else setEstado(r.status === 429 ? "espera" : "error");
    } catch (x) { setEstado("error"); }
  };

  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = (k) => `w-full rounded-lg border ${err[k] ? "border-rose-600" : "border-outline-variant"} bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold`;
  const ayuda = (k) => (err[k] ? <p id={id + k + "-e"} className="text-[12px] text-rose-700 mt-1">{err[k]}</p> : null);
  const a11y = (k) => ({ "aria-invalid": err[k] ? true : undefined, "aria-describedby": err[k] ? id + k + "-e" : undefined });
  const campo = (k, label, props = {}) => (
    <div><label htmlFor={id + k} className={lab}>{label}{props.required ? <span aria-hidden="true"> *</span> : null}</label><input id={id + k} className={inp(k)} value={f[k]} onChange={set(k)} {...a11y(k)} {...props} />{ayuda(k)}</div>
  );
  const sel = (k, label, opts) => (
    <div><label htmlFor={id + k} className={lab}>{label}</label>
      <select id={id + k} className={inp(k)} value={f[k]} onChange={set(k)} {...a11y(k)}>{opts.map((o) => <option key={o}>{o}</option>)}</select>{ayuda(k)}</div>
  );

  if (estado === "ok") return (
    <div role="status" aria-live="polite" className="rounded-xl border border-emerald-300 bg-emerald-50 p-6">
      <p className="font-semibold text-primary text-[18px]">¡Recibimos tu solicitud{res && res.id ? ` ${res.id}` : ""}!</p>
      <p className="text-on-surface-variant text-[14px] mt-1">Te mandamos un mail de confirmación. En 24 h hábiles recibís la propuesta con el plan y el monto.</p>
      {res && res.estado && <a href={res.estado} className="inline-block mt-3 rounded-lg bg-primary text-on-primary px-5 py-2.5 text-[14px] font-semibold">Ver el estado de mi solicitud</a>}
    </div>
  );
  return (
    <form onSubmit={enviar} noValidate className="rounded-xl border border-outline-variant bg-surface p-5 md:p-6 space-y-4" aria-describedby={id + "st"}>
      <p className="text-[12px] text-on-surface-variant">Los campos con * son obligatorios.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        {campo("empresa", "Desarrolladora / inmobiliaria", { required: true, autoComplete: "organization" })}
        {campo("nombre", "Tu nombre", { required: true, autoComplete: "name" })}
        {campo("email", "Mail", { required: true, type: "email", autoComplete: "email", inputMode: "email" })}
        {campo("whatsapp", "WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "+54 9 11 …" })}
      </div>
      <div>
        <label htmlFor={id + "proyecto"} className={lab}>Proyecto a promocionar<span aria-hidden="true"> *</span></label>
        <input id={id + "proyecto"} list={id + "lista"} className={inp("proyecto")} value={f.proyecto} onChange={set("proyecto")} placeholder="Escribí el nombre y elegilo de la lista" autoComplete="off" required {...a11y("proyecto")} />
        <datalist id={id + "lista"}>{proyectos.map((p) => <option key={p.slug} value={`${p.nombre} · ${p.barrio}`} />)}</datalist>
        {ayuda("proyecto")}
        {!err.proyecto && <p className="text-[12px] text-on-surface-variant mt-1">Si no está publicado, escribí el nombre igual.</p>}
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor={id + "presupuesto"} className={lab}>Pauta mensual (USD)<span aria-hidden="true"> *</span></label>
          <input id={id + "presupuesto"} type="number" inputMode="numeric" min={PAUTA_MINIMA} step={50} className={inp("presupuesto")} value={f.presupuesto} onChange={set("presupuesto")} required {...a11y("presupuesto")} aria-describedby={err.presupuesto ? id + "presupuesto-e" : id + "fee"} />
          {ayuda("presupuesto")}
          {!err.presupuesto && <p id={id + "fee"} className="text-[12px] text-on-surface-variant mt-1" aria-live="polite">{Number(f.presupuesto) >= PAUTA_MINIMA ? `Fee ${usd(fee.fee)} · total estimado ${usd(costoPauta(Number(f.presupuesto)).total + fee.fee)}/mes con impuestos de la pauta` : `Mínimo USD ${PAUTA_MINIMA}`}</p>}
        </div>
        {sel("canales", "Canales", CANALES)}
        {sel("objetivo", "Objetivo", OBJETIVOS)}
      </div>
      <div><label htmlFor={id + "material"} className={lab}>Links a material (opcional)</label>
        <textarea id={id + "material"} rows={2} className={inp("material")} value={f.material} onChange={set("material")} placeholder="Carpeta de Drive o WeTransfer con renders, fotos, video y brochure" aria-describedby={id + "mat-h"} />
        <p id={id + "mat-h"} className="text-[12px] text-on-surface-variant mt-1">Pegá uno o más links (https://…). Si todavía no lo tenés, lo pedimos después.</p></div>
      <div><label htmlFor={id + "comentarios"} className={lab}>Comentarios (opcional)</label>
        <textarea id={id + "comentarios"} rows={2} className={inp("comentarios")} value={f.comentarios} onChange={set("comentarios")} /></div>
      <div className="flex gap-3 items-start">
        <input id={id + "terminos"} type="checkbox" className="mt-1 w-5 h-5 accent-[#0C1A36]" checked={f.terminos} onChange={set("terminos")} {...a11y("terminos")} />
        <label htmlFor={id + "terminos"} className="text-[13px] text-on-surface-variant leading-snug">
          Acepto que Departamentos en Pozo actúa como <b>medio publicitario</b> (no intermedia en la venta), que la <b>pauta es prepaga y no es reembolsable una vez invertida</b> en las plataformas, y que el <b>fee de gestión es mensual</b>.<span aria-hidden="true"> *</span>
        </label>
      </div>
      {ayuda("terminos")}
      <div className="hidden" aria-hidden="true"><label>Web<input tabIndex={-1} autoComplete="off" value={f.web} onChange={set("web")} /></label></div>
      <button type="submit" disabled={estado === "enviando"} className="w-full sm:w-auto rounded-lg bg-primary text-on-primary px-6 py-3 text-[15px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold disabled:opacity-60">
        {estado === "enviando" ? "Enviando…" : "Pedir propuesta"}
      </button>
      <p id={id + "st"} role="status" aria-live="polite" className="text-[13px] text-rose-700">
        {estado === "datos" ? "Revisá los campos marcados." : estado === "error" ? "No se pudo enviar. Escribinos a contacto@departamentosenpozo.com.ar" : estado === "espera" ? "Ya recibimos un envío hace instantes. Probá en 30 segundos." : ""}
      </p>
    </form>
  );
}
