"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatsCard } from "@/components/stats-card"
import { DataExport } from "@/components/data-export"
import { AulaStatusBadge } from "@/components/aula-status-badge"
import { aMinutos, aulas, docenteName, hoyISO, sumarDias } from "@/lib/catalog"
import { ReservaAPI, estadoDe, type Reserva } from "@/lib/reservas-api"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts"
import { BarChart3, TrendingUp, Calendar, Clock, Filter } from "lucide-react"
import { useEffect, useState } from "react"

export default function ReportesPage() {
  const [selectedPeriod, setSelectedPeriod] = useState("week")
  const [reservas, setReservas] = useState<Reserva[]>([])

  useEffect(() => {
    ReservaAPI.getAll().then(setReservas).catch(() => setReservas([]))
  }, [])

  // Periodo: semana actual, mes actual o semestre (últimas 16 semanas hasta hoy + futuras de la semana).
  const hoy = hoyISO()
  const lunes = sumarDias(hoy, -((new Date(hoy + "T00:00:00").getDay() + 6) % 7))
  const rango: Record<string, [string, string, number]> = {
    week: [lunes, sumarDias(lunes, 5), 6],
    month: [hoy.slice(0, 8) + "01", hoy.slice(0, 8) + "31", 26],
    semester: [sumarDias(lunes, -16 * 7), sumarDias(lunes, 5), 16 * 6],
  }
  const [desde, hasta, diasHabiles] = rango[selectedPeriod]
  const HORAS_DIA = 15
  const periodoLabel = { week: "esta semana", month: "este mes", semester: "este semestre" }[selectedPeriod]

  const aprobadas = reservas.filter((r) => estadoDe(r) === "approved")
  const enPeriodo = aprobadas.filter((r) => r.fecha >= desde && r.fecha <= hasta)
  const horas = (r: Reserva) => (aMinutos(r.hora_fin) - aMinutos(r.hora_inicio)) / 60

  const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]
  const aulasOperativas = aulas.filter((a) => a.status !== "maintenance").length
  const weeklyUsageData = DIAS.map((day, i) => {
    const delDia = enPeriodo.filter((r) => (new Date(r.fecha + "T00:00:00").getDay() + 6) % 7 === i)
    const h = delDia.reduce((s, r) => s + horas(r), 0)
    const semanas = Math.max(1, Math.round(diasHabiles / 6))
    return {
      day,
      classes: delDia.length,
      hours: Math.round(h * 10) / 10,
      usage: Math.round((h / (HORAS_DIA * aulasOperativas * semanas)) * 100),
    }
  })

  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
  const monthlyTrendData = Array.from({ length: 6 }, (_, k) => {
    const d = new Date(hoy + "T00:00:00")
    d.setMonth(d.getMonth() - 5 + k)
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    const delMes = aprobadas.filter((r) => r.fecha.startsWith(ym))
    const h = delMes.reduce((s, r) => s + horas(r), 0)
    return {
      month: MESES[d.getMonth()],
      reservations: delMes.length,
      usage: Math.round((h / (HORAS_DIA * aulasOperativas * 26)) * 100),
    }
  })

  const aulaUsageData = aulas.map((aula) => {
    const suyas = enPeriodo.filter((r) => r.id_aula === aula.idNum)
    const h = suyas.reduce((s, r) => s + horas(r), 0)
    const porDocente = suyas.reduce<Record<number, number>>((acc, r) => ({ ...acc, [r.id_docente]: (acc[r.id_docente] ?? 0) + 1 }), {})
    const top = Object.entries(porDocente).sort((a, b) => b[1] - a[1])[0]
    return {
      id: aula.id,
      name: aula.name,
      type: aula.type,
      capacity: aula.capacity,
      usage: aula.status === "maintenance" ? 0 : Math.min(100, Math.round((h / (HORAS_DIA * diasHabiles)) * 100)),
      hours: Math.round(h * 10) / 10,
      classes: suyas.length,
      professor: top ? docenteName(Number(top[0])) : "—",
      status: aula.status,
    }
  })

  const typeDistribution = [
    { name: "Aulas", value: aulas.filter((a) => a.type === "aula").length, color: "var(--primary)" },
    { name: "Laboratorios", value: aulas.filter((a) => a.type === "laboratorio").length, color: "var(--secondary)" },
    { name: "Oficinas", value: aulas.filter((a) => a.type === "oficina").length, color: "var(--accent)" },
  ]

  const totalHours = Math.round(aulaUsageData.reduce((acc, aula) => acc + aula.hours, 0) * 10) / 10
  const operativas = aulaUsageData.filter((a) => a.status !== "maintenance")
  const averageUsage = Math.round(operativas.reduce((acc, aula) => acc + aula.usage, 0) / Math.max(1, operativas.length))
  const topAula = aulaUsageData.reduce((prev, current) => (prev.usage >= current.usage ? prev : current))

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reportes y Estadísticas</h1>
          <p className="text-muted-foreground">Análisis completo de uso y ocupación de aulas</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Esta semana</SelectItem>
              <SelectItem value="month">Este mes</SelectItem>
              <SelectItem value="semester">Este semestre</SelectItem>
            </SelectContent>
          </Select>
          <DataExport data={aulaUsageData} filename="reporte-aulas" title="Exportar Reporte" />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard
          title="Promedio de Ocupación"
          value={`${averageUsage}%`}
          description="de las aulas operativas"
          icon={BarChart3}
        />
        <StatsCard
          title="Horas Totales"
          value={totalHours}
          description={`horas reservadas (${periodoLabel})`}
          icon={Clock}
        />
        <StatsCard
          title="Aula Más Usada"
          value={topAula.name}
          description={`${topAula.usage}% de ocupación`}
          icon={TrendingUp}
        />
        <StatsCard
          title="Reservas Activas"
          value={enPeriodo.length}
          description={`reservas aprobadas (${periodoLabel})`}
          icon={Calendar}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Ocupación por Día de la Semana</CardTitle>
            <CardDescription>Porcentaje de uso promedio y número de clases</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyUsageData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="usage" fill="var(--primary)" name="% Ocupación" />
                <Bar dataKey="classes" fill="var(--secondary)" name="Clases" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tendencia Mensual</CardTitle>
            <CardDescription>Evolución del uso y reservas por mes</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyTrendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="usage" stroke="var(--primary)" name="% Uso" />
                <Line type="monotone" dataKey="reservations" stroke="var(--secondary)" name="Reservas" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Distribución por Tipo</CardTitle>
            <CardDescription>Cantidad de espacios por categoría</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={typeDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {typeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Horas de Uso por Día</CardTitle>
            <CardDescription>Total de horas utilizadas diariamente</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyUsageData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="hours" fill="var(--accent)" name="Horas" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Usage Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Detalle de Uso por Aula</CardTitle>
              <CardDescription>Estadísticas detalladas de ocupación y rendimiento</CardDescription>
            </div>
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-2" />
              Filtros Avanzados
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Aula</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Capacidad</TableHead>
                <TableHead>Horas Usadas</TableHead>
                <TableHead>Clases</TableHead>
                <TableHead>% Ocupación</TableHead>
                <TableHead>Profesor Principal</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Eficiencia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {aulaUsageData.map((aula) => (
                <TableRow key={aula.id}>
                  <TableCell className="font-medium">{aula.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {aula.type === "aula" ? "Aula" : aula.type === "laboratorio" ? "Laboratorio" : "Oficina"}
                    </Badge>
                  </TableCell>
                  <TableCell>{aula.capacity}</TableCell>
                  <TableCell>{aula.hours}h</TableCell>
                  <TableCell>{aula.classes}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-muted rounded-full h-2">
                        <div className="bg-primary h-2 rounded-full" style={{ width: `${aula.usage}%` }} />
                      </div>
                      <span className="text-sm">{aula.usage}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{aula.professor}</TableCell>
                  <TableCell>
                    <AulaStatusBadge status={aula.status} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={aula.usage > 85 ? "default" : aula.usage > 70 ? "secondary" : "outline"}>
                      {aula.usage > 85 ? "Alta" : aula.usage > 70 ? "Media" : "Baja"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Performance Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Insights de Rendimiento</CardTitle>
          <CardDescription>Análisis automático y recomendaciones</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-medium text-primary">Oportunidades de Mejora</h4>
              <div className="space-y-3">
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm font-medium text-yellow-800">Aula 201 subutilizada</p>
                  <p className="text-xs text-yellow-600">Solo 45% de ocupación - considerar reasignación</p>
                </div>
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-800">Pico de demanda los martes</p>
                  <p className="text-xs text-blue-600">92% ocupación - evaluar capacidad adicional</p>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="font-medium text-primary">Logros Destacados</h4>
              <div className="space-y-3">
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm font-medium text-green-800">Eficiencia general mejorada</p>
                  <p className="text-xs text-green-600">+5.3% vs mes anterior</p>
                </div>
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <p className="text-sm font-medium text-purple-800">Laboratorios optimizados</p>
                  <p className="text-xs text-purple-600">88% ocupación promedio</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
