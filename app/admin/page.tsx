"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { EstadoBadge } from "@/components/reservation-status-badge"
import { AlertTriangle, Building, CalendarCheck, Clock } from "lucide-react"
import { aMinutos, aulaName, aulas, docenteName, hoyISO, sumarDias } from "@/lib/catalog"
import { ReservaAPI, conflictos, estadoDe, type Reserva } from "@/lib/reservas-api"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

const DIAS_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"]
const HORAS_DIA = 15 // 07:00–22:00

export default function AdminDashboard() {
  const [reservas, setReservas] = useState<Reserva[]>([])

  useEffect(() => {
    ReservaAPI.getAll().then(setReservas).catch(() => setReservas([]))
  }, [])

  const hoy = hoyISO()
  const lunes = sumarDias(hoy, -((new Date(hoy + "T00:00:00").getDay() + 6) % 7))
  const semana = DIAS_CORTOS.map((_, i) => sumarDias(lunes, i))
  const activas = reservas.filter((r) => estadoDe(r) !== "rejected")

  const stats = useMemo(() => {
    const deHoy = activas.filter((r) => r.fecha === hoy)
    const ocupadasAhora = new Set(
      deHoy
        .filter((r) => {
          const ahora = new Date().getHours() * 60 + new Date().getMinutes()
          return aMinutos(r.hora_inicio) <= ahora && ahora < aMinutos(r.hora_fin)
        })
        .map((r) => r.id_aula),
    )
    const enConflicto = activas.filter((r) => conflictos(r, activas, r.id_reserva).length > 0).length
    return {
      hoy: deHoy.length,
      semana: activas.filter((r) => semana.includes(r.fecha)).length,
      pendientes: reservas.filter((r) => estadoDe(r) === "pending").length,
      conflictos: enConflicto,
      libresAhora: aulas.filter((a) => a.status !== "maintenance" && !ocupadasAhora.has(a.idNum)).length,
    }
  }, [reservas]) // eslint-disable-line react-hooks/exhaustive-deps

  const aulasActivas = aulas.filter((a) => a.status !== "maintenance").length
  const usageData = semana.map((dia, i) => {
    const horas = activas
      .filter((r) => r.fecha === dia && estadoDe(r) === "approved")
      .reduce((s, r) => s + (aMinutos(r.hora_fin) - aMinutos(r.hora_inicio)) / 60, 0)
    return { day: DIAS_CORTOS[i], usage: Math.round((horas / (HORAS_DIA * aulasActivas)) * 100) }
  })

  const proximas = activas
    .filter((r) => r.fecha >= hoy)
    .sort((a, b) => (a.fecha + a.hora_inicio).localeCompare(b.fecha + b.hora_inicio))
    .slice(0, 6)

  const cards = [
    { title: "Aulas libres ahora", value: stats.libresAhora, hint: `de ${aulasActivas} disponibles`, icon: Building },
    { title: "Reservas hoy", value: stats.hoy, hint: `${stats.semana} esta semana`, icon: CalendarCheck },
    { title: "Pendientes", value: stats.pendientes, hint: "por aprobar", icon: Clock, link: "/admin/reservas" },
    {
      title: "Conflictos",
      value: stats.conflictos,
      hint: stats.conflictos ? "reservas que se cruzan" : "sin cruces de horario",
      icon: AlertTriangle,
      danger: stats.conflictos > 0,
    },
  ]

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard Administrativo</h1>
        <p className="text-muted-foreground">Resumen del uso de aulas de la Escuela de Estadística</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ title, value, hint, icon: Icon, danger, link }) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{title}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${danger ? "text-destructive" : "text-primary"}`}>{value}</div>
              <p className="text-xs text-muted-foreground">
                {link && value > 0 ? (
                  <Link href={link} className="underline">
                    {hint}
                  </Link>
                ) : (
                  hint
                )}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ocupación por día (esta semana)</CardTitle>
            <CardDescription>Horas reservadas aprobadas sobre horas disponibles (07:00–22:00)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={usageData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis unit="%" allowDecimals={false} />
                <Tooltip formatter={(v) => [`${v}%`, "Ocupación"]} />
                <Bar dataKey="usage" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>Próximas reservas</CardTitle>
              <CardDescription>Aprobadas y pendientes desde hoy</CardDescription>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/reservas">Ver todas</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {proximas.map((r) => (
                <div key={r.id_reserva} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.descripcion || "Reserva"}</p>
                    <p className="text-sm text-muted-foreground">
                      {r.fecha === hoy ? "Hoy" : r.fecha} · {r.hora_inicio.slice(0, 5)}-{r.hora_fin.slice(0, 5)} ·{" "}
                      {aulaName(r.id_aula)} · {docenteName(r.id_docente)}
                    </p>
                  </div>
                  <EstadoBadge estado={estadoDe(r)} />
                </div>
              ))}
              {proximas.length === 0 && <p className="text-sm text-muted-foreground">No hay reservas próximas.</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Estado de aulas</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {aulas.map((aula) => (
            <div key={aula.id} className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="font-medium">{aula.name}</p>
                <p className="text-sm text-muted-foreground">Capacidad: {aula.capacity}</p>
              </div>
              <Badge variant={aula.status === "maintenance" ? "destructive" : "default"}>
                {aula.status === "maintenance" ? "Mantenimiento" : "Operativa"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
