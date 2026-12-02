import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertCircle } from "lucide-react"
import type { EstadoReserva } from "@/lib/reservas-api"

const config = {
  pending: { className: "bg-amber-100 text-amber-900 hover:bg-amber-100", icon: AlertCircle, label: "Pendiente" },
  approved: { className: "bg-[#7A1F1F] text-white hover:bg-[#7A1F1F]", icon: CheckCircle, label: "Aprobada" },
  rejected: { className: "bg-gray-200 text-gray-700 hover:bg-gray-200", icon: XCircle, label: "Rechazada" },
} as const

export function EstadoBadge({ estado, showIcon = true }: { estado: EstadoReserva; showIcon?: boolean }) {
  const c = config[estado]
  const Icon = c.icon
  return (
    <Badge className={`${c.className} ${showIcon ? "flex w-fit items-center gap-1" : ""}`}>
      {showIcon && <Icon className="h-3 w-3" />}
      {c.label}
    </Badge>
  )
}

/** Compatibilidad con el nombre anterior. */
export const ReservationStatusBadge = ({ status, showIcon }: { status: EstadoReserva; showIcon?: boolean }) => (
  <EstadoBadge estado={status} showIcon={showIcon} />
)
