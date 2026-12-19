// Smoke test + validator output build — zero-dependency (`bun check.ts`).
// Menjalankan build (kecuali `--no-build`), lalu memeriksa: file wajib, stylesheet eksternal,
// manifest ARD/ai-catalog + agent-card.json lokal, struktur HTML (lang, satu <h1>,
// tidak ada nested <nav>, tidak ada skema berbahaya, panjang <title>, tabel HTML docs),
// link internal, dan sitemap.

import { existsSync, readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

const root = import.meta.dir
const site = join(root, "site")
const skipBuild = process.argv.includes("--no-build")

const failures: string[] = []
const fail = (msg: string) => failures.push(msg)

// ── 1. Build ─────────────────────────────────────────────────────────────
if (!skipBuild) {
  const build = Bun.spawnSync(["bun", join(root, "build.ts")], { cwd: root, stdout: "pipe", stderr: "pipe" })
  if (build.exitCode !== 0) {
    console.error(build.stdout?.toString())
    console.error(build.stderr?.toString())
    console.error("[check] build GAGAL")
    process.exit(1)
  }
}

// ── 2. File wajib ────────────────────────────────────────────────────────
const required = [
  "index.html",
  "en/index.html",
  "404.html",
  "sitemap.xml",
  "robots.txt",
  "llms.txt",
  ".nojekyll",
  "styles.css",
  "home.css",
  "project.css",
  "docs.css",
  "app.js",
  "hero.js",
  "logo.svg",
  "favicon.svg",
  "favicon.ico",
  "favicon-48x48.png",
  "favicon-192x192.png",
  "favicon-512x512.png",
  "apple-touch-icon.png",
  "site.webmanifest",
  "fonts/inter-latin-standard-normal.woff2",
  "fonts/inter-latin-ext-standard-normal.woff2",
  "CNAME",
  ".well-known/ard.json",
  ".well-known/ai-catalog.json",
]
for (const f of required) {
  if (!existsSync(join(site, f))) fail(`file wajib hilang: site/${f}`)
}

// Verifikasi CSS eksternal memuat :focus-visible dan scroll-margin-top
if (existsSync(join(site, "styles.css"))) {
  const css = readFileSync(join(site, "styles.css"), "utf8")
  if (!css.includes(":focus-visible")) fail("styles.css: aturan :focus-visible hilang")
  if (!css.includes("scroll-margin-top")) fail("styles.css: scroll-margin-top hilang")
}

// ── 3. Manifest ARD + ai-catalog + agent-card lokal ──────────────────────
const URN = /^urn:air:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$/

function readJson(p: string): any {
  try {
    return JSON.parse(readFileSync(join(site, p), "utf8"))
  } catch (err) {
    fail(`${p}: JSON tidak valid (${(err as Error).message})`)
    return null
  }
}

function checkEntries(label: string, entries: unknown): void {
  if (!Array.isArray(entries) || entries.length === 0) {
    fail(`${label}: "entries" harus array tidak kosong`)
    return
  }
  entries.forEach((raw, i) => {
    if (typeof raw !== "object" || raw === null) return fail(`${label}: entri[${i}] bukan objek`)
    const e = raw as Record<string, unknown>
    if (typeof e.identifier !== "string" || !URN.test(e.identifier)) {
      fail(`${label}: entri[${i}].identifier tidak cocok pola urn:air (: ${String(e.identifier)})`)
    }
    for (const req of ["displayName", "type"]) {
      if (typeof e[req] !== "string" || !(e[req] as string).length) {
        fail(`${label}: entri[${i}].${req} wajib string non-kosong`)
      }
    }
    const hasUrl = typeof e.url === "string"
    const hasData = typeof e.data === "object" && e.data !== null
    if (hasUrl === hasData) fail(`${label}: entri[${i}] harus punya tepat satu dari url/data`)
    if (hasUrl && !/^https?:\/\//.test(e.url as string)) {
      fail(`${label}: entri[${i}].url bukan URL http(s)`)
    }
    // Pastikan entri agent-card+json menunjuk ke berkas JSON lokal yang valid
    if (e.type === "application/agent-card+json" && typeof e.url === "string") {
      if (!e.url.startsWith("https://minilabs.id/") || !e.url.endsWith(".json")) {
        fail(`${label}: entri[${i}] bertipe application/agent-card+json harus menunjuk ke dokumen .json (${e.url})`)
      } else {
        const localRel = e.url.replace("https://minilabs.id/", "")
        if (!existsSync(join(site, localRel))) {
          fail(`${label}: dokumen agent-card hilang di site/${localRel}`)
        } else {
          const card = readJson(localRel)
          if (card && (!card.name || !card.identifier || !Array.isArray(card.capabilities))) {
            fail(`${localRel}: field wajib agent-card (name/identifier/capabilities) tidak lengkap`)
          }
        }
      }
    }
    if (Array.isArray(e.representativeQueries)) {
      const n = (e.representativeQueries as unknown[]).length
      if (n < 2 || n > 5) fail(`${label}: entri[${i}].representativeQueries harus 2–5 (ada ${n})`)
    } else {
      fail(`${label}: entri[${i}].representativeQueries disarankan (min 2)`)
    }
  })
}

// ard.json
{
  const ard = readJson(".well-known/ard.json")
  if (ard) {
    checkEntries("ard.json", ard.entries)
    if (!ard["@context"]) fail("ard.json: @context disarankan (§4.1)")
  }
}
// ai-catalog.json — schema: additionalProperties=false, wajib specVersion "1.0".
{
  const cat = readJson(".well-known/ai-catalog.json")
  if (cat) {
    if (cat.specVersion !== "1.0") fail(`ai-catalog.json: specVersion harus "1.0" (ada ${cat.specVersion})`)
    const allowed = new Set(["specVersion", "host", "entries"])
    for (const k of Object.keys(cat)) {
      if (!allowed.has(k)) fail(`ai-catalog.json: properti "${k}" tidak diizinkan (additionalProperties: false)`)
    }
    if (cat.host && typeof cat.host.displayName !== "string") fail("ai-catalog.json: host.displayName wajib")
    checkEntries("ai-catalog.json", cat.entries)
  }
}

// ── 4. HTML: lang, satu <h1>, hook no-JS, stylesheet eksternal, keamanan ─
function* htmlFiles(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) yield* htmlFiles(full)
    else if (entry.name.endsWith(".html")) yield full
  }
}

function targetExists(urlPath: string): boolean {
  const clean = urlPath.replace(/^\//, "")
  const candidates = clean === "" || clean.endsWith("/") ? [`${clean}index.html`] : [clean, `${clean}/index.html`]
  return candidates.some((c) => existsSync(join(site, c)))
}

let htmlCount = 0
let docTablesCount = 0
const seenLinks = new Set<string>()
for (const file of htmlFiles(site)) {
  htmlCount++
  const rel = file.slice(site.length + 1).replace(/\\/g, "/")
  const html = readFileSync(file, "utf8")

  if (!/<html lang="[a-z-]+"/.test(html)) fail(`${rel}: <html lang> hilang`)
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length
  if (h1 !== 1) fail(`${rel}: harus tepat satu <h1> (ada ${h1})`)
  if (!html.includes('classList.add("js")')) fail(`${rel}: hook no-JS (html.js) hilang`)
  if (!html.includes('rel="ard"')) fail(`${rel}: <link rel="ard"> hilang`)
  const is404 = rel === "404.html" || rel.endsWith("/404.html")
  const isNoindexFollow = html.includes('content="noindex,follow"')
  const isIndexable = !is404 && !isNoindexFollow
  if (!html.includes('name="robots"')) fail(`${rel}: meta robots hilang`)
  if (is404) {
    if (!html.includes('content="noindex,nofollow"')) fail(`${rel}: halaman 404 harus noindex,nofollow`)
    if (html.includes('property="og:image"')) fail(`${rel}: halaman 404 sebaiknya tidak memuat og:image`)
    if (html.includes('property="og:type"')) fail(`${rel}: halaman 404 sebaiknya tidak memuat og:type`)
    if (html.includes('name="twitter:card"')) fail(`${rel}: halaman 404 sebaiknya tidak memuat twitter:card`)
  } else {
    if (!html.includes('property="og:image:alt"')) fail(`${rel}: og:image:alt hilang`)
    if (!html.includes('name="twitter:image:alt"')) fail(`${rel}: twitter:image:alt hilang`)
  }
  if (!/<link rel="stylesheet" href="\/styles\.css\?v=[^"]+"/.test(html)) {
    fail(`${rel}: link stylesheet eksternal /styles.css?v=... hilang`)
  }
  if (rel === "index.html" || rel === "en/index.html") {
    if (!/<link rel="stylesheet" href="\/home\.css\?v=[^"]+"/.test(html)) {
      fail(`${rel}: link stylesheet /home.css?v=... hilang`)
    }
    if (!/<script src="\/hero\.js\?v=[^"]+" defer><\/script>/.test(html)) {
      fail(`${rel}: script /hero.js?v=... hilang`)
    }
  } else {
    if (/\/hero\.js\?v=/.test(html)) {
      fail(`${rel}: halaman non-beranda tidak boleh memuat hero.js`)
    }
    if (rel.includes("/docs/")) {
      if (!/<link rel="stylesheet" href="\/docs\.css\?v=[^"]+"/.test(html)) {
        fail(`${rel}: link stylesheet /docs.css?v=... hilang`)
      }
    } else if (rel.startsWith("projects/") || rel.startsWith("en/projects/")) {
      if (!/<link rel="stylesheet" href="\/project\.css\?v=[^"]+"/.test(html)) {
        fail(`${rel}: link stylesheet /project.css?v=... hilang`)
      }
    }
  }
  // Cegah <nav> bersarang di dalam <nav>
  if (/<nav\b[^>]*>(?:(?!<\/nav>)[\s\S])*<nav\b/i.test(html)) {
    fail(`${rel}: ditemukan elemen <nav> bersarang di dalam <nav>`)
  }
  // Pastikan <title> ringkas (tidak bocor heading ratusan karakter)
  const titleMatch = /<title>([^<]+)<\/title>/.exec(html)
  if (!titleMatch) {
    fail(`${rel}: <title> hilang`)
  } else if (titleMatch[1]!.length > 110) {
    fail(`${rel}: <title> terlalu panjang (${titleMatch[1]!.length} karakter)`)
  }
  if (!html.includes('name="description"')) fail(`${rel}: meta description hilang`)

  // Cegah skema berbahaya pada href/src
  if (/(?:href|src)="(?:\s*(?:javascript|vbscript|data):)/i.test(html)) {
    fail(`${rel}: ditemukan skema URL berbahaya (javascript:/data:/vbscript:)`)
  }

  if (rel.includes("/docs/")) {
    if (!html.includes('class="gb-shell"')) fail(`${rel}: layout GitBook (.gb-shell) hilang`)
    if (!html.includes("data-clone-nav")) fail(`${rel}: target kloning navigasi mobile (data-clone-nav) hilang`)
    if (html.includes('class="trow"')) fail(`${rel}: masih ada tabel diratakan sebagai <p class="trow">`)
    if (html.includes("<table>")) docTablesCount++
    const isDocsIndex = /\/docs\/index\.html$/.test(rel)
    if (!isDocsIndex && !html.includes('property="og:type" content="article"')) {
      fail(`${rel}: halaman artikel dokumentasi harus og:type="article"`)
    }
    if (isDocsIndex && !html.includes('property="og:type" content="website"')) {
      fail(`${rel}: halaman indeks dokumentasi harus og:type="website"`)
    }
  }

  // Pastikan tidak ada hreflang tunggal (self-only) tanpa bahasa pasangan, dan halaman noindex bebas hreflang
  const hreflangMatches = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)"/g)].map((m) => m[1]!)
  if (!isIndexable && hreflangMatches.length > 0) {
    fail(`${rel}: halaman noindex tidak boleh memuat <link rel="alternate" hreflang>`)
  }
  if (hreflangMatches.length > 0 && (!hreflangMatches.includes("id") || !hreflangMatches.includes("en"))) {
    fail(`${rel}: hreflang tidak lengkap/self-only (${hreflangMatches.join(", ")})`)
  }
  if (hreflangMatches.includes("id") && hreflangMatches.includes("en") && !html.includes('property="og:locale:alternate"')) {
    fail(`${rel}: halaman dwibahasa wajib memiliki og:locale:alternate`)
  }

  // Validasi JSON-LD pada halaman indexable dan artikel docs
  const ldMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)
  if (isIndexable) {
    if (!ldMatch) {
      fail(`${rel}: JSON-LD hilang pada halaman indexable`)
    } else {
      try {
        const parsed = JSON.parse(ldMatch[1]!)
        const types = new Set(
          (Array.isArray(parsed["@graph"]) ? parsed["@graph"] : []).map((n: any) => n?.["@type"]),
        )
        if (rel === "index.html" || rel === "en/index.html") {
          if (!types.has("Organization") || !types.has("WebSite")) {
            fail(`${rel}: JSON-LD beranda harus memuat Organization dan WebSite`)
          }
        } else if (rel.includes("/docs/")) {
          if (!types.has("TechArticle") || !types.has("BreadcrumbList")) {
            fail(`${rel}: JSON-LD docs harus memuat TechArticle dan BreadcrumbList`)
          }
        } else if (rel.startsWith("projects/") || rel.startsWith("en/projects/")) {
          if (!types.has("SoftwareApplication") || !types.has("BreadcrumbList")) {
            fail(`${rel}: JSON-LD proyek aktif harus memuat SoftwareApplication dan BreadcrumbList`)
          }
        }
      } catch (err) {
        fail(`${rel}: JSON-LD tidak valid (${(err as Error).message})`)
      }
    }
  }

  for (const m of html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>/g)) {
    if (!/rel="[^"]*\bnoopener\b[^"]*\bnoreferrer\b[^"]*"/.test(m[0]!)) {
      fail(`${rel}: tautan eksternal tanpa rel noopener noreferrer: ${m[1]}`)
    }
  }
  if (!is404 && !html.includes('content="index,follow"') && !html.includes('content="noindex,follow"')) {
    fail(`${rel}: halaman harus menyatakan robots index,follow atau noindex,follow`)
  }
  if (!/rel="icon" type="image\/svg\+xml" href="\/favicon\.svg(\?v=[^"]+)?"/.test(html)) {
    fail(`${rel}: SVG favicon link (versioned) hilang`)
  }
  if (!/href="\/favicon\.ico(\?v=[^"]+)?"/.test(html)) fail(`${rel}: favicon.ico link (versioned) hilang`)
  if (!/href="\/favicon-48x48\.png(\?v=[^"]+)?"/.test(html)) fail(`${rel}: PNG favicon 48x48 link hilang`)
  if (!/href="\/favicon-192x192\.png(\?v=[^"]+)?"/.test(html)) fail(`${rel}: PNG favicon 192x192 link hilang`)
  if (!/sizes="512x512" href="\/favicon-512x512\.png(\?v=[^"]+)?"/.test(html)) {
    fail(`${rel}: PNG favicon 512x512 link hilang`)
  }
  if (!/href="\/apple-touch-icon\.png(\?v=[^"]+)?"/.test(html)) fail(`${rel}: apple-touch-icon link (versioned) hilang`)
  if (!/rel="manifest" href="\/site\.webmanifest"/.test(html)) fail(`${rel}: web manifest link hilang`)
  if (existsSync(join(site, "og.png")) || existsSync(join(site, "og.jpg")) || existsSync(join(site, "og.jpeg")) || existsSync(join(site, "og.webp"))) {
    if (!is404 && !html.includes('property="og:image:width"')) fail(`${rel}: og:image:width hilang`)
    if (!is404 && !html.includes('property="og:image:height"')) fail(`${rel}: og:image:height hilang`)
    if (!is404 && !html.includes('property="og:image:type"')) fail(`${rel}: og:image:type hilang`)
  }

  for (const m of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    const link = m[1]!
    if (!link.startsWith("/") || link.startsWith("//")) continue
    const path = link.split("#")[0]!.split("?")[0]!
    seenLinks.add(path)
    if (!targetExists(path)) fail(`${rel}: link internal rusak → ${link}`)
  }
}

if (docTablesCount === 0) {
  fail("docs: tidak ditemukan satu pun <table> HTML asli di halaman dokumentasi")
}

// ── 5. sitemap + robots ──────────────────────────────────────────────────
{
  const xml = readFileSync(join(site, "sitemap.xml"), "utf8")
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!)
  if (locs.length === 0) fail("sitemap.xml: tidak ada <loc>")
  if (/<lastmod>/.test(xml)) fail("sitemap.xml: <lastmod> build-date membingungkan crawler")
  if (!xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"')) {
    fail("sitemap.xml: namespace xmlns:xhtml hilang")
  }
  if (!xml.includes('<xhtml:link rel="alternate" hreflang="x-default"')) {
    fail("sitemap.xml: alternatif hreflang x-default hilang")
  }
  for (const loc of locs) {
    const p = loc.replace("https://minilabs.id", "")
    if (!targetExists(p || "/")) {
      fail(`sitemap.xml: ${loc} tidak punya halaman`)
    } else {
      const htmlPath = join(site, p ? `${p.replace(/^\//, "")}index.html` : "index.html")
      if (existsSync(htmlPath) && readFileSync(htmlPath, "utf8").includes('content="noindex')) {
        fail(`sitemap.xml: ${loc} memuat halaman noindex`)
      }
    }
  }
}
{
  const robots = readFileSync(join(site, "robots.txt"), "utf8")
  if (!robots.includes("Sitemap: https://minilabs.id/sitemap.xml")) fail("robots.txt: Sitemap hilang")
  for (const line of robots.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    if (!/^(User-agent|Allow|Disallow|Sitemap|Crawl-delay):/i.test(trimmed)) {
      fail(`robots.txt: directive tidak dikenal → ${trimmed}`)
    }
  }
}

// ── Ringkasan ────────────────────────────────────────────────────────────
if (failures.length) {
  console.error(`\n[check] ${failures.length} masalah:`)
  for (const f of failures) console.error("  ✗ " + f)
  process.exit(1)
}
console.log(
  `[check] ok — ${htmlCount} halaman HTML (${docTablesCount} docs bertabel), ${seenLinks.size} link internal unik, styles.css & manifest ARD/agent-card valid.`,
)
