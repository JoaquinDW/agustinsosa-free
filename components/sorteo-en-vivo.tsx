"use client"

// Presentación del sorteo en vivo, en pantalla completa: mezcla los nombres de
// los participantes, frena, cuenta regresiva y revela al ganador con confetti.
// Basada en la animación del "regalo diario" de FacuRegalos
// (components/sorteo-diario-reveal.tsx), con los colores de Sosa Motos.

import { useEffect, useRef, useState } from "react"
import { Maximize2, Minimize2, Shuffle, Trophy, Users, X } from "lucide-react"
import {
  obtenerParticipantesPresentacion,
  simularSorteoEnVivo,
  sortearGanadorEnVivo,
} from "@/lib/database"
import type { GanadorEnVivo } from "@/lib/sorteo-en-vivo"

interface Props {
  open: boolean
  sorteoId: string
  /** Premio que se muestra arriba (título del sorteo) */
  premio?: string | null
  /**
   * Modo prueba: mismo show con los participantes reales, pero el ganador no se
   * guarda y el sorteo sigue igual (no hace falta cerrarlo).
   */
  prueba?: boolean
  /** Se llama al cerrar; `ganador` viene si se sorteó de verdad */
  onClose: (ganador: GanadorEnVivo | null) => void
}

// Duración de la mezcla (ms) antes de la cuenta regresiva
const DURACION_MEZCLA = 15000
// Últimos ms de la mezcla en los que los nombres se van frenando
const DURACION_FRENADO = 6000
// Velocidad del ciclado de nombres (ms entre cambios)
const INTERVALO_RAPIDO = 65
const INTERVALO_LENTO = 320
// Desde qué número arranca la cuenta regresiva
const CUENTA_INICIAL = 5

type Fase = "cargando" | "listo" | "mezclando" | "conteo" | "revelado" | "error"

const COLORES_CONFETTI = ["#ff0040", "#ff5c7f", "#c0c0c0", "#ffffff", "#e5e5e5"]

/** Pide pantalla completa. Llamarla dentro de un click (gesto del usuario). */
export function entrarPantallaCompleta() {
  if (typeof document === "undefined" || document.fullscreenElement) return
  document.documentElement.requestFullscreen?.().catch(() => {})
}

export function salirPantallaCompleta() {
  if (typeof document === "undefined" || !document.fullscreenElement) return
  document.exitFullscreen?.().catch(() => {})
}

export function SorteoEnVivo({
  open,
  sorteoId,
  premio,
  prueba = false,
  onClose,
}: Props) {
  const [fase, setFase] = useState<Fase>("cargando")
  const [display, setDisplay] = useState("")
  const [cuenta, setCuenta] = useState<number | null>(null)
  const [total, setTotal] = useState(0)
  const [ganador, setGanador] = useState<GanadorEnVivo | null>(null)
  const [error, setError] = useState("")
  const [pantallaCompleta, setPantallaCompleta] = useState(false)
  const [confetti, setConfetti] = useState<
    { left: number; delay: number; duration: number }[]
  >([])

  const cicloRef = useRef<number | null>(null)
  const timersRef = useRef<number[]>([])
  const ganadorRef = useRef<GanadorEnVivo | null>(null)
  const errorRef = useRef("")
  const nombresRef = useRef<string[]>(["—"])

  const limpiarTimers = () => {
    if (cicloRef.current) {
      clearTimeout(cicloRef.current)
      cicloRef.current = null
    }
    timersRef.current.forEach((t) => clearTimeout(t))
    timersRef.current = []
  }

  // Al abrir: reset y carga de participantes
  useEffect(() => {
    if (!open) {
      limpiarTimers()
      return
    }
    let cancelado = false
    setFase("cargando")
    setDisplay("")
    setCuenta(null)
    setGanador(null)
    setError("")
    ganadorRef.current = null
    errorRef.current = ""
    obtenerParticipantesPresentacion(sorteoId)
      .then(({ total, nombres }) => {
        if (cancelado) return
        nombresRef.current = nombres.length > 0 ? nombres : ["—"]
        setTotal(total)
        if (total === 0) {
          setError("Este sorteo no tiene participantes")
          setFase("error")
        } else {
          setFase("listo")
        }
      })
      .catch(() => {
        if (cancelado) return
        setError("No se pudieron cargar los participantes")
        setFase("error")
      })
    return () => {
      cancelado = true
      limpiarTimers()
    }
  }, [open, sorteoId])

  // Sigue el estado real de pantalla completa (Esc, F11, etc.)
  useEffect(() => {
    const actualizar = () => setPantallaCompleta(!!document.fullscreenElement)
    actualizar()
    document.addEventListener("fullscreenchange", actualizar)
    return () => document.removeEventListener("fullscreenchange", actualizar)
  }, [])

  /**
   * Cicla nombres al azar. `intervalo` recibe los ms transcurridos desde que
   * arrancó el ciclo y devuelve cuánto esperar hasta el próximo cambio, así
   * la velocidad puede variar (frenado).
   */
  const arrancarCiclo = (intervalo: (transcurrido: number) => number) => {
    if (cicloRef.current) clearTimeout(cicloRef.current)
    const inicio = Date.now()
    let anterior = ""
    const tick = () => {
      const lista = nombresRef.current
      let siguiente = lista[Math.floor(Math.random() * lista.length)]
      if (lista.length > 1 && siguiente === anterior) {
        siguiente = lista[(lista.indexOf(siguiente) + 1) % lista.length]
      }
      anterior = siguiente
      setDisplay(siguiente)
      cicloRef.current = window.setTimeout(tick, intervalo(Date.now() - inicio))
    }
    tick()
  }

  // Rápido al principio y, en los últimos DURACION_FRENADO ms, se va frenando
  const intervaloMezcla = (transcurrido: number) => {
    const inicioFrenado = DURACION_MEZCLA - DURACION_FRENADO
    if (transcurrido <= inicioFrenado) return INTERVALO_RAPIDO
    const p = Math.min(1, (transcurrido - inicioFrenado) / DURACION_FRENADO)
    return INTERVALO_RAPIDO + (INTERVALO_LENTO - INTERVALO_RAPIDO) * p * p
  }

  const mostrarError = (mensaje: string) => {
    limpiarTimers()
    setCuenta(null)
    setError(mensaje)
    setFase("error")
  }

  const revelar = () => {
    if (errorRef.current) return mostrarError(errorRef.current)
    const g = ganadorRef.current
    // Si el ganador todavía no llegó (raro), esperamos un toque
    if (!g) {
      timersRef.current.push(window.setTimeout(revelar, 200))
      return
    }
    limpiarTimers()
    setCuenta(null)
    setGanador(g)
    setConfetti(
      Array.from({ length: 90 }, () => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 2.2 + Math.random() * 1.8,
      })),
    )
    setFase("revelado")
  }

  const iniciarConteo = () => {
    if (errorRef.current) return mostrarError(errorRef.current)
    setFase("conteo")
    arrancarCiclo(() => INTERVALO_LENTO)
    let n = CUENTA_INICIAL
    setCuenta(n)
    const paso = () => {
      n -= 1
      if (n >= 1) {
        setCuenta(n)
        timersRef.current.push(window.setTimeout(paso, 1000))
      } else {
        revelar()
      }
    }
    timersRef.current.push(window.setTimeout(paso, 1000))
  }

  const sortear = () => {
    entrarPantallaCompleta()
    setFase("mezclando")
    arrancarCiclo(intervaloMezcla)
    timersRef.current.push(window.setTimeout(iniciarConteo, DURACION_MEZCLA))
    // El ganador se elige y guarda en el servidor mientras se mezcla
    ;(prueba ? simularSorteoEnVivo : sortearGanadorEnVivo)(sorteoId)
      .then((res) => {
        if (res.ok && res.ganador) {
          ganadorRef.current = res.ganador
          if (res.total) setTotal(res.total)
        } else {
          errorRef.current = res.error || "No se pudo realizar el sorteo"
          mostrarError(errorRef.current)
        }
      })
      .catch(() => {
        errorRef.current = "No se pudo realizar el sorteo"
        mostrarError(errorRef.current)
      })
  }

  const cerrar = () => {
    limpiarTimers()
    salirPantallaCompleta()
    onClose(prueba ? null : ganadorRef.current)
  }

  const alternarPantallaCompleta = () => {
    if (document.fullscreenElement) salirPantallaCompleta()
    else entrarPantallaCompleta()
  }

  if (!open) return null

  const enProceso = fase === "mezclando" || fase === "conteo"

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black p-6 text-white">
      {/* Fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,0,64,0.18),transparent_60%)]"
      />

      {/* Confetti (solo al revelar) */}
      {fase === "revelado" && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {confetti.map((c, i) => (
            <span
              key={i}
              className="sev-confetti"
              style={{
                left: `${c.left}%`,
                background: COLORES_CONFETTI[i % COLORES_CONFETTI.length],
                animationDelay: `${c.delay}s`,
                animationDuration: `${c.duration}s`,
              }}
            />
          ))}
        </div>
      )}

      {prueba && (
        <div className="absolute left-5 top-5 rounded-full border border-yellow-400/40 bg-yellow-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-yellow-300">
          Prueba · no se guarda
        </div>
      )}

      {/* Controles arriba a la derecha */}
      <div className="absolute right-5 top-5 flex items-center gap-4">
        <button
          type="button"
          onClick={alternarPantallaCompleta}
          className="text-white/40 transition-colors hover:text-white/80"
          aria-label={
            pantallaCompleta ? "Salir de pantalla completa" : "Pantalla completa"
          }
          title={
            pantallaCompleta ? "Salir de pantalla completa" : "Pantalla completa"
          }
        >
          {pantallaCompleta ? (
            <Minimize2 className="h-6 w-6" />
          ) : (
            <Maximize2 className="h-6 w-6" />
          )}
        </button>
        {!enProceso && (
          <button
            type="button"
            onClick={cerrar}
            className="text-white/40 transition-colors hover:text-white/80"
            aria-label="Cerrar"
          >
            <X className="h-7 w-7" />
          </button>
        )}
      </div>

      <div className="relative w-full max-w-4xl text-center">
        {/* Logo + encabezado */}
        <img
          src="/sosamotos.jpeg"
          alt="Sosa Motos"
          className={`mx-auto mb-6 h-20 w-20 rounded-full object-cover ring-2 ring-[#ff0040]/60 md:h-28 md:w-28 ${
            enProceso ? "sev-latido" : ""
          }`}
        />
        <p className="mb-6 text-sm font-semibold uppercase tracking-[0.35em] text-[#ff0040] md:text-base">
          {fase === "cargando" && "Preparando el sorteo..."}
          {fase === "listo" && "Sorteo en vivo"}
          {fase === "mezclando" && "Mezclando participantes..."}
          {fase === "conteo" && "¡Preparate!"}
          {fase === "revelado" && "¡Tenemos ganador!"}
          {fase === "error" && "Sorteo"}
        </p>

        {/* Premio */}
        {premio && (
          <p className="mb-10 font-display text-4xl uppercase tracking-wider text-white md:text-6xl">
            {premio}
          </p>
        )}

        {/* LISTO */}
        {fase === "listo" && (
          <>
            <p className="mb-10 flex items-center justify-center gap-2 text-lg text-white/60 md:text-2xl">
              <Users className="h-6 w-6" />
              <span>
                <span className="font-semibold text-white">
                  {total.toLocaleString("es-AR")}
                </span>{" "}
                participante{total === 1 ? "" : "s"}
              </span>
            </p>
            <button
              type="button"
              onClick={sortear}
              className="sev-pulso mx-auto inline-flex items-center gap-3 rounded-full bg-[#ff0040] px-12 py-6 text-xl font-bold uppercase tracking-wider text-white transition-transform hover:scale-105 md:text-2xl"
            >
              <Shuffle className="h-7 w-7" />
              Sortear
            </button>
          </>
        )}

        {fase === "cargando" && (
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-[#ff0040]" />
        )}

        {/* MEZCLANDO: ruleta de nombres */}
        {fase === "mezclando" && (
          <div className="mx-auto flex min-h-[160px] items-center justify-center rounded-3xl border border-white/15 bg-white/5 px-8 py-10">
            <span className="break-words text-4xl font-bold leading-tight text-white/75 md:text-6xl">
              {display || "..."}
            </span>
          </div>
        )}

        {/* CONTEO: número gigante + nombres ciclando de fondo */}
        {fase === "conteo" && (
          <div className="flex flex-col items-center">
            <span
              key={cuenta}
              className="sev-cuenta font-display text-[9rem] leading-none text-[#ff0040] md:text-[14rem]"
            >
              {cuenta}
            </span>
            <span className="mt-6 break-words text-xl text-white/30 md:text-3xl">
              {display}
            </span>
          </div>
        )}

        {/* REVELADO: ganador */}
        {fase === "revelado" && ganador && (
          <>
            <div className="sev-pop mx-auto flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-3xl border-2 border-[#ff0040] bg-[#ff0040]/10 px-8 py-10 shadow-[0_0_90px_rgba(255,0,64,0.45)]">
              <span className="break-words text-5xl font-bold leading-tight text-white md:text-7xl">
                {ganador.nombre}
              </span>
              {ganador.instagram && (
                <span className="text-2xl font-semibold text-[#ff5c7f] md:text-3xl">
                  {ganador.instagram}
                </span>
              )}
            </div>

            <div className="mt-6 inline-flex items-center gap-3 rounded-xl border border-[#ff0040]/40 bg-black/50 px-6 py-2">
              <Trophy className="h-6 w-6 text-[#ff0040]" />
              <span className="font-mono text-2xl font-bold text-white md:text-3xl">
                N.º {ganador.numero}
              </span>
            </div>

            <p className="mt-6 text-base text-white/50 md:text-lg">
              Elegido al azar entre{" "}
              <span className="font-semibold text-white/80">
                {total.toLocaleString("es-AR")}
              </span>{" "}
              participante{total === 1 ? "" : "s"}
            </p>

            <button
              type="button"
              onClick={cerrar}
              className="mt-10 inline-flex items-center gap-2 rounded-full border border-white/20 px-8 py-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10"
            >
              <X className="h-4 w-4" />
              Cerrar
            </button>
          </>
        )}

        {/* ERROR */}
        {fase === "error" && (
          <>
            <p className="mb-8 text-xl text-white/80">{error}</p>
            <button
              type="button"
              onClick={cerrar}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-8 py-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10"
            >
              <X className="h-4 w-4" />
              Cerrar
            </button>
          </>
        )}
      </div>

      {/* Animaciones (sin dependencias externas) */}
      <style>{`
        @keyframes sev-caida {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0.9; }
        }
        .sev-confetti {
          position: absolute;
          top: -10vh;
          width: 10px;
          height: 16px;
          border-radius: 2px;
          animation-name: sev-caida;
          animation-timing-function: linear;
          animation-fill-mode: forwards;
        }
        @keyframes sev-latido {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.08); }
        }
        .sev-latido { animation: sev-latido 0.8s ease-in-out infinite; }
        @keyframes sev-pop {
          0% { transform: scale(0.85); }
          60% { transform: scale(1.06); }
          100% { transform: scale(1); }
        }
        .sev-pop { animation: sev-pop 0.5s ease-out; }
        @keyframes sev-cuenta {
          0% { transform: scale(1.6); opacity: 0; }
          40% { transform: scale(1); opacity: 1; }
          100% { transform: scale(0.85); opacity: 0.6; }
        }
        .sev-cuenta { display: inline-block; animation: sev-cuenta 1s ease-out; }
        @keyframes sev-pulso {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255,0,64,0.55); }
          50% { box-shadow: 0 0 0 22px rgba(255,0,64,0); }
        }
        .sev-pulso { animation: sev-pulso 1.8s ease-out infinite; }
      `}</style>
    </div>
  )
}
