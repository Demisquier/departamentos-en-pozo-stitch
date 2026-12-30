"use client";
// app/_views/EtapaGrid.jsx — Grilla paginada ("Cargar más") de las landings por etapa de obra.
// Recibe items serializables desde el server y renderiza la card única de proyecto.
import { ResultadosGrid } from "../_ui/ds/Listado";
import ProjectCard from "../_ui/ProjectCard";

export default function EtapaGrid({ items = [] }) {
  return (
    <ResultadosGrid
      items={items}
      etiqueta="proyectos"
      render={(i) => (
        <ProjectCard slug={i.slug} nombre={i.nombre} barrio={i.barrio} direccion={i.direccion} precioDesde={i.precioDesde} precioM2={i.precioM2}
          img={i.imagen} imgs={i.imagenAlt ? [i.imagenAlt] : undefined} etapa={i.etapa} ambientes={i.ambientes} entrega={i.entrega} desarrolladora={i.desarrolladora} sellos={i.sellos}
          destacado={!!(i.sellos && i.sellos.length)} />
      )}
    />
  );
}
