// Lógica pura del "sorteo en vivo" (cerrar participación + sortear con la
// presentación en pantalla completa). Sin dependencias de Supabase para poder
// testearla con `pnpm test:sorteo-en-vivo`.

export interface ParticipanteSorteo {
  id: string
  nombre: string
  numeros_asignados: number[] | null
  datos_encuesta?: Record<string, unknown> | null
}

export interface GanadorEnVivo {
  compradorId: string
  nombre: string
  instagram: string | null
  numero: number
}

/** Estados desde los que se puede sortear en vivo (participación ya cerrada). */
export const ESTADOS_SORTEABLES = ["cerrado", "completo"] as const

export function puedeSortearEnVivo(sorteo: {
  estado?: string | null
  ganador_id?: string | null
  numero_ganador?: number | null
}): boolean {
  return (
    (ESTADOS_SORTEABLES as readonly string[]).includes(sorteo.estado ?? "") &&
    !sorteo.ganador_id &&
    sorteo.numero_ganador == null
  )
}

/**
 * Se puede volver a sortear un sorteo que ya tiene ganador (por ejemplo, si el
 * ganador no cumplía los requisitos): el ganador queda descalificado.
 */
export function puedeVolverASortear(sorteo: {
  estado?: string | null
  ganador_id?: string | null
}): boolean {
  return sorteo.estado === "sorteado" && !!sorteo.ganador_id
}

/** Participante descalificado de un sorteo (ver `volverASortearEnVivo`). */
export function estaDescalificado(
  datos: Record<string, unknown> | null | undefined,
): boolean {
  return !!datos?.descalificado
}

/** Participantes que pueden salir sorteados (sin los descalificados). */
export function participantesHabilitados<
  T extends { datos_encuesta?: Record<string, unknown> | null },
>(participantes: T[]): T[] {
  return participantes.filter((p) => !estaDescalificado(p.datos_encuesta))
}

/** Entero aleatorio uniforme en [0, max) con el generador criptográfico. */
export function enteroAleatorio(max: number): number {
  if (!Number.isInteger(max) || max <= 0) throw new Error("max inválido")
  const c = globalThis.crypto
  if (!c?.getRandomValues) return Math.floor(Math.random() * max)
  // Rechazo para evitar sesgo de módulo
  const limite = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  do {
    c.getRandomValues(buf)
  } while (buf[0] >= limite)
  return buf[0] % max
}

/** Usuario de Instagram guardado en la encuesta, normalizado como "@usuario". */
export function instagramDe(
  datos: Record<string, unknown> | null | undefined,
): string | null {
  const valor = datos?.instagram
  if (typeof valor !== "string") return null
  const limpio = valor.trim().replace(/^@+/, "")
  return limpio ? `@${limpio}` : null
}

/**
 * Elige el número ganador entre todos los números de los participantes (cada
 * número es una chance, igual que en `realizarSorteo`). En el sitio gratis cada
 * participante tiene un solo número, así que es uniforme por persona.
 */
export function elegirGanador(
  participantes: ParticipanteSorteo[],
  aleatorio: (max: number) => number = enteroAleatorio,
): GanadorEnVivo | null {
  participantes = participantesHabilitados(participantes)
  const total = participantes.reduce(
    (acc, p) => acc + (p.numeros_asignados?.length ?? 0),
    0,
  )
  if (total === 0) return null

  let indice = aleatorio(total)
  for (const p of participantes) {
    const numeros = p.numeros_asignados ?? []
    if (indice < numeros.length) {
      return {
        compradorId: p.id,
        nombre: p.nombre,
        instagram: instagramDe(p.datos_encuesta),
        numero: numeros[indice],
      }
    }
    indice -= numeros.length
  }
  return null
}

/** Muestra de nombres (sin repetir) para el ciclado de la animación. */
export function muestraNombres(
  nombres: string[],
  max = 200,
  aleatorio: (max: number) => number = enteroAleatorio,
): string[] {
  const unicos = Array.from(
    new Set(nombres.map((n) => n.trim()).filter(Boolean)),
  )
  // Fisher-Yates parcial
  const n = Math.min(max, unicos.length)
  for (let i = 0; i < n; i++) {
    const j = i + aleatorio(unicos.length - i)
    ;[unicos[i], unicos[j]] = [unicos[j], unicos[i]]
  }
  return unicos.slice(0, n)
}
