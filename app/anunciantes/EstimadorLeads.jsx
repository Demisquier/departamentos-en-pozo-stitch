"use client";
// Estimador de leads potenciales (orgánico + pauta). Supuestos públicos en lib/amplifica.js. Estimación, no garantía.
import { useState } from "react";
import { estimarPauta, estimarOrganico, CPL_MIN, CPL_MAX, PANEL, ORG_CR } from "../../lib/amplifica";

const n = (v) => Math.round(v || 0).toLocaleString("es-AR");
const u = (v) => (v == null ? "—" : `USD ${Math.round(v).toLocaleString("es-AR")}`);

function Barra({ min, max, tope, label }) {
  const w1 = Math.max(2, (100 * min) / tope), w2 = Math.max(2, (100 * max) / tope);
  return (
    <div>
      <div className="flex justify-between text-[13px] text-on-surface-variant"><span>{label}</span><span className="font-semibold text-primary">{n(min)}–{n(max)}</span></div>
      <div className="relative h-2.5 rounded-full bg-surface-container-low mt-1.5 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-y-0 left-0 rounded-full bg-[#C9A04A]/40" style={{ width: `${w2}%` }} />
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${w1}%` }} />
      </div>
    </div>
  );
}

export default function EstimadorLeads({ conOrganico = true, pautaInicial = 600, titulo = "Estimá tus leads potenciales" }) {
  const [pauta, setPauta] = useState(pautaInicial);
  const [fichas, setFichas] = useState(3);
  const e = estimarPauta(pauta);
  const o = estimarOrganico(fichas);
  const tope = Math.max(10, e.leadsMax + o.contactos);
  return (
    <div className="rounded-2xl border border-outline-variant bg-white p-5 md:p-7">
      <h3 className="font-headline-sm text-[22px] text-primary">{titulo}</h3>
      <p className="text-[13px] text-on-surface-variant mt-1">Mové los valores. Los números se recalculan al instante.</p>
      <div className="grid md:grid-cols-2 gap-6 mt-5">
        <div className="space-y-5">
          <label className="block">
            <span className="flex justify-between text-[13px] font-semibold text-primary"><span>Pauta mensual en Meta y Google</span><span>{u(pauta)}</span></span>
            <input type="range" min={300} max={10000} step={100} value={pauta} onChange={(ev) => setPauta(Number(ev.target.value))} className="w-full mt-2 accent-[#0C1A36]" aria-valuetext={u(pauta)} />
          </label>
          {conOrganico && (
            <label className="block">
              <span className="flex justify-between text-[13px] font-semibold text-primary"><span>Proyectos publicados</span><span>{fichas}</span></span>
              <input type="range" min={1} max={30} step={1} value={fichas} onChange={(ev) => setFichas(Number(ev.target.value))} className="w-full mt-2 accent-[#0C1A36]" aria-valuetext={`${fichas} proyectos`} />
            </label>
          )}
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-surface-container-low p-3"><dt className="text-[11px] uppercase tracking-wide text-on-surface-variant">Pauta</dt><dd className="text-[16px] font-semibold text-primary mt-1">{u(e.pauta)}</dd></div>
            <div className="rounded-lg bg-surface-container-low p-3"><dt className="text-[11px] uppercase tracking-wide text-on-surface-variant">Fee</dt><dd className="text-[16px] font-semibold text-primary mt-1">{u(e.fee)}</dd></div>
            <div className="rounded-lg bg-primary text-white p-3"><dt className="text-[11px] uppercase tracking-wide text-white/70">Total/mes</dt><dd className="text-[16px] font-semibold mt-1">{u(e.total)}</dd></div>
          </dl>
        </div>
        <div aria-live="polite" className="space-y-4">
          <Barra label="Leads por campañas / mes" min={e.leadsMin} max={e.leadsMax} tope={tope} />
          {conOrganico && <Barra label="Contactos orgánicos / mes (promedio del sitio)" min={Math.floor(o.contactos * 0.5)} max={Math.ceil(o.contactos * 1.5)} tope={tope} />}
          <div className="rounded-xl border-l-4 border-[#C9A04A] bg-surface-container-low p-4">
            <p className="text-[13px] text-on-surface-variant">Costo total por lead estimado</p>
            <p className="font-headline-sm text-[26px] text-primary leading-tight">{u(e.costoLeadMin)}–{u(e.costoLeadMax)}</p>
            <p className="text-[12px] text-on-surface-variant mt-1">Incluye pauta + fee.</p>
          </div>
        </div>
      </div>
      <p className="text-[11.5px] text-on-surface-variant mt-5 leading-relaxed"><b>Estimación, no garantía.</b> Campañas: costo por lead de referencia USD {CPL_MIN}–{CPL_MAX} (Meta Ads Argentina, rango conservador). Orgánico: promedio real del sitio en {PANEL.fecha} ({n(PANEL.visitas)} visitas y {n(PANEL.leads + PANEL.wa)} contactos sobre {n(PANEL.fichas)} fichas; {(ORG_CR * 100).toFixed(1).replace(".", ",")}% de las visitas termina en contacto). El resultado real depende del producto, el precio y el material, y se informa en tu reporte.</p>
    </div>
  );
}
