// Route Handler de leads del formulario de /contacto. Corre server-side en Vercel (sin CORS).
// Envía cada lead a DOS destinos, en paralelo y best-effort:
//   (1) Google Sheet "Leads - Departamentos en Pozo" (webhook Apps Script de contacto@).
//   (2) Email vía Formsubmit (a contacto@departamentosenpozo.com.ar).
// (Antes apuntaba al WordPress que se dio de baja en la migración → estaba roto.)
import { conSecreto, SHEET_WEBHOOK as SHEET_WEBHOOK_CONTACTO } from "../../../lib/leadPipeline";
import { guard } from "../../../lib/seguridad";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Antes: webhook viejo de la cuenta dema2910. Ahora el mismo Apps Script de contacto@ que el resto del sitio.
const SHEET_WEBHOOK = SHEET_WEBHOOK_CONTACTO;
const MAIL_URL = "https://formsubmit.co/ajax/contacto@departamentosenpozo.com.ar";

// Rate-limit best-effort en memoria (por instancia serverless): corta ráfagas de spam.
const HITS = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (HITS.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  HITS.set(ip, arr);
  if (HITS.size > 5000) HITS.clear();
  return arr.length > 8;
}

export async function POST(req) {
  { const _rl = await guard(req, "contacto", { limit: 5, windowMs: 60000 }); if (_rl) return _rl; }
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "0";
  if (limited(ip)) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  let data;
  try {
    data = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Honeypot anti-spam: si viene relleno, fingimos éxito y no guardamos nada.
  if (data && data._gotcha) return Response.json({ ok: true });

  const nombre = (data?.nombre || "").toString().trim();
  const apellido = (data?.apellido || "").toString().trim();
  const email = (data?.email || "").toString().trim();
  const whatsapp = (data?.whatsapp || data?.telefono || "").toString().trim();
  const mensaje = (data?.mensaje || "").toString().trim();
  const proyecto = (data?.proyecto || "").toString().trim();
  const origen = (data?.origen || "web").toString().trim();

  // Requerimos nombre + al menos un medio de contacto.
  if (!nombre || (!email && !whatsapp)) {
    return Response.json({ ok: false, error: "missing_fields" }, { status: 422 });
  }

  const nombreCompleto = [nombre, apellido].filter(Boolean).join(" ");

  // (1) Fila en el Google Sheet. Content-Type text/plain para que Apps Script no exija preflight.
  const sheetBody = JSON.stringify(conSecreto({
    origen,
    tipo: "Contacto (form)",
    nombre: nombreCompleto,
    email,
    whatsapp,
    proyecto,
    zonas: "",
    ambientes: "",
    presupuesto: "",
    mensaje,
  }));

  // (2) Notificación por email (Formsubmit).
  const mailBody = JSON.stringify({
    _subject: proyecto ? `Nuevo contacto · ${proyecto}` : "Nuevo contacto (web)",
    _template: "table",
    _captcha: "false",
    Nombre: nombreCompleto,
    Email: email || "—",
    WhatsApp: whatsapp || "—",
    Proyecto: proyecto || "—",
    Mensaje: mensaje || "—",
    Origen: origen,
  });

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const results = await Promise.allSettled([
      fetch(SHEET_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: sheetBody,
        signal: ctrl.signal,
      }),
      fetch(MAIL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", Referer: "https://departamentosenpozo.com.ar/", Origin: "https://departamentosenpozo.com.ar" },
        body: mailBody,
        signal: ctrl.signal,
      }),
    ]);
    clearTimeout(t);
    const anyOk = results.some((r) => r.status === "fulfilled");
    return Response.json({ ok: anyOk }, { status: anyOk ? 200 : 502 });
  } catch {
    return Response.json({ ok: false, error: "network" }, { status: 502 });
  }
}
