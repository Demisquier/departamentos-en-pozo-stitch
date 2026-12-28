// lib/monitor.js — Reporte de errores sin SDK (opcional, por env).
//  - SENTRY_DSN: manda el error a Sentry vía su API de "envelopes" (no requiere @sentry/nextjs).
//  - ERROR_WEBHOOK_URL: alternativa genérica (Slack/Discord/Make): POST JSON { text }.
//  - Sin ninguna: sólo console.error (queda en los logs de Vercel).
// Nunca tira: el monitoreo no puede romper el request.

function parseDsn(dsn) {
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/^\//, "");
    return { key: u.username, host: u.host, protocol: u.protocol, projectId };
  } catch { return null; }
}

export async function reportarError(err, contexto = {}) {
  const e = err instanceof Error ? err : new Error(String(err));
  const ctx = Object.fromEntries(Object.entries(contexto || {}).map(([k, v]) => [k, String(v).slice(0, 300)]));
  console.error("[error]", ctx.donde || "", e.message);
  const tareas = [];
  const d = process.env.SENTRY_DSN && parseDsn(process.env.SENTRY_DSN);
  if (d && d.key && d.projectId) {
    const evento = {
      event_id: crypto.randomUUID().replace(/-/g, ""),
      timestamp: Date.now() / 1000,
      platform: "javascript",
      level: "error",
      environment: process.env.VERCEL_ENV || "development",
      release: process.env.VERCEL_GIT_COMMIT_SHA || undefined,
      exception: { values: [{ type: e.name, value: e.message, stacktrace: e.stack ? { frames: e.stack.split("\n").slice(1, 15).reverse().map((l) => ({ function: l.trim() })) } : undefined }] },
      tags: ctx,
    };
    const envelope = JSON.stringify({ event_id: evento.event_id, sent_at: new Date().toISOString() }) + "\n" + JSON.stringify({ type: "event" }) + "\n" + JSON.stringify(evento);
    tareas.push(fetch(`${d.protocol}//${d.host}/api/${d.projectId}/envelope/`, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope", "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${d.key}, sentry_client=dpp-monitor/1.0` },
      body: envelope,
    }).catch(() => {}));
  }
  if (process.env.ERROR_WEBHOOK_URL) {
    tareas.push(fetch(process.env.ERROR_WEBHOOK_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: `⚠️ departamentosenpozo: ${ctx.donde || "error"} — ${e.message}`.slice(0, 900) }),
    }).catch(() => {}));
  }
  if (tareas.length) await Promise.race([Promise.allSettled(tareas), new Promise((r) => setTimeout(r, 2500))]);
}
