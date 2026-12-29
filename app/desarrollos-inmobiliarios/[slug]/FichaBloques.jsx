// FichaBloques.jsx — Bloques compartidos de la ficha de proyecto (server components).
// Los usan la ficha argentina (/desarrollos-inmobiliarios/[slug]/) y la de Uruguay
// (/uruguay/proyecto/[slug]/) para que ambas tengan EXACTAMENTE el mismo diseño, orden y
// contenido. Cada bloque tiene un id estable (ficha-*) y se oculta solo si no hay datos.
import Link from "next/link";
import CTAContextual from "./CTAContextual";

const ETAPAS = ["En pozo", "En construcción", "Terminado"];

export function EtapaStepper({ etapaIdx = 0 }) {
  return (
    <div id="ficha-etapa" className="flex items-center gap-0 mt-5 max-w-md" aria-label={`Etapa: ${ETAPAS[etapaIdx]}`}>
      {ETAPAS.map((label, i) => (
        <div key={label} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[13px] ${i <= etapaIdx ? "bg-link-gold text-primary" : "bg-surface-container-high text-on-surface-variant"}`}>
              {i < etapaIdx ? <span className="material-symbols-outlined text-[15px]">check</span> : i + 1}
            </span>
            <span className={`text-[12px] whitespace-nowrap ${i === etapaIdx ? "text-primary font-medium" : "text-on-surface-variant"}`}>{label}</span>
          </div>
          {i < 2 && <span className={`h-px flex-1 mx-1 -mt-4 ${i < etapaIdx ? "bg-link-gold" : "bg-outline-variant"}`} />}
        </div>
      ))}
    </div>
  );
}

export function ResumenChips({ items = [] }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4">
      {items.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-link-gold" aria-hidden="true">{r.icon}</span>
          <span className="text-body-md text-primary font-medium">{r.label}</span>
          {i < items.length - 1 && <span className="text-outline-variant ml-3 hidden sm:inline" aria-hidden="true">|</span>}
        </div>
      ))}
    </div>
  );
}

// Precio en el encabezado: en desktop lo muestra el sidebar fijo; acá solo mobile/tablet.
export function PrecioHero({ precioHeroLabel, cuotaEstim, refM2Label, badge = null }) {
  return (
    <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-4 lg:hidden">
      <div>
        <span className="ds-stat__label">Precio</span>
        <span id="precio-hero" className="block mt-1.5 font-headline-md text-[28px] leading-none text-primary">{precioHeroLabel}</span>
      </div>
      {cuotaEstim ? (
        <div>
          <span className="ds-stat__label">Cuota estimada</span>
          <span className="block mt-1.5 font-headline-sm text-[20px] leading-none text-primary">≈ {String(cuotaEstim)}</span>
        </div>
      ) : null}
      {refM2Label ? (
        <div>
          <span className="ds-stat__label">Valor de referencia</span>
          <span className="block mt-1.5 font-headline-sm text-[20px] leading-none text-primary">{refM2Label}</span>
        </div>
      ) : null}
      {badge}
    </div>
  );
}

export function VeredictoFicha({ veredicto, nombre, slug, barrio, precio }) {
  if (!veredicto) return null;
  return (
    <div id="ficha-veredicto" className="mb-12 rounded-md border border-outline-variant border-l-2 border-l-gold bg-white p-6 md:p-8">
      <h2 className="ds-h2 mb-3 flex items-center gap-2">
        <span className="material-symbols-outlined text-link-gold">rate_review</span> Veredicto del analista
      </h2>
      <p className="text-body-md text-on-surface-variant leading-relaxed">
        <strong className="text-primary">Para quién:</strong> {veredicto.para[0]}{veredicto.para[1] ? ` y ${veredicto.para[1]}` : ""}.{" "}
        {veredicto.fuerte.length ? <><strong className="text-primary">A favor:</strong> {veredicto.fuerte[0]}. </> : null}
        <strong className="text-primary">A verificar:</strong> {veredicto.verificar[0]}.
      </p>
      <p className="text-[12px] text-on-surface-variant mt-3">
        Síntesis editorial independiente sobre datos propios; no es asesoramiento financiero. — Equipo Departamentos en Pozo
      </p>
      <div className="mt-3">
        <CTAContextual nombre={nombre} slug={slug} barrio={barrio} precio={precio} pedido={`una opinión honesta sobre si ${nombre} conviene para mi caso`} label="Consultar con un asesor" icon="forum" />
      </div>
    </div>
  );
}

// grupos: [{ titulo, icon, filas: [[k, v, href?]] }]
export function DatosGrupos({ grupos = [], obraPct = null }) {
  const gs = grupos.filter((g) => g && g.filas && g.filas.length);
  if (!gs.length && obraPct == null) return null;
  return (
    <div id="ficha-datos" className="mb-14 scroll-mt-24">
      <h2 className="ds-h2 mb-4">Datos y características</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {gs.map((g) => (
          <div key={g.titulo} className="border border-outline-variant rounded-xl p-5 min-w-0">
            <h3 className="font-label-caps text-label-caps text-primary mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-link-gold" aria-hidden="true">{g.icon}</span> {g.titulo}
            </h3>
            <dl className="space-y-2">
              {g.filas.map(([k, v, href]) => (
                <div key={k} className="flex justify-between gap-4 text-[14px]">
                  <dt className="text-on-surface-variant shrink-0">{k}</dt>
                  <dd className="text-primary font-medium text-right [overflow-wrap:anywhere]">
                    {href ? <Link href={href} className="text-secondary underline underline-offset-2 hover:text-primary">{v}</Link> : v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
        {obraPct != null && (
          <div className="border border-outline-variant rounded-xl p-5">
            <h3 className="font-label-caps text-label-caps text-primary mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-link-gold" aria-hidden="true">construction</span> Avance de obra
            </h3>
            <div className="flex justify-between items-baseline mb-2">
              <span className="text-[14px] text-on-surface-variant">Progreso</span>
              <span className="ds-h2">{obraPct}%</span>
            </div>
            <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
              <div className="h-full bg-link-gold" style={{ width: `${obraPct}%` }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function mapSrcDe({ lat, lng, direccion }) {
  const q = lat && lng ? `${lat},${lng}` : encodeURIComponent(String(direccion || ""));
  return q ? `https://maps.google.com/maps?q=${q}&z=15&output=embed` : null;
}

export function UbicacionMapa({ nombre, mapSrc }) {
  if (!mapSrc) return null;
  return (
    <div id="ficha-ubicacion" className="mb-14 scroll-mt-24">
      <h2 className="ds-h2 mb-4">Ubicación</h2>
      <div className="h-[300px] md:h-[380px] rounded-xl overflow-hidden border border-outline-variant">
        <iframe title={`Mapa de ${nombre}`} src={mapSrc} className="w-full h-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      </div>
    </div>
  );
}

export function Destacado({ amenities = [] }) {
  if (!amenities.length) return null;
  return (
    <div id="ficha-destacado" className="mb-14">
      <h2 className="ds-h2 mb-4">Lo destacado</h2>
      <div className="flex flex-wrap gap-2.5">
        {amenities.map((a, idx) => (
          <span key={idx} className="px-3.5 py-2 bg-surface-container border border-outline-variant rounded-full text-[13px] flex items-center gap-1.5 text-primary">
            <span className="material-symbols-outlined text-[16px] text-link-gold" aria-hidden="true">check_circle</span> {a}
          </span>
        ))}
      </div>
    </div>
  );
}

export function SobreProyecto({ titulo = "Sobre este desarrollo", children }) {
  return (
    <div id="ficha-descripcion" className="mb-14">
      <h2 className="ds-h2 mb-4">{titulo}</h2>
      {children}
    </div>
  );
}

export function ChecklistFicha({ items = [], nombre, slug, barrio, precio, guias = true }) {
  if (!items.length) return null;
  const ok = items.filter((x) => x.ok).length;
  return (
    <details id="ficha-verificar" className="mb-14 rounded-md border border-outline-variant bg-white p-6 md:p-8 group/dd">
      <summary className="flex items-center justify-between gap-3 cursor-pointer list-none">
        <h2 className="ds-h2 flex items-center gap-2">
          <span className="material-symbols-outlined text-link-gold">fact_check</span> Qué verificar antes de comprar
        </h2>
        <span className="flex items-center gap-2 text-[12px] text-on-surface-variant shrink-0">{ok}/{items.length} con dato <span className="material-symbols-outlined text-[20px] transition-transform group-open/dd:rotate-180">expand_more</span></span>
      </summary>
      <div className="mt-3">
        <p className="text-[13px] text-on-surface-variant mb-4">
          Somos un sitio de análisis independiente: te mostramos lo que hay que chequear en pozo y qué dato tenemos de este proyecto. Lo que falta, lo pedís y te lo conseguimos.
        </p>
        <ul className="space-y-2.5">
          {items.map((it) => (
            <li key={it.k} className="flex items-start gap-3 text-[14px]">
              <span className={`material-symbols-outlined text-[20px] mt-0.5 ${it.ok ? "text-green-700" : "text-on-surface-variant/50"}`}>
                {it.ok ? "check_circle" : "radio_button_unchecked"}
              </span>
              <span className="flex-1">
                <span className={it.ok ? "text-primary" : "text-on-surface-variant"}>{it.k}</span>
                {!it.ok && (
                  <span className="block sm:inline sm:ml-2 mt-1 sm:mt-0">
                    <CTAContextual nombre={nombre} slug={slug} barrio={barrio} precio={precio} pedido={it.pedido} label="Pedir este dato" icon="forum" />
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
        {guias && (
          <p className="text-[12px] text-on-surface-variant mt-4">
            Ver también nuestras guías de <a href="/que-revisar-antes-de-comprar-en-pozo-checklist-due-diligence/" className="text-secondary hover:underline">due diligence</a> y <a href="/fideicomiso-al-costo-vs-llave-en-mano-departamentos-en-pozo/" className="text-secondary hover:underline">fideicomiso vs. SA</a>.
          </p>
        )}
      </div>
    </details>
  );
}

export function FaqFicha({ nombre, faqs = [] }) {
  if (!faqs.length) return null;
  return (
    <section id="ficha-faq" className="mb-14">
      <h2 className="ds-h2 mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-link-gold">quiz</span> Preguntas frecuentes sobre {nombre}
      </h2>
      <div className="border-y border-outline-variant divide-y divide-outline-variant">
        {faqs.map((f, i) => (
          <details key={i} className="group py-3">
            <summary className="cursor-pointer list-none flex items-start justify-between gap-3 font-medium text-primary min-h-[44px] items-center">
              <span>{f.q}</span>
              <span className="material-symbols-outlined text-on-surface-variant transition-transform group-open:rotate-180">expand_more</span>
            </summary>
            <p className="text-body-md text-on-surface-variant mt-2 leading-relaxed">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function DisclaimerFicha() {
  return (
    <p id="ficha-disclaimer" className="text-[12px] text-on-surface-variant leading-relaxed border-t border-outline-variant pt-4 mt-6">
      Análisis independiente con fines informativos. Los datos son de fuentes públicas y de la comercializadora,
      pueden variar y no constituyen asesoramiento financiero ni oferta comercial. Verificá precios, plazos y
      condiciones legales antes de invertir. Las imágenes son de referencia, gentileza de la desarrolladora o de fuentes públicas; los derechos pertenecen a sus autores.
    </p>
  );
}

export function faqSchemaDe(faqs = []) {
  return faqs.length ? {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  } : null;
}
