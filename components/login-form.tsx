"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { authenticateUser, type UserRole } from "@/lib/auth"
import { useAuth } from "@/contexts/auth-context"
import { useRouter } from "next/navigation"
import { GraduationCap } from "lucide-react"

export function LoginForm() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<UserRole>("admin")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const { login } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    const user = authenticateUser(username, password)

    if (user && user.role === role) {
      login(user)
      router.push(role === "admin" ? "/admin" : "/professor")
    } else {
      setError("Credenciales inválidas o rol incorrecto")
    }

    setIsLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-primary p-3 rounded-full">
              <GraduationCap className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-primary">Sistema UNSA</CardTitle>
          <CardDescription>Sistema de Disponibilidad y Optimización de Aulas</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Usuario</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ingrese su usuario"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingrese su contraseña"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Rol</Label>
              <Select value={role} onValueChange={(value: UserRole) => setRole(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccione su rol" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="professor">Profesor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Iniciando sesión..." : "Iniciar Sesión"}
            </Button>
          </form>

          <div className="mt-6 space-y-3 text-sm text-muted-foreground">
            <p className="font-medium">Acceso de demostración</p>
            <div className="grid grid-cols-2 gap-2">
              {(["admin", "profesor1"] as const).map((u) => (
                <Button
                  key={u}
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const demo = authenticateUser(u, "password")
                    if (!demo) return
                    login(demo)
                    router.push(demo.role === "admin" ? "/admin" : "/professor")
                  }}
                >
                  {u === "admin" ? "Entrar como admin" : "Entrar como docente"}
                </Button>
              ))}
            </div>
            <p className="text-xs">También: admin, profesor1 o profesor2 con la contraseña "password".</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
