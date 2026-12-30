// lib/indiceMensual.js — Índice mensual de precios en pozo (server-only).
// Por qué: un dato fechado, con metodología y serie histórica, es lo que citan medios e IA
// (patrón AEstrenar). Calcula el snapshot del mes en curso con el catálogo vivo y lo une con los
// cortes mensuales guardados en data/indice-historico.json (los meses cerrados no se recalculan).
//
// Actualización: el mes en curso se recalcula solo en cada revalidación. Para "cerrar" un mes,
// scripts/snapshot-indice.mjs lee /indice-precios-pozo/actual.json y lo agrega al histórico
// (correrlo el día 1 de cada mes, o desde una tarea programada).
import HISTORICO from "../data/indice-historico.json";
import { catalogoConSellos, statsPorBarrio, statsGlobal } from "./statsPozo";

export const MIN_MUESTRA = 3;
const hoyAR = () => new Date(new Date().toLocaleString("en-US", { timeZone: "America/Argentina/Buenos_Aires" }));
export const mesClave = (d = hoyAR()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const mesLabel = (clave) => {
  const [y, m] = String(clave).split("-").map(Number);
  return new Date(y, m - 1, 15).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
};

/** Snapshot del catálogo de hoy, con el mismo formato que una fila del histórico. */
export function snapshotDe(items) {
  const g = statsGlobal(items);
  const barrios = {};
  for (const b of statsPorBarrio(items, MIN_MUESTRA)) {
    if (!b.medM2) continue; // solo barrios con ≥3 proyectos con USD/m² publicado
    barrios[b.slug] = { label: b.label, medM2: b.medM2, p25: b.p25, p75: b.p75, n: b.nM2, minDesde: b.minDesde };
  }
  const d = hoyAR();
  return {
    mes: mesClave(d),
    corte: d.toISOString().slice(0, 10),
    parcial: true,
    global: { medM2: g.medM2, p25: g.p25, p75: g.p75, nM2: g.nM2, nTotal: g.n, medDesde: g.medDesde, conCuotas: g.conCuotas },
    barrios,
  };
}

const pctVar = (a, b) => (a && b ? ((a - b) / b) * 100 : null);

/** Índice completo: serie (histórico + mes en curso), variación vs mes anterior y tabla por barrio. */
export async function indiceMensual() {
  const actual = snapshotDe(await catalogoConSellos());
  const cerrados = (HISTORICO.meses || []).filter((m) => m.mes !== actual.mes).sort((a, b) => a.mes.localeCompare(b.mes));
  // Si el mes en curso ya fue "cerrado" en el histórico, se usa el catálogo vivo igual (dato más fresco).
  const serie = [...cerrados, actual].filter((m) => m.global && m.global.medM2);
  const previo = cerrados.filter((m) => m.mes < actual.mes).slice(-1)[0] || null;
  const filas = Object.entries(actual.barrios).map(([slug, b]) => {
    const ant = previo && previo.barrios && previo.barrios[slug] ? previo.barrios[slug].medM2 : null;
    return { slug, ...b, anterior: ant, variacion: pctVar(b.medM2, ant) };
  }).sort((a, b) => a.medM2 - b.medM2);
  return {
    actual, previo, serie, filas,
    variacionGlobal: previo ? pctVar(actual.global.medM2, previo.global.medM2) : null,
  };
}

export const fmtVar = (v) => (v == null ? "—" : `${v > 0 ? "+" : ""}${v.toLocaleString("es-AR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`);
