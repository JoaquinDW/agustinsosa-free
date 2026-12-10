import { type NextRequest, NextResponse } from "next/server"
import {
  COOKIE_DATOS_RECORDADOS,
  OPCIONES_COOKIE_DATOS,
  descifrarDatosRecordados,
} from "@/lib/datos-recordados"

export const dynamic = "force-dynamic"

const SIN_CACHE = { "Cache-Control": "private, no-store" }

// Devuelve los datos que este dispositivo pidió recordar (o null).
export async function GET(request: NextRequest) {
  const datos = descifrarDatosRecordados(
    request.cookies.get(COOKIE_DATOS_RECORDADOS)?.value,
  )
  const respuesta = NextResponse.json({ datos }, { headers: SIN_CACHE })
  // Cookie vieja, alterada o de otro secreto: se limpia.
  if (!datos && request.cookies.has(COOKIE_DATOS_RECORDADOS)) {
    respuesta.cookies.set(COOKIE_DATOS_RECORDADOS, "", { ...OPCIONES_COOKIE_DATOS, maxAge: 0 })
  }
  return respuesta
}

// "No soy yo / borrar mis datos": olvida los datos de este dispositivo.
export async function DELETE() {
  const respuesta = NextResponse.json({ ok: true }, { headers: SIN_CACHE })
  respuesta.cookies.set(COOKIE_DATOS_RECORDADOS, "", { ...OPCIONES_COOKIE_DATOS, maxAge: 0 })
  return respuesta
}
