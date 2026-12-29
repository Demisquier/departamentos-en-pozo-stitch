"use client";
// Formulario corto para desarrolladoras: "Avisame cuando haya terrenos en X" o consulta por un
// terreno puntual (tipo="consulta" + slug). Envía a /api/terrenos/: la consulta va a la inmobiliaria que
// publica el terreno (bcc contacto@); el aviso queda en contacto@.
import { useState, useId } from "react";

export default function FormAvisoTerreno({ tipo = "aviso", slug = "", titulo = "", empresaDestino = "", zonaInicial = "", m2Inicial = "", boton = "" }) {
  const id = useId();
  const [f, setF] = useState({ empresa: "", nombre: "", email: "", whatsapp: "", zonaBuscada: zonaInicial, m2Buscados: m2Inicial, comentarios: "", web: "" });
  const [st, setSt] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const enviar = async (e) => {
    e.preventDefault();
    if (!f.nombre || (!f.email && !f.whatsapp)) { setSt("datos"); return; }
    setSt("enviando");
    try {
      const r = await fetch("/api/terrenos/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, tipo, slug, titulo }) });
      setSt(r.ok ? "ok" : r.status === 429 ? "espera" : "error");
      if (r.ok && typeof window !== "undefined" && window.gtag) window.gtag("event", tipo === "consulta" ? "terreno_consulta" : "terreno_aviso", { slug });
    } catch { setSt("error"); }
  };
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  const campo = (k, label, props = {}) => <div><label htmlFor={id + k} className={lab}>{label}</label><input id={id + k} className={inp} value={f[k]} onChange={set(k)} {...props} /></div>;
  if (st === "ok") return (
    <div role="status" aria-live="polite" className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-center">
      <p className="font-semibold text-primary">{tipo === "consulta" ? "¡Recibimos tu consulta!" : "¡Listo! Te avisamos cuando haya terrenos así."}</p>
      <p className="text-on-surface-variant text-[14px] mt-1">{tipo === "consulta" ? (empresaDestino ? `Se la enviamos a ${empresaDestino}, que publica el terreno; te van a escribir directo.` : "Te escribimos en 48 h hábiles.") : "Solo te escribimos cuando entre un terreno que coincida."}</p>
    </div>
  );
  return (
    <form onSubmit={enviar} className="grid sm:grid-cols-2 gap-3" noValidate>
      {campo("empresa", "Desarrolladora / empresa", { autoComplete: "organization" })}
      {campo("nombre", "Tu nombre *", { required: true, autoComplete: "name" })}
      {campo("email", "Email", { type: "email", autoComplete: "email" })}
      {campo("whatsapp", "WhatsApp", { type: "tel", autoComplete: "tel" })}
      {tipo !== "consulta" && campo("zonaBuscada", "Zona o barrios buscados", { placeholder: "Ej.: Villa Urquiza, Saavedra" })}
      {tipo !== "consulta" && campo("m2Buscados", "Superficie buscada (m²)", { placeholder: "Ej.: 300 a 600" })}
      <div className="sm:col-span-2"><label htmlFor={id + "c"} className={lab}>Comentarios</label><textarea id={id + "c"} rows={2} className={inp} value={f.comentarios} onChange={set("comentarios")} /></div>
      <div className="hidden" aria-hidden="true"><label>Web<input tabIndex={-1} autoComplete="off" value={f.web} onChange={set("web")} /></label></div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={st === "enviando"} className="w-full rounded-lg bg-[#0C1A36] text-white px-6 py-3 font-semibold disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A04A]">{st === "enviando" ? "Enviando…" : boton || (tipo === "consulta" ? "Consultar por este terreno" : "Avisame")}</button>
        <p role="status" aria-live="polite" className="text-[13px] mt-2 text-red-700">{st === "datos" ? "Dejanos tu nombre y un email o WhatsApp." : st === "espera" ? "Esperá unos segundos y volvé a intentar." : st === "error" ? "No pudimos enviar. Escribinos a contacto@departamentosenpozo.com.ar." : ""}</p>
      </div>
    </form>
  );
}
