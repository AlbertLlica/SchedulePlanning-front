"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { DeleteDialog } from "@/components/ui/delete-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EstadoBadge } from "@/components/reservation-status-badge"
import { DataExport } from "@/components/data-export"
import { LoadingSpinner } from "@/components/loading-spinner"

import { Check, Clock, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react"
import { aMinutos, aulaName, aulas, docenteName, diaDe, hoyISO, sumarDias } from "@/lib/catalog"
import { DEMO_MODE, ReservaAPI, estadoDe, type EstadoReserva, type Reserva } from "@/lib/reservas-api"

/* ---------- Calendario ---------- */
const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]
const START_HOUR = 7
const END_HOUR = 22
const PX_PER_MIN = 1.2

function lunesDe(fecha: string) {
  const dow = (new Date(fecha + "T00:00:00").getDay() + 6) % 7
  return sumarDias(fecha, -dow)
}

const blockColor: Record<EstadoReserva, string> = {
  approved: "bg-[#7A1F1F] border-[#5E1717] text-white",
  pending: "bg-amber-100 border-amber-500 text-amber-900",
  rejected: "bg-gray-100 border-gray-400 text-gray-500 line-through",
}

export default function ReservasPage() {
  const router = useRouter()

  const [reservas, setReservas] = useState<Reserva[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [filtroFecha, setFiltroFecha] = useState("")
  const [filtroAula, setFiltroAula] = useState("todas")
  const [filtroEstado, setFiltroEstado] = useState("todas")
  const [aulaCalendario, setAulaCalendario] = useState("1")
  const [semanaOffset, setSemanaOffset] = useState(0)

  const [deleteId, setDeleteId] = useState<number | null>(null)

  const cargar = useCallback(() => {
    setLoading(true)
    ReservaAPI.getAll()
      .then(setReservas)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(cargar, [cargar])

  const accion = async (fn: () => Promise<unknown>) => {
    setError("")
    try {
      await fn()
      setReservas(await ReservaAPI.getAll())
    } catch (err: any) {
      setError(err.message)
    }
  }

  const confirmDelete = () => {
    if (deleteId == null) return
    accion(() => ReservaAPI.delete(deleteId))
    setDeleteId(null)
  }

  const filtradas = useMemo(
    () =>
      reservas
        .filter(
          (r) =>
            (!filtroFecha || r.fecha === filtroFecha) &&
            (filtroAula === "todas" || r.id_aula === Number(filtroAula)) &&
            (filtroEstado === "todas" || estadoDe(r) === filtroEstado),
        )
        .sort((a, b) => (a.fecha + a.hora_inicio).localeCompare(b.fecha + b.hora_inicio)),
    [reservas, filtroFecha, filtroAula, filtroEstado],
  )

  const pendientes = reservas.filter((r) => estadoDe(r) === "pending").length

  const lunes = sumarDias(lunesDe(filtroFecha || hoyISO()), semanaOffset * 7)
  const weekDays = DAYS.map((_, i) => sumarDias(lunes, i))
  const totalHeight = (END_HOUR - START_HOUR) * 60 * PX_PER_MIN

  const exportRows = filtradas.map((r) => ({
    Fecha: r.fecha,
    Día: diaDe(r.fecha),
    Inicio: r.hora_inicio.slice(0, 5),
    Fin: r.hora_fin.slice(0, 5),
    Aula: aulaName(r.id_aula),
    Docente: docenteName(r.id_docente),
    Descripción: r.descripcion ?? "",
    Estado: { approved: "Aprobada", pending: "Pendiente", rejected: "Rechazada" }[estadoDe(r)],
  }))

  if (loading) return <LoadingSpinner className="p-10" />

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-[#7A1F1F] md:text-4xl">Gestión de Reservas</h1>
          <p className="text-gray-600">
            {pendientes > 0
              ? `${pendientes} solicitud${pendientes > 1 ? "es" : ""} pendiente${pendientes > 1 ? "s" : ""} de aprobación`
              : "No hay solicitudes pendientes"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_MODE && (
            <Button variant="outline" onClick={() => accion(() => ReservaAPI.reset())}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Restaurar ejemplo
            </Button>
          )}
          <DataExport data={exportRows} filename="reservas-unsa" title="Exportar" />
          <Button
            className="bg-[#7A1F1F] text-white shadow-md hover:bg-[#5E1717]"
            onClick={() => router.push("/admin/reservas/nueva")}
          >
            <Plus className="mr-2 h-4 w-4" />
            Nueva reserva
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* FILTROS */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <p className="mb-1 text-sm font-medium">Fecha</p>
          <input
            type="date"
            className="w-full rounded-md border border-gray-300 p-2 shadow-sm"
            value={filtroFecha}
            onChange={(e) => {
              setFiltroFecha(e.target.value)
              setSemanaOffset(0)
            }}
          />
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">Aula</p>
          <Select value={filtroAula} onValueChange={setFiltroAula}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas las aulas</SelectItem>
              {aulas.map((a) => (
                <SelectItem key={a.id} value={String(a.idNum)}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">Estado</p>
          <Select value={filtroEstado} onValueChange={setFiltroEstado}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todos</SelectItem>
              <SelectItem value="pending">Pendientes</SelectItem>
              <SelectItem value="approved">Aprobadas</SelectItem>
              <SelectItem value="rejected">Rechazadas</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* TABLA */}
      <Card className="rounded-xl border border-[#e5e5e5] bg-[#FAFAFA] shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Clock className="h-5 w-5 text-[#7A1F1F]" />
            Reservas registradas ({filtradas.length})
          </CardTitle>
          <CardDescription>
            {DEMO_MODE ? "Modo demo: los cambios se guardan en tu navegador" : "Datos reales desde FastAPI"}
          </CardDescription>
        </CardHeader>

        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-gray-300 bg-[#f3f3f3]">
                {["Fecha", "Horario", "Aula", "Docente", "Descripción", "Estado", "Acciones"].map((h) => (
                  <TableHead key={h} className="text-xs uppercase tracking-wide text-gray-600">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>

            <TableBody>
              {filtradas.map((r) => {
                const estado = estadoDe(r)
                return (
                  <TableRow key={r.id_reserva} className="border-b border-gray-200 hover:bg-[#f7f7f7]">
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium">{r.fecha}</div>
                      <div className="text-xs text-gray-500">{diaDe(r.fecha)}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {r.hora_inicio.slice(0, 5)} - {r.hora_fin.slice(0, 5)}
                    </TableCell>
                    <TableCell>{aulaName(r.id_aula)}</TableCell>
                    <TableCell>{docenteName(r.id_docente)}</TableCell>
                    <TableCell className="max-w-[220px] truncate">{r.descripcion || "Sin descripción"}</TableCell>
                    <TableCell>
                      <EstadoBadge estado={estado} />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {estado === "pending" && (
                          <>
                            <Button
                              size="icon"
                              variant="outline"
                              title="Aprobar"
                              className="h-8 w-8 border-green-600 text-green-700 hover:bg-green-50"
                              onClick={() => accion(() => ReservaAPI.setEstado(r.id_reserva, "approved"))}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              title="Rechazar"
                              className="h-8 w-8 border-amber-600 text-amber-700 hover:bg-amber-50"
                              onClick={() => accion(() => ReservaAPI.setEstado(r.id_reserva, "rejected"))}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          size="icon"
                          variant="outline"
                          title="Editar"
                          className="h-8 w-8"
                          onClick={() => router.push(`/admin/reservas/${r.id_reserva}/editar`)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          title="Eliminar"
                          className="h-8 w-8 border-red-300 text-red-600 hover:bg-red-50"
                          onClick={() => setDeleteId(r.id_reserva)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
              {filtradas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-gray-500">
                    No hay reservas con esos filtros.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* CALENDARIO SEMANAL */}
      <Card className="rounded-xl border border-[#e5e5e5] bg-[#FAFAFA] shadow-sm">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Calendario semanal por aula</CardTitle>
              <CardDescription>
                Semana del {weekDays[0]} al {weekDays[5]}
              </CardDescription>
            </div>
            <div className="w-56">
              <Select value={aulaCalendario} onValueChange={setAulaCalendario}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {aulas.map((a) => (
                    <SelectItem key={a.id} value={String(a.idNum)}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 flex justify-between gap-2">
            <Button variant="outline" onClick={() => setSemanaOffset((n) => n - 1)}>
              ← Anterior
            </Button>
            <Button variant="outline" onClick={() => setSemanaOffset(0)}>
              Semana actual
            </Button>
            <Button variant="outline" onClick={() => setSemanaOffset((n) => n + 1)}>
              Siguiente →
            </Button>
          </div>
        </CardHeader>

        <CardContent className="overflow-x-auto">
          <div className="grid min-w-[900px] grid-cols-7 gap-3 rounded-xl border border-[#ddd] bg-[#f5f5f5] p-4">
            <div className="rounded-lg border border-[#ddd] bg-white shadow-sm">
              <div className="h-10" />
              {Array.from({ length: END_HOUR - START_HOUR }).map((_, i) => (
                <div key={i} className="border-b border-[#eee] p-1 text-xs text-gray-700" style={{ height: 60 * PX_PER_MIN }}>
                  {START_HOUR + i}:00
                </div>
              ))}
            </div>

            {weekDays.map((dia, idx) => (
              <div key={dia} className="overflow-hidden rounded-lg border border-[#ddd] bg-white shadow-sm">
                <div
                  className={`flex h-10 flex-col items-center justify-center border-b text-sm font-medium ${
                    dia === hoyISO() ? "bg-[#7A1F1F] text-white" : "bg-[#f1f1f1]"
                  }`}
                >
                  {DAYS[idx]} <span className="text-[10px] font-normal opacity-70">{dia.slice(5)}</span>
                </div>
                <div className="relative" style={{ height: totalHeight }}>
                  {reservas
                    .filter((r) => r.fecha === dia && r.id_aula === Number(aulaCalendario))
                    .map((r) => {
                      const ini = aMinutos(r.hora_inicio) - START_HOUR * 60
                      const fin = aMinutos(r.hora_fin) - START_HOUR * 60
                      return (
                        <button
                          type="button"
                          key={r.id_reserva}
                          onClick={() => router.push(`/admin/reservas/${r.id_reserva}/editar`)}
                          className={`absolute left-1 right-1 overflow-hidden rounded-lg border-l-4 p-2 text-left text-xs shadow-md ${blockColor[estadoDe(r)]}`}
                          style={{ top: ini * PX_PER_MIN, height: (fin - ini) * PX_PER_MIN }}
                          title={`${r.descripcion ?? ""} · ${docenteName(r.id_docente)}`}
                        >
                          <b>
                            {r.hora_inicio.slice(0, 5)} - {r.hora_fin.slice(0, 5)}
                          </b>
                          <div className="text-[11px] opacity-80">{r.descripcion}</div>
                        </button>
                      )
                    })}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-gray-600">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-[#7A1F1F]" /> Aprobada</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border border-amber-500 bg-amber-100" /> Pendiente</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border border-gray-400 bg-gray-100" /> Rechazada</span>
          </div>
        </CardContent>
      </Card>

      <DeleteDialog
        open={deleteId != null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="Eliminar reserva"
        description="¿Seguro que deseas eliminar esta reserva? Esta acción no se puede deshacer."
      />
    </div>
  )
}
