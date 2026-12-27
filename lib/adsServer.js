// Server-side de atribución y Meta Conversions API (CAPI).
// - origenAds(atribucion): texto legible para el mail del lead ("Meta / campaña X", "Google Ads / campaña Y").
// - enviarCapiLead(): evento Lead server-side. Sólo corre si META_CAPI_TOKEN y NEXT_PUBLIC_META_PIXEL_ID están seteados.
//   Datos personales hasheados (SHA-256) como exige Meta; event_id compartido con el Pixel para deduplicar.
import crypto from "crypto";

const limpio = (v, n = 80) => String(v || "").replace(/[<>"']/g, "").trim().slice(0, n);

export function origenAds(a) {
  if (!a || typeof a !== "object") return "";
  const src = limpio(a.utm_source).toLowerCase();
  const camp = limpio(a.utm_campaign);
  let canal = "";
  if (a.fbclid || /facebook|instagram|meta|^fb$|^ig$/.test(src)) canal = "Meta";
  else if (a.gclid || a.gbraid || a.wbraid || (/google/.test(src) && /cpc|paid|ads/.test(limpio(a.utm_medium).toLowerCase()))) canal = "Google Ads";
  else if (src) canal = limpio(a.utm_source) + (a.utm_medium ? " / " + limpio(a.utm_medium) : "");
  if (!canal) return "";
  return canal + (camp ? " / campaña " + camp : "") + (a.utm_content ? " / anuncio " + limpio(a.utm_content) : "");
}

const sha = (s) => crypto.createHash("sha256").update(String(s).trim().toLowerCase()).digest("hex");
const soloDigitos = (s) => String(s || "").replace(/\D/g, "");

export async function enviarCapiLead({ sheet, eventId, req, atribucion }) {
  const pixel = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const token = process.env.META_CAPI_TOKEN;
  if (!pixel || !token || !sheet) return;
  const email = String(sheet.email || "").trim();
  const tel = soloDigitos(sheet.whatsapp);
  const user_data = {
    client_ip_address: (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || undefined,
    client_user_agent: req.headers.get("user-agent") || undefined,
  };
  if (/@/.test(email)) user_data.em = [sha(email)];
  if (tel.length >= 8) user_data.ph = [sha(tel.startsWith("54") ? tel : "54" + tel)];
  if (atribucion && atribucion.fbc) user_data.fbc = limpio(atribucion.fbc, 200);
  if (atribucion && atribucion.fbp) user_data.fbp = limpio(atribucion.fbp, 200);
  const evento = {
    event_name: "Lead",
    event_time: Math.floor(Date.now() / 1000),
    action_source: "website",
    event_source_url: limpio(sheet.url || sheet.pagina || "", 300) || undefined,
    event_id: eventId ? limpio(eventId, 64) : undefined,
    user_data,
    custom_data: { content_name: limpio(sheet.proyecto, 120) || undefined, content_ids: sheet.proyectoSlug ? [limpio(sheet.proyectoSlug, 120)] : undefined },
  };
  const body = { data: [evento] };
  if (process.env.META_CAPI_TEST_CODE) body.test_event_code = process.env.META_CAPI_TEST_CODE;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(pixel)}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal,
    });
  } finally { clearTimeout(t); }
}
