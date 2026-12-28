// lib/seguridad.js — Helpers de seguridad compartidos por las API públicas.
//
// rateLimit(): ventana deslizante. Si están UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
// (Upstash / Vercel KV vía REST) el contador es GLOBAL entre instancias serverless. Si no,
// cae a memoria del proceso: frena abusos simples pero cada instancia cuenta por separado
// (best-effort). Nunca bloquea por error de infraestructura (fail-open), para no perder leads.
import crypto from "crypto";

const MEM = new Map();
let ultimaLimpieza = 0;

export function clientIp(req) {
  const h = req.headers;
  const ip = (h.get("x-real-ip") || (h.get("x-forwarded-for") || "").split(",")[0] || "").trim();
  return ip || "0";
}

function memHit(key, limit, windowMs) {
  const now = Date.now();
  if (now - ultimaLimpieza > 60000) {
    ultimaLimpieza = now;
    for (const [k, arr] of MEM) if (!arr.length || now - arr[arr.length - 1] > 3600000) MEM.delete(k);
  }
  const arr = (MEM.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  MEM.set(key, arr);
  return arr.length > limit;
}

async function upstashHit(key, limit, windowMs) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const tok = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !tok) return null;
  const bucket = Math.floor(Date.now() / windowMs);
  const k = "rl:" + key + ":" + bucket;
  try {
    const r = await fetch(url.replace(/\/$/, "") + "/pipeline", {
      method: "POST",
      headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", k], ["PEXPIRE", k, String(windowMs)]]),
      cache: "no-store",
    });
    if (!r.ok) return null;
    const j = await r.json();
    const n = Number(j && j[0] && j[0].result);
    return Number.isFinite(n) ? n > limit : null;
  } catch { return null; }
}

/** true = superó el límite (responder 429). `scope` separa contadores por endpoint. */
export async function rateLimit(req, scope, { limit = 10, windowMs = 60000 } = {}) {
  const key = scope + ":" + clientIp(req);
  const remoto = await upstashHit(key, limit, windowMs);
  if (remoto !== null) return remoto;
  return memHit(key, limit, windowMs);
}

/** Atajo para route handlers: `const r = await guard(req, "lead", { limit: 8 }); if (r) return r;` */
export async function guard(req, scope, opts) {
  return (await rateLimit(req, scope, opts)) ? limitado() : null;
}

export const limitado = () => Response.json({ ok: false, error: "rate_limited" }, { status: 429, headers: { "Retry-After": "60" } });

// ---- Validación / saneo ----
export const isEmail = (e) => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(String(e || "").trim()) && String(e).length <= 160;
export const isPhone = (p) => { const d = String(p || "").replace(/[^\d]/g, ""); return d.length >= 8 && d.length <= 15; };
/** Para cualquier valor que termine en un header de mail (subject, nombres, reply-to). */
export const cleanHeader = (s, max = 200) => String(s == null ? "" : s).replace(/[\r\n\t\0]+/g, " ").trim().slice(0, max);
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** JSON seguro dentro de <script type="application/ld+json">: evita cortar el script con </script>. */
export function safeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

/** Comparación en tiempo constante (secretos, tokens HMAC). */
export function safeEqual(a, b) {
  const A = Buffer.from(String(a || "")), B = Buffer.from(String(b || ""));
  if (!A.length || A.length !== B.length) return false;
  return crypto.timingSafeEqual(A, B);
}
