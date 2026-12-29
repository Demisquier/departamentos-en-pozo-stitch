"use client";
// app/_ui/ds/MapaResultados.jsx — Mapa de resultados estilo Airbnb (design system «lujo silencioso»).
// Reutilizable en catálogo AR, Uruguay, terrenos o cualquier listado con coordenadas.
//
// Props:
//   items: [{ id, lat, lng, precio (n° USD, opcional), precioLabel (texto del pin, opcional),
//             titulo, subtitulo, foto, fotos?: [], href, ctaLabel? }]
//   activeId / onActivate(id|null)  pin seleccionado (abre tarjeta flotante o sincroniza carrusel)
//   hoverId / onHover(id|null)      resaltado cruzado lista ↔ pin
//   onBoundsChange(bounds|null)     zona visible → { n, s, e, w }; null = quitar zona. Con "Buscar al mover
//                                   el mapa" (ON por defecto, estilo Airbnb) se emite solo en cada movimiento
//                                   del usuario (debounce 300 ms); apagado, aparece el botón "Buscar en esta zona".
//   zonaActiva                      true si hay un filtro de zona aplicado (muestra "Quitar zona")
//   autoBuscarInicial               estado inicial del toggle (default true)
//   controlesClassName              posición de los controles superiores (mobile: debajo del botón "volver")
//   tarjeta                         true = tarjeta flotante al tocar un pin (desktop); false (mobile → carrusel)
//   center, className, ariaLabel
//
// Leaflet se carga por CDN (igual que antes: sin dependencias de build). Clustering propio por
// grilla de píxeles, calculado SOLO sobre lo visible en cada movimiento → rinde con 600+ pines.
import { useEffect, useMemo, useRef, useState, useCallback } from "react";

// Teselas SIN API key. CARTO (basemaps.cartocdn.com) pasó a exigir key: devolvía imágenes 200 con
// "API KEY REQUIRED" (no dispara tileerror). Primario: Esri World Light Gray (base + etiquetas), sobrio y
// acorde al DS. Fallback automático: OpenStreetMap estándar en escala de grises si Esri falla.
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/";
const TILES_BASE = ESRI + "World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const TILES_REF = ESRI + "World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";
const ATTR_ESRI = 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const TILES_OSM = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTR_OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const CELDA = 64; // px: celdas de agrupamiento

/** Filtro por zona del mapa: (zona {n,s,e,w}) → (item con lat/lng) → bool. Reutilizable (catálogo, UY, terrenos). */
export const enZona = (z) => (i) => !!z && i && i.lat != null && i.lng != null && i.lat <= z.n && i.lat >= z.s && i.lng <= z.e && i.lng >= z.w;

function agregarTeselas(L, map) {
  const opt = { maxNativeZoom: 16, maxZoom: 19, crossOrigin: true };
  const base = L.tileLayer(TILES_BASE, { ...opt, attribution: ATTR_ESRI }).addTo(map);
  const ref = L.tileLayer(TILES_REF, opt).addTo(map);
  let errores = 0, cambiado = false;
  const fallback = () => {
    if (cambiado || ++errores < 4) return;
    cambiado = true; map.removeLayer(base); map.removeLayer(ref);
    L.tileLayer(TILES_OSM, { maxZoom: 19, attribution: ATTR_OSM, className: "mapa-osm" }).addTo(map);
  };
  base.on("tileerror", fallback); ref.on("tileerror", () => {});
}

export function etiquetaPrecio(usd) {
  if (usd == null || !isFinite(usd)) return null;
  if (usd >= 1e6) return "USD " + (Math.round(usd / 1e5) / 10).toString().replace(".", ",") + "M";
  return "USD " + Math.round(usd / 1000) + "k";
}

function cargarLeaflet() {
  if (typeof window === "undefined") return Promise.reject();
  if (window.L) return Promise.resolve(window.L);
  if (window.__leafletPromise) return window.__leafletPromise;
  window.__leafletPromise = new Promise((res, rej) => {
    if (!document.getElementById("leaflet-css")) {
      const l = document.createElement("link");
      l.id = "leaflet-css"; l.rel = "stylesheet"; l.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(l);
    }
    const s = document.createElement("script");
    s.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    s.onload = () => res(window.L); s.onerror = rej;
    document.body.appendChild(s);
  });
  return window.__leafletPromise;
}


// Estilos de pines/clusters (Leaflet pinta fuera de React: van como CSS global acotado a .mapa-*).
const CSS = `
.mapa-pill-wrap{background:none;border:0}
.mapa-pill{position:absolute;transform:translate(-50%,-50%);display:inline-block;white-space:nowrap;
  background:#FAF8F3;color:#0B1530;border:1px solid rgba(11,21,48,.16);border-radius:999px;padding:5px 10px;
  font:600 12.5px/1 var(--font-sans,"Plus Jakarta Sans"),system-ui,sans-serif;letter-spacing:.01em;
  box-shadow:0 2px 8px rgba(11,21,48,.18);transition:transform .15s ease,background .15s ease,color .15s ease;cursor:pointer}
.mapa-pill.is-hover{transform:translate(-50%,-50%) scale(1.08);box-shadow:0 4px 14px rgba(11,21,48,.28)}
.mapa-pill.is-active,.mapa-pill.is-hover{background:#0B1530;color:#fff;border-color:#0B1530}
.leaflet-marker-icon:focus-visible .mapa-pill{outline:2px solid #8C6A32;outline-offset:2px}
.mapa-cluster{display:flex;align-items:center;justify-content:center;border-radius:999px;background:#0B1530;color:#fff;
  font:600 13px/1 var(--font-sans,"Plus Jakarta Sans"),system-ui,sans-serif;border:3px solid rgba(250,248,243,.9);
  box-shadow:0 0 0 6px rgba(11,21,48,.12),0 3px 10px rgba(11,21,48,.25);cursor:pointer}
.leaflet-container{font-family:var(--font-sans,"Plus Jakarta Sans"),system-ui,sans-serif;background:#EEF0EC}
.leaflet-control-zoom a{color:#0B1530}
.mapa-osm{filter:grayscale(1) contrast(.92) brightness(1.06)}
.leaflet-control-attribution{font-size:10px;background:rgba(250,248,243,.85)!important}
`;

const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export default function MapaResultados({
  items = [], activeId = null, onActivate, hoverId = null, onHover, onBoundsChange, zonaActiva = false,
  tarjeta = true, center = [-34.6, -58.44], className = "", ariaLabel = "Mapa de resultados",
  autoBuscarInicial = true, controlesClassName = "top-3 left-1/2 -translate-x-1/2",
}) {
  const ref = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef(new Map()); // id -> marker (solo pines individuales visibles)
  const programatico = useRef(false);   // movimientos por fitBounds/panTo no muestran "Buscar en esta zona"
  const [listo, setListo] = useState(false);
  const [movido, setMovido] = useState(false);
  const [fotoIdx, setFotoIdx] = useState(0);
  const [autoBuscar, setAutoBuscar] = useState(autoBuscarInicial);
  const autoRef = useRef(autoBuscar); autoRef.current = autoBuscar;
  const boundsCbRef = useRef(onBoundsChange); boundsCbRef.current = onBoundsChange;
  const debRef = useRef(null);

  const conCoord = useMemo(() => items.filter((i) => i.lat != null && i.lng != null), [items]);
  const porId = useMemo(() => new Map(conCoord.map((i) => [i.id, i])), [conCoord]);
  const cbRef = useRef({}); cbRef.current = { onActivate, onHover, activeId, hoverId };

  // Init mapa
  useEffect(() => {
    let cancel = false;
    cargarLeaflet().then((L) => {
      if (cancel || !ref.current || mapRef.current) return;
      const map = L.map(ref.current, { scrollWheelZoom: true, zoomControl: false, attributionControl: true }).setView(center, 12);
      L.control.zoom({ position: "topright" }).addTo(map);
      agregarTeselas(L, map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      map.on("movestart", () => { if (!programatico.current) setMovido(true); });
      map.on("click", () => cbRef.current.onActivate && cbRef.current.onActivate(null));
      setListo(true);
    }).catch(() => {});
    return () => { cancel = true; clearTimeout(debRef.current); if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Dibuja pines/clusters visibles
  const dibujar = useCallback(() => {
    const L = window.L, map = mapRef.current, layer = layerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers(); markersRef.current = new Map();
    const b = map.getBounds().pad(0.15);
    const visibles = conCoord.filter((i) => b.contains([i.lat, i.lng]));
    const zoom = map.getZoom();
    const celdas = new Map();
    for (const i of visibles) {
      const p = map.project([i.lat, i.lng], zoom);
      const k = zoom >= 16 ? i.id : Math.floor(p.x / CELDA) + ":" + Math.floor(p.y / CELDA);
      if (!celdas.has(k)) celdas.set(k, []);
      celdas.get(k).push(i);
    }
    const { activeId: act, hoverId: hov } = cbRef.current;
    for (const grupo of celdas.values()) {
      if (grupo.length === 1) {
        const i = grupo[0];
        const txt = i.precioLabel || etiquetaPrecio(i.precio) || "Ver";
        const cls = "mapa-pill" + (i.id === act ? " is-active" : "") + (i.id === hov ? " is-hover" : "");
        const m = L.marker([i.lat, i.lng], {
          icon: L.divIcon({ className: "mapa-pill-wrap", html: `<span class="${cls}">${esc(txt)}</span>`, iconSize: null, iconAnchor: [0, 0] }),
          title: `${i.titulo}${i.subtitulo ? " · " + i.subtitulo : ""} — ${txt}`, alt: i.titulo, keyboard: true, riseOnHover: true,
          zIndexOffset: i.id === act ? 1000 : 0,
        });
        m.on("click", (e) => { L.DomEvent.stopPropagation(e); cbRef.current.onActivate && cbRef.current.onActivate(i.id); });
        m.on("mouseover", () => cbRef.current.onHover && cbRef.current.onHover(i.id));
        m.on("mouseout", () => cbRef.current.onHover && cbRef.current.onHover(null));
        m.addTo(layer); markersRef.current.set(i.id, m);
      } else {
        const lat = grupo.reduce((s, i) => s + i.lat, 0) / grupo.length;
        const lng = grupo.reduce((s, i) => s + i.lng, 0) / grupo.length;
        const n = grupo.length;
        const tam = n < 10 ? 38 : n < 50 ? 46 : 54;
        const c = L.marker([lat, lng], {
          icon: L.divIcon({ className: "", html: `<span class="mapa-cluster" style="width:${tam}px;height:${tam}px">${n}</span>`, iconSize: [tam, tam], iconAnchor: [tam / 2, tam / 2] }),
          title: `${n} proyectos en esta zona — acercar`, keyboard: true,
        });
        c.on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          programatico.current = false; // acercar un cluster sí cuenta como explorar
          map.fitBounds(L.latLngBounds(grupo.map((g) => [g.lat, g.lng])), { padding: [60, 60], maxZoom: 17 });
        });
        c.addTo(layer);
      }
    }
  }, [conCoord]);

  // Re-dibujar en cada movimiento
  useEffect(() => {
    const map = mapRef.current; if (!listo || !map) return;
    const h = () => {
      dibujar();
      // Estilo Airbnb: cada movimiento del usuario filtra la lista (no los encuadres automáticos).
      if (!programatico.current && autoRef.current && boundsCbRef.current) {
        clearTimeout(debRef.current);
        debRef.current = setTimeout(() => {
          const m = mapRef.current; if (!m || !autoRef.current || !boundsCbRef.current) return;
          const b = m.getBounds();
          boundsCbRef.current({ n: b.getNorth(), s: b.getSouth(), e: b.getEast(), w: b.getWest() });
          setMovido(false);
        }, 300);
      }
      programatico.current = false;
    };
    map.on("moveend", h);
    return () => { map.off("moveend", h); };
  }, [listo, dibujar]);

  // Encuadre al cambiar los resultados (no cuando el filtro es la propia zona del mapa)
  const firma = useMemo(() => conCoord.map((i) => i.id).join(","), [conCoord]);
  useEffect(() => {
    const L = window.L, map = mapRef.current; if (!listo || !L || !map) return;
    if (zonaActiva) { dibujar(); return; }
    programatico.current = true;
    if (conCoord.length) map.flyToBounds(L.latLngBounds(conCoord.map((i) => [i.lat, i.lng])), { padding: [50, 50], maxZoom: 15, duration: 0.6 });
    else dibujar();
    setMovido(false);
    setTimeout(() => map.invalidateSize(), 120);
  }, [listo, firma]); // eslint-disable-line react-hooks/exhaustive-deps

  // Resaltado cruzado sin re-render de capas
  useEffect(() => {
    markersRef.current.forEach((m, id) => {
      const el = m.getElement && m.getElement(); const pill = el && el.querySelector(".mapa-pill");
      if (!pill) return;
      pill.classList.toggle("is-hover", id === hoverId);
      pill.classList.toggle("is-active", id === activeId);
      m.setZIndexOffset(id === activeId ? 1000 : id === hoverId ? 900 : 0);
    });
  }, [hoverId, activeId]);

  // Pin activo: si queda fuera de vista, centrar (sin disparar "Buscar en esta zona")
  useEffect(() => {
    setFotoIdx(0);
    const map = mapRef.current, i = activeId && porId.get(activeId);
    if (!map || !i) return;
    if (!map.getBounds().pad(-0.15).contains([i.lat, i.lng])) { programatico.current = true; map.panTo([i.lat, i.lng], { animate: true }); }
    else dibujar();
  }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Esc cierra la tarjeta
  useEffect(() => {
    if (!activeId || !tarjeta) return;
    const k = (e) => { if (e.key === "Escape") onActivate && onActivate(null); };
    document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k);
  }, [activeId, tarjeta, onActivate]);

  const buscarZona = () => {
    const b = mapRef.current && mapRef.current.getBounds(); if (!b) return;
    onBoundsChange && onBoundsChange({ n: b.getNorth(), s: b.getSouth(), e: b.getEast(), w: b.getWest() });
    setMovido(false);
  };

  const act = tarjeta && activeId ? porId.get(activeId) : null;
  const fotos = act ? (act.fotos && act.fotos.length ? act.fotos : act.foto ? [act.foto] : []) : [];

  return (
    <div className={`relative isolate overflow-hidden bg-[#EEF0EC] ${className}`}>
      <style>{CSS}</style>
      <div ref={ref} className="absolute inset-0" role="region" aria-label={ariaLabel} tabIndex={-1} />

      {/* Toggle "Buscar al mover el mapa" / Buscar en esta zona / Quitar zona */}
      <div className={`absolute z-[500] flex flex-wrap items-center gap-2 max-w-[calc(100%-72px)] ${controlesClassName}`}>
        {onBoundsChange && (
          <label className="min-h-[40px] px-3.5 rounded-full bg-white text-primary text-[13px] shadow-[0_2px_12px_rgba(11,21,48,0.18)] border border-outline-variant inline-flex items-center gap-2 cursor-pointer select-none whitespace-nowrap">
            <input type="checkbox" className="w-4 h-4 accent-[#0B1530]" checked={autoBuscar}
              onChange={(e) => { setAutoBuscar(e.target.checked); setMovido(false); if (e.target.checked) buscarZona(); }} />
            Buscar al mover el mapa
          </label>
        )}
        {!autoBuscar && movido && onBoundsChange && (
          <button type="button" onClick={buscarZona} className="min-h-[40px] px-4 rounded-full bg-white text-primary text-[13px] font-medium shadow-[0_2px_12px_rgba(11,21,48,0.18)] border border-outline-variant hover:border-primary inline-flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">search</span>Buscar en esta zona
          </button>
        )}
        {zonaActiva && onBoundsChange && (
          <button type="button" onClick={() => { clearTimeout(debRef.current); onBoundsChange(null); setMovido(false); }} className="min-h-[40px] px-4 rounded-full bg-primary text-on-primary text-[13px] shadow-[0_2px_12px_rgba(11,21,48,0.18)] inline-flex items-center gap-1.5">
            Quitar zona <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
          </button>
        )}
      </div>

      {/* Tarjeta flotante (desktop) */}
      {act && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[600] w-[300px] bg-ivory rounded-xl overflow-hidden border border-outline-variant shadow-[0_10px_40px_rgba(11,21,48,0.25)]" role="dialog" aria-label={act.titulo}>
          <div className="relative h-[168px] bg-surface-container">
            {fotos.length > 0 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fotos[fotoIdx % fotos.length]} alt={act.titulo} className="w-full h-full object-cover" loading="lazy" />
            )}
            <button type="button" onClick={() => onActivate && onActivate(null)} aria-label="Cerrar" className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/95 text-primary flex items-center justify-center shadow">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
            </button>
            {fotos.length > 1 && (
              <>
                <button type="button" aria-label="Foto anterior" onClick={() => setFotoIdx((x) => (x - 1 + fotos.length) % fotos.length)} className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-primary flex items-center justify-center"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span></button>
                <button type="button" aria-label="Foto siguiente" onClick={() => setFotoIdx((x) => (x + 1) % fotos.length)} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-primary flex items-center justify-center"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span></button>
                <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1" aria-hidden="true">
                  {fotos.map((_, k) => <span key={k} className={`w-1.5 h-1.5 rounded-full ${k === fotoIdx % fotos.length ? "bg-white" : "bg-white/50"}`} />)}
                </div>
              </>
            )}
          </div>
          <a href={act.href} className="block px-4 pt-3 pb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-link-gold">
            <p className="font-serif text-[17px] leading-tight text-primary">{act.titulo}</p>
            {act.subtitulo && <p className="text-[12.5px] text-on-surface-variant mt-1">{act.subtitulo}</p>}
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-outline-variant pt-3">
              <span className="text-[14px] text-primary font-medium">{act.precioTexto || etiquetaPrecio(act.precio) || "Consultar precio"}</span>
              <span className="text-[13px] text-link-gold inline-flex items-center gap-0.5">{act.ctaLabel || "Ver proyecto"}<span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span></span>
            </div>
          </a>
        </div>
      )}
    </div>
  );
}

/** Carrusel horizontal (mobile) sincronizado con los pines. */
export function CarruselMapa({ items = [], activeId, onActivate, render }) {
  const ref = useRef(null);
  const ignorar = useRef(false);
  const conCoord = useMemo(() => items.filter((i) => i.lat != null && i.lng != null), [items]);

  // Pin tocado → scrollear a la card
  useEffect(() => {
    const el = ref.current; if (!el || !activeId) return;
    const card = el.querySelector(`[data-mapa-id="${CSS.escape(String(activeId))}"]`);
    if (card) { ignorar.current = true; card.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); setTimeout(() => { ignorar.current = false; }, 500); }
  }, [activeId]);

  // Swipe → activar la card centrada
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let t;
    const h = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (ignorar.current) return;
        const mid = el.scrollLeft + el.clientWidth / 2;
        let mejor = null, d = Infinity;
        el.querySelectorAll("[data-mapa-id]").forEach((c) => {
          const cm = c.offsetLeft + c.offsetWidth / 2; const dd = Math.abs(cm - mid);
          if (dd < d) { d = dd; mejor = c.getAttribute("data-mapa-id"); }
        });
        if (mejor && mejor !== String(activeId)) onActivate && onActivate(mejor);
      }, 120);
    };
    el.addEventListener("scroll", h, { passive: true });
    return () => { el.removeEventListener("scroll", h); clearTimeout(t); };
  }, [activeId, onActivate]);

  return (
    <div ref={ref} className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 pb-4 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="list" aria-label="Resultados en el mapa">
      {conCoord.map((i) => (
        <div key={i.id} data-mapa-id={i.id} role="listitem" className={`snap-center shrink-0 w-[84%] max-w-[340px] rounded-xl transition-shadow ${String(i.id) === String(activeId) ? "ring-2 ring-primary" : ""}`}>
          {render ? render(i) : null}
        </div>
      ))}
    </div>
  );
}

/** Card compacta para el carrusel mobile (foto + datos), estilo DS. */
export function TarjetaMapa({ item }) {
  return (
    <a href={item.href} className="flex bg-ivory rounded-xl overflow-hidden border border-outline-variant shadow-[0_6px_24px_rgba(11,21,48,0.18)] h-[112px]">
      <div className="w-[112px] shrink-0 bg-surface-container">
        {item.foto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.foto} alt="" className="w-full h-full object-cover" loading="lazy" />
        )}
      </div>
      <div className="flex-1 min-w-0 p-3 flex flex-col">
        <p className="font-serif text-[15px] leading-tight text-primary line-clamp-2">{item.titulo}</p>
        {item.subtitulo && <p className="text-[12px] text-on-surface-variant mt-0.5 truncate">{item.subtitulo}</p>}
        <p className="mt-auto text-[13.5px] text-primary font-medium">{item.precioTexto || etiquetaPrecio(item.precio) || "Consultar precio"}</p>
      </div>
    </a>
  );
}
