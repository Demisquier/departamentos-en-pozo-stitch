"use client";
// Estimador de exposición pagada para planes del directorio. CPM de referencia (estimado); el real se informa.
import { useState } from "react";
import { estimarExposicion, CPM } from "../../../lib/amplifica";

const n = (v) => Math.round(v || 0).toLocaleString("es-AR");

export default function EstimadorExposicion() {
  const [pauta, setPauta] = useState(30);
  const [canal, setCanal] = useState("meta");
  const e = estimarExposicion(pauta, canal);
  const clicsMin = Math.round(e.impMin * 0.008), clicsMax = Math.round(e.impMax * 0.015);
  return (
    <div className="rounded-2xl border border-outline-variant bg-white p-5 md:p-7">
      <h3 className="font-headline-sm text-[22px] text-primary">Exposición garantizada por la campaña</h3>
      <div className="grid md:grid-cols-2 gap-6 mt-5">
        <div className="space-y-5">
          <label className="block">
            <span className="flex justify-between text-[13px] font-semibold text-primary"><span>Pauta mensual incluida o adicional</span><span>USD {pauta}</span></span>
            <input type="range" min={10} max={600} step={10} value={pauta} onChange={(ev) => setPauta(Number(ev.target.value))} className="w-full mt-2 accent-[#0C1A36]" aria-valuetext={`USD ${pauta}`} />
          </label>
          <fieldset>
            <legend className="text-[13px] font-semibold text-primary mb-2">Canal</legend>
            <div className="flex gap-2">
              {[["meta", "Meta (Facebook/Instagram)"], ["linkedin", "LinkedIn"]].map(([k, l]) => (
                <label key={k} className={`cursor-pointer rounded-full border px-4 py-2 text-[13px] ${canal === k ? "bg-primary text-white border-primary" : "border-outline-variant text-primary"}`}>
                  <input type="radio" name="canal" value={k} checked={canal === k} onChange={() => setCanal(k)} className="sr-only" />{l}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <dl aria-live="polite" className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-surface-container-low p-4"><dt className="text-[12px] text-on-surface-variant">Impresiones / mes</dt><dd className="font-headline-sm text-[24px] text-primary mt-1">{n(e.impMin)}–{n(e.impMax)}</dd></div>
          <div className="rounded-xl bg-surface-container-low p-4"><dt className="text-[12px] text-on-surface-variant">Visitas a tu perfil / mes</dt><dd className="font-headline-sm text-[24px] text-primary mt-1">{n(clicsMin)}–{n(clicsMax)}</dd></div>
          <p className="col-span-2 text-[12.5px] text-on-surface-variant">Segmentado a desarrolladoras, constructoras y profesionales del sector en CABA y GBA.</p>
        </dl>
      </div>
      <p className="text-[11.5px] text-on-surface-variant mt-5"><b>Estimación, no garantía.</b> CPM de referencia: Meta USD {CPM.meta[0]}–{CPM.meta[1]}, LinkedIn USD {CPM.linkedin[0]}–{CPM.linkedin[1]} cada 1.000 impresiones; tasa de clic 0,8–1,5%. Te informamos los números reales cada mes.</p>
    </div>
  );
}
