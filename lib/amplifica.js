// Pricing 2027 v3 (dic-2026). Fuente única para la landing, la calculadora, los mails y los PDFs.
// Regla: nunca perder plata ni regalar margen. Sin precios "fundador". Margen de contribución del servicio ≥ 55%.
// Benchmark (Inversores/Benchmark-Precios-Portales-Agencias.md): portales cobran ~USD 150–230/mes por destacar
// avisos; agencias cobran fee de ~USD 400–1.000/mes + 15–25% de la pauta. Nos posicionamos por debajo, con margen.
export const PAUTA_MINIMA = 1500; // Amplificá (multi-proyecto / lanzamientos)
export const PAUTA_MINIMA_CAMPANA = 300; // plan Campaña por proyecto (pauta USD 300–1.500)
export const FEE_CAMPANA = 199; // fee mínimo mensual del plan Campaña; 20% de la pauta si es mayor
export const PCT_CAMPANA = 0.2;
export const PRECIO_DESTACADO = 79; // posición destacada sola: se vende recién con +5.000 sesiones/mes
export function feeCampana(pauta) {
  const p = Math.max(0, Number(pauta) || 0);
  return p ? Math.max(FEE_CAMPANA, p * PCT_CAMPANA) : 0;
}
export const SETUP = 250; // Amplificá: único, siempre se cobra (armado real de estructura, audiencias y tracking)
export const SETUP_FUNDADOR = SETUP; // compat: ya no hay descuento de setup
// La pauta la prepaga el cliente y se pasa a costo (nunca adelantamos pauta).
// Sobre la pauta se suman: impuestos que cobra la plataforma (IVA + percepciones, a costo, se factura el real)
// y un 6% de costos impositivos y bancarios propios (IIBB, débitos/créditos) que genera ese pasamanos.
export const IMP_PLATAFORMA_EST = 0.24; // estimado Meta/Google Argentina; se factura el real
export const RECARGO_PAUTA = 0.06;
export const RECARGO_MP = 0.08; // si pagan con MercadoPago (comisión + IVA de la comisión). Transferencia: sin recargo.
export const IVA_APARTE = true; // precios + IVA (ajustar según condición fiscal)
export const FEE_MIN_AMPLIFICA = 390;
export const TRAMOS = [
  { hasta: 5000, pct: 0.18, label: "18% (mínimo USD 390)" },
  { hasta: 10000, pct: 0.15, label: "15%" },
  { hasta: Infinity, pct: 0.12, label: "12% (mínimo USD 1.500)" },
];

export function feeAmplifica(inversion) {
  const inv = Math.max(0, Number(inversion) || 0);
  if (!inv) return { fee: 0, tramo: "—" };
  if (inv <= 5000) return { fee: Math.max(FEE_MIN_AMPLIFICA, inv * 0.18), tramo: inv * 0.18 < FEE_MIN_AMPLIFICA ? "Fee mínimo USD 390" : "18% de la pauta" };
  if (inv <= 10000) return { fee: inv * 0.15, tramo: "15% de la pauta" };
  return { fee: Math.max(1500, inv * 0.12), tramo: inv * 0.12 < 1500 ? "Fee mínimo USD 1.500" : "12% de la pauta" };
}

// Fee del servicio según la pauta: hasta USD 1.499 → plan Campaña (USD 199 o 20%); desde USD 1.500 → Amplificá.
export const PAUTA_MINIMA_TOTAL = PAUTA_MINIMA_CAMPANA;
export function feeServicio(pauta) {
  const p = Math.max(0, Number(pauta) || 0);
  if (!p) return { fee: 0, tramo: "—", plan: "" };
  if (p < PAUTA_MINIMA) { const fee = feeCampana(p); return { fee, tramo: fee > FEE_CAMPANA ? "Campaña: 20% de la pauta" : "Campaña: fee mínimo USD 199", plan: "Campaña" }; }
  return { ...feeAmplifica(p), plan: "Amplificá" };
}

// Costo total de la pauta para el cliente: pauta + impuestos de plataforma (estimado) + 6% costos de pasamanos.
export function costoPauta(pauta) {
  const p = Math.max(0, Number(pauta) || 0);
  const imp = p * IMP_PLATAFORMA_EST;
  const rec = (p + imp) * RECARGO_PAUTA;
  return { pauta: p, impuestos: imp + rec, total: p + imp + rec };
}

// Sin garantías en efectivo: compensación sin costo para nosotros.
export const GARANTIA_PLANES = "Si en los primeros 60 días la Campaña no generó ninguna consulta, sumamos un mes de Destacado sin cargo. La pauta no se reintegra porque ya se pagó a Meta o Google.";
export const GARANTIA_AMPLIFICA = "Si el primer mes el costo por lead supera el doble del estimado, rehacemos la estrategia sin cargo de servicio y sumamos un mes de Destacado sin cargo.";

// ── Supuestos de estimación (públicos y conservadores). Actualizar cada mes con el panel real. ──
// CPL de referencia Meta Ads inmobiliario Argentina: USD 15–35 por lead (rangos publicados por proveedores 2026,
// estimado; ver benchmark). NO es una garantía: el real se informa en el reporte.
export const CPL_MIN = 15;
export const CPL_MAX = 35;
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
  const { fee } = feeServicio(p);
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

// Planes por proyecto: precio = servicio. La pauta va APARTE, prepaga y a costo (100% a Meta/Google).
// Sin precio fundador. Margen de contribución del servicio ≥ 55% (ver Inversores/Rentabilidad-Precios.md).
export const PLANES_DEV = [
  { id: "gratis", nombre: "Publicación", precio: 0, pauta: 0, incluye: ["Ficha completa del proyecto", "Consultas directo a tu mail o WhatsApp", "Reporte privado por proyecto", "Insignia “Datos verificados”"], logras: "Presencia en el catálogo especializado y datos reales de cómo rinde cada ficha." },
  { id: "campana", nombre: "Campaña", precio: FEE_CAMPANA, pauta: PAUTA_MINIMA_CAMPANA, pautaAparte: true, unidad: "por proyecto", incluye: ["Campaña en Meta: formularios de lead + remarketing hacia tu ficha", "Audiencias por barrio, precio y ambientes", "Creatividades a partir de tu material", "Leads directo a tu mail/WhatsApp con el origen marcado", "Fee USD 199 o 20% de la pauta, lo que sea mayor (pauta hasta USD 1.500)", "Reporte mensual con costo por consulta"], logras: "Entre 8 y 20 consultas por mes con USD 300 de pauta (estimado con CPL de USD 15–35), medidas en tu reporte." },
  { id: "amplifica", nombre: "Amplificá", precio: null, pauta: PAUTA_MINIMA, incluye: ["Campañas a medida para lanzamientos o varios proyectos", "Meta y Google desde nuestra cuenta", "Fee escalonado: 18% → 15% → 12% de la pauta (mínimo USD 390)", "Setup único USD 250", "Reporte quincenal y optimización continua"], logras: "Volumen de leads predecible para lanzamientos o carteras grandes." },
];

export const PLANES_DIR = [
  { id: "basico", nombre: "Perfil básico", precio: 0, pauta: 0, incluye: ["Tu empresa en el directorio de su rubro", "Datos de contacto y web", "Zona de cobertura"], logras: "Que te encuentren quienes ya buscan proveedores de obra." },
  { id: "pro", nombre: "Perfil Pro", precio: 35, pauta: 0, incluye: ["Página propia de tu empresa: logo, fotos, servicios, showrooms y obras", "Formulario de presupuesto y WhatsApp", "Indexable en Google con datos estructurados", "Reporte mensual de visitas y contactos"], logras: "Un perfil que vende, por menos de lo que cuesta un aviso mensual en un portal." },
  { id: "destacado", nombre: "Destacado en el rubro", precio: 99, pauta: 20, incluye: ["Todo lo de Perfil Pro", "Primeros 3 lugares del rubro, etiquetado “Destacado”", "Campaña mensual de USD 20 a desarrolladoras y constructoras (Meta), incluida", "Mención en el newsletter a desarrolladoras"], logras: "Ser la primera opción del rubro, con exposición pagada asegurada mientras el directorio crece." },
];
