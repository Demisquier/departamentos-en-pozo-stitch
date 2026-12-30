#!/usr/bin/env node
// scripts/migrar-fotos-r2.mjs — OPCIONAL (no se corrió). Copia las fotos de las fichas a Cloudflare R2.
//
// Por qué R2: plan gratis de 10 GB de almacenamiento, 1 millón de escrituras/mes y SIN costo de salida
// (egress). Estimación con el catálogo actual: ~7.000 fotos × ~250 KB ≈ 1,8 GB → USD 0/mes.
// Solo conviene si los portales empiezan a bloquear fotos (el chequeo semanal lo va a mostrar).
//
// Qué hace: por cada URL de foto externa, la descarga UNA vez, la sube a R2 con nombre estable
// (hash de la URL) y escribe data/fotos-r2-map.json { "urlOriginal": "https://<dominio-publico>/fotos/<hash>.jpg" }.
// Después, lib/content.js puede preferir la URL de R2 cuando exista (1 línea; no está activado).
//
// Requisitos (variables de entorno, NO se guardan en el repo):
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_BASE (ej. https://fotos.departamentosenpozo.com.ar)
// Uso:  node scripts/migrar-fotos-r2.mjs --limit 50   (prueba)   ·   node scripts/migrar-fotos-r2.mjs --write
// Respeta: no descarga de portales bloqueados por política (Grupo Marval) y va de a 4 en paralelo.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_BASE } = process.env;
const args = process.argv.slice(2);
const WRITE = args.includes("--write");
const LIMIT = Number(args[args.indexOf("--limit") + 1]) || 0;
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !R2_PUBLIC_BASE) {
  console.error("Faltan variables R2_* (ver encabezado del script)."); process.exit(1);
}
const DATA = path.join(process.cwd(), "data");
const MAPA = path.join(DATA, "fotos-r2-map.json");
const mapa = fs.existsSync(MAPA) ? JSON.parse(fs.readFileSync(MAPA, "utf8")) : {};
const RE_IMG = /^https?:\/\/[^\s"']+\.(?:jpe?g|png|webp|avif)(?:[?#][^\s"']*)?$/i;
const BLOQUEADOS = /marval/i;

function juntar(obj, out, p = 0) {
  if (!obj || p > 6) return;
  if (typeof obj === "string") { if (RE_IMG.test(obj.trim())) out.add(obj.trim()); return; }
  if (Array.isArray(obj)) return obj.forEach((v) => juntar(v, out, p + 1));
  if (typeof obj === "object") for (const [k, v] of Object.entries(obj)) if (k !== "_links" && k !== "content") juntar(v, out, p + 1);
}
const urls = new Set();
for (const f of fs.readdirSync(DATA).filter((f) => /^desarrollo(-extra(-\d+)?)?\.json$|^fotos-overrides\.json$/.test(f))) {
  try { juntar(JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")), urls); } catch {}
}
let pendientes = [...urls].filter((u) => !mapa[u] && !BLOQUEADOS.test(u));
if (LIMIT) pendientes = pendientes.slice(0, LIMIT);
console.log(`Fotos totales: ${urls.size} · ya migradas: ${Object.keys(mapa).length} · a migrar ahora: ${pendientes.length}`);

// --- Firma AWS SigV4 mínima (R2 es compatible con S3) ---
const H = (k, d) => crypto.createHmac("sha256", k).update(d).digest();
const sha = (d) => crypto.createHash("sha256").update(d).digest("hex");
async function putR2(key, body, tipo) {
  const host = `${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  const now = new Date(); const amz = now.toISOString().replace(/[:-]|\.\d{3}/g, ""); const fecha = amz.slice(0, 8);
  const hash = sha(body);
  const canon = ["PUT", `/${R2_BUCKET}/${key}`, "", `content-type:${tipo}`, `host:${host}`, `x-amz-content-sha256:${hash}`, `x-amz-date:${amz}`, "", "content-type;host;x-amz-content-sha256;x-amz-date", hash].join("\n");
  const scope = `${fecha}/auto/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amz, scope, sha(canon)].join("\n");
  const kSig = H(H(H(H("AWS4" + R2_SECRET_ACCESS_KEY, fecha), "auto"), "s3"), "aws4_request");
  const firma = crypto.createHmac("sha256", kSig).update(toSign).digest("hex");
  const auth = `AWS4-HMAC-SHA256 Credential=${R2_ACCESS_KEY_ID}/${scope}, SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date, Signature=${firma}`;
  const r = await fetch(`https://${host}/${R2_BUCKET}/${key}`, { method: "PUT", body, headers: { "Content-Type": tipo, "x-amz-content-sha256": hash, "x-amz-date": amz, Authorization: auth } });
  if (!r.ok) throw new Error("R2 " + r.status);
}

let ok = 0, err = 0, i = 0;
async function worker() {
  while (i < pendientes.length) {
    const u = pendientes[i++];
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (DPP-migracion)" } });
      if (!r.ok) throw new Error("origen " + r.status);
      const tipo = r.headers.get("content-type") || "image/jpeg";
      if (!/^image\//.test(tipo)) throw new Error("no es imagen");
      const buf = Buffer.from(await r.arrayBuffer());
      const ext = (tipo.split("/")[1] || "jpg").replace("jpeg", "jpg").split(";")[0];
      const key = `fotos/${sha(u).slice(0, 24)}.${ext}`;
      if (WRITE) await putR2(key, buf, tipo);
      mapa[u] = `${R2_PUBLIC_BASE.replace(/\/$/, "")}/${key}`; ok++;
    } catch (e) { err++; }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`Migradas: ${ok} · errores: ${err} · modo: ${WRITE ? "write" : "prueba (no sube nada)"}`);
if (WRITE) fs.writeFileSync(MAPA, JSON.stringify(mapa, null, 1) + "\n");
