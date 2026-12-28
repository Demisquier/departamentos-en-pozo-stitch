"use client";
// "Quiero aparecer / destacar mi empresa" — envía a /api/directorio/ (llega solo a contacto@).
import { useState, useId } from "react";

export default function FormDirectorio({ rubro = "", rubros = [] }) {
  const id = useId();
  const [f, setF] = useState({ empresa: "", rubro: rubro || "", nombre: "", email: "", whatsapp: "", web: "", zona: "", interes: "Aparecer en el directorio", comentarios: "", hp: "" });
  const [st, setSt] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const enviar = async (e) => {
    e.preventDefault();
    if (!f.empresa || !f.nombre || (!f.email && !f.whatsapp)) { setSt("datos"); return; }
    setSt("enviando");
    try {
      const r = await fetch("/api/directorio/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      setSt(r.ok ? "ok" : r.status === 429 ? "espera" : "error");
      if (r.ok && typeof window !== "undefined" && window.gtag) window.gtag("event", "directorio_solicitud", { rubro: f.rubro, interes: f.interes });
    } catch { setSt("error"); }
  };
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  const campo = (k, label, props = {}) => <div><label htmlFor={id + k} className={lab}>{label}</label><input id={id + k} className={inp} value={f[k]} onChange={set(k)} {...props} /></div>;
  if (st === "ok") return (
    <div role="status" aria-live="polite" className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-center">
      <p className="font-semibold text-primary text-[18px]">¡Recibimos tu solicitud!</p>
      <p className="text-on-surface-variant text-[14px] mt-1">La revisamos y te escribimos en 48 h hábiles.</p>
    </div>
  );
  return (
    <form onSubmit={enviar} className="grid sm:grid-cols-2 gap-4" noValidate>
      {campo("empresa", "Empresa *", { required: true, autoComplete: "organization" })}
      <div><label htmlFor={id + "rubro"} className={lab}>Rubro</label>
        <select id={id + "rubro"} className={inp} value={f.rubro} onChange={set("rubro")}>
          <option value="">Elegí un rubro</option>
          {rubros.map((r) => <option key={r.slug} value={r.slug}>{r.nombre}</option>)}
        </select></div>
      {campo("web", "Web", { type: "url", placeholder: "https://" })}
      {campo("zona", "Zona donde trabajás", { placeholder: "Ej.: CABA, zona norte" })}
      {campo("nombre", "Tu nombre *", { required: true, autoComplete: "name" })}
      {campo("email", "Email", { type: "email", autoComplete: "email" })}
      {campo("whatsapp", "WhatsApp", { type: "tel", autoComplete: "tel" })}
      <div><label htmlFor={id + "interes"} className={lab}>Me interesa</label>
        <select id={id + "interes"} className={inp} value={f.interes} onChange={set("interes")}>
          {["Aparecer en el directorio", "Destacar mi empresa (espacio patrocinado)", "Corregir mis datos"].map((o) => <option key={o}>{o}</option>)}
        </select></div>
      <div className="sm:col-span-2"><label htmlFor={id + "c"} className={lab}>Comentarios</label>
        <textarea id={id + "c"} rows={3} className={inp} value={f.comentarios} onChange={set("comentarios")} placeholder="Servicios, proyectos, lo que quieras contarnos" /></div>
      <div className="hidden" aria-hidden="true"><label>Sitio<input tabIndex={-1} autoComplete="off" value={f.hp} onChange={set("hp")} /></label></div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={st === "enviando"} className="w-full sm:w-auto rounded-lg bg-[#0C1A36] text-white px-6 py-3 font-semibold disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A04A]">{st === "enviando" ? "Enviando…" : "Enviar solicitud"}</button>
        <p role="status" aria-live="polite" className="text-[13px] mt-2 text-red-700">
          {st === "datos" ? "Completá empresa, nombre y un email o WhatsApp." : st === "espera" ? "Esperá unos segundos y volvé a intentar." : st === "error" ? "No pudimos enviar. Escribinos a contacto@departamentosenpozo.com.ar." : ""}
        </p>
      </div>
    </form>
  );
}
