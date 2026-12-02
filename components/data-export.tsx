"use client"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Download, FileText, FileSpreadsheet } from "lucide-react"

interface DataExportProps {
  data: Record<string, unknown>[]
  filename: string
  title?: string
}

const esc = (v: unknown) => {
  const s = String(v ?? "")
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const html = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function DataExport({ data, filename, title = "Exportar datos" }: DataExportProps) {
  const headers = data.length ? Object.keys(data[0]) : []

  // CSV con BOM para que Excel respete tildes y eñes.
  const exportCSV = () => {
    const rows = [headers.map(esc).join(","), ...data.map((r) => headers.map((h) => esc(r[h])).join(","))]
    download(new Blob(["﻿" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" }), `${filename}.csv`)
  }

  // PDF: abre una vista imprimible; el navegador permite "Guardar como PDF".
  const exportPDF = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${html(filename)}</title>
<style>body{font-family:system-ui,sans-serif;padding:24px;color:#222}h1{color:#7A1F1F;font-size:20px}
table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}
th{background:#7A1F1F;color:#fff}tr:nth-child(even) td{background:#faf5f5}p{color:#666;font-size:12px}</style></head>
<body><h1>${html(filename)}</h1><p>Generado el ${new Date().toLocaleString("es-PE")} · ${data.length} registros</p>
<table><thead><tr>${headers.map((h) => `<th>${html(h)}</th>`).join("")}</tr></thead><tbody>
${data.map((r) => `<tr>${headers.map((h) => `<td>${html(r[h])}</td>`).join("")}</tr>`).join("")}
</tbody></table><script>window.onload=()=>window.print()</script></body></html>`)
    w.document.close()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={!data.length}>
          <Download className="mr-2 h-4 w-4" />
          {title}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={exportPDF}>
          <FileText className="mr-2 h-4 w-4" />
          PDF (imprimir)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportCSV}>
          <FileSpreadsheet className="mr-2 h-4 w-4" />
          Excel (CSV)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
