'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import ProjectCard from '../_ui/ProjectCard';
import BarrioModal from '../_ui/BarrioModal';
import GuardarBusqueda from '../_ui/GuardarBusqueda';
import { useCargarMas, CargarMas } from '../_ui/ds/Listado';
import MapaResultados, { CarruselMapa, TarjetaMapa, etiquetaPrecio, enZona } from '../_ui/ds/MapaResultados';
import { leerAfinidad, puntajeAfinidad, grupoPers, encajaPerfil } from '../../lib/afinidad';

// Normaliza un nombre de barrio (saca acentos, minúsculas) para dedupe/match acento-insensible.
const NORM = (s) => String(s || '').normalize('NFD').split('').filter((c) => { const k = c.charCodeAt(0); return k < 768 || k > 879; }).join('').toLowerCase().trim();

// Rangos de precio total (USD) — sobre precioDesde. Datos parciales: el filtro excluye
// proyectos sin precio total cargado (mismo criterio que el de precio/m²).
const PRECIO_TOTAL = {
  hasta150: { label: 'Hasta USD 150.000', chip: 'Hasta USD 150k', test: (p) => p <= 150000 },
  '150a250': { label: 'USD 150.000–250.000', chip: 'USD 150k–250k', test: (p) => p > 150000 && p <= 250000 },
  '250a400': { label: 'USD 250.000–400.000', chip: 'USD 250k–400k', test: (p) => p > 250000 && p <= 400000 },
  mas400: { label: '+USD 400.000', chip: '+USD 400k', test: (p) => p > 400000 },
};
// Tope de presupuesto (USD) por rango, para "Guardar esta búsqueda" (alerta). +400k = sin tope.
const PRECIO_TOTAL_MAX = { hasta150: '150000', '150a250': '250000', '250a400': '400000', mas400: '' };
const PRECIO_M2_LBL = { hasta3000: 'Hasta USD 3.000/m²', '3000a4500': 'USD 3.000–4.500/m²', mas4500: '+USD 4.500/m²' };

// Destacados = proyectos con sellos verificados (desarrolladora/inmobiliaria). Para quien ya tiene
// perfil, sólo suben si encajan con lo que busca (barrio/precio): no empujamos lo que no le interesa.
const esSellado = (i) => !!(i && i.sellos && i.sellos.length);

// Ítem del catálogo → ítem de mapa (MapaResultados). Pin = precio total "desde"; si no hay, USD/m².
const aMapa = (i) => ({
  id: i.slug, lat: i.lat, lng: i.lng, precio: i.precioDesde ?? null,
  precioLabel: i.precioDesde ? etiquetaPrecio(i.precioDesde) : (i.precioM2 ? 'USD ' + (Math.round(i.precioM2 / 100) / 10).toString().replace('.', ',') + 'k/m²' : null),
  precioTexto: i.precioLabel || null,
  titulo: i.nombre, subtitulo: [i.barrio, i.ambientes].filter(Boolean).join(' · '),
  foto: i.imagen || null, fotos: i.fotos || null,
  href: i.href || `/desarrollos-inmobiliarios/${i.slug}/`,
});
function useEsMobile() {
  const [m, setM] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 767px)');
    const h = () => setM(q.matches); h();
    q.addEventListener ? q.addEventListener('change', h) : q.addListener(h);
    return () => (q.removeEventListener ? q.removeEventListener('change', h) : q.removeListener(h));
  }, []);
  return m;
}

// Menú-dropdown de filtro estilo portal (Zonaprop/Idealista): un botón con label (o el valor
// elegido) que abre un popover con las opciones. Mantiene TODOS los filtros en una sola línea.
function FiltroMenu({ label, activeLabel, children, panelClass = 'min-w-[240px]' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const on = !!activeLabel;
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 border rounded-full text-[13px] whitespace-nowrap transition-colors ${on ? 'bg-primary-container text-on-primary border-primary-container' : 'border-outline-variant text-primary hover:border-secondary'}`}
      >
        <span>{activeLabel || label}</span>
        <span className={`material-symbols-outlined text-[16px] transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true">expand_more</span>
      </button>
      {open && (
        <div className={`absolute z-40 mt-2 bg-surface border border-outline-variant shadow-xl rounded-xl p-3 ${panelClass}`} onClick={() => setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  );
}

// item: { slug, nombre, barrio, direccion, precio, precioM2, precioDesde, precioLabel,
//         ambientes, ambientesNums, entrega, entregaAnio, financiacion, desarrolladora, etapa, imagen, lat, lng }
// region: 'ar' (catálogo Argentina, default) | 'uy' (Uruguay). Misma UI y comportamiento; en 'uy'
// el selector de barrio pasa a Ciudad + Barrio, se suma el filtro Vivienda Promovida y no hay
// personalización/alertas (son del catálogo AR). ciudadFija: landing de ciudad UY.
export default function CatalogoFiltros({ items, barrioFijo = null, toggle = null, region = 'ar', ciudadFija = '', mapCenter = null, ciudades = [] }) {
  const UY = region === 'uy';
  const [ciudad, setCiudad] = useState(ciudadFija || '');
  const [vp, setVp] = useState(false);
  // Principales
  const [barrio, setBarrio] = useState('');
  const [amb, setAmb] = useState('');
  const [precio, setPrecio] = useState('todos');     // precio/m²
  const [etapa, setEtapa] = useState('');
  // Secundarios ("Más filtros")
  const [entregaMax, setEntregaMax] = useState('');
  const [fin, setFin] = useState(false);
  const [confianza, setConfianza] = useState(false);  // solo desarrolladora/inmobiliaria con sello verificado              // forma de pago: con financiación (cuotas)
  const [desarrolladora, setDesarrolladora] = useState('');
  const [precioTotal, setPrecioTotal] = useState('todos');
  // UI
  const [orden, setOrden] = useState('destacados');
  const [vista, setVista] = useState('lista');        // 'lista' | 'mapa'
  const [hoverId, setHoverId] = useState(null);       // resaltado cruzado card ↔ pin
  const [activeId, setActiveId] = useState(null);     // pin seleccionado
  const [zona, setZona] = useState(null);             // "Buscar en esta zona" → {n,s,e,w}
  const esMobile = useEsMobile();
  const [masOpen, setMasOpen] = useState(false);      // panel secundarios (desktop)
  const [sheetOpen, setSheetOpen] = useState(false);  // bottom-sheet (mobile)
  // Reingresantes: barrios de interés del usuario (perfil + guardados) para FLOTAR proyectos de SUS
  // barrios dentro del orden "Destacados". Vacío en SSR/1ª pintura → sin desajuste de hidratación.
  const [prefBarrios, setPrefBarrios] = useState([]);
  // Afinidad implícita (fichas vistas + perfil + favoritos) para TODOS; null en SSR → sin desajuste.
  const [afinidad, setAfinidad] = useState(null);

  // ── URL <-> filtros (vista compartible). Leemos los query params al montar y
  // reflejamos los filtros en la URL con replaceState (sin recargar ni navegar).
  // El canonical apunta siempre a la URL base, así que las variantes con ?... no
  // generan contenido duplicado indexable.
  const hydrated = useRef(false);
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (!barrioFijo && sp.get('barrio')) setBarrio(sp.get('barrio'));
    if (!ciudadFija && sp.get('ciudad')) setCiudad(sp.get('ciudad'));
    if (sp.get('vp') === '1') setVp(true);
    if (sp.get('amb')) setAmb(sp.get('amb'));
    if (sp.get('precio')) setPrecio(sp.get('precio'));
    if (sp.get('etapa')) setEtapa(sp.get('etapa'));
    if (sp.get('entrega')) setEntregaMax(sp.get('entrega'));
    if (sp.get('fin') === '1') setFin(true);
    if (sp.get('confianza') === '1') setConfianza(true);
    if (sp.get('dev')) setDesarrolladora(sp.get('dev'));
    if (sp.get('ptot')) setPrecioTotal(sp.get('ptot'));
    if (sp.get('orden')) setOrden(sp.get('orden'));
    hydrated.current = true;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // QA nov-2026 (CLS): la personalización llega después de montar y reordenaba las primeras cards
  // (CLS 0,48 en reingresantes). Hasta que el usuario toca un filtro, las primeras 6 quedan fijas
  // en el orden base y se personaliza del 7 en adelante.
  const filtKey = JSON.stringify([ciudad, vp, barrio, amb, precio, precioTotal, etapa, entregaMax, fin, confianza, desarrolladora, orden]);
  const firstKey = useRef(null);
  const [interactuo, setInteractuo] = useState(false);
  useEffect(() => {
    if (firstKey.current === null) { firstKey.current = filtKey; return; }
    if (filtKey !== firstKey.current) setInteractuo(true);
  }, [filtKey]);

  // Reingresantes: leer barrios de interés del localStorage (perfil + favoritos) tras montar.
  useEffect(() => {
    if (UY) return;
    const topB = (b) => { const n = NORM(b); return n.startsWith('palermo') ? 'palermo' : n; };
    const pref = new Set();
    try {
      const p = JSON.parse(localStorage.getItem('dpp_perfil_v1') || '{}');
      const z = p && p.zonas;
      if (z && !/igual|abierto|sugerenc/i.test(String(z))) String(z).split(/[/,]/).forEach((x) => { const t = topB(x); if (t) pref.add(t); });
    } catch {}
    try {
      const favs = JSON.parse(localStorage.getItem('dpp_favoritos_v1') || '[]');
      (Array.isArray(favs) ? favs : []).forEach((f) => { if (f && f.barrio) { const t = topB(f.barrio); if (t) pref.add(t); } });
    } catch {}
    if (pref.size) setPrefBarrios([...pref]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Grupo 'control' (20%) mantiene el orden genérico: así medimos el lift real en GA4.
    if (UY) return;
    const g = grupoPers();
    if (g !== 'pers') return;
    const af = leerAfinidad();
    if (af.senales) {
      setAfinidad(af);
      try { window.gtag && window.gtag('event', 'personalizacion_listado', { senales: af.senales }); } catch {}
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!hydrated.current) return;
    const sp = new URLSearchParams();
    if (ciudad && !ciudadFija) sp.set('ciudad', ciudad);
    if (vp) sp.set('vp', '1');
    if (barrio) sp.set('barrio', barrio);
    if (amb) sp.set('amb', amb);
    if (precio !== 'todos') sp.set('precio', precio);
    if (etapa) sp.set('etapa', etapa);
    if (entregaMax) sp.set('entrega', entregaMax);
    if (fin) sp.set('fin', '1');
    if (confianza) sp.set('confianza', '1');
    if (desarrolladora) sp.set('dev', desarrolladora);
    if (precioTotal !== 'todos') sp.set('ptot', precioTotal);
    if (orden !== 'destacados') sp.set('orden', orden);
    const qs = sp.toString();
    window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : ''));
  }, [ciudad, vp, barrio, amb, precio, etapa, entregaMax, fin, confianza, desarrolladora, precioTotal, orden, barrioFijo, ciudadFija]);

  // Bloqueo de scroll del body mientras el bottom-sheet mobile está abierto.
  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [sheetOpen]);

  // Modal "Más filtros" (desktop): bloqueo de scroll + Escape para cerrar.
  useEffect(() => {
    if (!masOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setMasOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [masOpen]);

  // Focus-trap + Escape en el bottom-sheet (accesibilidad).
  const sheetRef = useRef(null);
  useEffect(() => {
    if (!sheetOpen) return;
    const el = sheetRef.current;
    const focusables = () => Array.from(el?.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])') || []);
    focusables()[0]?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { setSheetOpen(false); return; }
      if (e.key !== 'Tab') return;
      const f = focusables();
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  const barrios = useMemo(() => {
    // Dropdown limpio: dedupe acento-insensible + saca 'barrios' que son direcciones (con número).
    const seen = new Map();
    for (const i of items) {
      if (UY && ciudad && i.ciudadSlug !== ciudad) continue;
      const b = i.barrio;
      if (!b || [...b].some((c) => c >= '0' && c <= '9')) continue;
      const k = NORM(b);
      if (!seen.has(k)) seen.set(k, b);
    }
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'es'));
  }, [items, UY, ciudad]);
  const desarrolladoras = useMemo(
    () => Array.from(new Set(items.map((i) => i.desarrolladora).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es')),
    [items]
  );
  const aniosEntrega = useMemo(
    () => Array.from(new Set(items.map((i) => i.entregaAnio).filter(Boolean))).sort((a, b) => a - b),
    [items]
  );

  // Orden por precio: en AR es USD/m²; en UY (sin m² publicado) el precio total "desde".
  const pk = (i) => (UY ? i.precioDesde : i.precio);
  const filtered = useMemo(() => {
    let out = items.filter((i) => {
      if (ciudad && i.ciudadSlug !== ciudad) return false;
      if (vp && !i.vp) return false;
      if (barrio && NORM(i.barrio) !== NORM(barrio)) return false;
      if (amb) {
        const nums = i.ambientesNums || [];
        const match = amb === '4+' ? nums.some((n) => n === '4+' || n === '4' || n === '5+') : nums.includes(amb);
        if (!match) return false;
      }
      if (precio !== 'todos') {
        const p = i.precio;
        if (p == null) return false;
        if (precio === 'hasta3000' && !(p <= 3000)) return false;
        if (precio === '3000a4500' && !(p > 3000 && p <= 4500)) return false;
        if (precio === 'mas4500' && !(p > 4500)) return false;
      }
      if (precioTotal !== 'todos') {
        const p = i.precioDesde;
        if (p == null || !PRECIO_TOTAL[precioTotal].test(p)) return false;
      }
      if (etapa && (i.etapa || '').toLowerCase() !== etapa) return false;
      if (entregaMax && (i.entregaAnio == null || i.entregaAnio > Number(entregaMax))) return false;
      if (fin && !i.financiacion) return false;
      if (confianza && !(i.sellos && i.sellos.length)) return false;
      if (desarrolladora && i.desarrolladora !== desarrolladora) return false;
      return true;
    });
    const entregaKey = (s) => {
      const m = String(s || '').match(/(\d{2})\/(\d{4})/);
      return m ? Number(m[2]) * 100 + Number(m[1]) : 999999;
    };
    if (orden === 'destacados') {
      const topB = (b) => { const n = NORM(b); return n.startsWith('palermo') ? 'palermo' : n; };
      const score = (i) => {
        let s = 0;
        if (esSellado(i)) s += afinidad && afinidad.senales ? (encajaPerfil(i, afinidad) ? 300 : 0) : 600;
        // Reingresantes: proyectos en los barrios de interés del usuario suben .
        // Afinidad del usuario (barrio, precio, ambientes; penaliza ya vistas). Si no hay, fallback a sus barrios declarados.
        if (afinidad) s += puntajeAfinidad(i, afinidad);
        else if (prefBarrios.length && prefBarrios.includes(topB(i.barrio))) s += 500;
        if (i.imagen) s += 40;
        if (i.precioDesde != null || i.precio != null) s += 30;
        if (i.financiacion) s += 20;
        if (i.desarrolladora) s += 10;
        if (i.ambientesNums && i.ambientesNums.length) s += 5;
        if (i.entregaAnio) s += 3;
        return s;
      };
      const personalizado = !!afinidad || prefBarrios.length > 0;
      if (personalizado && !interactuo) {
        const scoreBase = (i) => {
          let s = 0;
          if (esSellado(i)) s += 600;
          if (i.imagen) s += 40;
          if (i.precioDesde != null || i.precio != null) s += 30;
          if (i.financiacion) s += 20;
          if (i.desarrolladora) s += 10;
          if (i.ambientesNums && i.ambientesNums.length) s += 5;
          if (i.entregaAnio) s += 3;
          return s;
        };
        const base = [...out].sort((a, b) => scoreBase(b) - scoreBase(a));
        const fijos = base.slice(0, 6);
        const setFijos = new Set(fijos.map((i) => i.slug));
        out = [...fijos, ...out.filter((i) => !setFijos.has(i.slug)).sort((a, b) => score(b) - score(a))];
      } else {
        out = [...out].sort((a, b) => score(b) - score(a));
      }
    }
    else if (orden === 'precio_asc') out = [...out].sort((a, b) => (pk(a) ?? Infinity) - (pk(b) ?? Infinity));
    else if (orden === 'precio_desc') out = [...out].sort((a, b) => (pk(b) ?? -Infinity) - (pk(a) ?? -Infinity));
    else if (orden === 'entrega') out = [...out].sort((a, b) => entregaKey(a.entrega) - entregaKey(b.entrega));
    else if (orden === 'nombre') out = [...out].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return out;
  }, [items, ciudad, vp, barrio, amb, precio, precioTotal, etapa, entregaMax, fin, confianza, desarrolladora, orden, prefBarrios, afinidad, interactuo]); // eslint-disable-line react-hooks/exhaustive-deps
  const pag = useCargarMas(filtered, { resetKey: filtKey });
  const itemsMapa = useMemo(() => filtered.map(aMapa), [filtered]);
  const listaZona = useMemo(() => (zona ? filtered.filter(enZona(zona)) : filtered), [filtered, zona]);
  const pagZona = useCargarMas(listaZona, { resetKey: filtKey + JSON.stringify(zona) });
  // Cambiar filtros limpia la zona y la selección del mapa.
  useEffect(() => { setZona(null); setActiveId(null); }, [filtKey]);
  // Mapa full-screen en mobile: bloquear el scroll del body.
  useEffect(() => {
    if (!(vista === 'mapa' && esMobile)) return;
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [vista, esMobile]);

  const renderCard = (i) => (
    <ProjectCard key={i.slug} slug={i.slug} nombre={i.nombre} barrio={i.barrio} direccion={i.direccion} precioDesde={i.precioDesde} precioM2={i.precioM2} img={i.imagen} imgs={i.imagenAlt ? [i.imagenAlt] : undefined} etapa={i.etapa} ambientes={i.ambientes} entrega={i.entrega} desarrolladora={i.desarrolladora} sellos={i.sellos} destacado={esSellado(i)}
      href={i.href} badgeExtra={i.badgeExtra} sinGuardar={i.sinGuardar} impSlug={i.impSlug} nuevaPestana={!UY} />
  );

  const chip = (active) =>
    `inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 border rounded-full text-[13px] font-body-md transition-all ${
      active ? 'bg-primary-container text-on-primary border-primary-container' : 'border-outline-variant text-primary hover:border-secondary'
    }`;

  const limpiar = () => {
    setBarrio(''); setAmb(''); setCiudad(ciudadFija || ''); setVp(false); setPrecio('todos'); setEtapa('');
    setEntregaMax(''); setFin(false); setConfianza(false); setDesarrolladora(''); setPrecioTotal('todos');
  };
  const secundariosCount = [entregaMax, fin, desarrolladora, precio !== 'todos'].filter(Boolean).length;
  const activeCount = [barrio, amb, precioTotal !== 'todos', etapa, confianza, vp, ciudad && !ciudadFija].filter(Boolean).length + secundariosCount;
  const hayFiltros = activeCount > 0;
  const nConSello = items.filter((i) => i.sellos && i.sellos.length).length;
  const conCoord = filtered.filter((i) => i.lat != null).length;

  // "Guardar esta búsqueda" → alerta por email con los filtros que la alerta sabe matchear
  // (barrio, presupuesto total, ambientes). El resto de los filtros va en el resumen.
  const zonaAlerta = barrio || barrioFijo || '';
  const busquedaAlerta = {
    zonas: zonaAlerta,
    presupuesto: precioTotal !== 'todos' ? (PRECIO_TOTAL_MAX[precioTotal] || '') : '',
    ambientes: amb || '',
    resumen: [zonaAlerta, amb ? `${amb} amb` : '', precioTotal !== 'todos' ? PRECIO_TOTAL[precioTotal].chip : ''].filter(Boolean).join(' · '),
  };
  const puedeGuardar = !UY && (hayFiltros || !!barrioFijo);
  const nVp = items.filter((i) => i.vp).length;
  const nTerminado = items.filter((i) => i.etapa === 'Terminado').length;
  const hayM2 = items.some((i) => i.precio != null);
  const hayCoords = items.some((i) => i.lat != null);
  const ciudadLabel = (k) => (ciudades.find(([v]) => v === k) || [k, k])[1];

  const activeChips = () => {
    const a = [];
    if (ciudad && !ciudadFija) a.push([ciudadLabel(ciudad), () => { setCiudad(''); setBarrio(''); }]);
    if (vp) a.push(['Vivienda Promovida', () => setVp(false)]);
    if (barrio) a.push([barrio, () => setBarrio('')]);
    if (amb) a.push([`${amb} amb`, () => setAmb('')]);
    if (precio !== 'todos') a.push([PRECIO_M2_LBL[precio] || 'Precio/m²', () => setPrecio('todos')]);
    if (precioTotal !== 'todos') a.push([PRECIO_TOTAL[precioTotal].label, () => setPrecioTotal('todos')]);
    if (etapa) a.push([(etapa === 'en pozo' ? 'En pozo' : etapa === 'terminado' ? 'Entrega inmediata' : 'En construcción'), () => setEtapa('')]);
    if (entregaMax) a.push([`Entrega hasta ${entregaMax}`, () => setEntregaMax('')]);
    if (fin) a.push(['Con financiación', () => setFin(false)]);
    if (confianza) a.push(['Con sello de confianza', () => setConfianza(false)]);
    if (desarrolladora) a.push([desarrolladora, () => setDesarrolladora('')]);
    return a;
  };

  // Selector de barrio unificado con el del home (BarrioModal). En una landing de barrio
  // (barrioFijo) no pasamos onSelect → cualquier elección NAVEGA (a la landing del barrio o
  // al catálogo). En el listado normal, un barrio sin landing FILTRA en el lugar (onSelect).
  const onBarrioSelect = (label) => setBarrio(label || '');
  const barrioSelector = () => (UY ? (
    <FiltroMenu label={ciudadFija ? 'Barrio' : 'Zona'} activeLabel={barrio || (ciudad && !ciudadFija ? ciudadLabel(ciudad) : null)} panelClass="w-[280px]">
      <div className="space-y-4">
        {!ciudadFija && ciudades.length > 0 && (
          <div>
            <p className="text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Ciudad</p>
            <div className="flex flex-wrap gap-2">
              {ciudades.map(([v, l]) => (
                <button type="button" key={v} aria-pressed={ciudad === v} className={chip(ciudad === v)} onClick={() => { setCiudad(ciudad === v ? '' : v); setBarrio(''); }}>{l}</button>
              ))}
            </div>
          </div>
        )}
        <div>
          <label htmlFor="f-barrio-uy" className="block text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Barrio</label>
          <select id="f-barrio-uy" value={barrio} onChange={(e) => setBarrio(e.target.value)} className="min-h-[44px] w-full border border-outline-variant rounded-lg px-3 py-2 text-[14px] text-primary bg-surface">
            <option value="">Todos los barrios</option>
            {barrios.map((b) => (<option key={b} value={b}>{b}</option>))}
          </select>
        </div>
      </div>
    </FiltroMenu>
  ) : (
    <BarrioModal barrios={barrios} value={barrio} barrioFijo={barrioFijo} onSelect={barrioFijo ? null : onBarrioSelect} />
  ));

  const ambChips = () => (
    <>
      {['1', '2', '3', '4+'].map((a) => (
        <button type="button" key={a} aria-pressed={amb === a} className={chip(amb === a)} onClick={() => setAmb(amb === a ? '' : a)}>{a} amb</button>
      ))}
    </>
  );

  const precioTotalChips = () => (
    <>
      {Object.entries(PRECIO_TOTAL).map(([k, v]) => (
        <button type="button" key={k} aria-pressed={precioTotal === k} className={chip(precioTotal === k)} onClick={() => setPrecioTotal(precioTotal === k ? 'todos' : k)}>{v.chip}</button>
      ))}
    </>
  );

  const etapaChips = () => (
    <>
      <button type="button" aria-pressed={etapa === 'en pozo'} className={chip(etapa === 'en pozo')} onClick={() => setEtapa(etapa === 'en pozo' ? '' : 'en pozo')}>En pozo</button>
      <button type="button" aria-pressed={etapa === 'en construcción'} className={chip(etapa === 'en construcción')} onClick={() => setEtapa(etapa === 'en construcción' ? '' : 'en construcción')}>En construcción</button>
      {nTerminado > 0 && <button type="button" aria-pressed={etapa === 'terminado'} className={chip(etapa === 'terminado')} onClick={() => setEtapa(etapa === 'terminado' ? '' : 'terminado')}>Entrega inmediata</button>}
      {nVp > 0 && (
        <button type="button" aria-pressed={vp} className={chip(vp)} onClick={() => setVp((v) => !v)} title="Proyectos con beneficios impositivos de la Ley 18.795">
          <span className="material-symbols-outlined text-[16px] align-[-3px] mr-0.5" aria-hidden="true">verified</span>Vivienda Promovida
        </button>
      )}
      {nConSello > 0 && (
        <button type="button" aria-pressed={confianza} className={chip(confianza)} onClick={() => setConfianza((v) => !v)} title="Desarrolladora o inmobiliaria con sello de confianza verificado">
          <span className="material-symbols-outlined text-[16px] align-[-3px] mr-0.5" aria-hidden="true">verified</span>Con sello de confianza
        </button>
      )}
    </>
  );

  const masFields = (stack = false) => (
    <div className={stack ? 'flex flex-col gap-5' : 'flex flex-wrap items-end gap-x-6 gap-y-4'}>
      <fieldset>
        <legend className="text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Forma de pago</legend>
        <button type="button" aria-pressed={fin} className={chip(fin)} onClick={() => setFin((v) => !v)}>Con financiación (cuotas)</button>
      </fieldset>
      {aniosEntrega.length > 0 && (
        <div>
          <label htmlFor="f-entrega" className="block text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Entrega hasta</label>
          <select id="f-entrega" value={entregaMax} onChange={(e) => setEntregaMax(e.target.value)} className="min-h-[44px] w-full sm:w-auto border border-outline-variant rounded-lg px-3 py-2 text-[14px] text-primary bg-surface">
            <option value="">Cualquier año</option>
            {aniosEntrega.map((a) => (<option key={a} value={a}>{a}</option>))}
          </select>
        </div>
      )}
      {hayM2 && <div>
        <label htmlFor="f-pm2" className="block text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Precio por m²</label>
        <select id="f-pm2" value={precio} onChange={(e) => setPrecio(e.target.value)} className="min-h-[44px] w-full sm:w-auto border border-outline-variant rounded-lg px-3 py-2 text-[14px] text-primary bg-surface">
          <option value="todos">Cualquiera</option>
          <option value="hasta3000">Hasta USD 3.000/m²</option>
          <option value="3000a4500">USD 3.000–4.500/m²</option>
          <option value="mas4500">+USD 4.500/m²</option>
        </select>
      </div>}
      {desarrolladoras.length > 0 && (
        <div>
          <label htmlFor="f-dev" className="block text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Desarrolladora</label>
          <select id="f-dev" value={desarrolladora} onChange={(e) => setDesarrolladora(e.target.value)} className="min-h-[44px] w-full sm:w-[15rem] border border-outline-variant rounded-lg px-3 py-2 text-[14px] text-primary bg-surface">
            <option value="">Todas</option>
            {desarrolladoras.map((d) => (<option key={d} value={d}>{d}</option>))}
          </select>
        </div>
      )}
    </div>
  );

  // Vista (Lista/Mapa) + Ordenar — reutilizable en desktop (fila de filtros) y mobile.
  const vistaOrden = () => (
    <div className="flex items-center gap-3">
      {hayCoords && <div className="flex items-center border border-outline-variant rounded-lg overflow-hidden" role="group" aria-label="Vista">
        <button type="button" onClick={() => setVista('lista')} aria-pressed={vista === 'lista'} className={`flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-[13px] ${vista === 'lista' ? 'bg-primary-container text-on-primary' : 'text-primary hover:bg-surface-container'}`}>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">grid_view</span>Lista
        </button>
        <button type="button" onClick={() => setVista('mapa')} aria-pressed={vista === 'mapa'} className={`flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-[13px] ${vista === 'mapa' ? 'bg-primary-container text-on-primary' : 'text-primary hover:bg-surface-container'}`}>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">map</span>Mapa
        </button>
      </div>}
      {vista === 'lista' && (
        <label className="flex items-center gap-2 text-[13px] text-on-surface-variant">
          <span className="hidden sm:inline">Ordenar por</span>
          <select value={orden} onChange={(e) => setOrden(e.target.value)} aria-label="Ordenar por" className="min-h-[44px] border border-outline-variant rounded-lg px-2.5 py-2 text-[13px] text-primary bg-surface">
            <option value="destacados">Destacados</option>
            <option value="precio_asc">{UY ? 'Precio ↑' : 'Precio/m² ↑'}</option>
            <option value="precio_desc">{UY ? 'Precio ↓' : 'Precio/m² ↓'}</option>
            <option value="entrega">Entrega más próxima</option>
            <option value="nombre">Nombre (A–Z)</option>
          </select>
        </label>
      )}
    </div>
  );

  return (
    <>
      <div className="border-y border-outline-variant py-2.5 mb-4 flex flex-col gap-2.5 md:sticky md:top-[60px] md:z-30 md:bg-surface">
        {/* ── MOBILE ── barra Filtrar + cantidad; luego Vista/Orden + toggle ── */}
        <div className="md:hidden flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 border border-outline-variant rounded-full text-[14px] text-primary active:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">tune</span>
            Filtrar
            {activeCount > 0 && (
              <span className="ml-0.5 min-w-[20px] h-5 px-1 rounded-full bg-secondary text-white text-[11px] font-medium flex items-center justify-center">{activeCount}</span>
            )}
          </button>
          {filtered.length !== items.length && (
            <p className="text-[13px] text-on-surface-variant">
              <span className="text-primary font-medium">{filtered.length}</span> de {items.length}
            </p>
          )}
        </div>
        <div className="md:hidden flex items-center">
          {vistaOrden()}
        </div>

        {/* ── DESKTOP ── Fila 1: filtros + Vista/Orden a la misma altura ── */}
        <div className="hidden md:flex flex-wrap items-center gap-2">
          {barrioSelector()}
          <FiltroMenu label="Ambientes" activeLabel={amb ? `${amb} amb` : null} panelClass="min-w-[220px]">
            <div className="flex flex-wrap gap-2">{ambChips()}</div>
          </FiltroMenu>
          <FiltroMenu label="Precio" activeLabel={precioTotal !== 'todos' ? PRECIO_TOTAL[precioTotal].chip : null} panelClass="w-[260px]">
            <div className="flex flex-wrap gap-2">{precioTotalChips()}</div>
          </FiltroMenu>
          <FiltroMenu label="Etapa" activeLabel={etapa ? (etapa === 'en pozo' ? 'En pozo' : etapa === 'terminado' ? 'Entrega inmediata' : 'En construcción') : null} panelClass="min-w-[200px]">
            <div className="flex flex-wrap gap-2">{etapaChips()}</div>
          </FiltroMenu>
          <button
            type="button"
            onClick={() => setMasOpen((o) => !o)}
            aria-expanded={masOpen}
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 border rounded-full text-[13px] whitespace-nowrap transition-colors ${masOpen || secundariosCount > 0 ? 'border-secondary text-secondary' : 'border-outline-variant text-primary hover:border-secondary'}`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">tune</span>
            Más filtros
            {secundariosCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-secondary text-white text-[11px] font-medium flex items-center justify-center">{secundariosCount}</span>
            )}
          </button>
          {hayFiltros && (
            <button type="button" onClick={limpiar} className="min-h-[44px] px-2.5 py-2 text-[13px] whitespace-nowrap text-on-surface-variant hover:text-primary underline underline-offset-2">Limpiar</button>
          )}
          <div className="ml-auto shrink-0">{vistaOrden()}</div>
        </div>

        {/* La cantidad total ya está en el título y el toggle Filtros|Conversar se quitó (está en el
            header "Buscá conversando"). Solo mostramos el contador cuando hay filtros activos (feedback). */}
        {filtered.length !== items.length && (
          <div className="hidden md:block text-[13px] text-on-surface-variant">
            <span className="text-primary font-medium">{filtered.length}</span> {filtered.length === 1 ? 'resultado' : 'resultados'} de {items.length}
          </div>
        )}
      </div>

      {puedeGuardar && filtered.length > 0 && (
        <div className="mb-5">
          <GuardarBusqueda {...busquedaAlerta} />
        </div>
      )}

      {/* "Más filtros" (desktop): MODAL centrado (no un panel que se despega al scrollear). */}
      {masOpen && (
        <div className="hidden md:block fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Más filtros">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMasOpen(false)} />
          <div className="absolute inset-0 m-auto h-fit max-h-[82vh] w-[560px] bg-surface rounded-2xl shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline-variant">
              <h2 className="text-[16px] font-medium text-primary">Más filtros</h2>
              <button type="button" onClick={() => setMasOpen(false)} aria-label="Cerrar" className="p-2 -mr-2 text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
            <div className="overflow-y-auto flex-1 p-5">{masFields(true)}</div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-outline-variant">
              <button type="button" onClick={() => { setFin(false); setEntregaMax(''); setPrecio('todos'); setDesarrolladora(''); }} className="text-[13px] text-on-surface-variant hover:text-primary underline underline-offset-2">Limpiar estos</button>
              <button type="button" onClick={() => setMasOpen(false)} className="rounded-full bg-primary-container text-on-primary px-6 py-2.5 text-[14px] font-medium hover:opacity-90 transition-opacity">
                Ver {filtered.length} {filtered.length === 1 ? 'proyecto' : 'proyectos'}
              </button>
            </div>
          </div>
        </div>
      )}
      {sheetOpen && (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Filtrar proyectos">
          <div className="absolute inset-0 scrim-soft" onClick={() => setSheetOpen(false)} />
          <div ref={sheetRef} className="absolute inset-x-0 bottom-0 bg-surface rounded-t-2xl max-h-[90dvh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant">
              <h2 className="text-[15px] font-medium text-primary">Filtrar proyectos</h2>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label="Cerrar filtros" className="p-2 text-on-surface-variant">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
            <div className="overflow-y-auto flex-1 px-4 py-4 space-y-6">
              <div>
                <p className="text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Barrio</p>
                {barrioSelector()}
              </div>
              <div>
                <p className="text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Ambientes</p>
                <div className="flex flex-wrap gap-2">{ambChips()}</div>
              </div>
              <div>
                <p className="text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Precio total</p>
                <div className="flex flex-wrap gap-2">{precioTotalChips()}</div>
              </div>
              <div>
                <p className="text-[12px] uppercase tracking-wide text-on-surface-variant mb-2">Etapa de obra</p>
                <div className="flex flex-wrap gap-2">{etapaChips()}</div>
              </div>
              <div className="border-t border-outline-variant pt-5">
                {masFields(true)}
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-3 border-t border-outline-variant bg-surface">
              <button type="button" onClick={limpiar} className="min-h-[44px] px-4 text-[14px] text-on-surface-variant underline underline-offset-2">Limpiar</button>
              <button type="button" onClick={() => setSheetOpen(false)} className="flex-1 min-h-[48px] rounded-full bg-primary-container text-on-primary text-[15px] font-medium">
                Ver {filtered.length} {filtered.length === 1 ? 'proyecto' : 'proyectos'}
              </button>
            </div>
          </div>
        </div>
      )}

      {vista === 'mapa' && esMobile ? (
        <div key="v-mapa-m" className="fixed inset-0 z-[70] bg-ivory">
          <MapaResultados items={itemsMapa} activeId={activeId} onActivate={setActiveId} hoverId={hoverId} onHover={setHoverId}
            onBoundsChange={setZona} zonaActiva={!!zona} tarjeta={false} center={mapCenter || [-34.6, -58.44]} className="absolute inset-0" ariaLabel="Mapa de proyectos"
            controlesClassName="top-[64px] left-3" />
          <div className="absolute top-3 left-3 z-[650]">
            <button type="button" onClick={() => setVista('lista')} className="min-h-[44px] px-4 rounded-full bg-white text-primary text-[13px] shadow-[0_2px_12px_rgba(11,21,48,0.18)] border border-outline-variant inline-flex items-center gap-1.5" aria-label="Volver a la lista">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>{listaZona.length} {listaZona.length === 1 ? 'proyecto' : 'proyectos'}
            </button>
          </div>
          <div className="absolute inset-x-0 bottom-0 z-[650] pt-6 bg-gradient-to-t from-ivory/90 via-ivory/50 to-transparent">
            <div className="flex justify-center mb-3">
              <button type="button" onClick={() => setVista('lista')} className="min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-[13px] tracking-wide shadow-[0_4px_16px_rgba(11,21,48,0.3)] inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">format_list_bulleted</span>Lista
              </button>
            </div>
            <CarruselMapa items={zona ? itemsMapa.filter(enZona(zona)) : itemsMapa} activeId={activeId} onActivate={setActiveId} render={(it) => <TarjetaMapa item={it} />} />
          </div>
        </div>
      ) : vista === 'mapa' ? (
        <div key="v-mapa" className="grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
          <div>
            <p className="text-[13px] text-on-surface-variant mb-5" role="status" aria-live="polite">
              {zona ? <><strong className="text-primary font-medium">{listaZona.length}</strong> {listaZona.length === 1 ? 'proyecto' : 'proyectos'} en esta zona del mapa{listaZona.length === 0 ? ' · alejá el zoom o mové el mapa para ver más' : ''}</> : <>{filtered.length} {filtered.length === 1 ? 'proyecto' : 'proyectos'} · {conCoord} con ubicación en el mapa</>}
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {pagZona.visibles.map((i) => (
                <div key={i.slug} onMouseEnter={() => setHoverId(i.slug)} onMouseLeave={() => setHoverId(null)} onFocus={() => setHoverId(i.slug)} onBlur={() => setHoverId(null)}
                  className={`rounded-xl transition-shadow ${hoverId === i.slug || activeId === i.slug ? 'ring-1 ring-primary shadow-[0_8px_28px_rgba(11,21,48,0.12)]' : ''}`}>
                  {renderCard(i)}
                </div>
              ))}
            </div>
            <CargarMas mostrando={pagZona.mostrando} total={pagZona.total} hayMas={pagZona.hayMas} onMore={pagZona.cargarMas} />
            <p className="mt-6 text-[12px] text-on-surface-variant">Ubicaciones aproximadas según la dirección del proyecto. Verificá la ubicación exacta en cada ficha.</p>
          </div>
          <div className="md:sticky md:top-[96px] h-[calc(100vh-120px)] min-h-[520px] rounded-2xl overflow-hidden border border-outline-variant">
            <MapaResultados items={itemsMapa} activeId={activeId} onActivate={setActiveId} hoverId={hoverId} onHover={setHoverId}
              onBoundsChange={setZona} zonaActiva={!!zona} tarjeta center={mapCenter || [-34.6, -58.44]} className="h-full w-full" ariaLabel="Mapa de proyectos" />
          </div>
        </div>
      ) : (
        <div key="v-lista">
          <div className="ds-grid">
            {pag.visibles.map(renderCard)}
          </div>
          <CargarMas mostrando={pag.mostrando} total={pag.total} hayMas={pag.hayMas} onMore={pag.cargarMas} />
        </div>
      )}

      {vista === 'lista' && filtered.length === 0 && (() => {
        const activos = activeChips();
        return (
          <div className="mt-10 text-center max-w-lg mx-auto">
            <span className="material-symbols-outlined text-5xl text-outline-variant" aria-hidden="true">search_off</span>
            <p className="mt-2 text-primary font-medium text-body-lg">Ningún proyecto coincide con estos filtros.</p>
            {activos.length > 0 && (
              <>
                <p className="text-on-surface-variant text-[14px] mt-1">Probá quitar alguno para ver más resultados:</p>
                <div className="flex flex-wrap gap-2 justify-center mt-4">
                  {activos.map(([label, fn], i) => (
                    <button key={i} type="button" onClick={fn} className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-full border border-outline-variant text-[13px] text-primary hover:border-secondary hover:text-secondary transition-colors">
                      Quitar «{label}» <span className="material-symbols-outlined text-[15px]" aria-hidden="true">close</span>
                    </button>
                  ))}
                  <button type="button" onClick={limpiar} className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary text-[13px] hover:opacity-90 transition-opacity">Ver todos</button>
                </div>
              </>
            )}
            {puedeGuardar && <GuardarBusqueda destacado {...busquedaAlerta} />}
          </div>
        );
      })()}
    </>
  );
}
