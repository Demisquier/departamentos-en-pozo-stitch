// /indice-precios-pozo/actual.json — Snapshot del mes en curso (lo consume scripts/snapshot-indice.mjs
// para cerrar el mes en data/indice-historico.json). Sin datos personales.
import { catalogoConSellos } from "../../../lib/statsPozo";
import { snapshotDe } from "../../../lib/indiceMensual";

export const revalidate = 3600;

export async function GET() {
  const s = snapshotDe(await catalogoConSellos());
  return Response.json(s, { headers: { "X-Robots-Tag": "noindex", "Cache-Control": "public, max-age=3600" } });
}
