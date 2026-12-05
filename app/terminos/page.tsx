import { obtenerContenido } from "@/lib/contenido"
import { TerminosVista } from "./terminos-vista"

// Se lee en cada visita para mostrar siempre los términos editados en el panel.
export const dynamic = "force-dynamic"

export default async function TerminosPage() {
  const contenido = await obtenerContenido()
  return <TerminosVista contenido={contenido} />
}
