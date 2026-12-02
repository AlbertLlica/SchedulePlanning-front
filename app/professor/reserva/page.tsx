"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EstadoBadge } from "@/components/reservation-status-badge"
import { ReservaForm, emptyReserva, toInput, type ReservaFormValues } from "@/components/reserva-form"
import { useAuth } from "@/contexts/auth-context"
import { aMinutos, aulaName, diaDe, hoyISO, reservableAulas } from "@/lib/catalog"
import { ReservaAPI, estadoDe, type Reserva } from "@/lib/reservas-api"
import { Calendar, Clock, Plus, Trash2 } from "lucide-react"

const HORAS = Array.from({ length: 14 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`) // 07:00 … 20:00

export default function ReservaPage() {
  const { user } = useAuth()
  const docenteId = Number(user?.id ?? 0)

  const [reservas, setReservas] = useState<Reserva[]>([])
  const [fecha, setFecha] = useState(hoyISO())
  const [dialog, setDialog] = useState<ReservaFormValues | null>(null)
  const [error, setError] = useState("")

  const cargar = useCallback(() => {
    ReservaAPI.getAll()
      .then(setReservas)
      .catch((e) => setError(e.message))
  }, [])
  useEffect(cargar, [cargar])

  const mias = useMemo(
    () =>
      reservas
        .filter((r) => r.id_docente === docenteId)
        .sort((a, b) => (b.fecha + b.hora_inicio).localeCompare(a.fecha + a.hora_inicio)),
    [reservas, docenteId],
  )

  /** Reserva que ocupa el aula en esa hora (no rechazada). */
  const ocupante = (idAula: number, hora: string) => {
    const ini = aMinutos(hora)
    return reservas.find(
      (r) =>
        r.id_aula === idAula &&
        r.fecha === fecha &&
        estadoDe(r) !== "rejected" &&
        aMinutos(r.hora_inicio) < ini + 60 &&
        ini < aMinutos(r.hora_fin),
    )
  }

  const abrir = (values: Partial<ReservaFormValues> = {}) =>
    setDialog({ ...emptyReserva, fecha, estado: "pending", ...values })

  const cancelar = async (id: number) => {
    setError("")
    try {
      await ReservaAPI.delete(id)
      cargar()
    } catch (e: any) {
      setError(e.message)
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Mis Reservas</h1>
          <p className="text-muted-foreground">Solicita aulas; el administrador aprueba o rechaza cada solicitud.</p>
        </div>
        <Button onClick={() => abrir()}>
          <Plus className="mr-2 h-4 w-4" />
          Nueva solicitud
        </Button>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Disponibilidad */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Disponibilidad de aulas
              </CardTitle>
              <CardDescription>Haz clic en una hora libre para solicitarla.</CardDescription>
            </div>
            <div className="space-y-1">
              <Label htmlFor="fecha-disp">Fecha</Label>
              <Input id="fecha-disp" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              <p className="text-xs text-muted-foreground">{diaDe(fecha)}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="w-32 text-left font-medium">Aula</th>
                {HORAS.map((h) => (
                  <th key={h} className="font-medium text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reservableAulas.map((a) => (
                <tr key={a.id}>
                  <td className="rounded bg-muted p-2 font-medium">{a.name}</td>
                  {HORAS.map((h) => {
                    const r = ocupante(a.idNum, h)
                    if (!r)
                      return (
                        <td key={h}>
                          <button
                            type="button"
                            className="h-9 w-full rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            onClick={() =>
                              abrir({
                                id_aula: String(a.idNum),
                                hora_inicio: h,
                                hora_fin: `${String(Number(h.slice(0, 2)) + 1).padStart(2, "0")}:00`,
                              })
                            }
                            aria-label={`Solicitar ${a.name} a las ${h}`}
                          >
                            Libre
                          </button>
                        </td>
                      )
                    const mia = r.id_docente === docenteId
                    return (
                      <td key={h}>
                        <div
                          title={`${r.descripcion ?? ""} (${r.hora_inicio}-${r.hora_fin})`}
                          className={`flex h-9 items-center justify-center truncate rounded px-1 ${
                            estadoDe(r) === "pending"
                              ? "bg-amber-100 text-amber-900"
                              : mia
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted-foreground/20 text-muted-foreground"
                          }`}
                        >
                          {mia ? "Tuya" : estadoDe(r) === "pending" ? "Solicitada" : "Ocupada"}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Mis solicitudes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Mis solicitudes ({mias.length})
          </CardTitle>
          <CardDescription>Puedes cancelar las que aún no se han aprobado.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Horario</TableHead>
                <TableHead>Aula</TableHead>
                <TableHead>Curso o motivo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {mias.map((r) => (
                <TableRow key={r.id_reserva}>
                  <TableCell className="whitespace-nowrap">
                    {r.fecha} <span className="text-xs text-muted-foreground">({diaDe(r.fecha)})</span>
                  </TableCell>
                  <TableCell>
                    {r.hora_inicio.slice(0, 5)} - {r.hora_fin.slice(0, 5)}
                  </TableCell>
                  <TableCell>{aulaName(r.id_aula)}</TableCell>
                  <TableCell>{r.descripcion}</TableCell>
                  <TableCell>
                    <EstadoBadge estado={estadoDe(r)} />
                  </TableCell>
                  <TableCell>
                    {estadoDe(r) !== "approved" && (
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => cancelar(r.id_reserva)}>
                        <Trash2 className="mr-1 h-4 w-4" />
                        {estadoDe(r) === "pending" ? "Cancelar" : "Quitar"}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {mias.length === 0 && (
            <div className="py-8 text-center">
              <Calendar className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-muted-foreground">Aún no tienes solicitudes.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Solicitar reserva de aula</DialogTitle>
            <DialogDescription>Quedará pendiente hasta que la apruebe el administrador.</DialogDescription>
          </DialogHeader>
          {dialog && (
            <ReservaForm
              key={JSON.stringify(dialog)}
              initial={dialog}
              docenteFijo={docenteId}
              submitLabel="Enviar solicitud"
              onCancel={() => setDialog(null)}
              onSubmit={async (v) => {
                await ReservaAPI.create({ ...toInput(v), estado: "pending" })
                setDialog(null)
                cargar()
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
