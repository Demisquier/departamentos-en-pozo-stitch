// /api/indexnow — dispara el aviso a IndexNow (Bing). Uso manual tras un deploy grande:
//   /api/indexnow?key=<INDEXNOW_KEY>&todas=1   → manda todo el sitemap
//   /api/indexnow?key=<INDEXNOW_KEY>           → solo lo modificado en 48 h
// El cron diario lo corre solo (modo 48 h). Enfriamiento de 1 h para evitar abuso.
import { pingIndexNow, INDEXNOW_KEY } from "../../../lib/indexnow";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

let ultimo = 0;

export async function GET(req) {
  const u = new URL(req.url);
  if (u.searchParams.get("key") !== INDEXNOW_KEY) return Response.json({ ok: false, error: "key" }, { status: 401 });
  if (Date.now() - ultimo < 3600e3) return Response.json({ ok: true, skip: "enfriamiento 1 h" });
  ultimo = Date.now();
  try {
    return Response.json(await pingIndexNow({ todas: u.searchParams.get("todas") === "1" }));
  } catch (e) {
    return Response.json({ ok: false, error: String(e.message).slice(0, 120) }, { status: 500 });
  }
}
