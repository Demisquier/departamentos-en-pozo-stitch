// lib/secretos.js — Acceso centralizado a MAIL_SECRET con política "fail-closed".
//
// Antes: HMAC con `MAIL_SECRET || "x"` → si la variable faltaba, cualquiera podía falsificar
// links firmados (baja de mails, feedback de leads, alta de contactos).
// Ahora: si MAIL_SECRET falta (o es demasiado corto), las firmas usan un valor aleatorio por
// llamada: los links se siguen renderizando pero NUNCA verifican (fail-closed). Se loguea y se
// avisa una vez por instancia a contacto@ para que se cargue la variable en Vercel.
import crypto from "crypto";

let avisado = false;

function avisar(motivo) {
  if (avisado) return;
  avisado = true;
  console.error("[seguridad] MAIL_SECRET ausente o inválido: links firmados deshabilitados (" + motivo + ")");
  // Aviso best-effort (import dinámico para no crear dependencias circulares).
  import("./resend").then(({ sendMail }) => sendMail && sendMail({
    to: "contacto@departamentosenpozo.com.ar",
    subject: "⚠️ Seguridad: falta MAIL_SECRET en Vercel",
    html: "<p>La variable <b>MAIL_SECRET</b> no está configurada (o tiene menos de 16 caracteres) en este entorno.</p><p>Mientras tanto, los links firmados (baja de mails, feedback de leads, alta de contactos) quedan deshabilitados por seguridad. Cargala en Vercel → Settings → Environment Variables (Production y Preview) y redeployá.</p>",
  })).catch(() => {});
}

/** Devuelve el secreto o null (y dispara el aviso). */
export function mailSecret() {
  const s = process.env.MAIL_SECRET;
  if (!s || String(s).length < 16) { avisar(!s ? "no definida" : "muy corta"); return null; }
  return String(s);
}

/** HMAC hex con MAIL_SECRET. Sin secreto → valor aleatorio (nunca coincide al verificar). */
export function hmacMail(data, len = 32) {
  const s = mailSecret();
  if (!s) return crypto.randomBytes(32).toString("hex").slice(0, len);
  return crypto.createHmac("sha256", s).update(String(data)).digest("hex").slice(0, len);
}

/** Clave derivada de 32 bytes (para cifrado). Sin secreto → clave aleatoria por proceso. */
let claveEfimera = null;
export function claveDerivada(etiqueta) {
  const s = mailSecret();
  if (!s) { if (!claveEfimera) claveEfimera = crypto.randomBytes(32); return claveEfimera; }
  return crypto.createHash("sha256").update(etiqueta + ":" + s).digest();
}
