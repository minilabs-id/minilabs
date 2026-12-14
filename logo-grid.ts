// Parser grid 14x9 resmi dari logo.svg untuk tahap interaktif "bongkar pasang box" di Hero.
// Setiap blok aktif dipetakan tepat ke koordinat piksel logo MiniLabs beserta vektor
// pergeseran deterministik untuk mode bongkar (explode) dan animasi rakit awal.

import { readFileSync } from "node:fs"
import { join } from "node:path"

export type LogoZone = "left" | "bridge" | "right"
export type LogoTone = "outline" | "soft" | "solid"

export interface LogoCell {
  col: number
  row: number
  active: boolean
  zone: LogoZone
  tone: LogoTone
  /** Pergeseran horizontal/vertikal (unit SVG) saat disassembly aktif. */
  dx: number
  dy: number
  /** Urutan stagger rakit awal (0..N). */
  order: number
}

export interface LogoGrid {
  cols: number
  rows: number
  activeCount: number
  cells: LogoCell[]
}

const DEFAULT_SVG_PATH = join(import.meta.dir, "logo.svg")

function zoneForCol(col: number): LogoZone {
  if (col <= 4) return "left"
  if (col <= 8) return "bridge"
  return "right"
}

function toneForCol(col: number): LogoTone {
  if (col <= 4) return "outline"
  if (col <= 8) return "soft"
  return "solid"
}

export function parseLogoGrid(svgContent?: string): LogoGrid {
  const svg = svgContent ?? readFileSync(DEFAULT_SVG_PATH, "utf8")
  const cols = 14
  const rows = 9
  const unit = 495

  const activeSet = new Set<string>()
  for (const m of svg.matchAll(/M(\d+)\s+(\d+)h\d+v\d+/g)) {
    const col = Math.round(Number(m[1]) / unit)
    const row = Math.round(Number(m[2]) / unit)
    if (col >= 0 && col < cols && row >= 0 && row < rows) {
      activeSet.add(`${col},${row}`)
    }
  }

  const cxCenter = (cols - 1) / 2
  const cyCenter = (rows - 1) / 2
  const cells: LogoCell[] = []
  let activeCount = 0
  let order = 0

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const active = activeSet.has(`${col},${row}`)
      if (active) activeCount++

      // Vektor radial-ortogonal deterministik agar blok memisah rapi saat disassembly (basis U=40)
      const relX = col - cxCenter
      const relY = row - cyCenter
      const stepX = ((col + row) % 3) - 1
      const stepY = ((col * 2 + row) % 3) - 1
      const dx = Math.round(relX * 7.2 + stepX * 8)
      const dy = Math.round(relY * 8.4 + stepY * 8)

      cells.push({
        col,
        row,
        active,
        zone: zoneForCol(col),
        tone: toneForCol(col),
        dx,
        dy,
        order: active ? order++ : 0,
      })
    }
  }

  return { cols, rows, activeCount, cells }
}
