// Adaptasi primitif gerak affectUI (Text Reveal) untuk HTML statis SSG.
// Pembaca layar menerima satu kalimat utuh di `.ui-trv__sr`, sedangkan animasi
// kata per kata berjalan murni via CSS keyframes & compositor properties.

import { esc } from "./docs.ts"

export interface TextRevealOptions {
  staggerMs?: number
  delayMs?: number
  durationMs?: number
}

/**
 * Render baris teks dengan efek Text Reveal kata-per-kata (affectUI).
 * Baris digabung dengan spasi pada `.ui-trv__sr` agar screen reader tidak
 * menyambung kata lintas `<br />`.
 */
export function renderTextReveal(lines: string[], opts: TextRevealOptions = {}): {
  html: string
  styleAttr: string
  srText: string
} {
  const stagger = opts.staggerMs ?? 45
  const delay = opts.delayMs ?? 0
  const duration = opts.durationMs ?? 620

  const cleanLines = lines.map((l) => l.trim()).filter(Boolean)
  const srText = cleanLines.join(" ")

  let index = 0
  const visualLines = cleanLines.map((line) => {
    const words = line.split(/\s+/).filter(Boolean)
    return words
      .map(
        (word) =>
          `<span class="ui-trv__p" style="--ui-trv-i:${index++}">${esc(word)}</span>`,
      )
      .join(" ")
  })

  const html = `<span class="ui-trv__sr">${esc(srText)}</span><span class="ui-trv__visual" aria-hidden="true">${visualLines.join("<br />")}</span>`
  const styleAttr = `--ui-trv-stagger:${stagger}ms;--ui-trv-delay:${delay}ms;--ui-trv-duration:${duration}ms`

  return { html, styleAttr, srText }
}
