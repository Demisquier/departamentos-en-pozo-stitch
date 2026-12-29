// app/asesor-ia/page.jsx — Asesor IA (chat GPT real, env-gated). Noindex por ahora (beta).
import { SITE } from "../../lib/wp";
import AsesorIA from "./AsesorIA";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Asesor IA · Departamentos en Pozo",
  description: "Consultá con nuestro asesor de inversión en pozo asistido por IA: te orienta sobre proyectos, barrios y riesgos, con datos de nuestro catálogo independiente.",
  alternates: { canonical: `${SITE}/asesor-ia/` },
  robots: { index: false, follow: false },
};

export default function AsesorIAPage() {
  return (
    <div className="py-3 md:py-12 px-4">
      <div className="max-w-xl mx-auto mb-3 md:mb-8">
        <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Asesor IA · Beta</p>
        <h1 className="ds-title mt-3 !text-[28px] md:!text-[40px]">Preguntale a nuestro asesor</h1>
        <p className="ds-lead mt-3 hidden sm:block">
          Proyectos, barrios, precios o riesgos del pozo. Respuestas basadas en nuestro catálogo independiente — no somos comercial de las desarrolladoras.
        </p>
      </div>
      <div className="max-w-xl mx-auto h-[calc(100dvh-210px)] min-h-[440px] md:h-[70vh] md:min-h-[520px]">
        <AsesorIA />
      </div>
      <p className="text-[12px] text-on-surface-variant mt-6 max-w-xl mx-auto leading-relaxed">
        Las respuestas son orientativas y pueden contener errores. No constituyen asesoramiento financiero. Verificá siempre precio, forma de pago y avance de obra en la ficha del proyecto.
      </p>
    </div>
  );
}
