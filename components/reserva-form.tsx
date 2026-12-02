"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { docentes, reservableAulas } from "@/lib/catalog"
import type { EstadoReserva, ReservaInput } from "@/lib/reservas-api"

export type ReservaFormValues = {
  id_aula: string
  id_docente: string
  fecha: string
  hora_inicio: string
  hora_fin: string
  descripcion: string
  estado: EstadoReserva
}

export const emptyReserva: ReservaFormValues = {
  id_aula: "",
  id_docente: "",
  fecha: "",
  hora_inicio: "08:00",
  hora_fin: "10:00",
  descripcion: "",
  estado: "approved",
}

export function toInput(v: ReservaFormValues): ReservaInput {
  return {
    id_aula: Number(v.id_aula),
    id_docente: Number(v.id_docente),
    fecha: v.fecha,
    hora_inicio: v.hora_inicio,
    hora_fin: v.hora_fin,
    descripcion: v.descripcion,
    estado: v.estado,
  }
}

type Props = {
  initial: ReservaFormValues
  submitLabel: string
  onSubmit: (values: ReservaFormValues) => Promise<void>
  /** Si se pasa, el docente queda fijo (vista del profesor). */
  docenteFijo?: number
  showEstado?: boolean
  onCancel?: () => void
}

export function ReservaForm({ initial, submitLabel, onSubmit, docenteFijo, showEstado, onCancel }: Props) {
  const [form, setForm] = useState<ReservaFormValues>(
    docenteFijo ? { ...initial, id_docente: String(docenteFijo) } : initial,
  )
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  const set = (k: keyof ReservaFormValues) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSaving(true)
    try {
      await onSubmit(form)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Aula</Label>
          <Select value={form.id_aula} onValueChange={set("id_aula")}>
            <SelectTrigger>
              <SelectValue placeholder="Seleccionar aula" />
            </SelectTrigger>
            <SelectContent>
              {reservableAulas.map((a) => (
                <SelectItem key={a.id} value={String(a.idNum)}>
                  {a.name} · {a.capacity} personas
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!docenteFijo && (
          <div className="space-y-2">
            <Label>Docente</Label>
            <Select value={form.id_docente} onValueChange={set("id_docente")}>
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
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="fecha">Fecha</Label>
          <Input id="fecha" type="date" value={form.fecha} onChange={(e) => set("fecha")(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="inicio">Hora inicio</Label>
          <Input
            id="inicio"
            type="time"
            min="07:00"
            max="22:00"
            step={600}
            value={form.hora_inicio}
            onChange={(e) => set("hora_inicio")(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fin">Hora fin</Label>
          <Input
            id="fin"
            type="time"
            min="07:00"
            max="22:00"
            step={600}
            value={form.hora_fin}
            onChange={(e) => set("hora_fin")(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="desc">Curso o motivo</Label>
        <Input
          id="desc"
          placeholder="Ej: Cálculo I - Grupo A"
          value={form.descripcion}
          onChange={(e) => set("descripcion")(e.target.value)}
        />
      </div>

      {showEstado && (
        <div className="space-y-2">
          <Label>Estado</Label>
          <Select value={form.estado} onValueChange={(v) => set("estado")(v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="approved">Aprobada</SelectItem>
              <SelectItem value="pending">Pendiente</SelectItem>
              <SelectItem value="rejected">Rechazada</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          className="flex-1 bg-[#7A1F1F] text-white hover:bg-[#5E1717]"
          disabled={saving || !form.id_aula || !form.id_docente}
        >
          {saving ? "Guardando..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
