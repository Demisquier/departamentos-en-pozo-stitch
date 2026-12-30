// Tarjetas de planes: servicio + pauta. Si pautaAparte, la pauta se paga aparte, prepaga y a costo.
const u = (v) => `USD ${Number(v).toLocaleString("es-AR")}`;

export default function Planes({ planes, destacado, ctaHref = "#contacto", nota }) {
  return (
    <div>
      <div className={`grid md:grid-cols-2 ${planes.length > 3 ? "xl:grid-cols-4" : "lg:grid-cols-3"} gap-5`}>
        {planes.map((p) => {
          const top = p.id === destacado;
          const fee = p.precio ? (p.pautaAparte ? p.precio : p.precio - p.pauta) : null;
          return (
            <article key={p.id} className={`relative rounded-2xl p-6 flex flex-col ${top ? "bg-primary text-white" : "bg-white border border-outline-variant"}`}>
              {top && <span className="absolute -top-3 left-6 rounded-full bg-[#C9A04A] text-[#0C1A36] text-[11px] font-semibold uppercase tracking-wide px-3 py-1">Recomendado</span>}
              <h3 className={`font-headline-sm text-[22px] ${top ? "text-white" : "text-primary"}`}>{p.nombre}</h3>
              <p className={`mt-2 text-[28px] font-semibold leading-none ${top ? "text-white" : "text-primary"}`}>
                {p.precio === 0 ? "Gratis" : p.precio ? <>{u(p.precio)}<span className={`text-[13px] font-normal ${top ? "text-white/70" : "text-on-surface-variant"}`}> /mes{p.unidad ? ` ${p.unidad}` : ""}</span></> : <span className="text-[20px]">Pauta desde {u(p.pauta)} + fee</span>}
              </p>
              {p.fundador ? <p className={`mt-2 text-[12.5px] ${top ? "text-[#E6C77E]" : "text-[#8a6a22]"}`}>Precio fundador {u(p.fundador)} con 3 meses</p> : null}
              {p.pautaAparte && p.precio ? (
                <p className={`mt-4 text-[12.5px] ${top ? "text-white/80" : "text-on-surface-variant"}`}>+ pauta desde <b className={top ? "text-[#E6C77E]" : "text-[#8a6a22]"}>{u(p.pauta)}/mes</b>, aparte: va 100% a Meta/Google, se paga por adelantado y a costo.</p>
              ) : p.pauta > 0 && p.precio ? (
                <div className="mt-4">
                  <div className="flex h-2 rounded-full overflow-hidden" aria-hidden="true">
                    <div style={{ width: `${(100 * fee) / p.precio}%` }} className={top ? "bg-white/40" : "bg-primary/25"} />
                    <div style={{ width: `${(100 * p.pauta) / p.precio}%` }} className="bg-[#C9A04A]" />
                  </div>
                  <p className={`text-[12px] mt-1.5 ${top ? "text-white/75" : "text-on-surface-variant"}`}>{u(fee)} servicio · <b className={top ? "text-[#E6C77E]" : "text-[#8a6a22]"}>{u(p.pauta)} van a campaña</b></p>
                </div>
              ) : null}
              <ul className={`mt-5 space-y-2 text-[14px] flex-1 ${top ? "text-white/90" : "text-on-surface-variant"}`}>
                {p.incluye.map((i) => <li key={i} className="flex gap-2"><span aria-hidden="true" className="text-[#C9A04A]">—</span><span>{i}</span></li>)}
              </ul>
              <p className={`mt-5 pt-4 border-t text-[13.5px] ${top ? "border-white/20 text-white" : "border-outline-variant text-primary"}`}><span className="uppercase text-[11px] tracking-wide font-semibold block mb-1 opacity-70">Qué lográs</span>{p.logras}</p>
              <a href={ctaHref} className={`mt-5 text-center rounded-lg px-4 py-2.5 text-[14px] font-semibold focus:outline-none focus-visible:ring-2 ${top ? "bg-[#C9A04A] text-[#0C1A36]" : "border border-primary text-primary"}`}>{p.precio === 0 ? "Empezar gratis" : "Quiero este plan"}</a>
            </article>
          );
        })}
      </div>
      {nota && <p className="text-[13px] text-on-surface-variant mt-4">{nota}</p>}
      <p className="text-[12px] text-on-surface-variant mt-2">Precios en USD + IVA. Transferencia sin recargo; MercadoPago +8%. La pauta lleva los impuestos que cobra la plataforma (a costo) y un 6% de costos impositivos y bancarios.</p>
    </div>
  );
}
