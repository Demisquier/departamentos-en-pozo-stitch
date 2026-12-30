// /departamentos-entrega-inmediata/ — Hub de etapa "entrega inmediata": proyectos terminados o
// con entrega estimada dentro de los próximos meses (patrón AEstrenar "estado terminado").
import EtapaView from "../_views/EtapaView";
import { SITE } from "../../lib/wp";
import { catalogoConSellos, statsGlobal, usd } from "../../lib/statsPozo";

export const revalidate = 86400;
const PATH = "/departamentos-entrega-inmediata/";
const MIN_INDEX = 6; // con menos proyectos la landing queda thin → noindex hasta que crezca

// Terminados + obras con entrega estimada este año o el próximo semestre (año en curso).
async function datos() {
  const anio = new Date().getFullYear();
  const mes = new Date().getMonth() + 1;
  const tope = mes >= 7 ? anio + 1 : anio; // desde julio, también lo que entrega el año siguiente
  return (await catalogoConSellos()).filter((i) => i.etapa === "Terminado" || (i.etapa === "En construcción" && i.entregaAnio && i.entregaAnio <= tope));
}

export async function generateMetadata() {
  const items = await datos();
  return {
    title: { absolute: `Departamentos con Entrega Inmediata en CABA: ${items.length} Proyectos (${new Date().getFullYear()})` },
    description: `${items.length} edificios terminados o a punto de entregar en CABA y GBA. Mudate o alquilá ya: precio, desarrolladora, entrega estimada y contacto directo.`,
    alternates: { canonical: `${SITE}${PATH}` },
    ...(items.length < MIN_INDEX ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function EntregaInmediataPage() {
  const items = await datos();
  const g = statsGlobal(items);
  const terminados = items.filter((i) => i.etapa === "Terminado").length;
  const faq = [
    ["¿Qué significa entrega inmediata?", "Que el edificio está terminado o a punto de terminarse, así que la posesión es inmediata o en pocos meses. Incluimos proyectos terminados y obras con entrega estimada dentro del año."],
    ["¿Conviene comprar a estrenar con entrega inmediata o en pozo?", "Con entrega inmediata pagás más por m² que en pozo, pero no corrés riesgo de obra y podés mudarte o alquilar enseguida. El pozo es más barato y con más cuotas, a cambio de esperar y asumir el riesgo de la obra."],
    ["¿Se puede financiar un departamento con entrega inmediata?", "Hay menos cuotas que en pozo porque la obra ya está terminada. Algunas desarrolladoras financian una parte del saldo después de la entrega y varias aceptan crédito hipotecario."],
    ["¿Qué revisar antes de comprar un departamento terminado?", "Que tenga final de obra y esté subdividido (o el plazo para escriturar), el estado de las expensas y del reglamento, y la calidad real de terminaciones en una visita."],
  ];
  return (
    <EtapaView
      etapaKey="inmediata" path={PATH} eyebrow="Entrega inmediata" filtroCatalogo={terminados ? "terminado" : "en construcción"}
      h1={`Departamentos con entrega inmediata: ${items.length} proyectos terminados o a punto de entregar`}
      lead="Edificios a estrenar en CABA y GBA para mudarte o alquilar sin esperar la obra."
      respuesta={<>hoy hay <strong>{items.length} proyectos</strong> terminados o con entrega estimada este año{terminados ? <> ({terminados} ya terminados)</> : null}. El "precio desde" mediano es <strong>{usd(g.medDesde)}</strong>. Pagás algo más que en pozo, sin riesgo de obra y con posesión rápida.</>}
      items={items} faq={faq} alerta="Avisame de proyectos con entrega inmediata"
    />
  );
}
