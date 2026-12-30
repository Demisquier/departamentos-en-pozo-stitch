"use client";
// Calculadora "¿Está caro este m²?": compara el USD/m² de una unidad contra la mediana en pozo
// del barrio (índice propio). Semáforo + CTA a proyectos del barrio. Eventos GA4: calc_m2_uso / calc_m2_cta.
import { useMemo, useState } from "react";

const ga = (ev, p) => { try { window.gtag && window.gtag("event", ev, p); } catch {} };
const usd = (n) => "USD " + Math.round(n).toLocaleString("es-AR");
const num = (v) => Number(String(v).replace(/[^\d,.]/g, "").replace(/\./g, "").replace(",", ".")) || 0;

export default function CalculadoraM2({ barrios = [], global }) {
  const [slug, setSlug] = useState("");
  const [precio, setPrecio] = useState("");
  const [m2, setM2] = useState("");
  const [enviado, setEnviado] = useState(false);
  const ref = slug === "__total" || !slug ? { label: "CABA y GBA (total)", medM2: global.medM2, p25: global.p25, p75: global.p75, n: global.nM2, slug: null } : barrios.find((b) => b.slug === slug);

  const r = useMemo(() => {
    const p = num(precio), s = num(m2);
    if (!ref || !p || !s || s < 15 || s > 2000) return null;
    const v = p / s;
    const dif = ((v - ref.medM2) / ref.medM2) * 100;
    const nivel = dif <= 0 ? "ok" : dif <= 15 ? "medio" : "alto";
    return { v, dif, nivel };
  }, [precio, m2, ref]);

  const onCalc = (e) => {
    e.preventDefault();
    setEnviado(true);
    if (r) ga("calc_m2_uso", { barrio: ref.slug || "total", usd_m2: Math.round(r.v), diferencia: Math.round(r.dif), nivel: r.nivel });
  };

  const colores = { ok: ["#1F5F3F", "#E8F2EC", "Por debajo de la mediana"], medio: ["#8A5A00", "#FBF1DC", "Algo por encima de la mediana"], alto: ["#8E2A1E", "#F8E5E1", "Bastante por encima de la mediana"] };
  const input = "w-full min-h-[48px] rounded-md border border-outline-variant bg-white px-3 text-[16px] text-primary focus:outline-none focus:border-secondary";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={onCalc} className="rounded-md border border-outline-variant bg-white p-6 space-y-4" aria-label="Calculadora de precio por m²">
        <label className="block">
          <span className="block text-[13px] font-semibold text-primary mb-1.5">Barrio o zona</span>
          <select className={input} value={slug} onChange={(e) => setSlug(e.target.value)}>
            <option value="">CABA y GBA (total)</option>
            {barrios.map((b) => <option key={b.slug} value={b.slug}>{b.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="block text-[13px] font-semibold text-primary mb-1.5">Precio total de la unidad (USD)</span>
          <input className={input} inputMode="numeric" placeholder="Ej: 150000" value={precio} onChange={(e) => setPrecio(e.target.value)} />
        </label>
        <label className="block">
          <span className="block text-[13px] font-semibold text-primary mb-1.5">Superficie (m² totales)</span>
          <input className={input} inputMode="decimal" placeholder="Ej: 52" value={m2} onChange={(e) => setM2(e.target.value)} />
        </label>
        <button type="submit" className="w-full min-h-[48px] rounded-md bg-primary text-on-primary font-semibold tracking-wide">Calcular</button>
        <p className="text-[12px] text-on-surface-variant">Comparamos contra la mediana del precio de lista en pozo. Barrios con 3 o más proyectos con USD/m² publicado.</p>
      </form>

      <div aria-live="polite">
        {enviado && !r && <p className="rounded-md border border-outline-variant p-5 text-on-surface-variant">Completá precio y superficie (entre 15 y 2.000 m²) para ver el resultado.</p>}
        {r && (() => {
          const [fg, bg, txt] = colores[r.nivel];
          const pos = Math.max(0, Math.min(100, ((r.v - ref.medM2 * 0.6) / (ref.medM2 * 0.8)) * 100));
          return (
            <div className="rounded-md border p-6" style={{ borderColor: fg, background: bg }}>
              <p className="text-[12px] uppercase tracking-[0.14em]" style={{ color: fg }}>{txt}</p>
              <p className="font-headline-sm text-[30px] text-primary mt-1">{usd(r.v)}/m²</p>
              <p className="mt-2 text-[15px] text-primary">
                {r.dif <= 0 ? `${Math.abs(r.dif).toFixed(0)}% por debajo` : `${r.dif.toFixed(0)}% por encima`} de la mediana en pozo de {ref.label} ({usd(ref.medM2)}/m², {ref.n} proyectos).
              </p>
              <div className="mt-5" aria-hidden="true">
                <div className="relative h-2 rounded-full" style={{ background: "linear-gradient(90deg,#1F5F3F,#C9A96E 50%,#8E2A1E)" }}>
                  <span className="absolute -top-1.5 h-5 w-1.5 rounded bg-primary" style={{ left: `calc(${pos}% - 3px)` }} />
                  <span className="absolute -top-1 h-4 w-px bg-white" style={{ left: "50%" }} />
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-on-surface-variant"><span>−40%</span><span>Mediana</span><span>+40%</span></div>
              </div>
              {ref.p25 && ref.p75 && <p className="mt-4 text-[13px] text-on-surface-variant">La mitad de los proyectos del barrio cotiza entre {usd(ref.p25)} y {usd(ref.p75)}/m².</p>}
              <p className="mt-3 text-[13px] text-on-surface-variant">{r.nivel === "ok" ? "Buen punto de partida. Igual revisá desarrolladora, plan de pagos y ajuste CAC." : "Puede justificarse por ubicación, amenities o entrega cercana. Pedí el detalle y compará con proyectos similares."}</p>
              <a href={ref.slug ? `/desarrollos-inmobiliarios-en-${ref.slug}/` : "/desarrollos-inmobiliarios/"} onClick={() => ga("calc_m2_cta", { barrio: ref.slug || "total", nivel: r.nivel })}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-5 text-on-primary text-[14px] font-semibold">
                Ver proyectos similares en {ref.slug ? ref.label : "pozo"} <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
              </a>
            </div>
          );
        })()}
        {!enviado && (
          <div className="rounded-md border border-outline-variant bg-surface-container-low p-6">
            <p className="text-[12px] uppercase tracking-[0.14em] text-on-surface-variant">Referencia general</p>
            <p className="font-headline-sm text-[26px] text-primary mt-1">{usd(global.medM2)}/m²</p>
            <p className="mt-2 text-[14px] text-on-surface-variant">Mediana del m² en pozo en CABA y GBA, sobre {global.nM2} proyectos con precio publicado.</p>
          </div>
        )}
      </div>
    </div>
  );
}
