"use client"

import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ReservaForm, emptyReserva, toInput } from "@/components/reserva-form"
import { hoyISO } from "@/lib/catalog"
import { ReservaAPI } from "@/lib/reservas-api"

export default function NuevaReservaPage() {
  const router = useRouter()

  return (
    <div className="p-6">
      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <CardTitle className="text-[#7A1F1F]">Nueva reserva</CardTitle>
          <CardDescription>Se valida que el aula esté libre en ese horario.</CardDescription>
        </CardHeader>
        <CardContent>
          <ReservaForm
            initial={{ ...emptyReserva, fecha: hoyISO() }}
            submitLabel="Crear reserva"
            showEstado
            onCancel={() => router.push("/admin/reservas")}
            onSubmit={async (v) => {
              await ReservaAPI.create(toInput(v))
              router.push("/admin/reservas")
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
