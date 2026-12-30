#!/usr/bin/env node
// scripts/validar-json.mjs — Valida que los archivos pasados como argumento sean JSON válido.
// Opcional: MIN_TERRENOS=200 exige un mínimo de terrenos disponibles en data/terrenos.json.
import fs from "node:fs";
let ok = true;
for (const f of process.argv.slice(2)) {
  try { JSON.parse(fs.readFileSync(f, "utf8")); console.log("JSON OK:", f); }
  catch (e) { ok = false; console.log("JSON INVÁLIDO:", f, e.message); }
}
const min = Number(process.env.MIN_TERRENOS || 0);
if (min) {
  const t = JSON.parse(fs.readFileSync("data/terrenos.json", "utf8"));
  const disp = (t.items || []).filter((i) => i.estado !== "baja").length;
  console.log("Terrenos disponibles:", disp);
  if (disp < min) { ok = false; console.log(`Menos de ${min} disponibles: algo salió mal.`); }
}
process.exit(ok ? 0 : 1);
