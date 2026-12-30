// Pricing de Amplificá (campañas gestionadas Meta/Google). Fuente única para la landing, la calculadora y los mails.
export const PAUTA_MINIMA = 500;
export const SETUP = 150; // único; 50% bonificado con compromiso de 3 meses (cubre igual el armado)
export const SETUP_FUNDADOR = 75;
// Regla 2027: nunca perder plata. La pauta la prepaga el cliente y se pasa a costo (nunca adelantamos pauta).
// Sobre la pauta se suman: impuestos que cobra la plataforma (IVA + percepciones, a costo, se factura el real)
// y un 6% de costos impositivos y bancarios propios (IIBB, débitos/créditos) que genera ese pasamanos.
export const IMP_PLATAFORMA_EST = 0.24; // estimado Meta/Google Argentina; se factura el real
export const RECARGO_PAUTA = 0.06;
export const RECARGO_MP = 0.08; // si pagan con MercadoPago (comisión + IVA de la comisión). Transferencia: sin recargo.
export const IVA_APARTE = true; // precios + IVA (ajustar según condición fiscal)
export const TRAMOS = [
  { hasta: 2000, pct: 0.15, label: "15% (mínimo USD 120)" },
  { hasta: 6000, pct: 0.12, label: "12%" },
  { hasta: Infinity, pct: 0.10, label: "10% (mínimo USD 720)" },
];

export function feeAmplifica(inversion) {
  const inv = Math.max(0, Number(inversion) || 0);
  if (!inv) return { fee: 0, tramo: "—" };
  if (inv <= 2000) return { fee: Math.max(120, inv * 0.15), tramo: inv * 0.15 < 120 ? "Fee mínimo USD 120" : "15% de la pauta" };
  if (inv <= 6000) return { fee: inv * 0.12, tramo: "12% de la pauta" };
  return { fee: Math.max(720, inv * 0.10), tramo: inv * 0.10 < 720 ? "Fee mínimo USD 720" : "10% de la pauta" };
}

// Costo total de la pauta para el cliente: pauta + impuestos de plataforma (estimado) + 6% costos de pasamanos.
export function costoPauta(pauta) {
  const p = Math.max(0, Number(pauta) || 0);
  const imp = p * IMP_PLATAFORMA_EST;
  const rec = (p + imp) * RECARGO_PAUTA;
  return { pauta: p, impuestos: imp + rec, total: p + imp + rec };
}

// Sin garantías en efectivo: compensación sin costo para nosotros.
export const GARANTIA_PLANES = "Si en los primeros 60 días la campaña no generó ninguna consulta, te damos un mes extra de ficha destacada sin cargo. La pauta no se reintegra porque ya se pagó a Meta o Google.";
export const GARANTIA_AMPLIFICA = "Si el primer mes el costo por lead supera el doble del estimado, rehacemos la estrategia sin cargo y sumamos un mes de ficha destacada gratis.";

// ── Supuestos de estimación (públicos y conservadores). Actualizar cada mes con el panel real. ──
// CPL de referencia Meta Ads Argentina (todas las industrias, dic-24 → dic-25: USD 13,5 → 19,5, Superads).
// Usamos un rango conservador USD 10–20 por lead. NO es una garantía: el real se informa en el reporte.
export const CPL_MIN = 10;
export const CPL_MAX = 20;
// Orgánico: promedios reales del panel propio, últimos 30 días a dic-2026 (sin bots).
export const PANEL = { fichas: 636, visitas: 2840, leads: 96, wa: 4, impresiones: 18574, sesiones28d: 2022, fecha: "dic 2026" };
export const PANEL_90 = { sesiones: 7198, visitas: 4010, leads: 114, wa: 8, impresiones: 27743, cr: 0.03, desde: "oct 2026", hasta: "dic 2026" };
export const ORG_VIS_FICHA = PANEL.visitas / PANEL.fichas; // ≈ 4,5 visitas por ficha por mes
export const ORG_CONT_FICHA = (PANEL.leads + PANEL.wa) / PANEL.fichas; // ≈ 0,16 contactos por ficha por mes
export const ORG_CR = (PANEL.leads + PANEL.wa) / PANEL.visitas; // ≈ 3,5%

export function estimarPauta(pauta) {
  const p = Math.max(0, Number(pauta) || 0);
  const leadsMin = Math.floor(p / CPL_MAX);
  const leadsMax = Math.floor(p / CPL_MIN);
  const { fee } = feeAmplifica(p);
  const total = costoPauta(p).total + fee;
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

// Planes por proyecto: precio = servicio (fee). La pauta va APARTE, prepaga y a costo (100% a Meta/Google).
// fundador = precio con compromiso de 3 meses; vuelve a lista al 4.º mes. Margen de contribución ≥ 40% en ambos.
export const PLANES_DEV = [
  { id: "gratis", nombre: "Publicación", precio: 0, pauta: 0, incluye: ["Ficha completa del proyecto", "Consultas directo a tu mail o WhatsApp", "Reporte privado por proyecto", "Insignia “Datos verificados”"], logras: "Presencia en el catálogo especializado y datos reales de cómo rinde cada ficha." },
  { id: "impulso", nombre: "Impulso", precio: 55, fundador: 49, pauta: 50, pautaAparte: true, unidad: "por proyecto", incluye: ["Todo lo de Publicación", "Campaña mensual en Meta hacia tu ficha (pauta desde USD 50, aparte)", "Audiencia por barrio, precio y ambientes", "Reporte mensual con consultas y costo por consulta"], logras: "Entre 2 y 4 consultas extra por mes con USD 50 de pauta (estimado), medidas en tu reporte." },
  { id: "crecimiento", nombre: "Crecimiento", precio: 139, fundador: 129, pauta: 150, pautaAparte: true, unidad: "por proyecto", incluye: ["Todo lo de Impulso", "Meta + Google: búsqueda y remarketing (pauta desde USD 150, aparte)", "Creatividades a partir de tu material", "Posición destacada en tu barrio cuando se active (sin costo extra)", "Reporte quincenal"], logras: "Entre 7 y 15 consultas extra por mes con USD 150 de pauta (estimado), con optimización cada 15 días." },
  { id: "amplifica", nombre: "Amplificá", precio: null, pauta: PAUTA_MINIMA, incluye: ["Campañas a medida para uno o varios proyectos", "Meta y Google desde nuestra cuenta", "Leads directo con el origen marcado", "Fee escalonado: 15% → 12% → 10%"], logras: "Volumen de leads predecible para lanzamientos o carteras grandes." },
];

export const PLANES_DIR = [
  { id: "basico", nombre: "Perfil básico", precio: 0, pauta: 0, incluye: ["Tu empresa en el directorio de su rubro", "Datos de contacto y web", "Zona de cobertura"], logras: "Que te encuentren quienes ya buscan proveedores de obra." },
  { id: "pro", nombre: "Perfil Pro", precio: 39, fundador: 35, pauta: 10, incluye: ["Página propia de tu empresa: logo, fotos, servicios y obras", "WhatsApp y formulario de contacto", "Campaña mensual de USD 10 a desarrolladoras y constructoras (Meta), incluida", "Reporte mensual de visitas y contactos"], logras: "Un perfil que vende y entre 2.000 y 5.000 impresiones pagas por mes frente a quienes compran." },
  { id: "destacado", nombre: "Destacado en el rubro", precio: 95, fundador: 85, pauta: 25, incluye: ["Todo lo de Perfil Pro", "Primeros 3 lugares del rubro, etiquetado “Destacado”", "Campaña de USD 25 a desarrolladoras (Meta), incluida", "Mención en el newsletter a desarrolladoras"], logras: "Ser la primera opción del rubro, con exposición pagada garantizada mientras el directorio crece." },
];
