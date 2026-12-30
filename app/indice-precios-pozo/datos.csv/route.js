// /indice-precios-pozo/datos.csv — Serie completa del índice (global + barrios), formato largo.
import { indiceMensual } from "../../../lib/indiceMensual";

export const revalidate = 86400;

export async function GET() {
  const { serie } = await indiceMensual();
  const q = (v) => (v == null || v === "" ? "" : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  const head = ["mes", "corte", "parcial", "ambito", "slug", "mediana_usd_m2", "p25_usd_m2", "p75_usd_m2", "proyectos_con_precio", "fuente"];
  const fuente = "Departamentos en Pozo (departamentosenpozo.com.ar/indice-precios-pozo/)";
  const rows = [];
  for (const m of serie) {
    rows.push([m.mes, m.corte, m.parcial ? "si" : "no", "CABA y GBA", "total", m.global.medM2, m.global.p25, m.global.p75, m.global.nM2, fuente]);
    for (const [slug, b] of Object.entries(m.barrios || {})) rows.push([m.mes, m.corte, m.parcial ? "si" : "no", b.label, slug, b.medM2, b.p25, b.p75, b.n, fuente]);
  }
  return new Response("\uFEFF" + [head.join(","), ...rows.map((r) => r.map(q).join(","))].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="indice-precios-pozo.csv"', "X-Robots-Tag": "noindex" },
  });
}
