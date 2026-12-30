#!/usr/bin/env node
// scripts/snapshot-indice.mjs — Cierra el mes del Índice de precios en pozo.
// Uso (día 1 de cada mes, desde la carpeta del repo o SUBIR-A-GITHUB):
//   node scripts/snapshot-indice.mjs            → guarda el snapshot del mes ANTERIOR si falta
//   node scripts/snapshot-indice.mjs --mes-actual  → guarda el mes en curso (p.ej. para sembrar)
//   BASE_URL=http://localhost:3000 node scripts/snapshot-indice.mjs  → contra un server local
// Lee /indice-precios-pozo/actual.json (sitio vivo) y agrega/actualiza la fila en
// data/indice-historico.json. Después: deploy normal (Deploy-Pozo.command).
// Nota: corriendo el día 1 temprano, el "actual.json" todavía refleja el catálogo del cierre del mes.
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "https://departamentosenpozo.com.ar";
const FILE = path.resolve(process.cwd(), "data/indice-historico.json");
const mesActual = process.argv.includes("--mes-actual");

const res = await fetch(`${BASE}/indice-precios-pozo/actual.json`, { headers: { "User-Agent": "dpp-snapshot-indice" } });
if (!res.ok) { console.error("No pude leer actual.json:", res.status); process.exit(1); }
const snap = await res.json();

let mes = snap.mes;
if (!mesActual) {
  const [y, m] = snap.mes.split("-").map(Number);
  const d = new Date(y, m - 2, 1); // mes anterior
  mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const hist = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : { meses: [] };
hist.meses = hist.meses || [];
if (!mesActual && hist.meses.some((x) => x.mes === mes && !x.parcial)) {
  console.log(`El mes ${mes} ya está cerrado. Nada que hacer.`);
  process.exit(0);
}
// --mes-actual guarda un corte PARCIAL (semilla); el cierre del día 1 lo reemplaza por el definitivo.
const fila = { ...snap, mes, parcial: mesActual };
hist.meses = hist.meses.filter((x) => x.mes !== mes).concat(fila).sort((a, b) => a.mes.localeCompare(b.mes));
fs.writeFileSync(FILE, JSON.stringify(hist, null, 2) + "\n");
console.log(`Guardado ${mes}: mediana USD ${fila.global.medM2}/m² (${fila.global.nM2} proyectos, ${Object.keys(fila.barrios).length} barrios).`);
