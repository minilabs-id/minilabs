// Helper build-time untuk menyematkan SVG resmi Bootstrap Icons secara inline
// (zero runtime dependency dan tanpa request CDN eksternal pada output site/).

import { readFileSync } from "node:fs"
import { join } from "node:path"

export type BootstrapIconName =
  | "arrow-down"
  | "arrow-left"
  | "arrow-right"
  | "book"
  | "box-arrow-up-right"
  | "check2"
  | "chevron-right"
  | "clipboard"
  | "clock-history"
  | "cpu"
  | "download"
  | "file-earmark-text"
  | "github"
  | "house"
  | "link-45deg"
  | "list"
  | "list-nested"
  | "shield-check"
  | "terminal"
  | "window"
  | "windows"
  | "x-lg"

const ICONS_DIR = join(import.meta.dir, "node_modules", "bootstrap-icons", "icons")
const CACHE = new Map<BootstrapIconName, string>()

/**
 * Muat SVG resmi Bootstrap Icons dan siapkan untuk dipakai inline di tombol/tautan
 * sebagai elemen dekoratif (`aria-hidden="true" focusable="false"`).
 */
export function bi(name: BootstrapIconName, extraClass = ""): string {
  let raw = CACHE.get(name)
  if (!raw) {
    raw = readFileSync(join(ICONS_DIR, `${name}.svg`), "utf8").trim()
    CACHE.set(name, raw)
  }

  const cls = ["bi", `bi-${name}`, "ui-icon", extraClass].filter(Boolean).join(" ")
  return raw
    .replace(/\s+class="[^"]*"/, "")
    .replace(
      "<svg ",
      `<svg class="${cls}" aria-hidden="true" focusable="false" `,
    )
    .replace(/\s*\n\s*/g, "")
}
