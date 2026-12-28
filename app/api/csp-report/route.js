// app/api/csp-report/route.js — Recibe reportes de la CSP en modo Report-Only.
// Solo loguea lo mínimo (directiva + host bloqueado) para calibrar la allowlist antes de hacerla obligatoria.
import { rateLimit } from "../../../lib/seguridad";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const host = (u) => { try { return new URL(u).host; } catch { return String(u || "").slice(0, 40); } };

export async function POST(req) {
  if (await rateLimit(req, "csp", { limit: 30, windowMs: 60000 })) return new Response(null, { status: 204 });
  try {
    const txt = (await req.text()).slice(0, 8000);
    const j = JSON.parse(txt);
    const items = Array.isArray(j) ? j.map((x) => x && x.body) : [j && (j["csp-report"] || j)];
    for (const r of items.slice(0, 5)) {
      if (!r) continue;
      const dir = r["effective-directive"] || r.effectiveDirective || r["violated-directive"] || "";
      const blocked = r["blocked-uri"] || r.blockedURL || "";
      console.log("[csp]", dir, host(blocked), host(r["document-uri"] || r.documentURL || ""));
    }
  } catch { /* ignorar */ }
  return new Response(null, { status: 204 });
}
