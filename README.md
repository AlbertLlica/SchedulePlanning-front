# Planificación de Horarios – Escuela de Estadística UNSA

Frontend en Next.js para gestionar aulas, reservas y horarios de clase.

**Demo:** https://horarios-estadistica-unsa.vercel.app (botones "Entrar como admin" / "Entrar como docente").

## Funcionalidades

- **Docente:** ve la disponibilidad de cada aula por hora, solicita reservas (quedan *pendientes*) y cancela las que aún no se han aprobado. Su panel muestra sus clases aprobadas de la semana.
- **Administrador:**
  - aprueba o rechaza solicitudes; crea, edita y elimina reservas;
  - filtra por fecha, aula y estado, y ve un calendario semanal por aula;
  - programa un curso en días fijos durante varias semanas (se omiten las fechas en que el aula está ocupada);
  - consulta un panel y reportes de ocupación calculados con las reservas reales;
  - exporta a CSV (Excel) o PDF (vista imprimible).
- **Validaciones:** sin cruces de horario en una misma aula, hora de fin posterior al inicio, franja de 07:00 a 22:00 y sin reservar aulas en mantenimiento.

## Modo demo y backend

- Sin `NEXT_PUBLIC_API_URL`, la app funciona en **modo demo**: guarda las reservas en el navegador (`localStorage`) con datos de ejemplo y permite restaurarlos.
- Con `NEXT_PUBLIC_API_URL=https://tu-api` usa el backend FastAPI (`/reservas/`). El backend actual no guarda el estado de la reserva: las reservas se consideran aprobadas y "rechazar" equivale a eliminar.

## Desarrollo

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build
```
