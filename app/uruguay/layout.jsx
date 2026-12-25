// app/uruguay/layout.jsx — Sub-sitio Uruguay: barra propia (identidad + navegación de la sección) sobre el header
// global. Incluye "saltar al contenido" y navegación con aria-current para lectores de pantalla.
import NavSubUY from "./NavSubUY";

export default function UruguayLayout({ children }) {
  return (
    <div className="min-h-screen">
      <a href="#contenido-uy" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-white focus:text-primary focus:px-4 focus:py-2 focus:rounded-lg focus:ring-2 focus:ring-link-gold">Saltar al contenido</a>
      <div className="bg-primary text-on-primary">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="flex items-center gap-2 font-semibold tracking-wide text-[14px]">
            <span aria-hidden="true" className="inline-block w-5 h-3.5 rounded-sm" style={{ background: "repeating-linear-gradient(180deg,#fff 0 1.5px,#2b59c3 1.5px 3px)" }} />
            Departamentos en Pozo <span className="text-link-gold">· Uruguay</span>
          </p>
          <NavSubUY />
        </div>
      </div>
      <div id="contenido-uy" tabIndex={-1} className="focus:outline-none">{children}</div>
    </div>
  );
}
