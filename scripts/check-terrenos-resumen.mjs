#!/usr/bin/env node
// scripts/check-terrenos-resumen.mjs — Lo usa el workflow de GitHub Actions antes de aplicar cambios.
// Lee data/terrenos-resumen.json (generado por la corrida de prueba) y decide si es seguro aplicar.
// Sale con código 1 (no aplicar) si hay "posible cambio de formato" o más de 30 bajas en una misma fuente.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MAX_BAJAS = Number(process.env.MAX_BAJAS_POR_FUENTE || 30);
// Por defecto lee el resumen de la corrida de prueba (RESUMEN_PRUEBA=1); si no existe, el de la última corrida real.
const prueba = path.join(ROOT, "data", "terrenos-resumen-prueba.json");
const resumenPath = fs.existsSync(prueba) ? prueba : path.join(ROOT, "data", "terrenos-resumen.json");
const terrenosPath = path.join(ROOT, "data", "terrenos.json");

if (!fs.existsSync(resumenPath)) { console.log("No hay data/terrenos-resumen.json: no aplico."); process.exit(1); }
const r = JSON.parse(fs.readFileSync(resumenPath, "utf8"));
const errores = (r.errores || []).map(String);
if (errores.some((e) => /cambio de formato/i.test(e))) {
  console.log("ALERTA: posible cambio de formato en una fuente. No se aplican cambios.\n" + errores.join("\n"));
  process.exit(1);
}
// Bajas por fuente: viene en el resumen; si no, se calcula buscando la fuente de cada slug en terrenos.json.
let porFuente = r.bajasPorFuente;
if (!porFuente) {
  const t = JSON.parse(fs.readFileSync(terrenosPath, "utf8"));
  const fuenteDe = new Map((t.items || []).map((i) => [i.slug, i.fuente || "sin fuente"]));
  porFuente = {};
  for (const s of r.bajas || []) { const f = fuenteDe.get(s) || "sin fuente"; porFuente[f] = (porFuente[f] || 0) + 1; }
}
const excedidas = Object.entries(porFuente).filter(([, n]) => n > MAX_BAJAS);
console.log("Bajas por fuente:", JSON.stringify(porFuente));
if (excedidas.length) { console.log(`ALERTA: más de ${MAX_BAJAS} bajas en: ${excedidas.map(([f, n]) => `${f} (${n})`).join(", ")}. No se aplican cambios.`); process.exit(1); }
console.log("OK: se puede aplicar.");
