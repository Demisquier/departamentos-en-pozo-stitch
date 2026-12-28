// app/api/errores/route.js — Recibe errores de render del navegador (app/global-error.jsx) y los
// reenvía a lib/monitor (Sentry / webhook si están configurados). Rate-limited, sin datos personales.
import { guard } from "../../../lib/seguridad";
import { reportarError } from "../../../lib/monitor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req) {
  const r = await guard(req, "errores", { limit: 10, windowMs: 60000 });
  if (r) return new Response(null, { status: 204 });
  try {
    const j = JSON.parse((await req.text()).slice(0, 4000));
    const err = new Error(String(j.mensaje || "error de cliente").slice(0, 300));
    err.stack = String(j.stack || "").slice(0, 2000);
    await reportarError(err, { donde: "cliente", ruta: String(j.ruta || "").slice(0, 200), digest: String(j.digest || "").slice(0, 60) });
  } catch { /* ignorar */ }
  return new Response(null, { status: 204 });
}
