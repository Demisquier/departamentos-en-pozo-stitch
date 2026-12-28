// lib/cronAuth.js — Autenticación de los endpoints de cron.
//
// Orden de confianza:
//  1. CRON_SECRET (recomendado): Vercel manda "Authorization: Bearer <CRON_SECRET>" en cada cron.
//  2. ?secret=MAIL_SECRET: invocación manual / interna (cron/diario → sub-crons).
//  3. Sin CRON_SECRET configurado: se acepta el user-agent "vercel-cron" (falsificable), pero con
//     tope de 1 corrida cada 30 min por ruta y por instancia, y log de advertencia. Configurar
//     CRON_SECRET en Vercel cierra este camino por completo.
import { safeEqual } from "./seguridad";

const ultimoUA = new Map();
const VENTANA_UA = 30 * 60e3;

export function cronAutorizado(req, ruta = "cron") {
  const url = new URL(req.url);
  const auth = req.headers.get("authorization") || "";
  const cron = process.env.CRON_SECRET;
  if (cron && safeEqual(auth, `Bearer ${cron}`)) return true;
  const ms = process.env.MAIL_SECRET;
  if (ms && ms.length >= 16 && safeEqual(url.searchParams.get("secret") || "", ms)) return true;
  if (!cron && /vercel-cron/i.test(req.headers.get("user-agent") || "")) {
    const ahora = Date.now();
    if (ahora - (ultimoUA.get(ruta) || 0) < VENTANA_UA) return false;
    ultimoUA.set(ruta, ahora);
    console.warn(`[seguridad] ${ruta}: cron autorizado por user-agent (configurar CRON_SECRET en Vercel)`);
    return true;
  }
  return false;
}
