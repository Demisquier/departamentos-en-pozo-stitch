// app/_ui/PageHeader.jsx — Encabezado editorial de guías, páginas, categorías y herramientas.
// Migrado al Design System «Lujo silencioso» (auditoría 28/12): fondo marfil + hairline, en vez
// del hero navy. Mantiene la API (py, className, children) para no tocar cada página: los textos
// "sobre navy" que traen los children (text-on-primary/80, breadcrumb tone="dark", oro) se
// re-mapean a la paleta clara en globals.css (bloque .ds-legacy-header).
import Container from "./Container";

export default function PageHeader({ py = "py-12 md:py-16", className = "", children }) {
  return (
    <header className="ds-pageheader ds-legacy-header">
      <Container className={className ? `${py} ${className}` : py}>
        {children}
      </Container>
    </header>
  );
}
