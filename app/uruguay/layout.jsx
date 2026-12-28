// app/uruguay/layout.jsx — Sub-sitio Uruguay: barra propia (identidad + navegación de la sección) sobre el header
// global. Incluye "saltar al contenido" y navegación con aria-current para lectores de pantalla.
import NavSubUY from "./NavSubUY";

export default function UruguayLayout({ children }) {
  return (
    <div className="min-h-screen">
      <a href="#contenido-uy" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-white focus:text-primary focus:px-4 focus:py-2 focus:rounded-lg focus:ring-2 focus:ring-link-gold">Saltar al contenido</a>
      {/* Sub-navegación de la sección: discreta (lujo silencioso), misma paleta que el resto del sitio.
          Uruguay es una zona más dentro de "Por zona", no un sitio aparte. */}
      <div className="bg-ivory border-b border-outline-variant">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-2.5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="text-label-caps font-label-caps text-on-surface-variant whitespace-nowrap">Zona · <span className="text-primary">Uruguay</span></p>
          <NavSubUY />
        </div>
      </div>
      <div id="contenido-uy" tabIndex={-1} className="focus:outline-none">{children}</div>
    </div>
  );
}
