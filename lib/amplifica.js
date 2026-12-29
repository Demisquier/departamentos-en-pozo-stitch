// Pricing de Amplificá (campañas gestionadas Meta/Google). Fuente única para la landing, la calculadora y los mails.
export const PAUTA_MINIMA = 300;
export const SETUP = 150; // bonificado con compromiso de 3 meses (precio fundador)
// Filosofía 2027: ganar por volumen. Fee más bajo con mínimo chico; el cliente tiene que ver resultados y renovar.
export const TRAMOS = [
  { hasta: 2000, pct: 0.12, label: "12% (mínimo USD 60)" },
  { hasta: 6000, pct: 0.10, label: "10%" },
  { hasta: Infinity, fijo: 600, label: "Fijo USD 600" },
];

export function feeAmplifica(inversion) {
  const inv = Math.max(0, Number(inversion) || 0);
  if (!inv) return { fee: 0, tramo: "—" };
  if (inv <= 2000) return { fee: Math.max(60, inv * 0.12), tramo: inv * 0.12 < 60 ? "Fee mínimo USD 60" : "12% de la pauta" };
  if (inv <= 6000) return { fee: inv * 0.10, tramo: "10% de la pauta" };
  return { fee: 600, tramo: "Fijo USD 600" };
}

// Garantías (sin prometer resultados): costo acotado para nosotros, señal fuerte para el cliente.
export const GARANTIA_PLANES = "Si en los primeros 60 días la campaña no generó ninguna consulta, el tercer mes de servicio es bonificado (la pauta se invierte igual).";
export const GARANTIA_AMPLIFICA = "Si el primer mes el costo por lead supera el doble del estimado, el fee del segundo mes es la mitad.";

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
// precio = lista mensual; fundador = precio con compromiso de 3 meses (primeros clientes). La pauta no se descuenta nunca.
export const PLANES_DEV = [
  { id: "gratis", nombre: "Publicación", precio: 0, pauta: 0, incluye: ["Ficha completa del proyecto", "Consultas directo a tu mail o WhatsApp", "Reporte privado por proyecto", "Insignia “Datos verificados”"], logras: "Presencia en el catálogo especializado y datos reales de cómo rinde cada ficha." },
  { id: "impulso", nombre: "Impulso", precio: 59, fundador: 49, pauta: 40, unidad: "por proyecto", incluye: ["Todo lo de Publicación", "Campaña mensual de USD 40 en Meta hacia tu ficha", "Audiencia por barrio, precio y ambientes", "Reporte mensual con consultas y costo por consulta"], logras: "Entre 2 y 4 consultas extra por mes (estimado), medidas en tu reporte." },
  { id: "crecimiento", nombre: "Crecimiento", precio: 149, fundador: 129, pauta: 100, unidad: "por proyecto", incluye: ["Todo lo de Impulso", "Campaña de USD 100 en Meta + Google (búsqueda y remarketing)", "Creatividades a partir de tu material", "Posición destacada en tu barrio cuando se active (sin costo extra)", "Reporte quincenal"], logras: "Entre 5 y 10 consultas extra por mes (estimado), con optimización cada 15 días." },
  { id: "amplifica", nombre: "Amplificá", precio: null, pauta: 300, incluye: ["Campañas a medida para uno o varios proyectos", "Meta y Google desde nuestra cuenta", "Leads directo con el origen marcado", "Fee escalonado: 12% → 10% → fijo USD 600"], logras: "Volumen de leads predecible para lanzamientos o carteras grandes." },
];

export const PLANES_DIR = [
  { id: "basico", nombre: "Perfil básico", precio: 0, pauta: 0, incluye: ["Tu empresa en el directorio de su rubro", "Datos de contacto y web", "Zona de cobertura"], logras: "Que te encuentren quienes ya buscan proveedores de obra." },
  { id: "pro", nombre: "Perfil Pro", precio: 29, fundador: 24, pauta: 12, incluye: ["Página propia de tu empresa: logo, fotos, servicios y obras", "WhatsApp y formulario de contacto", "Campaña mensual de USD 12 a desarrolladoras y constructoras (Meta)", "Reporte mensual de visitas y contactos"], logras: "Un perfil que vende y entre 2.400 y 6.000 impresiones pagas por mes frente a quienes compran." },
  { id: "destacado", nombre: "Destacado en el rubro", precio: 69, fundador: 59, pauta: 30, incluye: ["Todo lo de Perfil Pro", "Primeros 3 lugares del rubro, etiquetado “Destacado”", "Campaña de USD 30 a desarrolladoras (Meta + LinkedIn)", "Mención en el newsletter a desarrolladoras"], logras: "Ser la primera opción del rubro, con exposición pagada garantizada mientras el directorio crece." },
];
