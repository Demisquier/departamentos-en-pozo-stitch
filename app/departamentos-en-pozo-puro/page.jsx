// /departamentos-en-pozo-puro/ — Hub de etapa "en pozo" (obra sin iniciar o en excavación).
// Slug "pozo-puro" a propósito: la keyword cabeza "departamentos en pozo" la trabaja la home;
// esta landing ataca la intención de etapa ("pozo puro", "sin obra iniciada", "preventa").
import EtapaView from "../_views/EtapaView";
import { SITE } from "../../lib/wp";
import { catalogoConSellos, statsGlobal, usd } from "../../lib/statsPozo";

export const revalidate = 86400;
const PATH = "/departamentos-en-pozo-puro/";
const datos = async () => (await catalogoConSellos()).filter((i) => i.etapa === "En pozo");

export async function generateMetadata() {
  const items = await datos();
  const g = statsGlobal(items);
  return {
    title: { absolute: `Departamentos en Pozo Puro: ${items.length} Proyectos sin Obra Iniciada (${new Date().getFullYear()})` },
    description: `${items.length} proyectos en pozo puro en CABA y GBA: preventa, obra sin iniciar o en excavación. Precio desde ${usd(g.medDesde)} (mediana), cuotas, desarrolladora y contacto directo.`,
    alternates: { canonical: `${SITE}${PATH}` },
  };
}

export default async function PozoPuroPage() {
  const items = await datos();
  const g = statsGlobal(items);
  const faq = [
    ["¿Qué es un departamento en pozo puro?", "Es una unidad que se compra cuando la obra todavía no empezó o está en excavación. Es la etapa con el precio más bajo y más cuotas para pagar, a cambio del plazo más largo hasta la entrega y del mayor riesgo de obra."],
    ["¿Cuánto más barato es el pozo que un terminado?", `Depende del barrio y de la desarrolladora; en general el pozo cotiza por debajo de un a estrenar de la misma zona. Hoy la mediana de los proyectos en pozo con precio publicado es ${usd(g.medM2)}/m². Compará siempre contra la mediana de su barrio en el índice de precios.`],
    ["¿Qué riesgos tiene comprar en pozo puro?", "Atrasos de obra, cambios de proyecto y la solvencia de la desarrolladora. Revisá obras entregadas, el tipo de contrato (fideicomiso o boleto), cómo se ajustan las cuotas (CAC) y pedí el permiso de obra."],
    ["¿Cómo se paga un departamento en pozo?", "Habitualmente con un anticipo (20% a 50%) y el saldo en cuotas en pesos o dólares hasta la entrega, muchas veces ajustadas por el índice CAC. Algunas desarrolladoras financian parte del saldo después de la posesión."],
  ];
  return (
    <EtapaView
      etapaKey="pozo" path={PATH} eyebrow="En pozo" filtroCatalogo="en pozo"
      h1={`Departamentos en pozo puro: ${items.length} proyectos sin obra iniciada`}
      lead="Proyectos en preventa o con la obra recién empezada en CABA y GBA: el precio más bajo y más cuotas, con el plazo más largo hasta la entrega."
      respuesta={<>hoy relevamos <strong>{items.length} proyectos en pozo</strong>. El "precio desde" mediano es <strong>{usd(g.medDesde)}</strong> y {g.conCuotas} ofrecen plan de cuotas. Es la etapa más barata, pero también la de mayor plazo y riesgo de obra: elegí desarrolladoras con obras entregadas.</>}
      items={items} faq={faq} alerta="Avisame de nuevos lanzamientos en pozo"
    />
  );
}
