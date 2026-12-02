"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ReservaForm, toInput, type ReservaFormValues } from "@/components/reserva-form"
import { LoadingSpinner } from "@/components/loading-spinner"
import { ReservaAPI, estadoDe } from "@/lib/reservas-api"

export default function EditarReservaPage() {
  const router = useRouter()
  const id = Number(useParams().id)
  const [initial, setInitial] = useState<ReservaFormValues | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    ReservaAPI.getById(id)
      .then((r) =>
        setInitial({
          id_aula: String(r.id_aula),
          id_docente: String(r.id_docente),
          fecha: r.fecha,
          hora_inicio: r.hora_inicio.slice(0, 5),
          hora_fin: r.hora_fin.slice(0, 5),
          descripcion: r.descripcion ?? "",
          estado: estadoDe(r),
        }),
      )
      .catch((err) => setError(err.message))
  }, [id])

  return (
    <div className="p-6">
      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <CardTitle className="text-[#7A1F1F]">Editar reserva #{id}</CardTitle>
          <CardDescription>Los cambios se validan contra las demás reservas del aula.</CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="text-red-600">{error}</p>
          ) : !initial ? (
            <LoadingSpinner />
          ) : (
            <ReservaForm
              initial={initial}
              submitLabel="Guardar cambios"
              showEstado
              onCancel={() => router.push("/admin/reservas")}
              onSubmit={async (v) => {
                await ReservaAPI.update(id, toInput(v))
                router.push("/admin/reservas")
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
