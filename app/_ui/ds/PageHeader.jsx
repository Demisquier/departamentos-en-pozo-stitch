// app/_ui/ds/PageHeader.jsx — Encabezado editorial CLARO (marfil) para listados y secciones.
// Reemplaza los heros navy sueltos de directorio/terrenos/listados: mismo esqueleto en todo el sitio.
//   breadcrumbs: [{ name, href? }] · eyebrow · title (H1) · lead (bajada) · aside (meta a la derecha)
//   children: contenido extra debajo de la bajada (links secundarios, chips).
import Container from "../Container";
import Breadcrumbs from "./Breadcrumbs";

export default function PageHeader({ breadcrumbs, eyebrow, title, lead, leadId, aside, children, className = "" }) {
  return (
    <header className={`ds-pageheader ${className}`}>
      <Container className="pt-8 pb-10 md:pt-10 md:pb-14">
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} className="mb-8 md:mb-10" />}
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            {eyebrow && (
              <p className="ds-eyebrow flex items-center gap-3"><span className="ds-rule" aria-hidden="true" />{eyebrow}</p>
            )}
            <h1 className={`ds-title ${eyebrow ? "mt-4" : ""}`}>{title}</h1>
            {lead && <p id={leadId} className="ds-lead mt-4">{lead}</p>}
            {children}
          </div>
          {aside && <div className="md:text-right">{aside}</div>}
        </div>
      </Container>
    </header>
  );
}
