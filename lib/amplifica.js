// Pricing de Amplificá (campañas gestionadas Meta/Google). Fuente única para la landing, la calculadora y los mails.
export const PAUTA_MINIMA = 300;
export const SETUP = 300; // bonificado con compromiso de 3 meses
export const TRAMOS = [
  { hasta: 2000, pct: 0.15, label: "15% (mínimo USD 150)" },
  { hasta: 6000, pct: 0.12, label: "12%" },
  { hasta: Infinity, fijo: 750, label: "Fijo USD 750" },
];

export function feeAmplifica(inversion) {
  const inv = Math.max(0, Number(inversion) || 0);
  if (!inv) return { fee: 0, tramo: "—" };
  if (inv <= 2000) return { fee: Math.max(150, inv * 0.15), tramo: inv * 0.15 < 150 ? "Fee mínimo USD 150" : "15% de la pauta" };
  if (inv <= 6000) return { fee: inv * 0.12, tramo: "12% de la pauta" };
  return { fee: 750, tramo: "Fijo USD 750" };
}
