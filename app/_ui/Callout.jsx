// app/_ui/Callout.jsx — Caja "respuesta rápida" del DS: fondo blanco, hairline, filete bronce a la izquierda.
export default function Callout({ className = "", children }) {
  return <div className={`ds-callout${className ? " " + className : ""}`}>{children}</div>;
}
