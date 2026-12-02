import { mockAulas } from "@/lib/mock-data"
import { mockUsers } from "@/lib/auth"

// Catálogo compartido por todas las pantallas: los IDs numéricos son los del backend
// (id_aula, id_docente), así las reservas se ven igual en modo demo y con FastAPI.

export const aulas = mockAulas.map((a) => ({ ...a, idNum: Number(a.id) }))
export const docentes = mockUsers
  .filter((u) => u.role === "professor")
  .map((u) => ({ ...u, idNum: Number(u.id) }))

export const aulaName = (id: number) => aulas.find((a) => a.idNum === id)?.name ?? `Aula ${id}`
export const docenteName = (id: number) => docentes.find((d) => d.idNum === id)?.name ?? `Docente ${id}`

export const reservableAulas = aulas.filter((a) => a.status !== "maintenance")

export const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]

/** Nombre del día de una fecha ISO (YYYY-MM-DD) sin desfase de zona horaria. */
export const diaDe = (fecha: string) => DIAS[new Date(fecha + "T00:00:00").getDay()]

export const hoyISO = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

export const sumarDias = (fecha: string, dias: number) => {
  const d = new Date(fecha + "T00:00:00")
  d.setDate(d.getDate() + dias)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

export const aMinutos = (t: string) => {
  const [h, m] = t.split(":").map(Number)
  return h * 60 + (m || 0)
}
