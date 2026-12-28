"use client";
// app/global-error.jsx — Pantalla de error de último recurso + reporte a /api/errores.
import { useEffect } from "react";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    try {
      fetch("/api/errores/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensaje: error && error.message, stack: error && error.stack, digest: error && error.digest, ruta: typeof location !== "undefined" ? location.pathname : "" }),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }, [error]);
  return (
    <html lang="es">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#FAF8F3", color: "#0B1530", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <main style={{ maxWidth: 480, padding: 32, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 12 }}>Algo salió mal</h1>
          <p style={{ color: "#5B6475", marginBottom: 24 }}>Ya nos llegó el aviso. Probá de nuevo en unos segundos.</p>
          <button onClick={() => reset()} style={{ background: "#0B1530", color: "#fff", border: 0, borderRadius: 6, padding: "12px 20px", fontSize: 15, cursor: "pointer" }}>Reintentar</button>
          <p style={{ marginTop: 16 }}><a href="/" style={{ color: "#0B1530" }}>Volver al inicio</a></p>
        </main>
      </body>
    </html>
  );
}
