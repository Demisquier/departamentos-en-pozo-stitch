// app/_ui/ds/Badge.jsx — Etiqueta pequeña (sobre foto o en línea).
//   tone: "light" (marfil, default) | "dark" (navy) | "gold" (destacado: filete oro, texto bronce oscuro) | "outline"
export default function Badge({ tone = "light", className = "", children }) {
  const t = { light: "", dark: "ds-badge--dark", gold: "ds-badge--gold", outline: "ds-badge--outline" }[tone] || "";
  return <span className={`ds-badge ${t} ${className}`}>{children}</span>;
}
