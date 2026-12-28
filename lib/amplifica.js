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

// ── Supuestos de estimación (públicos y conservadores). Actualizar cada mes con el panel real. ──
// CPL de referencia Meta Ads Argentina (todas las industrias, dic-24 → dic-25: USD 13,5 → 19,5, Superads).
// Usamos un rango conservador USD 10–20 por lead. NO es una garantía: el real se informa en el reporte.
export const CPL_MIN = 10;
export const CPL_MAX = 20;
// Orgánico: promedios reales del panel propio, últimos 30 días a dic-2026 (sin bots).
export const PANEL = { fichas: 636, visitas: 2840, leads: 96, wa: 4, impresiones: 18574, sesiones28d: 2022, fecha: "dic 2026" };
export const ORG_VIS_FICHA = PANEL.visitas / PANEL.fichas; // ≈ 4,5 visitas por ficha por mes
export const ORG_CONT_FICHA = (PANEL.leads + PANEL.wa) / PANEL.fichas; // ≈ 0,16 contactos por ficha por mes
export const ORG_CR = (PANEL.leads + PANEL.wa) / PANEL.visitas; // ≈ 3,5%

export function estimarPauta(pauta) {
  const p = Math.max(0, Number(pauta) || 0);
  const leadsMin = Math.floor(p / CPL_MAX);
  const leadsMax = Math.floor(p / CPL_MIN);
  const { fee } = feeAmplifica(p);
  const total = p + fee;
  return {
    pauta: p, fee, total, leadsMin, leadsMax,
    costoLeadMin: leadsMax ? total / leadsMax : null,
    costoLeadMax: leadsMin ? total / leadsMin : null,
  };
}

export function estimarOrganico(fichas) {
  const f = Math.max(0, Number(fichas) || 0);
  return { visitas: Math.round(f * ORG_VIS_FICHA), contactos: Math.round(f * ORG_CONT_FICHA * 10) / 10 };
}

// Exposición pagada para el directorio (CPM de referencia, estimado; el real se informa).
export const CPM = { meta: [2, 5], linkedin: [25, 50] };
export function estimarExposicion(pauta, canal = "meta") {
  const [lo, hi] = CPM[canal] || CPM.meta;
  const p = Math.max(0, Number(pauta) || 0);
  return { impMin: Math.round((p / hi) * 1000), impMax: Math.round((p / lo) * 1000) };
}

// Planes con campaña incluida: cada plan pago reserva una parte para pauta que corremos nosotros.
export const PLANES_DEV = [
  { id: "gratis", nombre: "Publicación", precio: 0, pauta: 0, incluye: ["Ficha completa del proyecto", "Consultas directo a tu mail o WhatsApp", "Reporte privado por proyecto", "Insignia “Datos verificados”"], logras: "Presencia en el catálogo especializado y datos reales de cómo rinde cada ficha." },
  { id: "destacado", nombre: "Destacado", precio: 149, pauta: 50, incluye: ["Todo lo de Publicación", "Posición destacada y etiquetada en tu barrio y en la home", "Campaña mínima de USD 50 en Meta hacia tu ficha", "Reporte con resultado de la campaña"], logras: "Más visibilidad orgánica + tráfico pago garantizado aunque el sitio todavía tenga poco tráfico." },
  { id: "amplifica", nombre: "Amplificá", precio: null, pauta: 300, incluye: ["Campañas en Meta y Google desde nuestra cuenta", "Audiencias y keywords con la demanda real del sitio", "Leads directo con el origen marcado", "Reporte mensual con costo por lead"], logras: "Volumen de leads predecible y medido, con costo por lead transparente." },
];

export const PLANES_DIR = [
  { id: "basico", nombre: "Perfil básico", precio: 0, pauta: 0, incluye: ["Tu empresa en el directorio de su rubro", "Datos de contacto y web", "Zona de cobertura"], logras: "Que te encuentren quienes ya buscan proveedores de obra." },
  { id: "premium", nombre: "Perfil Premium", precio: 79, pauta: 30, incluye: ["Logo, fotos y descripción ampliada", "WhatsApp y formulario de contacto", "Campaña mínima de USD 30 a desarrolladoras (Meta/LinkedIn)", "Reporte mensual de visitas y contactos"], logras: "Un perfil que vende y una campaña que te pone frente a desarrolladoras activas." },
  { id: "destacado", nombre: "Destacado en el rubro", precio: 149, pauta: 60, incluye: ["Todo lo de Premium", "Primeros 3 lugares del rubro, etiquetado “Destacado”", "Campaña de USD 60 segmentada a desarrolladoras y constructoras", "Mención en el newsletter a desarrolladoras"], logras: "Ser la primera opción del rubro, con exposición pagada garantizada." },
];
