import { test } from "node:test"
import assert from "node:assert/strict"
import {
  elegirGanador,
  enteroAleatorio,
  instagramDe,
  muestraNombres,
  participantesHabilitados,
  puedeSortearEnVivo,
  puedeVolverASortear,
} from "../lib/sorteo-en-vivo"

const participantes = [
  { id: "a", nombre: "Ana", numeros_asignados: [10], datos_encuesta: { instagram: "@@ana.ig " } },
  { id: "b", nombre: "Beto", numeros_asignados: [], datos_encuesta: null },
  { id: "c", nombre: "Caro", numeros_asignados: [20, 30], datos_encuesta: { instagram: "caro" } },
]

test("elige el número según el índice entre todos los números", () => {
  assert.deepEqual(elegirGanador(participantes, () => 0), {
    compradorId: "a",
    nombre: "Ana",
    instagram: "@ana.ig",
    numero: 10,
  })
  assert.equal(elegirGanador(participantes, () => 1)?.numero, 20)
  assert.equal(elegirGanador(participantes, () => 2)?.numero, 30)
  assert.equal(elegirGanador(participantes, () => 2)?.instagram, "@caro")
})

test("sin números no hay ganador", () => {
  assert.equal(elegirGanador([], () => 0), null)
  assert.equal(elegirGanador([participantes[1]], () => 0), null)
})

test("solo se sortea con la participación cerrada y sin ganador", () => {
  assert.equal(puedeSortearEnVivo({ estado: "activo" }), false)
  assert.equal(puedeSortearEnVivo({ estado: "cerrado" }), true)
  assert.equal(puedeSortearEnVivo({ estado: "completo" }), true)
  assert.equal(puedeSortearEnVivo({ estado: "cerrado", ganador_id: "x" }), false)
  assert.equal(puedeSortearEnVivo({ estado: "cerrado", numero_ganador: 5 }), false)
  assert.equal(puedeSortearEnVivo({ estado: "sorteado" }), false)
})

test("instagram vacío o ausente", () => {
  assert.equal(instagramDe({ instagram: "  " }), null)
  assert.equal(instagramDe(null), null)
})

test("enteroAleatorio queda en rango y cubre todos los valores", () => {
  const vistos = new Set<number>()
  for (let i = 0; i < 500; i++) {
    const n = enteroAleatorio(5)
    assert.ok(n >= 0 && n < 5)
    vistos.add(n)
  }
  assert.equal(vistos.size, 5)
})

test("muestraNombres no repite y respeta el máximo", () => {
  const nombres = ["Ana", "Ana", " Beto ", "", "Caro", "Dani"]
  const m = muestraNombres(nombres, 3)
  assert.equal(m.length, 3)
  assert.equal(new Set(m).size, 3)
  assert.deepEqual(muestraNombres(nombres, 10).sort(), ["Ana", "Beto", "Caro", "Dani"])
})

test("los descalificados no pueden volver a salir", () => {
  const conDescalificado = [
    { id: "a", nombre: "Ana", numeros_asignados: [10], datos_encuesta: { descalificado: { numero: 10 } } },
    { id: "c", nombre: "Caro", numeros_asignados: [20], datos_encuesta: { instagram: "caro" } },
  ]
  assert.deepEqual(participantesHabilitados(conDescalificado).map((p) => p.id), ["c"])
  for (let i = 0; i < 5; i++) {
    assert.equal(elegirGanador(conDescalificado, () => 0)?.compradorId, "c")
  }
  assert.equal(elegirGanador([conDescalificado[0]], () => 0), null)
})

test("solo se vuelve a sortear un sorteo con ganador", () => {
  assert.equal(puedeVolverASortear({ estado: "sorteado", ganador_id: "x" }), true)
  assert.equal(puedeVolverASortear({ estado: "sorteado", ganador_id: null }), false)
  assert.equal(puedeVolverASortear({ estado: "cerrado", ganador_id: null }), false)
  assert.equal(puedeVolverASortear({ estado: "activo", ganador_id: "x" }), false)
})
