import Link from "next/link";
import { BARRIOS_PAGINA } from "../../lib/barrios";
import { CONTACT_EMAIL } from "../../lib/constants";
import Container from "../_ui/Container";

/* Footer: navy (primary-container), wordmark Caslon, columnas con labels bronce */
export default function Footer() {
  return (
    <footer className="bg-primary text-[#C9CEDA]">
      <Container className="pt-20 pb-12 md:pt-24">
        {/* Columnas balanceadas (dic-2026): marca + 5 grupos de 5–9 links cada uno, en vez de una
            columna "Navegación" de 16 links. Mismo set de URLs (no se pierde ningún enlace interno). */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-x-8 gap-y-12">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <p className="font-headline-md text-white text-[22px] leading-tight mb-4">Departamentos en Pozo</p>
            <span className="ds-rule mb-5" aria-hidden="true" />
            <p className="text-[#C9CEDA] text-[13.5px] leading-relaxed max-w-xs mb-5">
              Portal independiente de proyectos en pozo (preventa) en Argentina y Uruguay.
              No somos inmobiliaria ni desarrolladora.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-2 text-[13px] text-white hover:text-gold-light transition-colors break-all"
            >
              <span className="material-symbols-outlined text-[18px] text-gold shrink-0" aria-hidden="true">mail</span>
              {CONTACT_EMAIL}
            </a>
          </div>

          <FootCol title="Proyectos" links={[
            ["Todos los proyectos en pozo", "/desarrollos-inmobiliarios/"],
            ["Zona Norte", "/departamentos-en-pozo-zona-norte/"],
            ["Uruguay", "/uruguay/"],
            ["En cuotas", "/departamentos-en-pozo-en-cuotas/"],
            ["Entrega inmediata", "/departamentos-entrega-inmediata/"],
            ["De desarrolladoras confiables", "/proyectos-en-pozo-de-desarrolladoras-confiables/"],
            ["Invertir desde el exterior", "/invertir-desde-el-exterior/"],
            ["Videos de emprendimientos", "/videos-de-emprendimientos-en-pozo/"],
          ]} />

          <FootCol title="Directorio" links={[
            ["Directorio del sector", "/directorio/"],
            ["Desarrolladoras", "/desarrolladoras-inmobiliarias-en-capital-federal/"],
            ["Inmobiliarias", "/mejores-inmobiliarias-caba/"],
            ["Corralones y materiales", "/corralones-y-materiales-de-construccion-en-caba/"],
            ["Terrenos para desarrollar", "/terrenos/"],
            ["Ranking desarrolladoras", "/ranking-desarrolladoras-confiables/"],
            ["Ranking inmobiliarias", "/ranking-inmobiliarias-confiables/"],
            ["Con obras entregadas", "/desarrolladoras-con-obras-entregadas/"],
            ["Desarrolladoras premiadas", "/desarrolladoras-premiadas/"],
          ]} />

          {/* Patrón Zonaprop: el bloque de links por barrio al pie es activo SEO (facetas indexables). */}
          <FootCol title="Desarrolladoras por barrio" links={BARRIOS_PAGINA.map(([label, slug]) => [label, `/desarrolladoras-inmobiliarias-en-${slug}/`])} />

          <FootCol title="Herramientas" links={[
            ["Asesor IA (beta)", "/asesor-ia/"],
            ["Simulador de cuota CAC", "/simulador-cuota-cac-pozo/"],
            ["Índice de precios en pozo", "/indice-precios-pozo/"],
            ["¿Está caro este m²?", "/calculadora-precio-m2/"],
            ["Alertas de lanzamientos", "/alertas-de-lanzamientos-en-pozo/"],
            ["Guías y novedades", "/novedades/"],
          ]} />

          <FootCol title="Empresas" links={[
            ["Publicá tu proyecto", "/publica-tu-proyecto/"],
            ["Soy desarrolladora", "/soy-desarrolladora/"],
            ["Soy inmobiliaria", "/soy-inmobiliaria/"],
            ["Anunciantes y media kit", "/anunciantes/"],
            ["Media kit directorios", "/anunciantes/directorios/"],
            ["Nosotros", "/sobre-nosotros/"],
            ["Equipo editorial", "/equipo-editorial/"],
            ["Usar con ChatGPT y Claude", "/usar-con-chatgpt-y-claude/"],
            ["About (EN)", "/about/"],
          ]} />
        </div>

        <div className="mt-16 pt-8 border-t border-white/10 text-[#9AA3B8] text-[12px] flex flex-col md:flex-row justify-between gap-3">
          <span>© {new Date().getFullYear()} Departamentos en Pozo. Todos los derechos reservados.</span>
          <nav aria-label="Legales" className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/politica-de-privacidad/" className="inline-block py-2 hover:text-white transition-colors">Privacidad</Link>
            <Link href="/terminos-y-condiciones/" className="inline-block py-2 hover:text-white transition-colors">Términos</Link>
            <Link href="/creditos-y-fuentes/" className="inline-block py-2 hover:text-white transition-colors">Créditos y fuentes</Link>
            <span>Contenido informativo · No constituye asesoramiento financiero.</span>
          </nav>
        </div>
      </Container>
    </footer>
  );
}

function FootCol({ title, links }) {
  return (
    <div>
      <h2 className="text-label-caps font-label-caps uppercase text-gold-light mb-5 leading-snug">{title}</h2>
      <ul className="space-y-1">
        {links.map(([label, href]) => (
          <li key={href}>
            {href.startsWith("mailto:") ? (
              <a href={href} className="inline-block py-1.5 text-[13.5px] hover:text-white transition-colors break-all">{label}</a>
            ) : (
              <Link href={href} className="inline-block py-1.5 text-[13.5px] leading-snug hover:text-white transition-colors">{label}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
