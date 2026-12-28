// lib/directorioContenido.js — Contenido editorial (SEO/AEO) de cada rubro del directorio.
// intro: bajada larga · comoElegir: [criterio, cómo verificarlo] · faq: [pregunta, respuesta] · links: [texto, href]
// Solo criterios generales y verificables: nada de afirmaciones sobre empresas puntuales.

export const CONTENIDO = {
  constructoras: {
    h2: "Cómo elegir una constructora para un edificio residencial",
    intro: "La constructora ejecuta la obra física que la desarrolladora estructura y vende. En un proyecto en pozo su solvencia técnica define plazos, calidad de terminaciones y costo final. Este listado reúne constructoras con obra residencial identificable, ya sea porque aparecen en proyectos de nuestro catálogo o porque lo informan en su sitio oficial.",
    comoElegir: [
      ["Obras residenciales entregadas", "Pedí la lista de edificios terminados, con dirección y año, y visitá al menos uno habitado."],
      ["Capacidad técnica", "Equipo propio de ingeniería, uso de BIM, certificaciones de calidad (ISO 9001) y política de seguridad en obra."],
      ["Solidez", "Antigüedad de la razón social, volumen de obra en curso y cantidad de frentes simultáneos."],
      ["Contrato claro", "Plazo con penalidades, pliego de especificaciones y forma de certificación de avance."],
    ],
    faq: [
      ["¿Qué diferencia hay entre constructora y desarrolladora?", "La desarrolladora arma el negocio (terreno, fideicomiso, producto y venta); la constructora ejecuta la obra. A veces son la misma empresa o el mismo grupo."],
      ["¿Por qué importa la constructora si le compro a la desarrolladora?", "Porque de su ejecución dependen el plazo y la calidad. Una desarrolladora seria te informa quién construye; pedí ese dato antes de firmar."],
      ["¿Cómo aparece mi constructora en este directorio?", "Con el formulario de la página. Revisamos que tenga obra residencial identificable y la sumamos gratis."],
    ],
    links: [["Desarrolladoras en CABA", "/desarrolladoras-inmobiliarias-en-capital-federal/"], ["Desarrolladoras con obras entregadas", "/desarrolladoras-con-obras-entregadas/"], ["Checklist antes de comprar en pozo", "/que-revisar-antes-de-comprar-en-pozo-checklist-due-diligence/"]],
  },
  "estudios-de-arquitectura": {
    h2: "Estudios de arquitectura detrás de los proyectos en pozo",
    intro: "El estudio de arquitectura define la tipología, la eficiencia de las plantas y buena parte del valor de reventa de un edificio. Listamos estudios que figuran como autores de proyectos de nuestro catálogo: podés ver cuántas obras tienen publicadas y entrar a cada una.",
    comoElegir: [
      ["Plantas eficientes", "Relación entre m² cubiertos y útiles, ventilación cruzada y orientación de los ambientes principales."],
      ["Obras construidas", "Más allá de los renders: edificios terminados y habitados del mismo estudio."],
      ["Coherencia de producto", "Que la propuesta (amenities, terminaciones) sea consistente con el precio del barrio."],
      ["Dirección de obra", "Si el estudio también hace la dirección de obra, mejor control de lo proyectado."],
    ],
    faq: [
      ["¿Por qué mirar el estudio de arquitectura al comprar en pozo?", "Porque determina cómo se vive y cuánto vale la unidad a futuro: distribución, luz, eficiencia energética y calidad de los espacios comunes."],
      ["¿De dónde sale esta lista?", "De los proyectos de nuestro catálogo que informan quién los proyectó. Si tu estudio trabaja con desarrolladoras, sumalo con el formulario."],
      ["¿Puedo ver los proyectos de cada estudio?", "Sí: cada tarjeta indica cuántos proyectos tiene publicados y te lleva a ellos."],
    ],
    links: [["Catálogo de proyectos en pozo", "/desarrollos-inmobiliarios/"], ["Desarrolladoras en CABA", "/desarrolladoras-inmobiliarias-en-capital-federal/"], ["Índice de precios por barrio", "/precio-departamentos-en-pozo-caba/"]],
  },
  "pisos-y-revestimientos": {
    h2: "Pisos y revestimientos: qué mirar en un departamento en pozo",
    intro: "Pisos y revestimientos son de lo primero que se ve y de lo que más se reclama en la entrega. Este listado reúne fabricantes nacionales de porcelanato, cerámicos y revestimientos, útil tanto para desarrolladoras que especifican como para compradores que quieren entender qué les entregan.",
    comoElegir: [
      ["Especificación por escrito", "La memoria descriptiva debe nombrar marca, línea y formato del piso de cada ambiente."],
      ["Uso y tránsito", "Porcelanato para alto tránsito; verificá la clasificación PEI o equivalente para zonas comunes."],
      ["Disponibilidad de reposición", "Líneas nacionales con continuidad facilitan reemplazar piezas a futuro."],
      ["Colocación", "La calidad de colocación pesa tanto como el material: pedí nivelación y juntas uniformes."],
    ],
    faq: [
      ["¿Qué piso suelen entregar los proyectos en pozo?", "Depende del segmento; lo habitual en CABA es porcelanato en áreas sociales y cerámico o porcelanato en baños. Siempre figura en la memoria descriptiva."],
      ["¿Puedo cambiar el piso durante la obra?", "Algunas desarrolladoras permiten personalizar terminaciones antes de cierta etapa, a veces con costo adicional. Preguntalo antes de firmar."],
      ["¿Cómo aparece mi empresa?", "Con el formulario de esta página. Aparecer es gratis."],
    ],
    links: [["Corralones y materiales", "/corralones-y-materiales-de-construccion-en-caba/"], ["Proveedores de obra", "/directorio/proveedores-de-obra/"], ["Qué revisar antes de comprar en pozo", "/que-revisar-antes-de-comprar-en-pozo-checklist-due-diligence/"]],
  },
  "proveedores-de-obra": {
    h2: "Proveedores para desarrolladoras: aberturas, sanitarios, ascensores y más",
    intro: "Aberturas, sanitarios, ascensores, calefacción y construcción en seco definen el confort y el costo de mantenimiento de un edificio. Reunimos marcas con presencia nacional que suelen aparecer en las memorias descriptivas de los proyectos.",
    comoElegir: [
      ["Garantía y posventa", "Red de servicio técnico en CABA y GBA y plazo de garantía por escrito."],
      ["Eficiencia", "Doble vidriado hermético, ruptura de puente térmico y equipos de bajo consumo."],
      ["Mantenimiento", "Costo y frecuencia de mantenimiento (clave en ascensores y calderas) que paga el consorcio."],
      ["Especificación", "Marca y modelo nombrados en la memoria descriptiva, no «de primera calidad»."],
    ],
    faq: [
      ["¿Por qué importan las marcas de aberturas y sanitarios?", "Porque impactan en confort, consumo energético y costos de reparación futuros. Una memoria descriptiva seria las especifica."],
      ["¿Qué pasa con el ascensor en un edificio nuevo?", "Su mantenimiento lo contrata el consorcio; conviene saber la marca y si hay servicio técnico oficial en la zona."],
      ["¿Cómo sumo mi empresa?", "Completá el formulario; aparecer es gratis y hay espacios destacados disponibles."],
    ],
    links: [["Pisos y revestimientos", "/directorio/pisos-y-revestimientos/"], ["Corralones y materiales", "/corralones-y-materiales-de-construccion-en-caba/"], ["Constructoras", "/directorio/constructoras/"]],
  },
  "financiacion-y-creditos": {
    h2: "Cómo financiar un departamento en pozo",
    intro: "La mayoría de los proyectos en pozo se pagan con anticipo y cuotas directas a la desarrolladora. El crédito hipotecario bancario suele aplicar a unidades terminadas o con escritura, aunque las condiciones cambian. Listamos los bancos con línea hipotecaria en Argentina para que consultes condiciones vigentes directamente con cada uno.",
    comoElegir: [
      ["Tipo de crédito", "UVA, tasa fija o mixta: entendé cómo se ajusta la cuota en el tiempo."],
      ["Qué financian", "Si aplica a pozo, a unidad terminada o solo con escritura; muchas líneas exigen inmueble escriturable."],
      ["Relación cuota-ingreso", "El tope que el banco acepta define cuánto te prestan."],
      ["Costo total", "Tasa, seguros, gastos de otorgamiento y tasación: compará el CFT."],
    ],
    faq: [
      ["¿Se puede comprar en pozo con crédito hipotecario?", "En general el banco financia una unidad escriturable, por eso en pozo lo habitual es pagar con cuotas a la desarrolladora y, al escriturar, tomar un crédito por el saldo. Consultá con cada banco."],
      ["¿Qué es un crédito UVA?", "Un préstamo cuyo capital se ajusta por la Unidad de Valor Adquisitivo, que sigue a la inflación. La cuota inicial es más baja pero se actualiza."],
      ["¿Estas tasas están actualizadas?", "No publicamos tasas: cambian seguido. Verificá siempre en el sitio oficial de cada banco."],
    ],
    links: [["Crédito hipotecario para comprar en pozo", "/credito-hipotecario-para-comprar-en-pozo/"], ["Departamentos en pozo en cuotas", "/departamentos-en-pozo-en-cuotas/"], ["Simulador de cuota CAC", "/simulador-cuota-cac-pozo/"]],
  },
  escribanias: {
    h2: "El rol del escribano al comprar en pozo",
    intro: "El escribano interviene en la escritura y puede revisar antes el boleto, el contrato de fideicomiso y la situación del dominio. Mientras sumamos escribanías con experiencia en pozo, te dejamos los colegios profesionales, donde podés encontrar un escribano matriculado.",
    comoElegir: [
      ["Matrícula vigente", "Verificala en el colegio de escribanos de tu jurisdicción."],
      ["Experiencia en fideicomisos", "Que haya intervenido en escrituras de unidades de fideicomisos al costo."],
      ["Revisión previa", "Pedí que revise el boleto y el dominio antes de firmar, no solo al escriturar."],
      ["Honorarios claros", "Presupuesto por escrito con impuestos y gastos de la operación."],
    ],
    faq: [
      ["¿Quién elige el escribano en una compra en pozo?", "Suele designarlo la desarrolladora para la escritura de todas las unidades; podés contratar uno propio para revisar documentación."],
      ["¿Cuándo se escritura un departamento en pozo?", "Una vez terminado el edificio y aprobado el reglamento de propiedad horizontal; antes tenés boleto y posesión."],
      ["¿Mi escribanía puede aparecer acá?", "Sí, completá el formulario. Sumamos escribanías con experiencia en operaciones de pozo."],
    ],
    links: [["Prehorizontalidad y protección legal", "/prehorizontalidad-y-ley-19724-la-proteccion-legal-al-comprar-en-pozo/"], ["Cómo verificar un fideicomiso", "/como-verificar-un-fideicomiso-inmobiliario-antes-de-comprar-en-pozo/"], ["Checklist antes de comprar", "/que-revisar-antes-de-comprar-en-pozo-checklist-due-diligence/"]],
  },
};
