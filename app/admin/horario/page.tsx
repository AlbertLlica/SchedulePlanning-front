"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { aulaName, docenteName, docentes, hoyISO, reservableAulas, sumarDias } from "@/lib/catalog"
import { ReservaAPI, conflictos, estadoDe, type Reserva, type ReservaInput } from "@/lib/reservas-api"
import { Calendar, CheckCircle2, Clock, Users, XCircle } from "lucide-react"

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]
const HORAS = Array.from({ length: 16 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`) // 07:00 … 22:00

type Resultado = { creadas: string[]; omitidas: string[] }

/** Primera fecha >= desde que cae en el día de la semana pedido (0 = lunes). */
function primeraFecha(desde: string, dia: number) {
  const dow = (new Date(desde + "T00:00:00").getDay() + 6) % 7
  return sumarDias(desde, (dia - dow + 7) % 7)
}

export default function HorarioPage() {
  const [docente, setDocente] = useState("")
  const [aula, setAula] = useState("")
  const [dias, setDias] = useState<number[]>([])
  const [inicio, setInicio] = useState("08:00")
  const [fin, setFin] = useState("10:00")
  const [curso, setCurso] = useState("")
  const [grupo, setGrupo] = useState("A")
  const [desde, setDesde] = useState(hoyISO())
  const [semanas, setSemanas] = useState("16")

  const [reservas, setReservas] = useState<Reserva[]>([])
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  const cargar = () => ReservaAPI.getAll().then(setReservas).catch((e) => setError(e.message))
  useEffect(() => {
    cargar()
  }, [])

  const toggleDia = (i: number) => setDias((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i].sort()))

  const valido = docente && aula && dias.length && curso.trim() && fin > inicio && Number(semanas) > 0

  const generar = async () => {
    setError("")
    setResultado(null)
    setSaving(true)
    const res: Resultado = { creadas: [], omitidas: [] }
    try {
      let todas = await ReservaAPI.getAll()
      for (const dia of dias) {
        let fecha = primeraFecha(desde, dia)
        for (let s = 0; s < Number(semanas); s++, fecha = sumarDias(fecha, 7)) {
          const r: ReservaInput = {
            id_aula: Number(aula),
            id_docente: Number(docente),
            fecha,
            hora_inicio: inicio,
            hora_fin: fin,
            descripcion: `${curso.trim()} - Grupo ${grupo}`,
            estado: "approved",
          }
          const choque = conflictos(r, todas)[0]
          if (choque) {
            res.omitidas.push(`${fecha}: choca con "${choque.descripcion}" (${choque.hora_inicio}-${choque.hora_fin})`)
            continue
          }
          todas = [...todas, await ReservaAPI.create(r)]
          res.creadas.push(fecha)
        }
      }
      setResultado(res)
      cargar()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  // Horario semanal tipo: agrupa reservas aprobadas recurrentes por curso/día/hora.
  const plantilla = Object.values(
    reservas
      .filter((r) => estadoDe(r) === "approved" && r.fecha >= hoyISO())
      .reduce<Record<string, { r: Reserva; dia: string; n: number }>>((acc, r) => {
        const dia = DIAS[(new Date(r.fecha + "T00:00:00").getDay() + 6) % 7]
        const k = [r.descripcion, dia, r.hora_inicio, r.id_aula].join("|")
        acc[k] = acc[k] ? { ...acc[k], n: acc[k].n + 1 } : { r, dia, n: 1 }
        return acc
      }, {}),
  ).sort((a, b) => DIAS.indexOf(a.dia) - DIAS.indexOf(b.dia) || a.r.hora_inicio.localeCompare(b.r.hora_inicio))

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Gestión de Horarios</h1>
        <p className="text-muted-foreground">
          Programa un curso en días fijos durante el semestre; se omiten las fechas en que el aula ya está ocupada.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Programar curso
            </CardTitle>
            <CardDescription>Crea reservas aprobadas semana a semana.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="curso">Curso</Label>
                <Input id="curso" value={curso} onChange={(e) => setCurso(e.target.value)} placeholder="Ej: Cálculo I" />
              </div>
              <div className="space-y-2">
                <Label>Grupo</Label>
                <Select value={grupo} onValueChange={setGrupo}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["A", "B", "C"].map((g) => (
                      <SelectItem key={g} value={g}>
                        Grupo {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Docente</Label>
                <Select value={docente} onValueChange={setDocente}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar docente" />
                  </SelectTrigger>
                  <SelectContent>
                    {docentes.map((d) => (
                      <SelectItem key={d.id} value={String(d.idNum)}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Aula</Label>
                <Select value={aula} onValueChange={setAula}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar aula" />
                  </SelectTrigger>
                  <SelectContent>
                    {reservableAulas.map((a) => (
                      <SelectItem key={a.id} value={String(a.idNum)}>
                        {a.name} (cap. {a.capacity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Días de clase</Label>
              <div className="flex flex-wrap gap-2">
                {DIAS.map((d, i) => (
                  <Button
                    key={d}
                    type="button"
                    size="sm"
                    variant={dias.includes(i) ? "default" : "outline"}
                    onClick={() => toggleDia(i)}
                    aria-pressed={dias.includes(i)}
                  >
                    {d}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="space-y-2">
                <Label>Inicio</Label>
                <Select value={inicio} onValueChange={setInicio}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HORAS.slice(0, -1).map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Fin</Label>
                <Select value={fin} onValueChange={setFin}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HORAS.filter((h) => h > inicio).map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="desde">Desde</Label>
                <Input id="desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="semanas">Semanas</Label>
                <Input
                  id="semanas"
                  type="number"
                  min={1}
                  max={20}
                  value={semanas}
                  onChange={(e) => setSemanas(e.target.value)}
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button onClick={generar} className="w-full" disabled={!valido || saving}>
              <Clock className="mr-2 h-4 w-4" />
              {saving ? "Programando..." : `Programar ${dias.length * Number(semanas || 0)} clases`}
            </Button>

            {resultado && (
              <div className="space-y-2 rounded-lg border p-4 text-sm">
                <p className="flex items-center gap-2 font-medium text-green-700">
                  <CheckCircle2 className="h-4 w-4" /> {resultado.creadas.length} clases programadas
                </p>
                {resultado.omitidas.length > 0 && (
                  <>
                    <p className="flex items-center gap-2 font-medium text-amber-700">
                      <XCircle className="h-4 w-4" /> {resultado.omitidas.length} omitidas por choque
                    </p>
                    <ul className="max-h-32 list-disc overflow-y-auto pl-5 text-muted-foreground">
                      {resultado.omitidas.map((o) => (
                        <li key={o}>{o}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Horario semanal vigente
            </CardTitle>
            <CardDescription>Clases aprobadas desde hoy, agrupadas por día y hora</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[640px] space-y-3 overflow-y-auto">
            {plantilla.map(({ r, dia, n }) => (
              <div key={[r.descripcion, dia, r.hora_inicio, r.id_aula].join("|")} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-medium">{r.descripcion}</h4>
                  <Badge variant="outline">{n === 1 ? "1 fecha" : `${n} semanas`}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {dia} {r.hora_inicio.slice(0, 5)}-{r.hora_fin.slice(0, 5)} · {aulaName(r.id_aula)} ·{" "}
                  {docenteName(r.id_docente)}
                </p>
              </div>
            ))}
            {plantilla.length === 0 && <p className="text-sm text-muted-foreground">Todavía no hay clases programadas.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
