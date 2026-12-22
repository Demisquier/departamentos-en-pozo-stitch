"use client";
// Formulario de contacto de una ficha de Uruguay. Usa el mismo pipeline de leads del sitio
// (/api/lead): el ruteo por slug "uy-<slug>" (data/ruteo-leads.json) lo manda a la desarrolladora.
import { useState } from "react";
import { postLead } from "../../../../lib/leadOnce";
import { track } from "../../../../lib/track";

export default function LeadUY({ slug, nombre, dev }) {
  const [f, setF] = useState({ nombre: "", whatsapp: "", email: "" });
  const [st, setSt] = useState("");
  const ok = (f.email.includes("@") || f.whatsapp.replace(/\D/g, "").length >= 8) && f.nombre.trim().length > 1;
  async function enviar(e) {
    e.preventDefault();
    if (!ok || st === "enviando") return;
    setSt("enviando");
    const sheet = { origen: "Ficha Uruguay", tipo: "contacto", nombre: f.nombre.trim(), whatsapp: f.whatsapp.trim(), email: f.email.trim(),
      proyecto: nombre + " (Uruguay)", proyectoSlug: "uy-" + slug, desarrolladora: dev || "", mensaje: "Consulta por proyecto en Uruguay — " + nombre };
    try { await postLead({ sheet }); setSt("ok"); track("lead", { proyecto: nombre, pais: "UY" }); } catch { setSt("error"); }
  }
  if (st === "ok") return <div className="rounded-xl bg-surface-container-low p-5 text-primary">¡Listo! Le pasamos tu consulta a {dev || "la desarrolladora"}. Te van a contactar por WhatsApp o email.</div>;
  return (
    <form onSubmit={enviar} className="rounded-xl border border-outline-variant p-5 bg-white space-y-3">
      <p className="font-semibold text-primary">Quiero que me contacten por {nombre}</p>
      <input className="w-full border border-outline-variant rounded-lg px-3 py-2" placeholder="Nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
      <input className="w-full border border-outline-variant rounded-lg px-3 py-2" placeholder="WhatsApp (con código de país)" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
      <input className="w-full border border-outline-variant rounded-lg px-3 py-2" placeholder="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <button disabled={!ok || st === "enviando"} className="w-full rounded-lg bg-primary text-on-primary py-3 font-semibold disabled:opacity-50">{st === "enviando" ? "Enviando…" : "Quiero que me contacten"}</button>
      <p className="text-[12px] text-on-surface-variant">Tu consulta va directo a la desarrolladora. No compartimos tus datos con nadie más.</p>
      {st === "error" && <p className="text-[13px] text-red-700">No se pudo enviar. Probá de nuevo o escribinos a contacto@departamentosenpozo.com.ar.</p>}
    </form>
  );
}
