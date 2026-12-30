"use client";
// Calculadora del fee (Campaña / Amplificá). Usa lib/amplifica.js (feeServicio).
import { useState, useId } from "react";
import { feeServicio, costoPauta, PAUTA_MINIMA_TOTAL as PAUTA_MINIMA } from "../../../lib/amplifica";

const usd = (n) => "USD " + Math.round(n).toLocaleString("es-AR");

export default function CalculadoraFee() {
  const id = useId();
  const [v, setV] = useState("1000");
  const inv = Math.max(0, Number(String(v).replace(/[^\d]/g, "")) || 0);
  const { fee, tramo } = feeServicio(inv);
  const cp = costoPauta(inv);
  const bajo = inv > 0 && inv < PAUTA_MINIMA;
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-low p-5">
      <label htmlFor={id} className="block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1">Inversión mensual en pauta (USD)</label>
      <input id={id} inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} className="w-full sm:w-60 rounded-lg border border-outline-variant bg-white px-3 py-2.5 text-[18px] font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4" aria-live="polite">
        <div><p className="text-[12px] text-on-surface-variant">Pauta (a Meta/Google)</p><p className="text-[18px] font-bold text-primary">{usd(inv)}</p></div>
        <div><p className="text-[12px] text-on-surface-variant">Impuestos de plataforma y costos (est.)</p><p className="text-[18px] font-bold text-primary">{usd(cp.impuestos)}</p></div>
        <div><p className="text-[12px] text-on-surface-variant">Nuestro fee</p><p className="text-[18px] font-bold text-[#8a6a22]">{usd(fee)}</p><p className="text-[11.5px] text-on-surface-variant">{tramo}</p></div>
        <div><p className="text-[12px] text-on-surface-variant">Total mensual</p><p className="text-[18px] font-bold text-primary">{usd(cp.total + fee)}</p><p className="text-[11.5px] text-on-surface-variant">+ IVA del fee</p></div>
      </div>
      {bajo && <p className="text-[13px] text-red-700 mt-3">La pauta mínima es {usd(PAUTA_MINIMA)}/mes.</p>}
    </div>
  );
}
