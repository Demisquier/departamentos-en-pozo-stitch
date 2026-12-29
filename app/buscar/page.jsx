import Container from "../_ui/Container";
import { PageHeader } from "../_ui/ds";
import BuscadorConversacional from "../_ui/BuscadorConversacional";
import { SITE } from "../../lib/wp";

export const revalidate = 3600;

export const metadata = {
  title: "Buscá tu departamento en pozo en una frase",
  description: "Describí lo que buscás en una frase (barrio, ambientes, precio, entrega, financiación) y te mostramos los proyectos en pozo que coinciden.",
  // Herramienta, no landing (auditoría 28/12): noindex, follow. El SEO lo cubren catálogo y barrios.
  robots: { index: false, follow: true },
  alternates: { canonical: SITE + "/buscar/" },
};

export default function BuscarPage() {
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ name: "Inicio", href: "/" }, { name: "Buscar" }]}
        eyebrow="Búsqueda inteligente"
        title="Buscá tu departamento en pozo en una frase"
        lead="Escribí lo que buscás — barrio, ambientes, precio, entrega, financiación — y te mostramos los proyectos en pozo que coinciden."
      />
      <Container className="pb-16 md:pb-24">
      <div>
        <BuscadorConversacional />
      </div>

      <p className="text-[12px] text-on-surface-variant mt-10 max-w-3xl leading-relaxed">
        La búsqueda corre sobre nuestro catálogo de proyectos en pozo relevados en CABA y GBA. Los datos son de
        fuentes públicas y de las comercializadoras, pueden variar y no constituyen asesoramiento financiero.
        Entrá a cada ficha para el precio actualizado, la forma de pago y el avance de obra.
      </p>
      </Container>
    </div>
  );
}
