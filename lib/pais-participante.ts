import type { PaisTransferencia } from "./supabase"

// País del participante para mostrar en el backoffice y el Excel: el que
// eligió en "¿De dónde sos?" (datos_encuesta.pais). Las participaciones
// anteriores a ese selector se deducen del teléfono (595… = Paraguay).
export function paisDelParticipante(comprador: {
  datos_encuesta?: Record<string, any> | null
  telefono?: string | null
  pais_transferencia?: PaisTransferencia | null
}): { pais: PaisTransferencia; elegido: boolean } {
  const elegido = comprador.datos_encuesta?.pais
  if (elegido === "AR" || elegido === "PY") return { pais: elegido, elegido: true }
  const digitos = (comprador.telefono || "").replace(/\D/g, "").replace(/^00/, "")
  if (digitos.startsWith("595")) return { pais: "PY", elegido: false }
  if (digitos.startsWith("54")) return { pais: "AR", elegido: false }
  return { pais: comprador.pais_transferencia || "AR", elegido: false }
}

export function nombrePais(pais: PaisTransferencia): string {
  return pais === "PY" ? "Paraguay" : "Argentina"
}
