import assert from "node:assert/strict"
import test from "node:test"
import {
  cifrarDatosRecordados,
  descifrarDatosRecordados,
  limpiarDatosRecordados,
  puedeRecordarDatos,
} from "../lib/datos-recordados"

const env = { DATOS_COMPRADOR_SECRET: "x".repeat(40) }
const datos = {
  nombre: "Juan Pérez",
  email: "Juan@Email.com ",
  telefono: "0981 123 456",
  instagram: "@Juan.Perez",
  paisParticipante: "PY" as const,
}

test("cifra y descifra los datos, limpiándolos", () => {
  const token = cifrarDatosRecordados(datos, env)
  assert.ok(token)
  assert.ok(!token!.includes("Juan"), "el token no deja ver los datos")
  assert.deepEqual(descifrarDatosRecordados(token, env), {
    ...datos,
    email: "juan@email.com",
    instagram: "juan.perez",
  })
})

test("cada cifrado es distinto (IV aleatorio)", () => {
  assert.notEqual(cifrarDatosRecordados(datos, env), cifrarDatosRecordados(datos, env))
})

test("rechaza tokens alterados o de otro secreto", () => {
  const token = cifrarDatosRecordados(datos, env)!
  const [iv, tag, cuerpo] = token.split(".")
  assert.equal(descifrarDatosRecordados(`${iv}.${tag}.${cuerpo.slice(0, -2)}AA`, env), null)
  assert.equal(descifrarDatosRecordados(token, { DATOS_COMPRADOR_SECRET: "y".repeat(40) }), null)
  assert.equal(descifrarDatosRecordados("basura", env), null)
  assert.equal(descifrarDatosRecordados(undefined, env), null)
})

test("usa ADMIN_SESSION_SECRET si no hay secreto propio y exige 32 caracteres", () => {
  assert.equal(puedeRecordarDatos({ ADMIN_SESSION_SECRET: "z".repeat(32) }), true)
  assert.equal(puedeRecordarDatos({ DATOS_COMPRADOR_SECRET: "corto" }), false)
  assert.equal(cifrarDatosRecordados(datos, {}), null)
})

test("no guarda datos incompletos o inválidos", () => {
  assert.equal(limpiarDatosRecordados({ ...datos, paisParticipante: "BR" }), null)
  assert.equal(limpiarDatosRecordados({ ...datos, email: "sin-arroba" }), null)
  assert.equal(limpiarDatosRecordados({ ...datos, telefono: "123" }), null)
  assert.equal(limpiarDatosRecordados({ ...datos, instagram: "" }), null)
})
