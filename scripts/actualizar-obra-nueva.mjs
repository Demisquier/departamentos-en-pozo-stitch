#!/usr/bin/env node
// scripts/actualizar-obra-nueva.mjs — Genera data/obra-nueva-barrio.json desde el dataset
// abierto "Obras registradas" del GCBA (fecha, expediente, ubicación, tipo de obra, m²).
//
// Uso (en la Mac, con internet):
//   node scripts/actualizar-obra-nueva.mjs --csv https://.../obras-registradas.csv --write
//   node scripts/actualizar-obra-nueva.mjs --archivo ~/Downloads/obras-registradas.csv --write
// El link del CSV está en https://data.buenosaires.gob.ar/dataset/obras-registradas (botón
// "Descargar"). El script detecta solo las columnas de barrio, fecha, tipo de obra y superficie,
// se queda con obra nueva (no ampliaciones/demoliciones) y agrega por barrio y año.
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const WRITE = argv.includes("--write");
const OUT = path.join(process.cwd(), "data", "obra-nueva-barrio.json");
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

function parseCSV(txt) {
  const sep = (txt.split("\n")[0].match(/;/g) || []).length > (txt.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; continue; }
    if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ""; } else if (c === "\n") { row.push(cur.replace(/\r$/, "")); rows.push(row); row = []; cur = ""; } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
const col = (head, ...pats) => head.findIndex((h) => pats.some((p) => p.test(norm(h))));

async function main() {
  let txt;
  if (arg("--archivo")) txt = fs.readFileSync(arg("--archivo").replace(/^~/, process.env.HOME), "utf8");
  else if (arg("--csv")) { const r = await fetch(arg("--csv")); if (!r.ok) throw new Error(`HTTP ${r.status}`); txt = await r.text(); }
  else { console.error("Pasá --csv <url> o --archivo <ruta>"); process.exit(1); }

  const [head, ...rows] = parseCSV(txt);
  const iB = col(head, /^barrio/), iF = col(head, /fecha/), iT = col(head, /tipo.*obra|^tipo/), iM = col(head, /m2|superficie|metros/);
  if (iB < 0 || iF < 0) throw new Error(`No encontré columnas barrio/fecha en: ${head.join(" | ")}`);

  const agg = new Map(); const anios = new Set();
  for (const r of rows) {
    const tipo = iT >= 0 ? norm(r[iT]) : "obra nueva";
    if (iT >= 0 && !/nueva|nuevo/.test(tipo)) continue;
    const anio = (String(r[iF]).match(/(20\d{2}|19\d{2})/) || [])[1];
    const barrio = String(r[iB] || "").trim();
    if (!anio || !barrio) continue;
    const m2 = iM >= 0 ? Number(String(r[iM]).replace(/\./g, "").replace(",", ".")) || 0 : 0;
    anios.add(anio);
    const k = barrio.toUpperCase();
    if (!agg.has(k)) agg.set(k, { barrio: barrio.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\B\w+/g, (w) => w.toLowerCase()), porAnio: {} });
    const a = agg.get(k).porAnio[anio] || (agg.get(k).porAnio[anio] = { obras: 0, m2: 0 });
    a.obras++; a.m2 += m2;
  }
  const listaAnios = [...anios].sort().slice(-6);
  const barrios = [...agg.values()].map((b) => ({ ...b, porAnio: Object.fromEntries(listaAnios.map((y) => [y, b.porAnio[y] || { obras: 0, m2: 0 }])) }))
    .sort((a, b) => (b.porAnio[listaAnios.at(-1)]?.m2 || 0) - (a.porAnio[listaAnios.at(-1)]?.m2 || 0));
  const prev = JSON.parse(fs.readFileSync(OUT, "utf8"));
  const out = { ...prev, _actualizado: new Date().toISOString().slice(0, 10), anios: listaAnios, barrios };
  console.log(`${barrios.length} barrios · años ${listaAnios.join(", ")} · columnas: barrio=${head[iB]} fecha=${head[iF]} tipo=${head[iT] ?? "-"} m2=${head[iM] ?? "-"}`);
  if (WRITE) fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n"); else console.log("(dry-run: agregá --write)");
}
main().catch((e) => { console.error(e.message); process.exit(1); });
