// Diagrama del flujo de Amplificá con tiempos por paso. Horizontal en desktop, vertical en mobile.
export const PASOS_FLUJO = [
  ["edit_note", "Solicitud", "Completás proyecto, pauta y objetivo. Recibís un link privado de seguimiento.", "Día 0"],
  ["request_quote", "Propuesta", "Te mandamos audiencias, keywords, creatividades sugeridas y el total a pagar.", "24–48 h hábiles"],
  ["payments", "Pago", "Pauta + fee por adelantado. MercadoPago se acredita al instante; transferencia, en 24 h.", "Mismo día"],
  ["photo_library", "Material", "Renders, fotos, video vertical y brochure. Si falta algo, lo armamos con la ficha.", "1–3 días"],
  ["rocket_launch", "Campaña activa", "Publicamos en Meta y Google desde nuestra cuenta. Los leads te llegan directo con su origen.", "48 h desde el material"],
  ["monitoring", "Reporte", "Resumen semanal y reporte mensual con costo por lead y calidad.", "Semanal · mensual"],
  ["tune", "Optimización", "Pausamos lo caro y movemos presupuesto a lo que convierte. Aprendizaje de 2–3 semanas.", "Cada semana"],
];

export default function FlujoAmplifica() {
  return (
    <ol className="relative grid gap-0 md:grid-cols-7 md:gap-3">
      {PASOS_FLUJO.map(([ic, t, d, tiempo], i) => (
        <li key={t} className="relative flex md:flex-col gap-4 md:gap-3 pb-8 md:pb-0">
          {i < PASOS_FLUJO.length - 1 && <span aria-hidden="true" className="absolute left-[19px] top-10 bottom-0 w-px bg-outline-variant md:left-auto md:top-[19px] md:right-[-12px] md:bottom-auto md:h-px md:w-[calc(100%-28px)] md:translate-x-[calc(100%-16px)]" />}
          <span className={`relative z-10 shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${i === 4 ? "bg-primary text-white" : "bg-white border border-[#C9A04A] text-[#8a6a22]"}`}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{ic}</span>
          </span>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-[#8a6a22] font-semibold"><span className="sr-only">Paso {i + 1}, </span>{tiempo}</p>
            <p className="font-semibold text-primary text-[15px] mt-0.5">{t}</p>
            <p className="text-[13px] text-on-surface-variant mt-1 leading-snug">{d}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
