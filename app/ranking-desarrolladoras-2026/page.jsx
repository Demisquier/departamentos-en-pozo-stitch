// /ranking-desarrolladoras-2026/ — Ranking anual 2026 de desarrolladoras confiables (edición enero 2027).
// Puntaje transparente calculado solo con evidencia pública verificada (sellos). Nunca publica información negativa:
// una empresa que no aparece no tiene puntaje bajo, simplemente no tiene evidencia verificada todavía.
import Link from "next/link";
import Container from "../_ui/Container";
import PageHeaderDS from "../_ui/PageHeader";
import Breadcrumb from "../_ui/Breadcrumb";
import JsonLd from "../_ui/JsonLd";
import Faq from "../_ui/Faq";
import { SellosChips } from "../_ui/SellosDev";
import { todasConSellos, METODOLOGIA_URL, fechaLarga } from "../../lib/sellos";
import { SITE } from "../../lib/constants";

export const metadata = {
  title: { absolute: "Ranking 2026 de desarrolladoras confiables en Argentina" },
  description: "Ranking anual 2026 de desarrolladoras inmobiliarias confiables: puntaje por obras entregadas verificadas, premios, reconocimientos y situación en el BCRA.",
  alternates: { canonical: `${SITE}/ranking-desarrolladoras-2026/` },
};

const PUNTOS = [
  ["Trayectoria comprobada", "3+ obras terminadas informadas y al menos 1 confirmada por una fuente independiente", 35],
  ["Obras confirmadas por fuentes independientes", "3 puntos por obra confirmada en prensa o publicaciones de arquitectura (máx. 15)", 15],
  ["Premiada", "Premio a una obra construida, confirmado con el organizador o en prensa", 20],
  ["Reconocida en el sector", "Ranking o distinción sectorial independiente", 10],
  ["Sin alertas financieras", "Situación 1 (normal) en la Central de Deudores del BCRA", 20],
];

function puntaje(d) {
  const t = (tipo) => (d.sellos || []).find((s) => s.tipo === tipo);
  let p = 0;
  const tr = t("trayectoria");
  if (tr) {
    p += 35;
    const m = String(tr.resumen || "").match(/(\d+)\s+confirmad/);
    p += Math.min(15, (m ? +m[1] : 0) * 3);
  }
  if (t("premiada")) p += 20;
  if (t("reconocida")) p += 10;
  if (t("solidez")) p += 20;
  return Math.min(100, p);
}

export default function Ranking2026() {
  const lista = todasConSellos().map((d) => ({ ...d, pts: puntaje(d) })).sort((a, b) => b.pts - a.pts || a.nombre.localeCompare(b.nombre, "es"));
  const verif = lista.reduce((m, d) => (d.verificado > m ? d.verificado : m), "");
  const faq = [
    ["¿Cómo se arma el Ranking 2026 de desarrolladoras confiables?", "Sumamos puntos solo por evidencia pública verificada: obras entregadas confirmadas por fuentes independientes, premios a obras construidas, reconocimientos sectoriales y situación normal en la Central de Deudores del BCRA. El puntaje máximo es 100."],
    ["¿Si una desarrolladora no aparece, es poco confiable?", "No. Que no aparezca significa que todavía no verificamos evidencia pública suficiente, no que tenga antecedentes negativos. Cualquier desarrolladora puede enviarnos sus obras entregadas y premios para revisión."],
    ["¿Las desarrolladoras pagan por aparecer?", "No. El ranking no se vende ni se patrocina: se calcula con la misma metodología para todas."],
    ["¿Cada cuánto se actualiza?", "Es una edición anual (2026), con revisión de los sellos cada seis meses. Las verificaciones tienen fecha y vencen."],
  ];
  const schema = [
    { "@context": "https://schema.org", "@type": "ItemList", name: "Ranking 2026 de desarrolladoras confiables", url: `${SITE}/ranking-desarrolladoras-2026/`, numberOfItems: lista.length,
      itemListElement: lista.map((d, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Organization", name: d.nombre, url: `${SITE}/desarrolladoras/${d.slug}/` } })) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return (
    <>
    <PageHeaderDS py="pt-8 pb-10 md:pt-10 md:pb-14" className="max-w-5xl">
        <Breadcrumb tone="light" className="mb-4" items={[{ name: "Inicio", href: "/" }, { name: "Ranking de desarrolladoras confiables", href: "/ranking-desarrolladoras-confiables/" }, { name: "Ranking 2026" }]} />
        <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />Edición anual · 2026</p>
        <h1 className="ds-title mt-4">Ranking 2026 de desarrolladoras confiables</h1>
    </PageHeaderDS>
    <Container as="main" className="py-10 md:py-12 max-w-5xl">
      <JsonLd data={schema} />
      <div className="mt-5 border-l-4 border-link-gold bg-surface-container-low p-5 rounded-r-xl leading-relaxed">
        <b>{lista.length} desarrolladoras</b> con evidencia pública verificada, ordenadas por un puntaje de 0 a 100 que solo suma por hechos comprobables: obras entregadas, premios, reconocimientos y situación en el BCRA. Sin pauta: nadie paga por aparecer.{verif ? <> Última verificación: {fechaLarga(verif)}.</> : null}
      </div>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-10 mb-4">El ranking</h2>
      <ol className="space-y-3">
        {lista.map((d, i) => (
          <li key={d.slug} className="rounded-xl border border-outline-variant p-4 md:p-5 flex gap-4 items-start">
            <span className="shrink-0 w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold" aria-label={`Puesto ${i + 1}`}>{i + 1}</span>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold text-primary text-[18px]"><Link href={`/desarrolladoras/${d.slug}/`} className="hover:underline">{d.nombre}</Link></h3>
                <p className="text-[15px]"><b className="text-primary text-[20px]">{d.pts}</b><span className="text-on-surface-variant"> / 100</span></p>
              </div>
              <div className="h-2 rounded-full bg-surface-container-low mt-2" aria-hidden="true"><div className="h-2 rounded-full bg-link-gold" style={{ width: d.pts + "%" }} /></div>
              <SellosChips data={d} className="mt-3" />
              <ul className="mt-2 text-[13px] text-on-surface-variant list-disc pl-5">{(d.sellos || []).map((s) => <li key={s.tipo}>{s.resumen}</li>)}</ul>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="font-headline-sm text-headline-sm text-primary mt-12 mb-4">Cómo se calcula el puntaje</h2>
      <div className="overflow-x-auto rounded-xl border border-outline-variant">
        <table className="w-full text-[14px]">
          <thead className="bg-surface-container-low text-on-surface-variant"><tr><th className="text-left px-4 py-2">Criterio</th><th className="text-left px-4 py-2">Qué verificamos</th><th className="text-right px-4 py-2">Puntos</th></tr></thead>
          <tbody>{PUNTOS.map(([a, b, c]) => <tr key={a} className="border-t border-outline-variant/60"><td className="px-4 py-2 font-medium text-primary">{a}</td><td className="px-4 py-2">{b}</td><td className="px-4 py-2 text-right font-semibold">{c}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="text-[13px] text-on-surface-variant mt-3">Detalle de criterios y fuentes en la <Link className="underline" href={METODOLOGIA_URL}>metodología de los sellos</Link>. ¿Sos desarrolladora y querés que revisemos tus obras? Escribinos a contacto@departamentosenpozo.com.ar.</p>

      <Faq items={faq} title="Preguntas frecuentes" />
      <p className="mt-8 text-[12px] text-on-surface-variant">Información basada en fuentes públicas a la fecha de verificación. No constituye recomendación de inversión ni garantía sobre proyectos futuros.</p>
    </Container>
    </>
  );
}
