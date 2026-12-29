// lib/mercadoExterno.js — Datos de mercado de TERCEROS, citados con fuente y mes.
// Actualizar a mano cuando sale un nuevo Index (mensual). Nunca inventar cifras: cada valor sale
// del informe enlazado en `url`.
export const MERCADO = {
  fuente: "Index Zonaprop CABA",
  mes: "noviembre 2026",
  url: "https://www.zonaprop.com.ar/blog/wp-content/uploads/2026/12/INDEX-CABA-REPORTE-2026-11.pdf",
  usadoM2: 2501,          // USD/m² medio de departamentos en venta en CABA
  monoUsd: 111000,        // monoambiente medio 40 m² (venta)
  dosAmbUsd: 132000,      // 2 ambientes 50 m²
  tresAmbUsd: 181000,     // 3 ambientes 70 m²
  monoAlq: 786735,        // ARS/mes monoambiente 40 m² (dato de octubre 2026: el resumen web de noviembre solo publica 2 amb.)
  dosAmbAlq: 916227,      // ARS/mes 2 ambientes 50 m²
  rentaCaba: 5.69,        // % bruto anual (relación alquiler/precio)
  aniosRecupero: 17.6,
  // Retorno bruto anual por región (informe de octubre 2026; noviembre confirma Lugano y Nueva Pompeya como top renta).
  // Revalidar con el PDF de noviembre cuando sea accesible.
  rentaRegion: [
    ["Sur", 9.1], ["Sur-Este", 6.7], ["Oeste", 6.6], ["Macrocentro", 6.5], ["Eje Central", 6.3],
    ["Noroeste", 5.8], ["Corredor Noroeste", 5.5], ["Corredor Norte", 4.8],
  ],
  rentaMax: ["Lugano", 9.6],
  rentaMin: ["Puerto Madero", 3.3],
  topRenta: ["Lugano", "Nueva Pompeya"],
};
