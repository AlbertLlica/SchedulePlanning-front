// Con NEXT_PUBLIC_API_URL usa el backend real (FastAPI).
// Sin ella (demo pública) guarda las reservas en el navegador con datos de ejemplo.
const API_URL = process.env.NEXT_PUBLIC_API_URL;
export const DEMO_MODE = !API_URL;

type Reserva = {
  id_reserva: number;
  id_aula: number;
  id_docente: number;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  descripcion: string | null;
};

async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const res = await fetch(`${API_URL}${endpoint}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!res.ok) {
    let message = "Error inesperado del servidor";
    try {
      const data = await res.json();
      message = data.detail || message;
    } catch (_) {}

    throw new Error(message);
  }

  return res.json();
}

/* ---------- Modo demo: almacén en localStorage ---------- */

const KEY = "demo-reservas";

function isoDay(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function seed(): Reserva[] {
  const rows: [number, number, number, string, string, string][] = [
    [1, 2, 0, "08:00", "10:00", "Cálculo I - práctica dirigida"],
    [2, 3, 0, "10:00", "12:00", "Estadística Descriptiva"],
    [3, 2, 1, "14:00", "16:00", "Laboratorio de R"],
    [1, 3, 2, "08:00", "09:40", "Probabilidades - evaluación"],
    [4, 2, 3, "16:00", "18:00", "Asesoría de tesis"],
  ];
  return rows.map(([id_aula, id_docente, day, hora_inicio, hora_fin, descripcion], i) => ({
    id_reserva: i + 1,
    id_aula,
    id_docente,
    fecha: isoDay(day),
    hora_inicio,
    hora_fin,
    descripcion,
  }));
}

function load(): Reserva[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const data = seed();
  save(data);
  return data;
}

function save(data: Reserva[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (_) {}
}

function notFound(): never {
  throw new Error("Reserva no encontrada");
}

const DemoAPI = {
  getAll: async () => load(),

  getById: async (id: number) => load().find((r) => r.id_reserva === id) ?? notFound(),

  create: async (body: any) => {
    const data = load();
    const reserva: Reserva = {
      id_reserva: Math.max(0, ...data.map((r) => r.id_reserva)) + 1,
      id_aula: Number(body.id_aula),
      id_docente: Number(body.id_docente),
      fecha: body.fecha,
      hora_inicio: body.hora_inicio,
      hora_fin: body.hora_fin,
      descripcion: body.descripcion ?? null,
    };
    save([...data, reserva]);
    return reserva;
  },

  update: async (id: number, body: any) => {
    const data = load();
    const i = data.findIndex((r) => r.id_reserva === id);
    if (i < 0) notFound();
    data[i] = {
      ...data[i],
      ...body,
      id_reserva: id,
      id_aula: Number(body.id_aula ?? data[i].id_aula),
      id_docente: Number(body.id_docente ?? data[i].id_docente),
    };
    save(data);
    return data[i];
  },

  delete: async (id: number) => {
    save(load().filter((r) => r.id_reserva !== id));
    return { ok: true };
  },
};

const RemoteAPI = {
  getAll: () => apiRequest("/reservas/"),

  getById: (id: number) => apiRequest(`/reservas/${id}`),

  create: (body: any) =>
    apiRequest("/reservas/", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  update: (id: number, body: any) =>
    apiRequest(`/reservas/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  delete: (id: number) =>
    apiRequest(`/reservas/${id}`, {
      method: "DELETE",
    }),
};

export const ReservaAPI = DEMO_MODE ? DemoAPI : RemoteAPI;
