"use client";
// Acciones del panel privado: pedir corrección de una ficha y confirmar datos (insignia "Datos verificados").
import { useState, useId } from "react";

const CAMPOS = ["Precio desde", "Fecha de entrega", "Tipologías / ambientes", "Dirección", "Fotos", "Amenities", "Contacto (mail / WhatsApp)", "Etapa (pozo / obra / terminado)", "Dar de baja la ficha", "Otro"];

export default function Acciones({ empresa, t, nombre, fichas, verificada }) {
  const ids = { p: useId(), c: useId(), v: useId(), e: useId() };
  const [f, setF] = useState({ slug: fichas[0]?.slug || "", campo: CAMPOS[0], valor: "", email: "" });
  const [estado, setEstado] = useState("");
  const [vEstado, setVEstado] = useState("");
  const enviar = async (body, setter) => {
    setter("enviando");
    try {
      const r = await fetch("/api/panel/correccion/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ empresa, t, nombre, ...body }) });
      setter(r.ok ? "ok" : "error");
    } catch (e) { setter("error"); }
  };
  const proyecto = fichas.find((x) => x.slug === f.slug)?.nombre || "";
  const lab = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1";
  const inp = "w-full rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold";
  return (
    <div className="grid md:grid-cols-2 gap-5 my-8">
      <section aria-labelledby="corr-t" className="rounded-xl border border-outline-variant p-5 bg-surface">
        <h2 id="corr-t" className="font-semibold text-primary text-[18px]">Corregir o actualizar una ficha</h2>
        <p className="text-[13px] text-on-surface-variant mt-1 mb-4">Lo revisamos contra tu web oficial y lo aplicamos en 48 h hábiles.</p>
        <form onSubmit={(e) => { e.preventDefault(); enviar({ tipo: "correccion", slug: f.slug, proyecto, campo: f.campo, valor: f.valor, email: f.email }, setEstado); }} className="space-y-3">
          <div><label htmlFor={ids.p} className={lab}>Proyecto</label>
            <select id={ids.p} className={inp} value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })}>{fichas.map((x) => <option key={x.slug} value={x.slug}>{x.nombre}{x.barrio ? " · " + x.barrio : ""}</option>)}</select></div>
          <div><label htmlFor={ids.c} className={lab}>Qué hay que cambiar</label>
            <select id={ids.c} className={inp} value={f.campo} onChange={(e) => setF({ ...f, campo: e.target.value })}>{CAMPOS.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label htmlFor={ids.v} className={lab}>Dato correcto</label>
            <textarea id={ids.v} required rows={3} className={inp} value={f.valor} onChange={(e) => setF({ ...f, valor: e.target.value })} placeholder="Ej.: precio desde USD 128.000 · entrega marzo 2028 · link a fotos" /></div>
          <div><label htmlFor={ids.e} className={lab}>Tu mail</label>
            <input id={ids.e} type="email" required className={inp} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></div>
          <button type="submit" disabled={estado === "enviando"} className="rounded-lg bg-primary text-on-primary px-4 py-2.5 text-[14px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold disabled:opacity-60">{estado === "enviando" ? "Enviando…" : "Enviar corrección"}</button>
          <p role="status" aria-live="polite" className="text-[13px]">{estado === "ok" ? "¡Listo! Recibimos el pedido." : estado === "error" ? "No se pudo enviar. Escribinos a contacto@departamentosenpozo.com.ar" : ""}</p>
        </form>
      </section>
      <section aria-labelledby="verif-t" className="rounded-xl border border-emerald-300 p-5 bg-emerald-50/50">
        <h2 id="verif-t" className="font-semibold text-primary text-[18px]">Insignia “Datos verificados”</h2>
        <p className="text-[14px] text-on-surface-variant mt-1">Si los datos de tus {fichas.length} fichas son correctos, confirmalo y tus proyectos muestran la insignia <b>Datos verificados por {nombre}</b> durante 6 meses. Genera más confianza y más consultas.</p>
        {verificada ? (
          <p className="mt-4 text-[14px] font-semibold text-emerald-800">✓ Verificado el {verificada}. Vence a los 6 meses.</p>
        ) : (
          <>
            <button type="button" disabled={vEstado === "enviando" || vEstado === "ok"} onClick={() => enviar({ tipo: "verificacion", slugs: fichas.map((x) => x.slug), email: f.email }, setVEstado)}
              className="mt-4 rounded-lg bg-emerald-700 text-white px-4 py-2.5 text-[14px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold disabled:opacity-60">Confirmo que mis datos están correctos</button>
            <p role="status" aria-live="polite" className="text-[13px] mt-2">{vEstado === "ok" ? "¡Gracias! Activamos la insignia en 48 h hábiles." : vEstado === "error" ? "No se pudo enviar. Probá de nuevo." : ""}</p>
          </>
        )}
      </section>
    </div>
  );
}
