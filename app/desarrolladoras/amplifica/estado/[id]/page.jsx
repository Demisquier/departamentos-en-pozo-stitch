// /desarrolladoras/amplifica/estado/[id]?t=TOKEN — Estado privado de una solicitud de Amplificá.
// Acceso sólo con el token firmado (si no coincide: 404). No indexable. Datos de pago visibles sólo acá.
import { notFound } from "next/navigation";
import Container from "../../../../_ui/Container";
import { tokenOk, leer, PASOS, idxPaso, CONTACTO } from "../../../../../lib/amplificaStore";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Estado de tu solicitud — Amplificá",
  robots: { index: false, follow: false, nocache: true, noarchive: true },
  referrer: "no-referrer",
};
const usd = (v) => "USD " + Number(v || 0).toLocaleString("es-AR");

export default async function EstadoAmplifica({ params, searchParams }) {
  const id = params.id, t = searchParams && searchParams.t;
  if (!tokenOk(id, t)) notFound();
  let o = null;
  try { o = await leer(id); } catch (e) { o = null; }
  const estado = o ? o.estado : "recibida";
  const i = idxPaso(estado);
  const cbu = process.env.AMPLIFICA_CBU_ALIAS, titular = process.env.AMPLIFICA_TITULAR, cuit = process.env.AMPLIFICA_CUIT;
  return (
    <Container as="main" className="py-8 md:py-12 max-w-3xl">
      <p className="text-[12px] uppercase tracking-[0.2em] font-semibold text-[#8a6a22]">Amplificá · solicitud {id}</p>
      <h1 className="text-[28px] md:text-[34px] font-semibold text-[#0C1A36] leading-tight mt-1">{o ? o.proyecto : "Tu solicitud"}</h1>
      {o && <p className="text-[14px] text-slate-600 mt-1">{o.empresa} · {o.canales} · {o.objetivo}</p>}

      <ol className="mt-8 space-y-0" aria-label="Pasos de tu campaña">
        {PASOS.map(([k, label, desc], n) => {
          const hecho = n < i, actual = n === i;
          return (
            <li key={k} aria-current={actual ? "step" : undefined} className="relative pl-10 pb-6 last:pb-0">
              {n < PASOS.length - 1 && <span aria-hidden="true" className={`absolute left-[13px] top-7 bottom-0 w-px ${hecho ? "bg-[#C9A04A]" : "bg-slate-200"}`} />}
              <span aria-hidden="true" className={`absolute left-0 top-0.5 w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${hecho ? "bg-[#C9A04A] text-[#0C1A36]" : actual ? "bg-[#0C1A36] text-white" : "border border-slate-300 text-slate-400"}`}>{hecho ? "✓" : n + 1}</span>
              <p className={`text-[15px] font-semibold ${hecho || actual ? "text-[#0C1A36]" : "text-slate-400"}`}><span className="sr-only">{hecho ? "Completado: " : actual ? "Paso actual: " : "Pendiente: "}</span>{label}</p>
              <p className={`text-[13px] ${actual ? "text-slate-700" : "text-slate-500"}`}>{desc}</p>
            </li>
          );
        })}
      </ol>

      {o && o.total && i >= 1 && (
        <section aria-labelledby="prop" className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
          <h2 id="prop" className="font-semibold text-[18px] text-[#0C1A36]">Propuesta mensual</h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-[15px]">
            <dt className="text-slate-600">Pauta (se invierte en Meta / Google)</dt><dd className="text-right font-semibold">{usd(o.pauta)}</dd>
            <dt className="text-slate-600">Impuestos de plataforma y costos de la pauta</dt><dd className="text-right font-semibold">{usd(Number(o.total) - Number(o.pauta) - Number(o.fee))}</dd>
            <dt className="text-slate-600">Fee de gestión (+ IVA)</dt><dd className="text-right font-semibold">{usd(o.fee)}</dd>
            <dt className="text-[#0C1A36] font-semibold border-t border-slate-200 pt-2">Total a pagar</dt><dd className="text-right font-bold text-[#0C1A36] border-t border-slate-200 pt-2">{usd(o.total)}</dd>
          </dl>
          {i === 1 && (o.mpLink ? (
            <a href={o.mpLink} className="mt-5 inline-block rounded-lg bg-[#0C1A36] text-white px-6 py-3 text-[15px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A04A]">Pagar con MercadoPago</a>
          ) : cbu ? (
            <div className="mt-5 rounded-lg bg-slate-50 border border-slate-200 p-4 text-[14px]">
              <p className="font-semibold text-[#0C1A36]">Pago por transferencia</p>
              <p className="mt-1">CBU / alias: <b className="select-all">{cbu}</b>{titular ? <> · Titular: {titular}</> : null}{cuit ? <> · CUIT {cuit}</> : null}</p>
              <p className="mt-1 text-slate-600">Poné <b>{id}</b> como referencia y mandá el comprobante a <a className="underline" href={`mailto:${CONTACTO}?subject=${encodeURIComponent("Comprobante " + id)}`}>{CONTACTO}</a>.</p>
            </div>
          ) : (
            <p className="mt-5 text-[14px] text-slate-700">Te enviamos los datos de pago por mail. Ante cualquier duda escribinos a <a className="underline" href={`mailto:${CONTACTO}`}>{CONTACTO}</a>.</p>
          ))}
          <p className="mt-4 text-[12px] text-slate-500">La pauta es prepaga: se invierte en las plataformas y no es reembolsable una vez invertida. El fee cubre la gestión mensual. Departamentos en Pozo actúa como medio publicitario: no intermedia en la venta.</p>
        </section>
      )}

      {i >= 1 && i <= 3 && (
        <section aria-labelledby="mat" className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <h2 id="mat" className="font-semibold text-[18px] text-[#0C1A36]">Material para las piezas</h2>
          <p className="text-[14px] text-slate-600 mt-1">Renders o fotos de obra (mínimo 10), un video vertical de 15–30 s, brochure y lista de precios.</p>
          <a className="mt-3 inline-block text-[14px] font-semibold underline text-[#0C1A36]" href={`mailto:${CONTACTO}?subject=${encodeURIComponent("Material " + id)}&body=${encodeURIComponent("Link a la carpeta (Drive / WeTransfer): ")}`}>Mandar link al material →</a>
        </section>
      )}

      {o && o.reporteUrl && <p className="mt-6"><a href={o.reporteUrl} className="rounded-lg bg-[#C9A04A] text-[#0C1A36] px-5 py-2.5 font-semibold inline-block" rel="noopener noreferrer">Ver reporte de la campaña</a></p>}
      {!o && <p className="mt-6 text-[14px] text-slate-600">Recibimos tu solicitud. Te avisamos por mail en cada paso.</p>}
      <p className="mt-10 text-[12px] text-slate-500">Este link es privado: no lo compartas. ¿Dudas? <a className="underline" href={`mailto:${CONTACTO}`}>{CONTACTO}</a></p>
    </Container>
  );
}
