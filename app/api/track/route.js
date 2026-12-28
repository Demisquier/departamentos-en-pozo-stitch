// /api/track — recibe eventos de métricas del navegador (impresiones de cards, visitas a ficha,
// clics de WhatsApp) en lote y los guarda en la planilla (pestaña Metricas). Sin datos personales: sólo slug + tipo.
import { registrarMetricas } from "../../../lib/metricas";
import { rateLimit } from "../../../lib/seguridad";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|uptime|monitor/i;

export async function POST(req) {
  const ua = req.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });
  // Anti-inflado de métricas: 40 lotes/min por IP (el sitio manda ~1 lote por página vista).
  if (await rateLimit(req, "track", { limit: 40, windowMs: 60000 })) return new Response(null, { status: 204 });
  let body = null;
  try { body = JSON.parse(await req.text()); } catch (e) { return new Response(null, { status: 204 }); }
  const ev = Array.isArray(body && body.e) ? body.e.slice(0, 120) : [];
  await registrarMetricas(ev);
  return new Response(null, { status: 204 });
}
