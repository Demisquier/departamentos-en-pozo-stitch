// app/_ui/ds/Section.jsx — Sección con ritmo vertical del sistema (96/64 desktop · 56/40 mobile).
//   tone: "plain" (marfil) | "white" | "muted" (marfil más profundo) | "dark" (navy)
//   tight: usa el ritmo corto. Contenedor central incluido (container=false para full-bleed).
import Container from "../Container";

const TONES = { plain: "", white: "bg-white", muted: "bg-surface-container-low", dark: "bg-primary text-on-primary" };

export default function Section({ as: Tag = "section", tone = "plain", tight = false, container = true, className = "", children, ...rest }) {
  const cls = [tight ? "ds-section--tight" : "ds-section", TONES[tone] || "", className].filter(Boolean).join(" ");
  return (
    <Tag className={cls} {...rest}>
      {container ? <Container>{children}</Container> : children}
    </Tag>
  );
}
