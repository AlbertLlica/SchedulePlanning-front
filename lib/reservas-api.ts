import { aMinutos, aulas, hoyISO, sumarDias } from "@/lib/catalog"

// Con NEXT_PUBLIC_API_URL usa el backend real (FastAPI).
// Sin ella (demo pública) guarda las reservas en el navegador con datos de ejemplo.
const API_URL = process.env.NEXT_PUBLIC_API_URL
export const DEMO_MODE = !API_URL

export type EstadoReserva = "pending" | "approved" | "rejected"

export type Reserva = {
  id_reserva: number
  id_aula: number
  id_docente: number
  fecha: string
  hora_inicio: string
  hora_fin: string
  descripcion: string | null
  /** Solo en modo demo; el backend actual no guarda estado (se asume aprobada). */
  estado?: EstadoReserva
}

export type ReservaInput = Omit<Reserva, "id_reserva">

async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const res = await fetch(`${API_URL}${endpoint}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })

  if (!res.ok) {
    let message = "Error inesperado del servidor"
    try {
      const data = await res.json()
      message = data.detail || message
    } catch (_) {}

    throw new Error(message)
  }

  return res.json()
}

/* ---------- Reglas compartidas ---------- */

export const estadoDe = (r: Reserva): EstadoReserva => r.estado ?? "approved"

/** Reservas que chocan con `r` (misma aula, mismo día, horas solapadas, no rechazadas). */
export function conflictos(r: ReservaInput, todas: Reserva[], ignorarId?: number) {
  const ini = aMinutos(r.hora_inicio)
  const fin = aMinutos(r.hora_fin)
  return todas.filter(
    (o) =>
      o.id_reserva !== ignorarId &&
      o.id_aula === r.id_aula &&
      o.fecha === r.fecha &&
      estadoDe(o) !== "rejected" &&
      aMinutos(o.hora_inicio) < fin &&
      ini < aMinutos(o.hora_fin),
  )
}

function validar(r: ReservaInput, todas: Reserva[], ignorarId?: number) {
  if (!r.id_aula || !r.id_docente) throw new Error("Elige el aula y el docente.")
  if (!r.fecha) throw new Error("Elige la fecha.")
  if (aMinutos(r.hora_fin) <= aMinutos(r.hora_inicio))
    throw new Error("La hora de fin debe ser posterior a la de inicio.")
  if (aMinutos(r.hora_inicio) < 7 * 60 || aMinutos(r.hora_fin) > 22 * 60)
    throw new Error("El horario permitido es de 07:00 a 22:00.")
  const aula = aulas.find((a) => a.idNum === r.id_aula)
  if (!aula) throw new Error("El aula no existe.")
  if (aula.status === "maintenance") throw new Error(`${aula.name} está en mantenimiento.`)
  const choque = conflictos(r, todas, ignorarId)[0]
  if (choque)
    throw new Error(
      `${aula.name} ya está reservada el ${choque.fecha} de ${choque.hora_inicio} a ${choque.hora_fin}.`,
    )
}

/* ---------- Modo demo: almacén en localStorage ---------- */

const KEY = "demo-reservas-v2"

function seed(): Reserva[] {
  const lunes = sumarDias(hoyISO(), -((new Date(hoyISO() + "T00:00:00").getDay() + 6) % 7))
  const rows: [number, number, number, string, string, string, EstadoReserva][] = [
    [1, 2, 0, "08:00", "10:00", "Cálculo I - Grupo A", "approved"],
    [3, 3, 0, "10:00", "12:00", "Programación I - Grupo B", "approved"],
    [6, 2, 1, "14:00", "16:00", "Estadística Descriptiva", "approved"],
    [3, 3, 2, "08:00", "10:00", "Laboratorio de R", "approved"],
    [1, 2, 2, "16:00", "18:00", "Probabilidades - práctica", "approved"],
    [2, 3, 3, "10:00", "12:00", "Asesoría de tesis", "pending"],
    [6, 2, 4, "08:00", "10:00", "Evaluación parcial Cálculo I", "pending"],
    [3, 2, 4, "14:00", "16:00", "Taller de Python", "rejected"],
  ]
  return rows.map(([id_aula, id_docente, day, hora_inicio, hora_fin, descripcion, estado], i) => ({
    id_reserva: i + 1,
    id_aula,
    id_docente,
    fecha: sumarDias(lunes, day),
    hora_inicio,
    hora_fin,
    descripcion,
    estado,
  }))
}

function load(): Reserva[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch (_) {}
  const data = seed()
  save(data)
  return data
}

function save(data: Reserva[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch (_) {}
}

function notFound(): never {
  throw new Error("Reserva no encontrada")
}

const limpiar = (body: Partial<ReservaInput>) => ({
  ...body,
  id_aula: Number(body.id_aula),
  id_docente: Number(body.id_docente),
  hora_inicio: String(body.hora_inicio ?? "").slice(0, 5),
  hora_fin: String(body.hora_fin ?? "").slice(0, 5),
  descripcion: body.descripcion?.trim() || null,
})

const DemoAPI = {
  getAll: async (): Promise<Reserva[]> => load(),

  getById: async (id: number): Promise<Reserva> => load().find((r) => r.id_reserva === id) ?? notFound(),

  create: async (body: ReservaInput): Promise<Reserva> => {
    const data = load()
    const input = { estado: "approved" as EstadoReserva, ...body, ...limpiar(body) } as ReservaInput
    validar(input, data)
    const reserva: Reserva = { ...input, id_reserva: Math.max(0, ...data.map((r) => r.id_reserva)) + 1 }
    save([...data, reserva])
    return reserva
  },

  update: async (id: number, body: Partial<ReservaInput>): Promise<Reserva> => {
    const data = load()
    const i = data.findIndex((r) => r.id_reserva === id)
    if (i < 0) notFound()
    const next = { ...data[i], ...body, ...limpiar({ ...data[i], ...body }), id_reserva: id } as Reserva
    if (estadoDe(next) !== "rejected") validar(next, data, id)
    data[i] = next
    save(data)
    return next
  },

  setEstado: async (id: number, estado: EstadoReserva) => DemoAPI.update(id, { estado }),

  delete: async (id: number) => {
    save(load().filter((r) => r.id_reserva !== id))
    return { ok: true }
  },

  /** Vuelve a los datos de ejemplo. */
  reset: async () => {
    const data = seed()
    save(data)
    return data
  },
}

const RemoteAPI = {
  getAll: (): Promise<Reserva[]> => apiRequest("/reservas/"),

  getById: (id: number): Promise<Reserva> => apiRequest(`/reservas/${id}`),

  create: async (body: ReservaInput): Promise<Reserva> => {
    const input = limpiar(body) as ReservaInput
    validar(input, await RemoteAPI.getAll())
    return apiRequest("/reservas/", { method: "POST", body: JSON.stringify(input) })
  },

  update: async (id: number, body: Partial<ReservaInput>): Promise<Reserva> => {
    const input = limpiar(body) as ReservaInput
    validar(input, await RemoteAPI.getAll(), id)
    return apiRequest(`/reservas/${id}`, { method: "PUT", body: JSON.stringify(input) })
  },

  setEstado: async (id: number, estado: EstadoReserva): Promise<Reserva> => {
    // El backend no tiene estados: rechazar equivale a eliminar.
    if (estado === "rejected") await RemoteAPI.delete(id)
    return RemoteAPI.getById(id).catch(() => ({ id_reserva: id }) as Reserva)
  },

  delete: (id: number) => apiRequest(`/reservas/${id}`, { method: "DELETE" }),

  reset: async () => RemoteAPI.getAll(),
}

export const ReservaAPI = DEMO_MODE ? DemoAPI : RemoteAPI
