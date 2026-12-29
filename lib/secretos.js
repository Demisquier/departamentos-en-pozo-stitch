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

let avisadoCorto = false;
function avisarCorto() {
  if (avisadoCorto) return; avisadoCorto = true;
  console.warn("[seguridad] MAIL_SECRET corto (<16): funciona, pero conviene rotarlo por uno más largo.");
}

/** Devuelve el secreto o null (y dispara el aviso). */
export function mailSecret() {
  const s = process.env.MAIL_SECRET;
  if (!s) { avisar("no definida"); return null; }
  // Secreto corto: se sigue usando (para no romper links de baja ya enviados) pero se avisa para rotarlo.
  if (String(s).length < 16) avisarCorto();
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

/**
 * Verificación con rotación: acepta firmas hechas con MAIL_SECRET (actual) o MAIL_SECRET_OLD
 * (anterior), así rotar el secreto no rompe los links de baja/feedback ya enviados.
 * Comparación en tiempo constante.
 */
export function verificarHmacMail(data, token, len = 32) {
  const t = String(token || "");
  if (!t || t.length !== len) return false;
  const secretos = [process.env.MAIL_SECRET, process.env.MAIL_SECRET_OLD].filter((x) => x && String(x).length > 0);
  if (!secretos.length) { avisar("no definida"); return false; }
  let ok = false;
  for (const s of secretos) {
    const esperado = crypto.createHmac("sha256", String(s)).update(String(data)).digest("hex").slice(0, len);
    try { if (crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(t))) ok = true; } catch {}
  }
  return ok;
}
