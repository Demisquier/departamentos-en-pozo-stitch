// /panel/empresa/{slug}?t=TOKEN — Reporte privado para cada desarrolladora/inmobiliaria.
// Sólo ve sus propios proyectos. Acceso: token firmado con versión y vencimiento (lib/panelAcceso). No indexable.
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Container from "../../../_ui/Container";
import { cargarEmpresa, RANGOS } from "../../_datos";
import { validarToken, registrarFallo, bloqueado } from "../../../../lib/panelAcceso";
import ReporteTabs from "./ReporteTabs";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Reporte de rendimiento — Departamentos en Pozo",
  robots: { index: false, follow: false, nocache: true, noarchive: true, googleBot: { index: false, follow: false, noimageindex: true, noarchive: true } },
  referrer: "no-referrer",
};

export default async function ReporteEmpresa({ params, searchParams }) {
  const slug = params.empresa;
  const t = searchParams && searchParams.t;
  const h = headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "";
  if (bloqueado(ip)) notFound();
  const acc = validarToken(slug, t);
  if (!acc.ok) { registrarFallo(ip); notFound(); }
  const dias = RANGOS[searchParams.d] || 30;
  let data;
  try { data = await cargarEmpresa(slug, dias); } catch (e) { data = null; }
  if (!data) notFound();
  return (
    <Container as="main" className="py-6 md:py-10 max-w-6xl">
      <ReporteTabs data={data} slug={slug} t={t} vence={acc.vence || ""} />
    </Container>
  );
}
