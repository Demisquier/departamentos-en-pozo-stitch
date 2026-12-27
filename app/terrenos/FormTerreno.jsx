"use client";
// Formulario "Ofrecé tu terreno". Envía a /api/terrenos/ (solo llega a contacto@).
import { useState, useId } from "react";

export default function FormTerreno() {
  const id = useId();
  const [f, setF] = useState({ direccion: "", barrio: "", m2: "", zonificacion: "", precio: "", rol: "Propietario", nombre: "", email: "", whatsapp: "", comentarios: "", web: "" });
  const [estado, setEstado] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const enviar = async (e) => {
    e.preventDefault();
    if (!f.email && !f.whatsapp) { setEstado("contacto"); return; }
    setEstado("enviando");
    try {
      const origen = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("utm_source") || "web") : "web";
      const r = await fetch("/api/terrenos/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, origen }) });
      setEstado(r.ok ? "ok" : r.status === 429 ? "espera" : "error");
      if (r.ok && typeof window !== "undefined" && window.gtag) window.gtag("event", "terreno_ofrecido", { barrio: f.barrio });
    } catch (err) { setEstado("error"); }
  };
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  const campo = (k, label, props = {}) => (
    <div><label htmlFor={id + k} className={lab}>{label}</label><input id={id + k} className={inp} value={f[k]} onChange={set(k)} {...props} /></div>
  );
  if (estado === "ok") return (
    <div role="status" aria-live="polite" className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-center">
      <p className="font-semibold text-primary text-[18px]">¡Recibimos los datos de tu terreno!</p>
      <p className="text-on-surface-variant text-[14px] mt-1">Lo revisamos y te contactamos en 48 h hábiles. No compartimos tus datos con ninguna desarrolladora sin tu OK.</p>
    </div>
  );
  return (
    <form onSubmit={enviar} className="grid sm:grid-cols-2 gap-4" noValidate>
      <div className="sm:col-span-2">{campo("direccion", "Dirección del terreno *", { required: true, placeholder: "Calle y altura (o esquina)" })}</div>
      {campo("barrio", "Barrio / localidad *", { required: true, placeholder: "Ej.: Villa Urquiza, Vicente López" })}
      {campo("m2", "Superficie del lote (m²)", { inputMode: "numeric", placeholder: "Ej.: 8,66 x 30 = 260" })}
      {campo("zonificacion", "Zonificación / FOT (si lo sabés)", { placeholder: "Ej.: USAM, USAA, corredor" })}
      {campo("precio", "Precio pretendido (USD)", { placeholder: "Opcional" })}
      <div><label htmlFor={id + "rol"} className={lab}>Sos…</label>
        <select id={id + "rol"} className={inp} value={f.rol} onChange={set("rol")}>{["Propietario", "Heredero / sucesión", "Inmobiliaria / corredor", "Otro"].map((o) => <option key={o}>{o}</option>)}</select></div>
      {campo("nombre", "Nombre *", { required: true, autoComplete: "name" })}
      {campo("email", "Email", { type: "email", autoComplete: "email" })}
      {campo("whatsapp", "WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "+54 9 11 …" })}
      <div className="sm:col-span-2"><label htmlFor={id + "comentarios"} className={lab}>Comentarios</label>
        <textarea id={id + "comentarios"} rows={3} className={inp} value={f.comentarios} onChange={set("comentarios")} placeholder="Construcción existente, si aceptás canje por m², plazos…" /></div>
      <div className="hidden" aria-hidden="true"><label>Web<input tabIndex={-1} autoComplete="off" value={f.web} onChange={set("web")} /></label></div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={estado === "enviando"} className="w-full sm:w-auto rounded-lg bg-[#0C1A36] text-white px-6 py-3 font-semibold disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A04A]">
          {estado === "enviando" ? "Enviando…" : "Enviar datos del terreno"}
        </button>
        <p role="status" aria-live="polite" className="text-[13px] mt-2 text-red-700">
          {estado === "contacto" ? "Dejanos un email o un WhatsApp para contactarte." : estado === "espera" ? "Esperá unos segundos y volvé a intentar." : estado === "error" ? "No pudimos enviar. Escribinos a contacto@departamentosenpozo.com.ar." : ""}
        </p>
        <p className="text-[11px] text-on-surface-variant mt-1">Tus datos llegan solo a Departamentos en Pozo. Ver <a href="/politica-de-privacidad/" className="underline">política de privacidad</a>.</p>
      </div>
    </form>
  );
}
