// /prensa/indice.csv — Índice de precio por m² en pozo por barrio, en CSV (para periodistas).
import { catalogoConSellos, statsPorBarrio, mesAnio } from "../../../lib/statsPozo";

export const revalidate = 86400;

export async function GET() {
  const filas = statsPorBarrio(await catalogoConSellos()).filter((f) => f.medM2 || f.minDesde)
    .sort((a, b) => (a.medM2 || 9e9) - (b.medM2 || 9e9));
  const q = (v) => (v == null || v === "" ? "" : String(v).includes(",") ? '"' + v + '"' : String(v));
  const head = ["barrio", "mediana_usd_m2", "p25_usd_m2", "p75_usd_m2", "precio_desde_min_usd", "proyectos", "mes", "fuente"];
  const rows = filas.map((f) => [f.label, f.medM2 || "", f.p25 || "", f.p75 || "", f.minDesde || "", f.n || "", mesAnio(), "Departamentos en Pozo (departamentosenpozo.com.ar)"].map(q).join(","));
  return new Response("﻿" + [head.join(","), ...rows].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="indice-pozo-caba.csv"' },
  });
}
