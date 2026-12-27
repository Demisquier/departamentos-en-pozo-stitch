// lib/panelAcceso.js — Acceso a los reportes privados por empresa (server-only).
// Token nuevo: "v{version}.{expYYYYMMDD}.{firma}". La firma es un HMAC con la clave del panel sobre slug+version+vencimiento.
// Revocar un link: subir data/panel-accesos.json → version[slug] (o agregar el slug a revocados).
// Los tokens viejos (HMAC sin version, lib/metricas.tokenEmpresa) se siguen aceptando mientras legacy=true y version[slug]=0.
import crypto from "crypto";
import ACC from "../data/panel-accesos.json";
import { panelKey, tokenEmpresa, hoyAR } from "./metricas";

const cfg = () => ACC || {};
export const versionDe = (slug) => Number((cfg().version || {})[slug] || 0);
const firma = (slug, v, exp) => crypto.createHmac("sha256", String(panelKey() || "x")).update(`emp:${slug}:v${v}:${exp}`).digest("hex").slice(0, 24);
const iguales = (a, b) => { const A = Buffer.from(String(a)), B = Buffer.from(String(b)); return A.length === B.length && crypto.timingSafeEqual(A, B); };

// Link nuevo con vencimiento (por defecto expiraDias de la config, 120 días).
export function tokenNuevo(slug, dias) {
  const d = Number(dias || cfg().expiraDias || 120);
  const v = versionDe(slug);
  const exp = hoyAR(d).replace(/-/g, "");
  return `v${v}.${exp}.${firma(slug, v, exp)}`;
}

// Valida el token de una empresa. Devuelve { ok, motivo, vence }.
export function validarToken(slug, t) {
  if (!panelKey() || !slug || !t || typeof t !== "string" || t.length > 80) return { ok: false, motivo: "sin-token" };
  if ((cfg().revocados || []).includes(slug)) return { ok: false, motivo: "revocado" };
  const m = t.match(/^v(\d+)\.(\d{8})\.([a-f0-9]{24})$/);
  if (m) {
    const [, v, exp, sig] = m;
    if (Number(v) !== versionDe(slug)) return { ok: false, motivo: "version" };
    if (exp < hoyAR(0).replace(/-/g, "")) return { ok: false, motivo: "vencido" };
    if (!iguales(sig, firma(slug, Number(v), exp))) return { ok: false, motivo: "firma" };
    return { ok: true, vence: `${exp.slice(0, 4)}-${exp.slice(4, 6)}-${exp.slice(6, 8)}` };
  }
  if (cfg().legacy !== false && versionDe(slug) === 0 && iguales(t, tokenEmpresa(slug))) return { ok: true, vence: null, legacy: true };
  return { ok: false, motivo: "firma" };
}

// Rate-limit liviano de intentos inválidos por IP (memoria del proceso; best-effort en serverless).
const FALLOS = new Map();
export function registrarFallo(ip) {
  const now = Date.now(), k = String(ip || "?");
  const arr = (FALLOS.get(k) || []).filter((x) => now - x < 10 * 60e3);
  arr.push(now); FALLOS.set(k, arr);
  if (FALLOS.size > 5000) FALLOS.clear();
  return arr.length;
}
export const bloqueado = (ip) => ((FALLOS.get(String(ip || "?")) || []).filter((x) => Date.now() - x < 10 * 60e3).length) >= 20;

// Elegibilidad para compartir el link: sólo cuando hay data que valga la pena mostrar.
export const contactos = (e) => (Number(e.leads) || 0) + (Number(e.wa) || 0);
export const esElegible = (e, min = 3) => e && e.nombre !== "Fuera de catálogo" && e.nombre !== "Sin identificar" && contactos(e) >= min;
