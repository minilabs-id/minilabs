// Dokumentasi proyek — render markdown `docs/**/*.md` dan `docs-en/**/*.md` dari
// repo proyek lain menjadi halaman dokumentasi gaya GitBook di minilabs.
// Sumber docs = repo masing-masing (single source of truth).
//
// Zero-dependency: mendukung tabel HTML asli, blockquote multi-baris, daftar bersarang,
// task list, sanitasi skema URL (allowlist), heading anchor `#`, ekstraksi TOC (h2/h3),
// pengantar README.md, tombol salin kode, dan SUMMARY.md.

import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs"
import { join, posix } from "node:path"
import { CHROME, type Lang } from "./copy.ts"
import { bi } from "./icons.ts"

const META = new Set(["readme.md", "summary.md"])
const ALLOWED_LINK_SCHEMES = new Set(["http:", "https:", "mailto:"])
const ALLOWED_IMG_SCHEMES = new Set(["http:", "https:"])

// ── Escape ───────────────────────────────────────────────────────────────
/** Escape untuk simpul teks. */
export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
}

/** Escape untuk nilai atribut (termasuk tanda kutip). */
export function escAttr(s: string): string {
  return esc(s).replace(/"/g, "&quot;")
}

/** Komponen blok kode bersama (dipakai oleh SSG install steps dan Markdown renderer). */
export function renderCodeBlock(content: string, lang: Lang, codeLang = "", ariaLabel?: string): string {
  const t = CHROME[lang]
  const barLang = codeLang ? `<span class="codeblock__lang">${esc(codeLang)}</span>` : "<span></span>"
  const copyAria = ariaLabel ?? t.copyCodeAria
  const codeClass = codeLang ? ` class="language-${escAttr(codeLang)}"` : ""
  return (
    `<div class="codeblock">` +
    `<div class="codeblock__bar">${barLang}` +
    `<button type="button" class="copy-btn" data-copy data-copied-label="${escAttr(t.copiedBtn)}" aria-label="${escAttr(copyAria)}"><span class="copy-btn__icon copy-btn__icon--idle">${bi("clipboard")}</span><span class="copy-btn__icon copy-btn__icon--done">${bi("check2")}</span><span class="copy-btn__text">${esc(t.copyBtn)}</span></button>` +
    `</div>` +
    `<pre><code${codeClass}>${esc(content)}</code></pre>` +
    `</div>`
  )
}

/** Hapus sintaks markdown inline sederhana untuk label teks polos (TOC / judul). */
export function stripInlineMarkdown(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\b_([^_\n]+)_\b/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Bersihkan judul heading yang kelewat panjang (mis. changelog inline di H1)
 * agar `<title>`, meta description, dan indeks tetap ringkas & mudah dibaca.
 */
export function summarizeTitle(raw: string, maxLen = 78): { short: string; subtitle?: string } {
  const clean = stripInlineMarkdown(raw)
  if (clean.length <= maxLen) return { short: clean }

  const paren = /^([^(]{4,72}?)\s*\((.+)\)$/.exec(clean)
  if (paren) {
    return { short: paren[1]!.trim(), subtitle: paren[2]!.trim() }
  }

  const slice = clean.slice(0, maxLen)
  const lastSpace = slice.lastIndexOf(" ")
  const cut = lastSpace > 24 ? slice.slice(0, lastSpace) : slice
  return { short: `${cut.replace(/[,:;—–-]+$/, "").trim()}…`, subtitle: clean }
}

/** Rapikan judul nav/kartu docs agar bebas tanda hubung pemisah (—/–/-). */
export function cleanDocLabel(s: string): string {
  return s
    .replace(/\(([^)]*?)\s+[—–-]\s+([^)]*?)\)/g, "($1, $2)")
    .replace(/\s+[—–]\s+/g, ": ")
    .replace(/\bSub-Agents\b/g, "Subagents")
    .replace(/\bsub-agents\b/g, "subagents")
    .replace(/\bopen-source\b/gi, "open source")
    .trim()
}

/**
 * Ekstrak ringkasan teks polos (ideal 110–155 karakter) dari paragraf prosa pertama
 * markdown untuk meta description dan schema TechArticle.
 */
export function extractExcerpt(md: string, maxLen = 155): string {
  const withoutComments = md.replace(/<!--[\s\S]*?-->/g, "")
  const lines = withoutComments.split(/\r?\n/)
  const blocks: string[] = []
  let cur: string[] = []
  let inCode = false

  const flush = () => {
    if (!cur.length) return
    const text = cleanDocLabel(stripInlineMarkdown(cur.join(" ")))
      .replace(/\s+/g, " ")
      .replace(/[:;]+$/, "")
      .trim()
    cur = []
    if (text.length >= 20) blocks.push(text)
  }

  for (const raw of lines) {
    const line = raw.trim()
    if (line.startsWith("```") || line.startsWith("~~~")) {
      flush()
      inCode = !inCode
      continue
    }
    if (inCode) continue
    if (!line) {
      flush()
      continue
    }
    // Lewati heading, HR, tabel, gambar tunggal, blockquote dekoratif pendek, dan list
    if (
      /^#{1,6}\s/.test(line) ||
      /^(?:-{3,}|\*{3,}|_{3,})$/.test(line) ||
      /^\|.*\|$/.test(line) ||
      /^:?-+:?(?:\s*\|\s*:?-+:?)*$/.test(line) ||
      /^!\[[^\]]*\]\([^)]+\)$/.test(line) ||
      /^[-*+]\s+/.test(line) ||
      /^\d+[.)]\s+/.test(line)
    ) {
      flush()
      continue
    }
    // Hapus awalan blockquote agar catatan penting tetap bisa dipakai sebagai fallback
    const cleaned = line.replace(/^>\s?/, "").trim()
    if (!cleaned) {
      flush()
      continue
    }
    cur.push(cleaned)
  }
  flush()

  if (!blocks.length) return ""

  let combined = ""
  for (const block of blocks) {
    if (!combined) {
      combined = block
    } else if (combined.length < 110) {
      combined = `${combined} ${block}`
    } else {
      break
    }
    if (combined.length >= maxLen) break
  }

  if (combined.length <= maxLen) return combined

  const slice = combined.slice(0, maxLen)
  const sentenceMatch = /^([\s\S]*?[.!?])(?:\s|$)/.exec(slice)
  if (sentenceMatch && sentenceMatch[1]!.length >= 90) {
    return sentenceMatch[1]!.trim()
  }
  const lastSpace = slice.lastIndexOf(" ")
  const cut = lastSpace >= 60 ? slice.slice(0, lastSpace) : slice
  return `${cut.replace(/[,:;—–-]+$/, "").trim()}…`
}

// ── Markdown → HTML ──────────────────────────────────────────────────────
export interface DocLinkContext {
  slug: string
  repo: string
  /** Direktori dokumen relatif terhadap akar `docs/`; "" untuk level atas. */
  dir: string
  /** Direktori sumber docs di repo (`docs` atau `docs-en`), untuk tautan keluar. */
  docsDir?: string
  /** Bahasa halaman docs. */
  lang?: Lang
}

export interface DocHeading {
  id: string
  text: string
  level: 2 | 3
}

const schemeOf = (u: string): string | null => {
  const cleaned = u.replace(/[\u0000-\u001f\u007f\s]+/g, "")
  const m = /^([a-z][a-z0-9+.-]*:)/i.exec(cleaned)
  return m ? m[1]!.toLowerCase() : null
}

function splitHash(u: string): [string, string] {
  const i = u.indexOf("#")
  return i === -1 ? [u, ""] : [u.slice(0, i), u.slice(i)]
}

/**
 * Validasi & ubah tautan markdown menjadi URL aman yang benar-benar ada:
 * - Skema berbahaya (`javascript:`, `data:`, `vbscript:`, dll.) ditolak → `null`.
 * - `.md` relatif dalam `docsDir` → halaman docs di situs.
 * - `README.md` dalam `docsDir` → halaman indeks docs di situs.
 * - `../docs/<file>.md` dari `docs-en/` → halaman docs bahasa ID di situs.
 * - `.md` di luar akar docs / `SUMMARY.md` → tautan blob di repo GitHub.
 * - Aset relatif (gambar, dsb.) → `raw` di repo GitHub.
 */
export function resolveDocLink(
  rawUrl: string,
  ctx: DocLinkContext,
  kind: "link" | "image" = "link",
): string | null {
  const u = rawUrl.trim()
  if (!u) return null

  const scheme = schemeOf(u)
  if (scheme) {
    const allowed = kind === "image" ? ALLOWED_IMG_SCHEMES : ALLOWED_LINK_SCHEMES
    return allowed.has(scheme) ? u : null
  }
  if (u.startsWith("//")) return `https:${u}`
  if (u.startsWith("#")) return kind === "image" ? null : u
  if (u.startsWith("/")) return u

  const [pathPart, hash] = splitHash(u)
  if (!pathPart) return kind === "image" ? null : u

  const docsDir = ctx.docsDir ?? "docs"
  const lang = ctx.lang ?? (docsDir === "docs-en" ? "en" : "id")
  const langPrefix = lang === "en" ? "en/" : ""

  if (kind === "link" && /\.md$/i.test(pathPart)) {
    const baseName = pathPart.split("/").pop()?.toLowerCase() ?? ""
    const joinedInRepo = posix.normalize(posix.join(docsDir, ctx.dir, pathPart))

    // README.md di akar folder docs diarahkan ke halaman pengantar/indeks docs di situs
    if (baseName === "readme.md" && (joinedInRepo === "docs/README.md" || joinedInRepo === "docs-en/README.md")) {
      return joinedInRepo.startsWith("docs-en/")
        ? `/en/projects/${ctx.slug}/docs/${hash}`
        : `/projects/${ctx.slug}/docs/${hash}`
    }

    if (META.has(baseName)) {
      return `https://github.com/${ctx.repo}/blob/HEAD/${joinedInRepo}${hash}`
    }

    // Tautan lintas bahasa antar folder docs (`../docs/FOO.md` atau `../docs-en/FOO.md`)
    if (joinedInRepo.startsWith("docs/")) {
      const target = joinedInRepo.slice("docs/".length).replace(/\.md$/i, "")
      return `/projects/${ctx.slug}/docs/${target}/${hash}`
    }
    if (joinedInRepo.startsWith("docs-en/")) {
      const target = joinedInRepo.slice("docs-en/".length).replace(/\.md$/i, "")
      return `/en/projects/${ctx.slug}/docs/${target}/${hash}`
    }

    const depth = ctx.dir === "" ? 0 : ctx.dir.split("/").length
    const up = pathPart.split("/").filter((seg) => seg === "..").length
    if (up > depth) {
      return `https://github.com/${ctx.repo}/blob/HEAD/${joinedInRepo}${hash}`
    }
    const base = posix
      .normalize(posix.join(ctx.dir, pathPart.replace(/\.md$/i, "")))
      .replace(/^\.\//, "")
    return `/${langPrefix}projects/${ctx.slug}/docs/${base}/${hash}`
  }

  const repoPath = posix.normalize(posix.join(docsDir, ctx.dir, pathPart))
  return `https://github.com/${ctx.repo}/raw/HEAD/${repoPath}${hash}`
}

function inline(s: string, ctx: DocLinkContext): string {
  const codes: string[] = []
  let t = esc(s).replace(/`([^`]+)`/g, (_m, c: string) => {
    codes.push(c)
    return `\u0000${codes.length - 1}\u0000`
  })

  const tokens: string[] = []
  const stash = (html: string): string => {
    tokens.push(html)
    return `\u0001${tokens.length - 1}\u0001`
  }

  t = t
    .replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+(?:&quot;[^&]*&quot;|"[^"]*"))?\)/g, (_m, alt: string, u: string) => {
      const resolved = resolveDocLink(u, ctx, "image")
      if (!resolved) return alt ? esc(alt) : ""
      return stash(
        `<img src="${escAttr(resolved)}" alt="${escAttr(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`,
      )
    })
    .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+(?:&quot;[^&]*&quot;|"[^"]*"))?\)/g, (_m, label: string, u: string) => {
      const resolved = resolveDocLink(u, ctx, "link")
      if (!resolved) return label
      const isExternal = /^(?:https?:|mailto:|\/\/)/i.test(resolved)
      const rel = isExternal ? ` rel="noopener noreferrer"` : ""
      return stash(`<a href="${escAttr(resolved)}"${rel}>${label}</a>`)
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")

  t = t.replace(/\u0001(\d+)\u0001/g, (_m, i: string) => tokens[Number(i)]!)
  return t.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => `<code>${codes[Number(i)]!}</code>`)
}

/** Slug heading unicode-aware + anti-tabrakan. */
function makeSlugger(): (s: string) => string {
  const seen = new Map<string, number>()
  return (s: string) => {
    const base =
      stripInlineMarkdown(s)
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\p{L}\p{N}\s-]/gu, "")
        .trim()
        .replace(/\s+/g, "-") || "section"
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return n === 1 ? base : `${base}-${n}`
  }
}

/** Pisahkan baris tabel Markdown tanpa memotong `|` di dalam backtick atau `\|`. */
function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "")
  const cells: string[] = []
  let cur = ""
  let inCode = false
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]!
    if (ch === "\\" && trimmed[i + 1] === "|" && !inCode) {
      cur += "|"
      i++
      continue
    }
    if (ch === "`") {
      inCode = !inCode
      cur += ch
      continue
    }
    if (ch === "|" && !inCode) {
      cells.push(cur.trim())
      cur = ""
      continue
    }
    cur += ch
  }
  cells.push(cur.trim())
  return cells
}

function isTableDivider(line: string): boolean {
  if (!/^\s*\|?[\s:|-]+\|?\s*$/.test(line)) return false
  const cells = splitTableRow(line)
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c))
}

function parseAlignments(line: string): Array<"left" | "center" | "right" | null> {
  return splitTableRow(line).map((c) => {
    const left = c.startsWith(":")
    const right = c.endsWith(":")
    if (left && right) return "center"
    if (right) return "right"
    if (left) return "left"
    return null
  })
}

export interface RenderedMarkdown {
  html: string
  headings: DocHeading[]
}

export function renderMarkdown(md: string, ctx: DocLinkContext): RenderedMarkdown {
  const lines = md.split(/\r?\n/)
  const out: string[] = []
  const headings: DocHeading[] = []
  const slug = makeSlugger()
  const lang: Lang = ctx.lang ?? (ctx.docsDir === "docs-en" ? "en" : "id")
  const copyCopy = CHROME[lang]

  let inCode = false
  let codeLang = ""
  let code: string[] = []
  let para: string[] = []
  let bq: string[] = []
  const listStack: Array<{ kind: "ul" | "ol"; indent: number }> = []

  const closeLists = (targetIndent = -1) => {
    while (listStack.length > 0 && listStack[listStack.length - 1]!.indent > targetIndent) {
      const top = listStack.pop()!
      out.push(`</${top.kind}>`)
    }
  }

  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${inline(para.join(" "), ctx)}</p>`)
      para = []
    }
  }

  const flushBq = () => {
    if (bq.length) {
      const groups: string[][] = [[]]
      for (const l of bq) {
        if (l.trim() === "") {
          if (groups[groups.length - 1]!.length) groups.push([])
        } else {
          groups[groups.length - 1]!.push(l.trim())
        }
      }
      const inner = groups
        .filter((g) => g.length > 0)
        .map((g) => `<p>${inline(g.join(" "), ctx)}</p>`)
        .join("")
      if (inner) out.push(`<blockquote>${inner}</blockquote>`)
      bq = []
    }
  }

  const flushCode = () => {
    if (inCode) {
      out.push(renderCodeBlock(code.join("\n"), lang, codeLang, copyCopy.copyCodeAria))
      code = []
      codeLang = ""
      inCode = false
    }
  }

  const flushBlock = () => {
    flushCode()
    flushPara()
    flushBq()
    closeLists(-1)
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    if (line.trimStart().startsWith("```")) {
      if (inCode) {
        flushCode()
      } else {
        flushBlock()
        codeLang = line.trimStart().slice(3).trim().split(/\s+/)[0] ?? ""
        inCode = true
      }
      continue
    }
    if (inCode) {
      code.push(line)
      continue
    }
    if (/^\s*$/.test(line)) {
      flushBlock()
      continue
    }

    // Blockquote (gabungkan baris `>` berurutan menjadi satu elemen)
    const bqMatch = /^>\s?(.*)$/.exec(line)
    if (bqMatch) {
      flushPara()
      closeLists(-1)
      bq.push(bqMatch[1]!)
      continue
    }
    if (bq.length) flushBq()

    // Heading + anchor `#` untuk H2/H3
    const h = /^(#{1,6})\s+(.*)$/.exec(line)
    if (h) {
      flushBlock()
      const lvl = h[1]!.length
      const rawText = h[2]!.trim()
      const id = slug(rawText)
      const plainText = stripInlineMarkdown(rawText)
      let anchor = ""
      if (lvl === 2 || lvl === 3) {
        headings.push({ id, text: plainText, level: lvl })
        anchor = `<a class="heading-anchor" href="#${escAttr(id)}" aria-label="${escAttr(`${copyCopy.headingAnchorAria}: ${plainText}`)}">${bi("link-45deg")}</a>`
      }
      out.push(`<h${lvl} id="${escAttr(id)}">${inline(rawText, ctx)}${anchor}</h${lvl}>`)
      continue
    }

    // Horizontal rule
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      flushBlock()
      out.push("<hr>")
      continue
    }

    // Tabel GFM: baris header + baris pemisah `| --- |`
    if (line.includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1]!)) {
      flushBlock()
      const headers = splitTableRow(line)
      const aligns = parseAlignments(lines[i + 1]!)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && lines[i]!.includes("|") && !/^\s*$/.test(lines[i]!)) {
        if (!isTableDivider(lines[i]!)) {
          rows.push(splitTableRow(lines[i]!))
        }
        i++
      }
      i--

      const alignAttr = (idx: number) => (aligns[idx] ? ` style="text-align:${aligns[idx]}"` : "")
      const labels = headers.map((c) => stripInlineMarkdown(c))
      const thead = `<thead role="rowgroup"><tr role="row">${headers
        .map((c, idx) => `<th scope="col" role="columnheader"${alignAttr(idx)}>${inline(c, ctx)}</th>`)
        .join("")}</tr></thead>`
      const tbody = rows.length
        ? `<tbody role="rowgroup">${rows
            .map(
              (r) =>
                `<tr role="row">${headers
                  .map(
                    (_, idx) =>
                      `<td role="cell" data-label="${escAttr(labels[idx] ?? "")}"${alignAttr(idx)}>${inline(r[idx] ?? "", ctx)}</td>`,
                  )
                  .join("")}</tr>`,
            )
            .join("")}</tbody>`
        : ""
      const tableClass = ["table-wrap", headers.length >= 5 ? "table-wrap--wide" : "", rows.length ? "table-wrap--stack" : ""]
        .filter(Boolean)
        .join(" ")
      out.push(`<div class="${tableClass}"><table role="table">${thead}${tbody}</table></div>`)
      continue
    }

    // Unordered / Ordered list (mendukung indentasi bersarang + task list)
    const ul = /^(\s*)[-*+]\s+(.*)$/.exec(line)
    const ol = /^(\s*)\d+[.)]\s+(.*)$/.exec(line)
    if (ul || ol) {
      flushPara()
      const kind: "ul" | "ol" = ul ? "ul" : "ol"
      const rawIndent = (ul ?? ol)![1]!.replace(/\t/g, "  ").length
      const content = (ul ?? ol)![2]!

      if (listStack.length === 0) {
        out.push(`<${kind}>`)
        listStack.push({ kind, indent: rawIndent })
      } else {
        const top = listStack[listStack.length - 1]!
        if (rawIndent > top.indent) {
          out.push(`<${kind}>`)
          listStack.push({ kind, indent: rawIndent })
        } else {
          closeLists(rawIndent)
          if (listStack.length === 0 || listStack[listStack.length - 1]!.kind !== kind) {
            if (listStack.length > 0 && listStack[listStack.length - 1]!.indent === rawIndent) {
              const prev = listStack.pop()!
              out.push(`</${prev.kind}>`)
            }
            out.push(`<${kind}>`)
            listStack.push({ kind, indent: rawIndent })
          }
        }
      }

      const task = /^\[([ xX])\]\s+(.*)$/.exec(content)
      if (task) {
        const checked = task[1]!.toLowerCase() === "x"
        out.push(
          `<li class="task-item"><span class="task-box${checked ? " is-checked" : ""}" aria-hidden="true">${checked ? "✓" : ""}</span><span>${inline(task[2]!, ctx)}</span></li>`,
        )
      } else {
        out.push(`<li>${inline(content, ctx)}</li>`)
      }
      continue
    }

    // Paragraf (baris berurutan digabung)
    closeLists(-1)
    para.push(line.trim())
  }
  flushBlock()
  return { html: out.join("\n"), headings }
}

export function mdToHtml(md: string, ctx: DocLinkContext): string {
  return renderMarkdown(md, ctx).html
}

// ── Parsing SUMMARY.md (taksonomi & urutan dokumentasi) ──────────────────
export interface SummaryEntry {
  title: string
  /** Nama halaman lokal dalam docsDir (tanpa `.md`), atau null jika tautan eksternal/lintas bahasa. */
  localName: string | null
  /** URL tujuan jika bukan dokumen lokal di docsDir saat ini (mis. `../docs/TERMINAL_CONTRACT.md`). */
  href?: string
  /** Penanda bahasa lain untuk tautan lintas-bahasa (mis. `"ID"`). */
  badge?: string
}

export interface SummarySection {
  title: string
  /** True untuk grup spesifikasi internal / FROZEN agar bisa dipisah secara visual dari panduan pengguna. */
  isInternal?: boolean
  items: SummaryEntry[]
}

const INTERNAL_SECTION_RE = /spesifikasi internal|internal specification|frozen/i

export function parseSummary(
  summaryMd: string,
  ctx: { slug: string; repo: string; docsDir: string; lang: Lang },
): SummarySection[] {
  const sections: SummarySection[] = []
  let current: SummarySection | null = null

  for (const rawLine of summaryMd.split(/\r?\n/)) {
    const line = rawLine.trim()
    const sec = /^##\s+(.*)$/.exec(line)
    if (sec) {
      const rawTitle = cleanDocLabel(stripInlineMarkdown(sec[1]!))
      const isInternal = INTERNAL_SECTION_RE.test(rawTitle)
      const title = isInternal ? CHROME[ctx.lang].docsCoreSpecsLabel : rawTitle
      current = { title, isInternal, items: [] }
      sections.push(current)
      continue
    }
    const item = /^[-*+]\s+\[([^\]]+)\]\(([^)\s]+)\)/.exec(line)
    if (!item) continue
    const label = cleanDocLabel(stripInlineMarkdown(item[1]!))
    const target = item[2]!.trim()
    if (!/\.md$/i.test(target)) continue

    const baseName = target.split("/").pop()?.toLowerCase() ?? ""
    if (META.has(baseName)) continue

    if (!current) {
      current = { title: CHROME[ctx.lang].docsOtherSection, isInternal: false, items: [] }
      sections.push(current)
    }

    const joined = posix.normalize(posix.join(ctx.docsDir, target))
    if (joined.startsWith(`${ctx.docsDir}/`)) {
      const localName = joined.slice(ctx.docsDir.length + 1).replace(/\.md$/i, "")
      current.items.push({ title: label, localName })
    } else if (joined.startsWith("docs/")) {
      const targetName = joined.slice("docs/".length).replace(/\.md$/i, "")
      current.items.push({
        title: label,
        localName: null,
        href: `/projects/${ctx.slug}/docs/${targetName}/`,
        badge: "ID",
      })
    } else if (joined.startsWith("docs-en/")) {
      const targetName = joined.slice("docs-en/".length).replace(/\.md$/i, "")
      current.items.push({
        title: label,
        localName: null,
        href: `/en/projects/${ctx.slug}/docs/${targetName}/`,
        badge: "EN",
      })
    }
  }

  return sections.filter((s) => s.items.length > 0)
}

// ── Ambil docs dari repo proyek (git clone shallow) ────────────────────────
export interface DocPage {
  /** Path relatif tanpa ekstensi ("architecture", "guides/setup"). */
  name: string
  /** Nama file sumber di repo (`docs/getting-started.md`) untuk tautan GitHub. */
  sourcePath: string
  /** Judul grup/kategori dari SUMMARY.md (untuk breadcrumb). */
  sectionTitle: string
  /** True bila dokumen berada di grup spesifikasi internal / FROZEN. */
  isInternal?: boolean
  /** Judul ringkas untuk navigasi, `<title>`, dan `<h1>`. */
  title: string
  /** Catatan subjudul bila heading H1 sumber dipotong (mis. changelog di H1). */
  subtitle?: string
  /** Ringkasan prosa polos untuk meta description dan schema TechArticle. */
  description?: string
  /** Tanggal komit git ISO terakhir dari repo sumber (bila tersedia). */
  lastModified?: string
  /** Daftar heading H2/H3 untuk TOC halaman. */
  headings: DocHeading[]
  /** Navigasi berurutan sesuai SUMMARY.md. */
  prev?: { name: string; title: string }
  next?: { name: string; title: string }
  html: string
}

export interface DocOverview {
  title: string
  description?: string
  lastModified?: string
  html: string
  headings: DocHeading[]
  sourcePath: string
}

export interface DocCollection {
  pages: DocPage[]
  sections: SummarySection[]
  overview?: DocOverview
}

/** Pilih heading untuk TOC agar tidak meluap di dokumen sangat panjang (>16 heading → tampilkan H2 saja). */
export function selectTocHeadings(headings: DocHeading[], maxItems = 16): DocHeading[] {
  if (headings.length <= maxItems) return headings
  const h2Only = headings.filter((h) => h.level === 2)
  return h2Only.length >= 2 ? h2Only : headings.slice(0, maxItems)
}

export function hasDocsDir(opts: { repo: string; docsDir: string; cacheDir: string }): boolean {
  const cloneDir = join(opts.cacheDir, opts.repo.replace("/", "--"))
  return existsSync(join(cloneDir, opts.docsDir))
}

function collectDocFiles(dir: string, prefix: string, acc: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name.startsWith(".")) continue
      collectDocFiles(join(dir, entry.name), prefix ? `${prefix}/${entry.name}` : entry.name, acc)
    } else if (/\.md$/i.test(entry.name) && !META.has(entry.name.toLowerCase())) {
      acc.push(prefix ? `${prefix}/${entry.name}` : entry.name)
    }
  }
}

const strictDocs = process.env.DOCS_STRICT === "1"
const pulledThisRun = new Set<string>()

function pull(cloneDir: string, repo: string): boolean {
  const res = Bun.spawnSync(["git", "-C", cloneDir, "pull", "--quiet"], {
    stderr: "pipe",
    timeout: 90_000,
  })
  if (res.exitCode !== 0) {
    const detail = res.stderr?.toString().trim() || `exit ${res.exitCode}`
    const msg = `[docs] git pull gagal untuk ${repo}; memakai cache apa adanya (${detail})`
    if (strictDocs) throw new Error(msg)
    console.warn(msg)
  }
  return res.exitCode === 0
}

function ensureRepo(repo: string, cacheDir: string): string {
  const cloneDir = join(cacheDir, repo.replace("/", "--"))
  if (!existsSync(join(cloneDir, ".git"))) {
    mkdirSync(cacheDir, { recursive: true })
    const res = Bun.spawnSync(
      ["git", "clone", "--depth", "1", "--quiet", `https://github.com/${repo}.git`, cloneDir],
      { stderr: "pipe", timeout: 180_000 },
    )
    if (res.exitCode !== 0) {
      const detail = res.stderr?.toString().trim() || `exit ${res.exitCode}`
      const msg = `[docs] git clone gagal untuk ${repo}; docs dilewati (${detail})`
      if (strictDocs) throw new Error(msg)
      console.warn(msg)
      return cloneDir
    }
    pulledThisRun.add(repo)
    return cloneDir
  }
  if (!pulledThisRun.has(repo)) {
    pull(cloneDir, repo)
    pulledThisRun.add(repo)
  }
  return cloneDir
}

const repoHeadDateCache = new Map<string, string | undefined>()

// Klon docs memakai `--depth 1`, jadi seluruh berkas di repo hanya punya satu
// commit (HEAD). Cukup satu kali spawn git per repo, bukan sekali per halaman.
function getGitLastModified(cloneDir: string): string | undefined {
  if (repoHeadDateCache.has(cloneDir)) return repoHeadDateCache.get(cloneDir)
  try {
    const res = Bun.spawnSync(["git", "-C", cloneDir, "log", "-1", "--format=%cI"], {
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5_000,
    })
    if (res.exitCode !== 0) {
      repoHeadDateCache.set(cloneDir, undefined)
      return undefined
    }
    const iso = res.stdout.toString().trim()
    const valid = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(iso) ? iso : undefined
    repoHeadDateCache.set(cloneDir, valid)
    return valid
  } catch {
    repoHeadDateCache.set(cloneDir, undefined)
    return undefined
  }
}

export async function fetchProjectDocs(opts: {
  repo: string
  slug: string
  docsDir: string
  cacheDir: string
  lang?: Lang
}): Promise<DocCollection> {
  const { repo, slug, docsDir, cacheDir } = opts
  const lang = opts.lang ?? (docsDir === "docs-en" ? "en" : "id")
  const cloneDir = ensureRepo(repo, cacheDir)
  const docsPath = join(cloneDir, docsDir)

  if (!existsSync(join(cloneDir, ".git"))) {
    return { pages: [], sections: [] }
  }
  if (!existsSync(docsPath)) {
    console.warn(`[docs] ${repo} tidak punya direktori ${docsDir}/; docs dilewati`)
    return { pages: [], sections: [] }
  }

  // Ambil pengantar README.md jika ada untuk halaman beranda GitBook docs
  let overview: DocOverview | undefined
  const readmePath = join(docsPath, "README.md")
  if (existsSync(readmePath)) {
    const rawReadme = readFileSync(readmePath, "utf8")
    const titleLine = /^#\s+(.*)$/m.exec(rawReadme)
    const title = titleLine ? cleanDocLabel(summarizeTitle(titleLine[1]!).short) : CHROME[lang].docsOverviewLabel
    const body = titleLine ? rawReadme.replace(/^#\s+.*(?:\r?\n)?/m, "") : rawReadme
    const rendered = renderMarkdown(body, { slug, repo, dir: "", docsDir, lang })
    const sourcePath = `${docsDir}/README.md`
    overview = {
      title,
      description: extractExcerpt(body, 155),
      lastModified: getGitLastModified(cloneDir),
      html: rendered.html,
      headings: rendered.headings,
      sourcePath,
    }
  }

  const rels: string[] = []
  collectDocFiles(docsPath, "", rels)
  rels.sort((a, b) => a.localeCompare(b))

  const summaryPath = join(docsPath, "SUMMARY.md")
  const rawSections = existsSync(summaryPath)
    ? parseSummary(readFileSync(summaryPath, "utf8"), { slug, repo, docsDir, lang })
    : []

  const summaryTitleByName = new Map<string, string>()
  const summarySectionByName = new Map<string, string>()
  const summaryInternalByName = new Map<string, boolean>()
  for (const sec of rawSections) {
    for (const item of sec.items) {
      if (item.localName) {
        summaryTitleByName.set(item.localName, item.title)
        summarySectionByName.set(item.localName, sec.title)
        summaryInternalByName.set(item.localName, Boolean(sec.isInternal))
      }
    }
  }

  const pageMap = new Map<string, DocPage>()
  for (const rel of rels) {
    const name = rel.replace(/\.md$/i, "")
    const dir = name.includes("/") ? name.slice(0, name.lastIndexOf("/")) : ""
    const raw = readFileSync(join(docsPath, rel), "utf8")

    const titleLine = /^#\s+(.*)$/m.exec(raw)
    const rawH1 = titleLine ? stripInlineMarkdown(titleLine[1]!) : name
    const summarized = summarizeTitle(rawH1)
    const summaryLabel = summaryTitleByName.get(name)
    const title = summaryLabel ?? cleanDocLabel(summarized.short)
    const subtitle = rawH1.length > 96 ? summarized.subtitle ?? rawH1 : undefined
    const body = titleLine ? raw.replace(/^#\s+.*(?:\r?\n)?/m, "") : raw
    const sourcePath = `${docsDir}/${rel}`

    const rendered = renderMarkdown(body, { slug, repo, dir, docsDir, lang })
    pageMap.set(name, {
      name,
      sourcePath,
      sectionTitle: summarySectionByName.get(name) ?? CHROME[lang].docsOtherSection,
      isInternal: summaryInternalByName.get(name) ?? false,
      title,
      subtitle,
      description: extractExcerpt(body, 155),
      lastModified: getGitLastModified(cloneDir),
      headings: rendered.headings,
      html: rendered.html,
    })
  }

  const seen = new Set<string>()
  const sections: SummarySection[] = []
  const orderedPages: DocPage[] = []

  for (const sec of rawSections) {
    const items: SummaryEntry[] = []
    for (const item of sec.items) {
      if (item.localName) {
        const page = pageMap.get(item.localName)
        if (!page || seen.has(item.localName)) continue
        seen.add(item.localName)
        orderedPages.push(page)
        items.push({ ...item, title: page.title })
      } else if (item.href) {
        items.push(item)
      }
    }
    if (items.length > 0) sections.push({ ...sec, items })
  }

  const extras: SummaryEntry[] = []
  for (const [name, page] of pageMap.entries()) {
    if (seen.has(name)) continue
    seen.add(name)
    orderedPages.push(page)
    extras.push({ title: page.title, localName: name })
  }
  if (extras.length > 0) {
    sections.push({
      title: sections.length > 0 ? CHROME[lang].docsOtherSection : CHROME[lang].docsIndexTitle,
      isInternal: false,
      items: extras,
    })
  }

  for (let i = 0; i < orderedPages.length; i++) {
    const prev = orderedPages[i - 1]
    const next = orderedPages[i + 1]
    if (prev) orderedPages[i]!.prev = { name: prev.name, title: prev.title }
    if (next) orderedPages[i]!.next = { name: next.name, title: next.title }
  }

  return { pages: orderedPages, sections, overview }
}
