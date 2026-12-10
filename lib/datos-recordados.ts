// "Recordar mis datos para los próximos sorteos".
//
// Los datos del participante (nombre, Instagram, WhatsApp, email y país) se
// guardan en una cookie del propio dispositivo, cifrada con
// AES-256-GCM y HttpOnly: el navegador la guarda pero ni el JavaScript de la
// página ni quien la copie puede leerla o modificarla sin el secreto del
// servidor. No hay cuentas ni contraseñas, y en la base no se guarda nada
// nuevo.
//
// Por qué cookie del servidor y no localStorage: Safari (iPhone) borra todo
// lo que escribe el JavaScript de un sitio (localStorage, cookies de
// document.cookie) si la persona no entra al sitio en 7 días. Las cookies
// que pone el servidor del mismo sitio no tienen ese límite, así que los datos
// duran lo mismo en iPhone y en Android.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto"
import type { PaisTransferencia } from "./supabase"
import { normalizarInstagram } from "./consentimientos"
import { normalizarTelefono } from "./whatsapp/normalizar"

export const COOKIE_DATOS_RECORDADOS = "sosa_datos"
// Chrome no acepta cookies de más de 400 días; un año alcanza.
export const DURACION_DATOS_RECORDADOS_SEGUNDOS = 365 * 24 * 60 * 60

const VERSION = 1
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface DatosRecordados {
  nombre: string
  email: string
  telefono: string
  instagram: string
  paisParticipante: PaisTransferencia
}

type Env = Record<string, string | undefined>

function clave(env: Env): Buffer | null {
  const secreto = env.DATOS_COMPRADOR_SECRET || env.ADMIN_SESSION_SECRET
  if (!secreto || Buffer.byteLength(secreto) < 32) return null
  // Clave propia de esta función, distinta de la de las sesiones del admin.
  return createHash("sha256").update(`datos-participante:v${VERSION}:${secreto}`).digest()
}

export function puedeRecordarDatos(env: Env = process.env): boolean {
  return Boolean(clave(env))
}

/** Valida y limpia los datos; devuelve null si falta algo o no es válido. */
export function limpiarDatosRecordados(valor: unknown): DatosRecordados | null {
  if (!valor || typeof valor !== "object") return null
  const v = valor as Record<string, unknown>
  const texto = (x: unknown, max: number) =>
    typeof x === "string" ? x.trim().slice(0, max) : ""
  const pais = v.paisParticipante
  if (pais !== "AR" && pais !== "PY") return null
  const nombre = texto(v.nombre, 120)
  const email = texto(v.email, 254).toLowerCase()
  const telefono = texto(v.telefono, 40)
  const instagram = normalizarInstagram(texto(v.instagram, 120))
  if (!nombre || !EMAIL_REGEX.test(email) || !normalizarTelefono(telefono, pais)) return null
  if (!instagram) return null
  return { nombre, email, telefono, instagram, paisParticipante: pais }
}

export function cifrarDatosRecordados(datos: DatosRecordados, env: Env = process.env): string | null {
  const k = clave(env)
  const limpios = limpiarDatosRecordados(datos)
  if (!k || !limpios) return null
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", k, iv)
  const cuerpo = Buffer.concat([
    cipher.update(JSON.stringify({ v: VERSION, ...limpios }), "utf8"),
    cipher.final(),
  ])
  return [iv, cipher.getAuthTag(), cuerpo].map((b) => b.toString("base64url")).join(".")
}

export function descifrarDatosRecordados(
  token: string | null | undefined,
  env: Env = process.env,
): DatosRecordados | null {
  const k = clave(env)
  if (!k || !token) return null
  const partes = token.split(".")
  if (partes.length !== 3) return null
  try {
    const [iv, tag, cuerpo] = partes.map((p) => Buffer.from(p, "base64url"))
    if (iv.length !== 12 || tag.length !== 16) return null
    const decipher = createDecipheriv("aes-256-gcm", k, iv)
    decipher.setAuthTag(tag)
    const json = Buffer.concat([decipher.update(cuerpo), decipher.final()]).toString("utf8")
    const datos = JSON.parse(json)
    if (datos?.v !== VERSION) return null
    return limpiarDatosRecordados(datos)
  } catch {
    // Cookie alterada, de otro secreto o corrupta: se ignora.
    return null
  }
}

export const OPCIONES_COOKIE_DATOS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
}
