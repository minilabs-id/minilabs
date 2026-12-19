import test from "node:test"
import assert from "node:assert/strict"
import {
  extractExcerpt,
  parseSummary,
  renderMarkdown,
  resolveDocLink,
  selectTocHeadings,
  summarizeTitle,
} from "./docs.ts"
import { minifyCss, minifyJs } from "./minify.ts"
import { buildAgentCard } from "./catalog.ts"
import { PROJECTS } from "./projects.ts"
import { bi } from "./icons.ts"
import { renderTextReveal } from "./motion.ts"
import { parseLogoGrid } from "./logo-grid.ts"

const ctx = {
  slug: "minicode",
  repo: "minilabs-id/minicode",
  dir: "",
  docsDir: "docs",
  lang: "id" as const,
}

test("renderMarkdown converts GFM tables into real HTML tables with alignment and code pipes", () => {
  const md = [
    "| Mode | Perilaku | Batas |",
    "| :--- | :---: | ---: |",
    "| `explore` | Baca saja `a|b` | 10 |",
    "| `build` | Tulis \\| eksekusi | 20 |",
  ].join("\n")

  const { html } = renderMarkdown(md, ctx)
  assert.ok(html.includes('<div class="table-wrap table-wrap--stack"><table role="table">'))
  assert.ok(html.includes('<th scope="col" role="columnheader" style="text-align:left">Mode</th>'))
  assert.ok(html.includes('<th scope="col" role="columnheader" style="text-align:center">Perilaku</th>'))
  assert.ok(html.includes('<th scope="col" role="columnheader" style="text-align:right">Batas</th>'))
  assert.ok(html.includes('role="cell" data-label="Mode"'))
  assert.ok(html.includes('role="cell" data-label="Perilaku"'))
  assert.ok(html.includes('role="cell" data-label="Batas"'))
  assert.ok(!html.includes('tabindex="0"'))
  assert.ok(html.includes("<code>a|b</code>"))
  assert.ok(html.includes("Tulis | eksekusi"))
  assert.ok(!html.includes('class="trow"'))
})

test("renderMarkdown marks wide tables for compact no-scroll layout", () => {
  const md = [
    "| A | B | C | D | E |",
    "| --- | --- | --- | --- | --- |",
    "| satu | dua | tiga | empat | lima |",
  ].join("\n")
  const { html } = renderMarkdown(md, ctx)
  assert.ok(html.includes('class="table-wrap table-wrap--wide table-wrap--stack"'))
  assert.ok(html.includes('data-label="E"'))
})

test("renderMarkdown merges consecutive blockquote lines and supports nested + task lists", () => {
  const md = [
    "> Baris pertama kutipan",
    "> masih satu paragraf.",
    ">",
    "> Paragraf kedua kutipan.",
    "",
    "- Induk",
    "  - Anak satu",
    "  - Anak dua",
    "- [x] Selesai",
    "- [ ] Belum",
  ].join("\n")

  const { html } = renderMarkdown(md, ctx)
  assert.equal((html.match(/<blockquote>/g) ?? []).length, 1)
  assert.ok(html.includes("<p>Baris pertama kutipan masih satu paragraf.</p><p>Paragraf kedua kutipan.</p>"))
  assert.equal((html.match(/<ul>/g) ?? []).length, 2)
  assert.ok(html.includes('class="task-item"'))
  assert.ok(html.includes('class="task-box is-checked"'))
})

test("resolveDocLink blocks dangerous URL schemes and resolves docs & README links", () => {
  assert.equal(resolveDocLink("javascript:alert(1)", ctx, "link"), null)
  assert.equal(resolveDocLink("java\tscript:alert(1)", ctx, "link"), null)
  assert.equal(resolveDocLink("data:text/html,<script>alert(1)</script>", ctx, "link"), null)
  assert.equal(resolveDocLink("data:image/svg+xml,<svg/>", ctx, "image"), null)
  assert.equal(resolveDocLink("vbscript:msgbox(1)", ctx, "link"), null)

  assert.equal(resolveDocLink("https://minilabs.id/", ctx, "link"), "https://minilabs.id/")
  assert.equal(resolveDocLink("mailto:hi@minilabs.id", ctx, "link"), "mailto:hi@minilabs.id")
  assert.equal(resolveDocLink("cli.md#flags", ctx, "link"), "/projects/minicode/docs/cli/#flags")
  assert.equal(resolveDocLink("README.md", ctx, "link"), "/projects/minicode/docs/")
  assert.equal(
    resolveDocLink("README.md#start", { ...ctx, docsDir: "docs-en", lang: "en" }, "link"),
    "/en/projects/minicode/docs/#start",
  )
  assert.equal(
    resolveDocLink("../docs/TERMINAL_CONTRACT.md", { ...ctx, docsDir: "docs-en", lang: "en" }, "link"),
    "/projects/minicode/docs/TERMINAL_CONTRACT/",
  )

  const { html } = renderMarkdown("[klik](javascript:alert(1)) dan ![img](data:image/svg+xml,x)", ctx)
  assert.ok(!html.includes("javascript:"))
  assert.ok(!html.includes("data:"))
})

test("renderMarkdown extracts h2/h3 headings with anchor links and adds copy button to code blocks", () => {
  const md = [
    "## Bagian Pertama",
    "Teks biasa.",
    "### Sub `Detail`",
    "```bash",
    "bun add -g minicode-ai",
    "```",
  ].join("\n")

  const { html, headings } = renderMarkdown(md, ctx)
  assert.deepEqual(headings, [
    { id: "bagian-pertama", text: "Bagian Pertama", level: 2 },
    { id: "sub-detail", text: "Sub Detail", level: 3 },
  ])
  assert.ok(html.includes('class="heading-anchor" href="#bagian-pertama"'))
  assert.ok(html.includes('data-copy'))
  assert.ok(html.includes('<span class="codeblock__lang">bash</span>'))
})

test("selectTocHeadings keeps h2+h3 on normal docs and collapses to h2-only on very long docs", () => {
  const short = [
    { id: "a", text: "A", level: 2 as const },
    { id: "a1", text: "A1", level: 3 as const },
    { id: "b", text: "B", level: 2 as const },
  ]
  assert.equal(selectTocHeadings(short, 16).length, 3)

  const long = Array.from({ length: 20 }, (_, i) => ({
    id: `h-${i}`,
    text: `Heading ${i}`,
    level: (i % 3 === 0 ? 2 : 3) as 2 | 3,
  }))
  const collapsed = selectTocHeadings(long, 16)
  assert.ok(collapsed.every((h) => h.level === 2))
  assert.equal(collapsed.length, 7)
})

test("summarizeTitle shortens overly long changelog headings without losing subtitle", () => {
  const longH1 = "Kontrak Terminal MiniCode (TUI fullscreen — " + "v0.51 detail panjang ".repeat(20) + ")"
  const res = summarizeTitle(longH1)
  assert.equal(res.short, "Kontrak Terminal MiniCode")
  assert.ok(res.subtitle && res.subtitle.includes("v0.51"))
})

test("parseSummary reads grouped sections, detects internal specs, and resolves cross-language links", () => {
  const summary = [
    "# Summary",
    "* [Intro](README.md)",
    "## Getting started",
    "* [Install](getting-started.md)",
    "## Internal specifications (FROZEN — Indonesian only)",
    "* [Terminal Contract](../docs/TERMINAL_CONTRACT.md)",
  ].join("\n")

  const sections = parseSummary(summary, {
    slug: "minicode",
    repo: "minilabs-id/minicode",
    docsDir: "docs-en",
    lang: "en",
  })
  assert.equal(sections.length, 2)
  assert.equal(sections[0]!.title, "Getting started")
  assert.equal(sections[0]!.isInternal, false)
  assert.equal(sections[0]!.items[0]!.localName, "getting-started")
  assert.equal(sections[1]!.isInternal, true)
  assert.equal(sections[1]!.title, "Core specs")
  assert.equal(sections[1]!.items[0]!.href, "/projects/minicode/docs/TERMINAL_CONTRACT/")
  assert.equal(sections[1]!.items[0]!.badge, "ID")
})

test("extractExcerpt strips headings, code blocks, tables, and inline markdown into concise summaries", () => {
  const md = [
    "# Config & Provider",
    "<!-- internal comment -->",
    "| Key | Value |",
    "| --- | --- |",
    "| a | b |",
    "```json",
    '{ "ignored": true }',
    "```",
    "Di mana pengaturan **MiniCode** disimpan di workspace Anda.",
    "",
    "Gunakan berkas `.minicode/config.json` untuk menambahkan [provider](providers.md), server MCP, dan opsi sandbox lokal.",
  ].join("\n")

  const excerpt = extractExcerpt(md, 155)
  assert.ok(!excerpt.includes("ignored"))
  assert.ok(!excerpt.includes("internal comment"))
  assert.ok(!excerpt.includes("|"))
  assert.ok(!excerpt.includes("**"))
  assert.ok(!excerpt.includes("[provider]"))
  assert.ok(excerpt.startsWith("Di mana pengaturan MiniCode disimpan di workspace Anda."))
  assert.ok(excerpt.length >= 100 && excerpt.length <= 156)

  const longMd =
    "Ini adalah kalimat pembuka yang menjelaskan arsitektur proyek secara ringkas. " +
    "Bagian kedua ini menambahkan detail tambahan mengenai alur eksekusi, batas izin, dan cara pengujian yang sangat panjang sehingga melebihi batas karakter meta description."
  const capped = extractExcerpt(longMd, 155)
  assert.ok(capped.length <= 156)
  assert.ok(!capped.endsWith(" "))

  assert.equal(extractExcerpt("# Judul saja\n```sh\necho hi\n```"), "")
})

test("minifyCss strips comments and preserves media queries, strings, and calc spacing", () => {
  const css = `
    /* comment */
    @media (min-width: 640px) and (max-width: 1000px) {
      .box { width: calc(100% - 2rem); content: "a : b"; }
    }
  `
  const min = minifyCss(css)
  assert.ok(!min.includes("comment"))
  assert.ok(min.includes("and (max-width:1000px)"))
  assert.ok(min.includes("calc(100% - 2rem)"))
  assert.ok(min.includes('content:"a : b"'))

  const notCss = minifyCss(
    ":focus:not(:focus-visible) { outline: none; } .hero:not([data-shown]) .x { opacity: 0; } @media not(color) { .a { color: red; } }",
  )
  assert.ok(notCss.includes(":focus:not(:focus-visible)"))
  assert.ok(notCss.includes(".hero:not([data-shown]) .x"))
  assert.ok(notCss.includes("not (color)"))
})

test("minifyJs produces compact valid client bundles for app.js and hero.js", async () => {
  const { readFileSync } = await import("node:fs")
  const rawApp = readFileSync("app.js", "utf8")
  const rawHero = readFileSync("hero.js", "utf8")
  const minApp = await minifyJs("app.js")
  const minHero = await minifyJs("hero.js")
  assert.ok(minApp.length > 0 && minApp.length < rawApp.length * 0.65)
  assert.ok(minHero.length > 0 && minHero.length < rawHero.length * 0.65)
  assert.ok(!minApp.includes("offsetWidth"))
  assert.ok(!minHero.includes("offsetWidth"))
})

test("buildAgentCard generates valid local JSON for active agent projects", () => {
  const minicode = PROJECTS.find((p) => p.slug === "minicode")!
  const raw = buildAgentCard(minicode)
  assert.ok(raw)
  const parsed = JSON.parse(raw!)
  assert.equal(parsed.name, "MiniCode")
  assert.equal(parsed.identifier, "urn:air:minilabs.id:agent:minicode")
  assert.ok(Array.isArray(parsed.capabilities) && parsed.capabilities.length > 0)
  assert.equal(parsed.documentationUrl, "https://minilabs.id/en/projects/minicode/docs/")
})

test("bi loads official Bootstrap Icon inline SVGs with decorative accessibility attributes", () => {
  const icon = bi("clipboard")
  assert.ok(icon.startsWith("<svg "))
  assert.ok(icon.includes('aria-hidden="true"'))
  assert.ok(icon.includes('focusable="false"'))
  assert.ok(icon.includes("bi-clipboard"))
  assert.ok(icon.includes("<path"))
})

test("renderTextReveal preserves space-joined screen-reader text and sequential word stagger indices", () => {
  const reveal = renderTextReveal(["Ideas are meant", "to be built."], { staggerMs: 45, durationMs: 620 })
  assert.equal(reveal.srText, "Ideas are meant to be built.")
  assert.ok(reveal.html.includes('<span class="ui-trv__sr">Ideas are meant to be built.</span>'))
  assert.ok(reveal.html.includes('<br />'))
  assert.ok(reveal.html.includes('style="--ui-trv-i:0">Ideas</span>'))
  assert.ok(reveal.html.includes('style="--ui-trv-i:5">built.</span>'))
})

test("parseLogoGrid extracts exact 14x9 logo.svg matrix with 62 active blocks and three Brand DNA tones", () => {
  const grid = parseLogoGrid()
  assert.equal(grid.cols, 14)
  assert.equal(grid.rows, 9)
  assert.equal(grid.cells.length, 126)
  assert.equal(grid.activeCount, 62)
  assert.ok(grid.cells.every((c) => c.col >= 0 && c.col < 14 && c.row >= 0 && c.row < 9))
  assert.equal(grid.cells.filter((c) => c.active).every((c, idx) => c.order === idx), true)
  const zones = new Set(grid.cells.filter((c) => c.active).map((c) => c.zone))
  assert.deepEqual([...zones].sort(), ["bridge", "left", "right"])
  const tones = new Set(grid.cells.filter((c) => c.active).map((c) => c.tone))
  assert.deepEqual([...tones].sort(), ["outline", "soft", "solid"])
  assert.ok(grid.cells.filter((c) => c.zone === "left").every((c) => c.tone === "outline"))
  assert.ok(grid.cells.filter((c) => c.zone === "bridge").every((c) => c.tone === "soft"))
  assert.ok(grid.cells.filter((c) => c.zone === "right").every((c) => c.tone === "solid"))
  assert.ok(grid.cells.every((c) => Math.abs(c.dx) <= 64 && Math.abs(c.dy) <= 52))
})


