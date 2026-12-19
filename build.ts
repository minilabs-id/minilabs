// MiniLabs — SSG minim: hub + halaman detail proyek + dokumentasi gaya GitBook, bilingual (id/en).
// Zero-dependency (node:fs/path). Baca projects.ts + copy.ts → generate site/ secara atomik.
// Dokumentasi dirender dari `docs/` (id) dan `docs-en/` (en) berbasis SUMMARY.md + README.md.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { dirname, join } from "node:path"
import { PROJECTS, type InstallStep, type Project } from "./projects.ts"
import {
  type DocCollection,
  type DocHeading,
  type DocPage,
  type SummaryEntry,
  type SummarySection,
  esc,
  escAttr,
  fetchProjectDocs,
  renderCodeBlock,
  selectTocHeadings,
} from "./docs.ts"
import { CHROME, LANGS, type Lang } from "./copy.ts"
import { minifyCss, minifyJs } from "./minify.ts"
import {
  AI_CATALOG_PATH,
  ARD_PATH,
  SITE_BASE as base,
  agentCardRelPath,
  buildAgentCard,
  buildAiCatalogManifest,
  buildArdManifest,
  entryCount,
} from "./catalog.ts"
import { bi, type BootstrapIconName } from "./icons.ts"
import { renderTextReveal } from "./motion.ts"
import { parseLogoGrid } from "./logo-grid.ts"

const root = import.meta.dir
const site = join(root, "site")
const staging = join(root, `.site-staging-${process.pid}-${Date.now()}`)

const sha10 = (buf: string | Buffer): string =>
  createHash("sha256").update(buf).digest("hex").slice(0, 10)

const version = (rel: string): string => sha10(readFileSync(join(root, rel)))
const assetUrl = (rel: string): string => `/${rel}?v=${version(rel)}`
const fontUrl = (file: string): string => assetUrl(`fonts/${file}`)
const logoUrl = assetUrl("logo.svg")
const faviconSvgUrl = assetUrl("favicon.svg")
const iconIcoUrl = assetUrl("favicon.ico")
const icon48Url = assetUrl("favicon-48x48.png")
const icon192Url = assetUrl("favicon-192x192.png")
const icon512Url = assetUrl("favicon-512x512.png")
const appleTouchUrl = assetUrl("apple-touch-icon.png")

function projectIconName(slug: string): BootstrapIconName {
  if (slug === "minicode") return "terminal"
  if (slug === "minibug") return "shield-check"
  if (slug === "minibot") return "cpu"
  if (slug === "miniword") return "file-earmark-text"
  return "terminal"
}

// Dimensi intrinsik logo (dari viewBox) untuk atribut width/height pada <img> (mencegah CLS).
const logoSize = (() => {
  const svg = readFileSync(join(root, "logo.svg"), "utf8")
  const m = /viewBox\s*=\s*["']\s*-?[\d.eE+-]+[\s,]+-?[\d.eE+-]+[\s,]+([\d.eE+-]+)[\s,]+([\d.eE+-]+)/.exec(svg)
  if (!m) return null
  const w = Math.round(Number(m[1]))
  const h = Math.round(Number(m[2]))
  return Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0 ? { w, h } : null
})()

// Stylesheet & skrip eksternal diminifikasi serta diberi hash konten (immutable cache 1 tahun).
const prepareCss = (file: string): { content: string; url: string } => {
  const raw = readFileSync(join(root, file), "utf8").replace(
    /\/fonts\/([\w.-]+\.woff2)/g,
    (_, fontFile: string) => fontUrl(fontFile),
  )
  const content = minifyCss(raw)
  return { content, url: `/${file}?v=${sha10(content)}` }
}

const cssCore = prepareCss("styles.css")
const cssHome = prepareCss("home.css")
const cssProject = prepareCss("project.css")
const cssDocs = prepareCss("docs.css")
const stylesUrl = cssCore.url

const jsCoreContent = await minifyJs(join(root, "app.js"))
const appJsUrl = `/app.js?v=${sha10(jsCoreContent)}`
const jsHeroContent = await minifyJs(join(root, "hero.js"))
const heroJsUrl = `/hero.js?v=${sha10(jsHeroContent)}`

// Identitas brand (tagline footer sama di semua locale; baris hero terlokalisasi di copy.ts).
const FOOTER_TAGLINE = "Exploring ideas. Engineering possibilities."
const ORG = "https://github.com/minilabs-id"
const LOGO_GRID = parseLogoGrid()

function statusLabel(lang: Lang, status: Project["status"]): string {
  const t = CHROME[lang]
  if (status === "live") return t.statusLive
  if (status === "beta") return t.statusBeta
  return t.statusPlanned
}

// og:image butuh raster (banyak platform mengabaikan SVG).
const OG_CANDIDATES = ["og.png", "og.jpg", "og.jpeg", "og.webp"] as const
const ogFile = OG_CANDIDATES.find((f) => existsSync(join(root, f)))
const ogImage = ogFile ? `${base}/${ogFile}?v=${version(ogFile)}` : `${base}${logoUrl}`

function ogImageMeta(file: string | undefined): { type?: string; width?: number; height?: number } {
  if (!file) return {}
  const ext = file.split(".").pop()?.toLowerCase()
  const type =
    ext === "png" ? "image/png" : ext === "jpg" || ext === "jpeg" ? "image/jpeg" : ext === "webp" ? "image/webp" : undefined
  let width: number | undefined
  let height: number | undefined
  try {
    const buf = readFileSync(join(root, file))
    if (ext === "png" && buf.length >= 24 && buf.toString("ascii", 1, 4) === "PNG") {
      width = buf.readUInt32BE(16)
      height = buf.readUInt32BE(20)
    } else if ((ext === "jpg" || ext === "jpeg") && buf.length > 4) {
      let i = 2
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) break
        const marker = buf[i + 1]!
        const len = buf.readUInt16BE(i + 2)
        if (marker >= 0xc0 && marker <= 0xc2 && i + 7 < buf.length) {
          height = buf.readUInt16BE(i + 5)
          width = buf.readUInt16BE(i + 7)
          break
        }
        if (len < 2) break
        i += 2 + len
      }
    }
  } catch {
    // best-effort
  }
  return { type, width, height }
}

const ogMeta = ogImageMeta(ogFile)

const prefix = (l: Lang): string => (l === "en" ? "en/" : "")
const href = (l: Lang, rel: string): string => `/${prefix(l)}${rel}`
const homeUrl = (l: Lang): string => `/${prefix(l)}`

const featured = PROJECTS.find((p) => p.status === "live" && p.repo) ?? PROJECTS[0]!

// ── 1. Fetch docs DULU sebelum menyentuh site/ (mencegah jeda 404) ──────
const DOC_SOURCES: Array<{ lang: Lang; docsDir: string }> = [
  { lang: "id", docsDir: "docs" },
  { lang: "en", docsDir: "docs-en" },
]
const DOCS_AVAILABLE = new Map<string, Partial<Record<Lang, boolean>>>()
const DOC_COLLECTIONS = new Map<string, Partial<Record<Lang, DocCollection>>>()
const DOC_CACHE_DIR = join(root, ".docs-cache")

for (const p of PROJECTS) {
  if (!p.repo) continue
  const availability: Partial<Record<Lang, boolean>> = {}
  const collectionsByLang: Partial<Record<Lang, DocCollection>> = {}
  for (const src of DOC_SOURCES) {
    const col = await fetchProjectDocs({
      repo: p.repo,
      slug: p.slug,
      docsDir: src.docsDir,
      cacheDir: DOC_CACHE_DIR,
      lang: src.lang,
    })
    availability[src.lang] = col.pages.length > 0
    collectionsByLang[src.lang] = col
  }
  DOCS_AVAILABLE.set(p.slug, availability)
  DOC_COLLECTIONS.set(p.slug, collectionsByLang)
}

// ── 2. Bersihkan residu staging lama & siapkan staging baru ─────────────
for (const entry of readdirSync(root)) {
  if (/^\.site-(?:staging|old)-/.test(entry)) {
    rmSync(join(root, entry), { recursive: true, force: true })
  }
}
mkdirSync(staging, { recursive: true })

function write(rel: string, content: string): void {
  const dest = join(staging, rel)
  mkdirSync(dirname(dest), { recursive: true })
  writeFileSync(dest, content, "utf8")
}

// ── Komponen UI Bersama ─────────────────────────────────────────────────
function renderBreadcrumb(items: Array<{ label: string; href?: string }>, lang: Lang): string {
  const t = CHROME[lang]
  return `<nav class="breadcrumb" aria-label="${escAttr(t.breadcrumbLabel)}">
    <ol class="breadcrumb__list">
      ${items
        .map((item, idx) => {
          const isLast = idx === items.length - 1
          if (item.href && !isLast) {
            return `<li><a href="${escAttr(item.href)}">${esc(item.label)}</a></li>`
          }
          return `<li><span class="breadcrumb__current"${isLast ? ' aria-current="page"' : ""}>${esc(item.label)}</span></li>`
        })
        .join("")}
    </ol>
  </nav>`
}

function renderStarterDocCards(pages: DocPage[], docsHref: string, gridClass = "starter-docs__grid"): string {
  if (!pages.length) return ""
  return `<div class="${gridClass}">
    ${pages
      .map(
        (pg) => `<a class="starter-doc-card" href="${escAttr(`${docsHref}${pg.name}/`)}">
          <span class="starter-doc-card__section">${esc(pg.sectionTitle)}</span>
          <span class="starter-doc-card__title">${esc(pg.title)}</span>
        </a>`,
      )
      .join("")}
  </div>`
}

function renderFactsInline(p: Project): string {
  if (!p.facts) return ""
  const items = [p.facts.surface, p.facts.runtime, p.facts.license].filter(Boolean) as string[]
  if (!items.length) return ""
  return `<div class="meta-row">${items
    .map((item) => `<span>${esc(item)}</span>`)
    .join('<span class="meta-sep" aria-hidden="true">·</span>')}</div>`
}

type RobotsDirective = "index,follow" | "noindex,follow" | "noindex,nofollow"

interface SitemapEntry {
  loc: string
  bilingualRel?: string
}

function buildBreadcrumbLd(items: Array<{ name: string; item?: string }>): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: entry.name,
      ...(entry.item ? { item: entry.item } : {}),
    })),
  }
}

function buildDocPageTitle(d: DocPage, p: Project, lang: Lang): string {
  const t = CHROME[lang]
  const suffix = t.docsTitleSuffix.replace("{name}", p.name)
  const candidateWithSection = `${d.title}: ${d.sectionTitle} | ${suffix}`
  const includeSection =
    !d.isInternal &&
    d.title.length < 18 &&
    !d.title.includes(":") &&
    !d.sectionTitle.toLowerCase().includes(p.name.toLowerCase()) &&
    candidateWithSection.length <= 62
  return includeSection ? candidateWithSection : `${d.title} | ${suffix}`
}

function pickDocDescription(rawExcerpt: string | undefined, fallback: string): string {
  const clean = rawExcerpt?.trim() ?? ""
  return clean.length >= 70 ? clean : fallback
}

// ── Chrome halaman ──────────────────────────────────────────────────────
function layout(opts: {
  lang: Lang
  rel: string
  title: string
  desc: string
  body: string
  routeCss?: string
  includeHeroJs?: boolean
  isSite?: boolean
  langHrefOverride?: Partial<Record<Lang, string>>
  robots?: RobotsDirective
  ogType?: "website" | "article"
  isErrorPage?: boolean
  jsonLdGraph?: Array<Record<string, unknown>>
}): string {
  const {
    lang,
    rel,
    title,
    desc,
    body,
    routeCss,
    includeHeroJs = false,
    isSite = false,
    langHrefOverride,
    robots = "index,follow",
    ogType = "website",
    isErrorPage = false,
    jsonLdGraph,
  } = opts
  const isNoindex = robots.startsWith("noindex")
  const emitHreflang = isSite && !isNoindex
  const canon = `${base}${href(lang, rel)}`
  const alts = emitHreflang
    ? LANGS.map(
        (L) =>
          `<link rel="alternate" hreflang="${L.code}" href="${base}${href(L.code, rel)}" />`,
      ).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${base}${href("id", rel)}" />`
    : ""
  const htmlLang = LANGS.find((L) => L.code === lang)?.htmlLang ?? "id"
  const ogLocale = htmlLang === "en" ? "en_US" : "id_ID"
  const ogLocaleAlt = htmlLang === "en" ? "id_ID" : "en_US"
  const t = CHROME[lang]
  const showLang = isSite || Boolean(langHrefOverride)

  // JSON-LD: WebSite + Organization di beranda, atau @graph khusus per halaman (SoftwareApplication / TechArticle / BreadcrumbList).
  const graph =
    jsonLdGraph && jsonLdGraph.length > 0
      ? jsonLdGraph
      : rel === ""
        ? [
            {
              "@type": "Organization",
              "@id": `${base}/#org`,
              name: "MiniLabs",
              url: `${base}/`,
              description: t.homeDesc,
              sameAs: [ORG],
              logo: {
                "@type": "ImageObject",
                url: `${base}/favicon-512x512.png`,
                width: 512,
                height: 512,
              },
            },
            {
              "@type": "WebSite",
              "@id": `${base}/#website`,
              url: canon,
              name: "MiniLabs",
              description: t.homeDesc,
              inLanguage: htmlLang === "en" ? "en" : "id",
              publisher: { "@id": `${base}/#org` },
            },
          ]
        : []

  const jsonLd =
    graph.length > 0
      ? `<script type="application/ld+json">${JSON.stringify({
          "@context": "https://schema.org",
          "@graph": graph,
        }).replace(/</g, "\\u003c")}</script>`
      : ""

  const socialMeta = isErrorPage
    ? `<meta property="og:site_name" content="MiniLabs" />
<meta property="og:locale" content="${ogLocale}" />
<meta property="og:title" content="${escAttr(title)}" />
<meta property="og:description" content="${escAttr(desc)}" />`
    : `<meta property="og:type" content="${ogType}" />
<meta property="og:site_name" content="MiniLabs" />
<meta property="og:locale" content="${ogLocale}" />
${emitHreflang ? `<meta property="og:locale:alternate" content="${ogLocaleAlt}" />\n` : ""}<meta property="og:title" content="${escAttr(title)}" />
<meta property="og:description" content="${escAttr(desc)}" />
${isNoindex ? "" : `<meta property="og:url" content="${canon}" />\n`}<meta property="og:image" content="${ogImage}" />
<meta property="og:image:alt" content="${escAttr(t.ogImageAlt)}" />
${ogMeta.type ? `<meta property="og:image:type" content="${ogMeta.type}" />\n` : ""}${ogMeta.width ? `<meta property="og:image:width" content="${ogMeta.width}" />\n` : ""}${ogMeta.height ? `<meta property="og:image:height" content="${ogMeta.height}" />\n` : ""}<meta name="twitter:card" content="${ogFile ? "summary_large_image" : "summary"}" />
<meta name="twitter:title" content="${escAttr(title)}" />
<meta name="twitter:description" content="${escAttr(desc)}" />
<meta name="twitter:image" content="${ogImage}" />
<meta name="twitter:image:alt" content="${escAttr(t.ogImageAlt)}" />`

  return `<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${escAttr(title)}</title>
<meta name="description" content="${escAttr(desc)}" />
<meta name="robots" content="${robots}" />
${isNoindex ? "" : `<link rel="canonical" href="${canon}" />\n`}${alts ? `${alts}\n` : ""}<link rel="ard" href="${ARD_PATH}" />
<link rel="ai-catalog" href="${AI_CATALOG_PATH}" />
${socialMeta}
<meta name="theme-color" content="#f6f5f0" />
<link rel="icon" href="${iconIcoUrl}" sizes="any" />
<link rel="icon" type="image/svg+xml" href="${faviconSvgUrl}" />
<link rel="icon" type="image/png" sizes="48x48" href="${icon48Url}" />
<link rel="icon" type="image/png" sizes="192x192" href="${icon192Url}" />
<link rel="icon" type="image/png" sizes="512x512" href="${icon512Url}" />
<link rel="apple-touch-icon" sizes="180x180" href="${appleTouchUrl}" />
<link rel="manifest" href="/site.webmanifest" />
<link rel="preload" href="${fontUrl("inter-latin-standard-normal.woff2")}" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="${stylesUrl}" />
${routeCss ? `<link rel="stylesheet" href="${routeCss}" />\n` : ""}<script>document.documentElement.classList.add("js")</script>
${jsonLd}
</head>
<body>
<a class="skip-link" href="#main">${esc(t.skipLink)}</a>
<div id="copy-status" class="sr-only" aria-live="polite" aria-atomic="true"></div>
<div class="page">
${header(lang, rel, showLang, langHrefOverride)}
<main id="main">${body}</main>
${footer(lang)}
</div>
<script src="${appJsUrl}" defer></script>
${includeHeroJs ? `<script src="${heroJsUrl}" defer></script>\n` : ""}</body>
</html>`
}

function header(
  lang: Lang,
  rel: string,
  showLang: boolean,
  langHrefOverride?: Partial<Record<Lang, string>>,
): string {
  const t = CHROME[lang]
  const featuredDocsHref = href(lang, `projects/${featured.slug}/docs/`)
  const hasFeaturedDocs = Boolean(featured.repo && DOCS_AVAILABLE.get(featured.slug)?.[lang])
  const isDocsPage = rel.includes("/docs/")
  const isProjectsPage = rel.startsWith("projects/") && !isDocsPage

  // <nav class="lang-switch"> diletakkan sejajar (bukan bersarang di dalam <nav class="nav">)
  const switcher = showLang
    ? `<nav class="lang-switch" aria-label="${escAttr(t.langLabel)}">
        ${LANGS.map((L) => {
          const active = L.code === lang
          const target = langHrefOverride?.[L.code] ?? href(L.code, rel)
          return `<a class="lang${active ? " is-active" : ""}" href="${escAttr(target)}" hreflang="${L.code}"${active ? ' aria-current="page"' : ""}>${L.label}</a>`
        }).join("")}
      </nav>`
    : ""

  return `<header class="site-header${isDocsPage ? " site-header--wide" : ""}">
  <div class="site-header__inner">
    <a class="brand" href="${homeUrl(lang)}" aria-label="${escAttr(t.brandLabel)}">
      <img src="${logoUrl}" alt="MiniLabs" class="logo"${logoSize ? ` width="${logoSize.w}" height="${logoSize.h}"` : ""} />
    </a>
    <div class="header__controls">
      <nav class="nav" aria-label="${escAttr(t.navLabel)}">
        <a href="${homeUrl(lang)}#${t.anchorProjects}"${isProjectsPage ? ' aria-current="page"' : ""}>${esc(t.navProjects)}</a>
        ${hasFeaturedDocs ? `<a href="${featuredDocsHref}"${isDocsPage ? ' aria-current="page"' : ""}>${esc(t.navDocs)}</a>` : ""}
        <a href="${homeUrl(lang)}#${t.anchorAbout}">${esc(t.navAbout)}</a>
      </nav>
      ${switcher}
    </div>
  </div>
</header>`
}

function footer(lang: Lang): string {
  const t = CHROME[lang]
  const taglineLang = lang === "id" ? ' lang="en"' : ""
  const hasFeaturedDocs = Boolean(featured.repo && DOCS_AVAILABLE.get(featured.slug)?.[lang])
  const featuredDocsHref = href(lang, `projects/${featured.slug}/docs/`)
  return `<footer class="site-footer">
  <div class="site-footer__inner">
    <div class="footer__identity">
      <span class="footer__brand">MiniLabs © 2026</span>
      <span class="meta-sep" aria-hidden="true">·</span>
      <span${taglineLang}>${FOOTER_TAGLINE}</span>
    </div>
    <div class="footer__links">
      <a href="${homeUrl(lang)}#${t.anchorProjects}">${esc(t.footerProjects)}</a>
      ${hasFeaturedDocs ? `<a href="${featuredDocsHref}">${esc(t.footerDocs)}</a>` : ""}
      <a class="link-with-icon" href="${ORG}" rel="noopener noreferrer">${bi("github")}<span>${esc(t.footerGithub)}</span></a>
    </div>
  </div>
</footer>`
}

// ── Seksi Halaman Detail Proyek ─────────────────────────────────────────
function renderCommandSteps(steps: InstallStep[], lang: Lang): string {
  const t = CHROME[lang]
  const items = steps
    .filter((s) => Boolean(s.command))
    .map(
      (s) => `
      <li class="step">
        <span class="step__label">${esc(s.label)}</span>
        ${renderCodeBlock(s.command!, lang, s.platform === "windows" ? "powershell" : "sh", `${t.copyCommandAria}: ${s.command!}`)}
      </li>`,
    )
    .join("")
  return items ? `<ol class="steps">${items}</ol>` : ""
}

function renderInstallContent(p: Project, lang: Lang): string {
  const t = CHROME[lang]
  const c = p.content[lang]
  const install = c.install ?? []
  const note = c.installNote ? `<p class="step__note">${esc(c.installNote)}</p>` : ""
  const intro = c.installIntro ?? t.installIntroDefault.replace("{name}", p.name)

  const unixSteps = install.filter((s) => (s.platform === "unix" || s.platform === "all") && s.command)
  const winSteps = install.filter((s) => (s.platform === "windows" || s.platform === "all") && s.command)
  const desktopSteps = install.filter((s) => s.platform === "desktop" && s.href && s.hrefLabel)

  const hasTabbedPlatforms = unixSteps.length > 0 && winSteps.length > 0

  if (!hasTabbedPlatforms) {
    return `<p class="pblock__intro">${esc(intro)}</p>${renderCommandSteps(install, lang)}${note}`
  }

  const tabs: Array<{ id: string; label: string; icon: BootstrapIconName; body: string }> = [
    {
      id: `${p.slug}-tab-unix`,
      label: t.tabUnix,
      icon: "terminal",
      body: renderCommandSteps(unixSteps, lang),
    },
    {
      id: `${p.slug}-tab-windows`,
      label: t.tabWindows,
      icon: "windows",
      body: renderCommandSteps(winSteps, lang),
    },
  ]

  if (desktopSteps.length > 0) {
    const desktopNote = c.installNoteDesktop ? `<p class="step__note">${esc(c.installNoteDesktop)}</p>` : ""
    tabs.push({
      id: `${p.slug}-tab-desktop`,
      label: t.tabDesktop,
      icon: "window",
      body: `<div class="download-grid">
        ${desktopSteps
          .map(
            (step) => `<div class="download-card">
              <span class="download-card__label">${esc(step.label.replace(/:$/, ""))}</span>
              <a class="btn" href="${escAttr(step.href!)}" rel="noopener noreferrer">${bi("download")}<span>${esc(step.hrefLabel!)}</span></a>
            </div>`,
          )
          .join("")}
      </div>${desktopNote}`,
    })
  }

  const tabButtons = tabs
    .map(
      (tab, idx) => `<button type="button" class="tab" role="tab" id="${escAttr(tab.id)}" aria-selected="${idx === 0 ? "true" : "false"}" aria-controls="${escAttr(`${tab.id}-panel`)}" tabindex="${idx === 0 ? "0" : "-1"}">${bi(tab.icon)}<span>${esc(tab.label)}</span></button>`,
    )
    .join("")

  const tabPanels = tabs
    .map(
      (tab, idx) => `<div class="tab-panel" role="tabpanel" id="${escAttr(`${tab.id}-panel`)}" aria-labelledby="${escAttr(tab.id)}"${idx === 0 ? "" : " hidden"}>
        <h3 class="tab-panel__nojs-heading">${bi(tab.icon)}<span>${esc(tab.label)}</span></h3>
        ${tab.body}
      </div>`,
    )
    .join("")

  return `<p class="pblock__intro">${esc(intro)}</p>
    <div class="tabs" data-tabs>
      <div class="tab-list" role="tablist" aria-label="${escAttr(t.installTitle)}">${tabButtons}</div>
      ${tabPanels}
    </div>
    ${note}`
}

function renderQuickFactsCard(p: Project, lang: Lang): string {
  const t = CHROME[lang]
  const col = DOC_COLLECTIONS.get(p.slug)?.[lang]
  const docsCount = col?.pages.length ?? 0
  const docsHref = href(lang, `projects/${p.slug}/docs/`)
  const rows: Array<{ label: string; valueHtml: string }> = [
    {
      label: t.factStatus,
      valueHtml: `<span class="status status--${p.status}">${esc(statusLabel(lang, p.status))}</span>`,
    },
  ]

  if (p.facts?.surface) rows.push({ label: t.factSurface, valueHtml: esc(p.facts.surface) })
  if (p.facts?.runtime) rows.push({ label: t.factRuntime, valueHtml: esc(p.facts.runtime) })
  if (p.facts?.license) rows.push({ label: t.factLicense, valueHtml: esc(p.facts.license) })
  if (docsCount > 0) {
    rows.push({
      label: t.factDocs,
      valueHtml: `<a href="${docsHref}">${esc(t.factDocsCount.replace("{count}", String(docsCount)))}</a>`,
    })
  }
  if (p.repo) {
    rows.push({
      label: t.factRepo,
      valueHtml: `<a class="link-with-icon" href="https://github.com/${p.repo}" rel="noopener noreferrer">${bi("github")}<span>${esc(p.repo)}</span></a>`,
    })
  }

  return `<aside class="facts-card" aria-label="${escAttr(t.quickFactsTitle)}">
    <h2 class="facts-card__title">${esc(t.quickFactsTitle)}</h2>
    <dl class="facts-list">
      ${rows
        .map((r) => `<div class="facts-list__row"><dt>${esc(r.label)}</dt><dd>${r.valueHtml}</dd></div>`)
        .join("")}
    </dl>
  </aside>`
}

function detailSections(p: Project, lang: Lang): string {
  if (p.status === "planned") return ""

  const t = CHROME[lang]
  const c = p.content[lang]
  const col = DOC_COLLECTIONS.get(p.slug)?.[lang]
  const hasDocs = Boolean(p.repo && col && col.pages.length > 0)
  const docsHref = href(lang, `projects/${p.slug}/docs/`)
  const sections: Array<{ id: string; title: string; body: string }> = []

  if (c.install && c.install.length) {
    sections.push({
      id: t.anchorInstall,
      title: t.installTitle,
      body: renderInstallContent(p, lang),
    })
  }

  if (c.highlights && c.highlights.length) {
    sections.push({
      id: t.anchorCapabilities,
      title: t.capabilitiesTitle,
      body: `<ul class="highlights">${c.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`,
    })
  }

  if (hasDocs) {
    const starterPages = (col?.pages ?? []).slice(0, 4)
    sections.push({
      id: t.anchorDocs,
      title: t.starterDocsTitle,
      body: renderStarterDocCards(starterPages, docsHref),
    })
  }

  return sections
    .map(
      (s, i) => `
    <section class="pblock" id="${escAttr(s.id)}">
      <h2 class="pblock__title"><span class="pblock__index">${String(i + 1).padStart(2, "0")}</span>${esc(s.title)}</h2>
      ${s.body}
    </section>`,
    )
    .join("")
}

// ── Helper GitBook Dokumentasi (Sidebar + TOC + Prev/Next) ──────────────
function renderDocNavItem(item: SummaryEntry, docsRel: string, activeName: string): string {
  const url = item.localName ? `/${docsRel}${item.localName}/` : item.href!
  const isActive = Boolean(item.localName && item.localName === activeName)
  const badge = item.badge ? `<span class="doc-lang-tag">${esc(item.badge)}</span>` : ""
  return `<li><a class="gb-nav__link${isActive ? " is-active" : ""}" href="${escAttr(url)}"${isActive ? ' aria-current="page"' : ""}><span>${esc(item.title)}</span>${badge}</a></li>`
}

function renderGitBookNavTree(opts: {
  sections: SummarySection[]
  docsRel: string
  lang: Lang
  activeName: string // "__overview__" untuk halaman /docs/
}): string {
  const { sections, docsRel, lang, activeName } = opts
  const t = CHROME[lang]
  const isOverview = activeName === "__overview__"

  const overviewLink = `<div class="gb-nav__group">
    <ul class="gb-nav__list">
      <li><a class="gb-nav__link${isOverview ? " is-active" : ""}" href="/${docsRel}"${isOverview ? ' aria-current="page"' : ""}><span>${esc(t.docsOverviewLabel)}</span></a></li>
    </ul>
  </div>`

  const groupsHtml = sections
    .map((sec) => {
      const hasActive = sec.items.some((item) => item.localName === activeName)
      const listHtml = `<ul class="gb-nav__list">
        ${sec.items.map((item) => renderDocNavItem(item, docsRel, activeName)).join("")}
      </ul>`

      if (sec.isInternal) {
        return `<details class="gb-internal-group"${hasActive ? " open" : ""}>
          <summary><span class="summary-label">${esc(sec.title)}</span>${bi("chevron-right", "disclosure-chevron")}</summary>
          ${listHtml}
        </details>`
      }

      return `<div class="gb-nav__group">
        <div class="gb-nav__heading">${esc(sec.title)}</div>
        ${listHtml}
      </div>`
    })
    .join("")

  return `<div class="gb-nav">${overviewLink}${groupsHtml}</div>`
}

function renderTocList(headings: DocHeading[]): string {
  return `<ul class="gb-toc__list">
    ${headings
      .map(
        (h) =>
          `<li class="gb-toc__item gb-toc__item--h${h.level}"><a class="gb-toc__link" href="#${escAttr(h.id)}">${esc(h.text)}</a></li>`,
      )
      .join("")}
  </ul>`
}

function renderPager(
  prev: { href: string; title: string } | undefined,
  next: { href: string; title: string } | undefined,
  lang: Lang,
): string {
  if (!prev && !next) return ""
  const t = CHROME[lang]
  const prevHtml = prev
    ? `<a class="doc-pager__link doc-pager__link--prev" href="${escAttr(prev.href)}">
        <span class="doc-pager__label">${bi("arrow-left")}<span>${esc(t.prevDoc)}</span></span>
        <span class="doc-pager__title">${esc(prev.title)}</span>
      </a>`
    : ""
  const nextHtml = next
    ? `<a class="doc-pager__link doc-pager__link--next" href="${escAttr(next.href)}">
        <span class="doc-pager__label"><span>${esc(t.nextDoc)}</span>${bi("arrow-right")}</span>
        <span class="doc-pager__title">${esc(next.title)}</span>
      </a>`
    : ""
  return `<nav class="doc-pager" aria-label="${escAttr(t.docsNavLabel)}">${prevHtml}${nextHtml}</nav>`
}

function renderGitBookShell(opts: {
  project: Project
  lang: Lang
  docsRel: string
  sections: SummarySection[]
  activeName: string
  breadcrumb: Array<{ label: string; href?: string }>
  title: string
  subtitle?: string
  articleHtml: string
  extraAfterProse?: string
  tocHeadings: DocHeading[]
  sourcePath?: string
  prev?: { href: string; title: string }
  next?: { href: string; title: string }
}): string {
  const {
    project,
    lang,
    docsRel,
    sections,
    activeName,
    breadcrumb,
    title,
    subtitle,
    articleHtml,
    extraAfterProse = "",
    tocHeadings,
    sourcePath,
    prev,
    next,
  } = opts
  const t = CHROME[lang]
  const projectHref = href(lang, `projects/${project.slug}/`)
  const sidebarNav = renderGitBookNavTree({ sections, docsRel, lang, activeName })
  const hasToc = tocHeadings.length >= 2
  const tocList = hasToc ? renderTocList(tocHeadings) : ""

  const mobileTools = `<div class="gb-sheet-bar" role="group" aria-label="${escAttr(t.docsNavLabel)}">
    <button type="button" class="gb-sheet-trigger gb-sheet-trigger--nav" data-sheet-open="nav" aria-haspopup="dialog" aria-expanded="false" aria-controls="docs-sheet">${bi("list")}<span>${esc(t.docsMenuShort)}</span></button>
    ${
      hasToc
        ? `<button type="button" class="gb-sheet-trigger gb-sheet-trigger--toc" data-sheet-open="toc" aria-haspopup="dialog" aria-expanded="false" aria-controls="docs-sheet">${bi("list-nested")}<span>${esc(t.tocLabel)}</span></button>`
        : ""
    }
  </div>`

  const sheetFab = `<div class="gb-sheet-fab" data-sheet-fab aria-label="${escAttr(t.docsNavLabel)}" hidden>
    <button type="button" class="gb-sheet-fab__btn gb-sheet-trigger--nav" data-sheet-open="nav" aria-haspopup="dialog" aria-expanded="false" aria-controls="docs-sheet" aria-label="${escAttr(t.docsMenuToggle)}">${bi("list")}</button>
    ${
      hasToc
        ? `<button type="button" class="gb-sheet-fab__btn gb-sheet-trigger--toc" data-sheet-open="toc" aria-haspopup="dialog" aria-expanded="false" aria-controls="docs-sheet" aria-label="${escAttr(t.tocLabel)}">${bi("list-nested")}</button>`
        : ""
    }
  </div>`

  const bottomSheet = `<div class="gb-sheet" id="docs-sheet" hidden>
    <div class="gb-sheet__backdrop" data-sheet-close></div>
    <div class="gb-sheet__panel" role="dialog" aria-modal="true" aria-labelledby="docs-sheet-title" tabindex="-1">
      <div class="gb-sheet__handle" data-sheet-drag aria-hidden="true">
        <span class="gb-sheet__grip"></span>
      </div>
      <div class="gb-sheet__head" data-sheet-drag>
        <span class="gb-sheet__title" id="docs-sheet-title" data-sheet-title>${esc(t.docsMenuToggle)}</span>
        <button type="button" class="gb-sheet__close" data-sheet-close aria-label="${escAttr(t.docsCloseSheet)}">${bi("x-lg")}</button>
      </div>
      <div class="gb-sheet__body">
        <div class="gb-sheet__pane" data-clone-nav data-sheet-pane="nav" data-title="${escAttr(t.docsMenuToggle)}" hidden></div>
        ${hasToc ? `<div class="gb-sheet__pane" data-clone-toc data-sheet-pane="toc" data-title="${escAttr(t.tocLabel)}" hidden></div>` : ""}
      </div>
    </div>
  </div>${sheetFab}`

  const amendmentsHtml = subtitle
    ? `<details class="doc-amendments">
        <summary><span class="summary-label">${bi("clock-history")}<span>${esc(t.docsAmendmentsSummary)}</span></span>${bi("chevron-right", "disclosure-chevron")}</summary>
        <p class="doc-amendments__body">${esc(subtitle)}</p>
      </details>`
    : ""

  const githubFooter =
    project.repo && sourcePath
      ? `<div class="doc-meta-footer">
          <a class="inline-link inline-link--muted" href="https://github.com/${project.repo}/blob/HEAD/${escAttr(sourcePath)}" rel="noopener noreferrer">${bi("github")}<span>${esc(t.docsViewOnGithub)}</span></a>
        </div>`
      : ""

  const desktopToc = hasToc
    ? `<aside class="gb-toc" aria-label="${escAttr(t.tocLabel)}">
        <div class="gb-toc__title">${esc(t.tocLabel)}</div>
        ${tocList}
      </aside>`
    : ""

  return `<div class="gb-shell">
    <aside class="gb-sidebar" aria-label="${escAttr(t.docsNavLabel)}">
      <div class="gb-sidebar__head">
        <a class="gb-sidebar__back" href="${projectHref}">${bi("arrow-left")}<span>${esc(project.name)}</span></a>
      </div>
      <nav aria-label="${escAttr(t.docsNavLabel)}">${sidebarNav}</nav>
    </aside>
    <article class="gb-main">
      ${mobileTools}
      ${renderBreadcrumb(breadcrumb, lang)}
      <h1 class="gb-title">${esc(title)}</h1>
      ${amendmentsHtml}
      ${articleHtml ? `<div class="docs">${articleHtml}</div>` : ""}
      ${extraAfterProse}
      ${githubFooter}
      ${renderPager(prev, next, lang)}
    </article>
    ${desktopToc}
    ${bottomSheet}
  </div>`
}

const sitemapEntries: SitemapEntry[] = []
const docLinksByLang: Record<Lang, string[]> = { id: [], en: [] }

// ── 3. Beranda (Hub) + Halaman Detail Proyek (id + en) ──────────────────
for (const L of LANGS) {
  const lang = L.code
  const t = CHROME[lang]
  const home = homeUrl(lang)

  const activeProjects = PROJECTS.filter((p) => p.status !== "planned")
  const plannedProjects = PROJECTS.filter((p) => p.status === "planned")

  const heroReveal = renderTextReveal(t.heroLines, { staggerMs: 45, durationMs: 620 })

  const U = 40
  const activeCells = LOGO_GRID.cells.filter((cell) => cell.active)
  const heroLogoCells = activeCells
    .map((cell) => {
      const x = cell.col * U
      const y = cell.row * U
      const cx = cell.col * U + U / 2
      const cy = cell.row * U + U / 2
      return `<g class="hl-cell" data-hl-cell data-cx="${cx}" data-cy="${cy}" data-dx="${cell.dx}" data-dy="${cell.dy}"><rect class="hl-block hl-block--${cell.tone}" x="${x}" y="${y}" width="${U}" height="${U}" style="--hl-i:${cell.order};--hl-ex:${cell.dx}px;--hl-ey:${cell.dy}px" /></g>`
    })
    .join("")

  const heroLogoBg = `<div class="hero-logo-bg" aria-hidden="true" data-hero-logo-bg>
    <div class="hero-logo-stage">
      <svg class="hero-logo-svg" viewBox="-80 -80 720 520" shape-rendering="crispEdges">
        <g class="hl-cells">${heroLogoCells}</g>
      </svg>
    </div>
  </div>`

  const activeCardsHtml = activeProjects
    .map((p) => {
      const pHref = href(lang, `projects/${p.slug}/`)
      return `<article class="project-feature">
        <div class="project-feature__main">
          <div class="project-feature__head">
            <h3 class="project-feature__name"><a class="project-feature__link" href="${pHref}">${bi(projectIconName(p.slug), "project-icon")}<span>${esc(p.name)}</span></a></h3>
            <span class="status status--${p.status}">${esc(statusLabel(lang, p.status))}</span>
          </div>
          <p class="project-feature__tagline">${esc(p.content[lang].tagline)}</p>
          ${renderFactsInline(p)}
        </div>
        <div class="project-feature__aside">
          <a class="btn project-feature__cta" href="${pHref}"><span>${esc(t.viewProjectCta)}</span>${bi("arrow-right")}</a>
        </div>
      </article>`
    })
    .join("\n")

  const plannedStripHtml = plannedProjects.length
    ? `<div class="planned-block">
        <h3 class="group-kicker">${esc(t.plannedProjectsLabel)}</h3>
        <div class="planned-strip">
          ${plannedProjects
            .map(
              (p) => `<a class="planned-card" href="${href(lang, `projects/${p.slug}/`)}">
                <span class="planned-card__name">${bi(projectIconName(p.slug), "project-icon")}<span>${esc(p.name)}</span></span>
                <p class="planned-card__tagline">${esc(p.content[lang].tagline)}</p>
              </a>`,
            )
            .join("\n")}
        </div>
      </div>`
    : ""

  const hubBody = `
  <section class="hero ui-gb" id="top" data-hero-reveal>
    <div class="ui-gb-grid" aria-hidden="true">
      <div class="ui-gb-reveal">
        <div class="ui-gb-lines"></div>
      </div>
    </div>
    ${heroLogoBg}
    <div class="hero__inner ui-gb-content">
      <div class="hero__copy">
        <p class="hero__kicker">${esc(t.heroKicker)}</p>
        <h1 class="hero-title ui-trv" data-hero-reveal style="${escAttr(heroReveal.styleAttr)}">${heroReveal.html}</h1>
        <p class="hero-sub">${esc(t.heroSub)}</p>
        <div class="hero__cta">
          <a class="btn" href="#${escAttr(t.anchorProjects)}"><span>${esc(t.heroCtaPrimary)}</span>${bi("arrow-down")}</a>
        </div>
      </div>
    </div>
  </section>
  <section class="section" id="${escAttr(t.anchorProjects)}" aria-label="${escAttr(t.projectsLabel)}">
    <div class="section__aside">
      <span class="section__index">01</span>
      <span class="section__label">${esc(t.projectsLabel)}</span>
    </div>
    <div class="section__body">
      <h2 class="section__title">${esc(t.projectsTitle)}</h2>
      <div class="active-list">${activeCardsHtml}</div>
      ${plannedStripHtml}
    </div>
  </section>
  <section class="section" id="${escAttr(t.anchorAbout)}" aria-label="${escAttr(t.aboutLabel)}">
    <div class="section__aside">
      <span class="section__index">02</span>
      <span class="section__label">${esc(t.aboutLabel)}</span>
    </div>
    <div class="section__body">
      <h2 class="section__title">${esc(t.aboutTitle)}</h2>
      <div class="editorial">
        <p>${esc(t.aboutIntro)}</p>
      </div>
      <ol class="principles">
        ${t.aboutPrinciples
          .map(
            (pr, idx) => `<li><span class="principle__num">${String(idx + 1).padStart(2, "0")}</span><div class="principle__copy"><strong class="principle__title">${esc(pr.title)}</strong><p class="principle__body">${esc(pr.body)}</p></div></li>`,
          )
          .join("")}
      </ol>
      <div class="about__foot">
        <a class="btn btn--ghost about__cta" href="${ORG}" rel="noopener noreferrer">${bi("github")}<span>${esc(t.aboutCta)}</span></a>
      </div>
    </div>
  </section>`

  write(
    `${prefix(lang)}index.html`,
    layout({
      lang,
      rel: "",
      title: t.homeTitle,
      desc: t.homeDesc,
      body: hubBody,
      routeCss: cssHome.url,
      includeHeroJs: true,
      isSite: true,
    }),
  )
  sitemapEntries.push({ loc: `${base}${href(lang, "")}`, bilingualRel: "" })

  // Detail per proyek (aktif & direncanakan)
  for (const [index, p] of PROJECTS.entries()) {
    const c = p.content[lang]
    const rel = `projects/${p.slug}/`
    const hasDocs = Boolean(p.repo && DOCS_AVAILABLE.get(p.slug)?.[lang])
    const isPlanned = p.status === "planned"

    const heroActions = isPlanned
      ? `<div class="project__actions">
          <a class="btn" href="${href(lang, `projects/${featured.slug}/`)}"><span>${esc(t.tryActiveCta.replace("{name}", featured.name))}</span>${bi("arrow-right")}</a>
          <a class="btn btn--ghost" href="${home}#${t.anchorProjects}">${bi("arrow-left")}<span>${esc(t.backToProjects)}</span></a>
        </div>`
      : hasDocs
        ? `<div class="project__actions">
            <a class="btn" href="${href(lang, `projects/${p.slug}/docs/`)}">${bi("book")}<span>${esc(t.docsCta)}</span></a>
          </div>`
        : ""

    const heroMarkup = `<header class="project__hero${isPlanned ? " project__hero--planned" : ""}">
      <div class="meta-row">
        <span>${esc(t.projectEyebrow)} ${String(index + 1).padStart(2, "0")}</span>
        <span class="meta-sep" aria-hidden="true">·</span>
        <span class="status status--${p.status}">${esc(statusLabel(lang, p.status))}</span>
      </div>
      <h1 class="project__name">${esc(p.name)}</h1>
      <p class="project__tagline">${esc(c.tagline)}</p>
      <p class="project__overview">${esc(c.overview)}</p>
      ${heroActions}
    </header>`

    const detailBody = `
    <article class="project">
      ${renderBreadcrumb(
        [
          { label: t.breadcrumbHome, href: home },
          { label: t.navProjects, href: `${home}#${t.anchorProjects}` },
          { label: p.name },
        ],
        lang,
      )}
      ${
        isPlanned
          ? heroMarkup
          : `<div class="project-hero-grid">
              ${heroMarkup}
              ${renderQuickFactsCard(p, lang)}
            </div>`
      }
      ${detailSections(p, lang)}
    </article>`

    const projectTitle = c.seoTitle ?? `${p.name} | MiniLabs`
    const projectDesc = c.seoDescription ?? c.tagline
    const projectCanon = `${base}${href(lang, rel)}`
    const projectLd: Array<Record<string, unknown>> = isPlanned
      ? []
      : [
          {
            "@type": "SoftwareApplication",
            name: p.name,
            description: projectDesc,
            url: projectCanon,
            inLanguage: lang,
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Windows, Linux, macOS",
            isAccessibleForFree: true,
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
            },
            ...(p.facts?.runtime ? { softwareRequirements: p.facts.runtime } : {}),
            ...(p.facts?.license === "MIT" ? { license: "https://opensource.org/licenses/MIT" } : {}),
            ...(p.repo ? { codeRepository: `https://github.com/${p.repo}` } : {}),
            author: { "@id": `${base}/#org` },
            publisher: { "@id": `${base}/#org` },
          },
          buildBreadcrumbLd([
            { name: t.breadcrumbHome, item: `${base}${home}` },
            { name: t.navProjects, item: `${base}${home}#${t.anchorProjects}` },
            { name: p.name, item: projectCanon },
          ]),
        ]

    write(
      `${prefix(lang)}${rel}index.html`,
      layout({
        lang,
        rel,
        title: projectTitle,
        desc: projectDesc,
        body: detailBody,
        routeCss: cssProject.url,
        isSite: true,
        robots: isPlanned ? "noindex,follow" : "index,follow",
        jsonLdGraph: projectLd,
      }),
    )
    if (!isPlanned) {
      sitemapEntries.push({ loc: projectCanon, bilingualRel: rel })
    }
  }
}

// ── 4. Dokumentasi Gaya GitBook (Overview + Seluruh Halaman Artikel) ────
for (const p of PROJECTS) {
  if (!p.repo) continue
  const collectionsByLang = DOC_COLLECTIONS.get(p.slug) ?? {}
  for (const src of DOC_SOURCES) {
    const col = collectionsByLang[src.lang]
    if (!col || col.pages.length === 0) continue

    const lang = src.lang
    const t = CHROME[lang]
    const otherLang: Lang = lang === "id" ? "en" : "id"
    const otherCol = collectionsByLang[otherLang]
    const hasOtherDocsIndex = Boolean(otherCol && otherCol.pages.length > 0)

    const docsRel = `${prefix(lang)}projects/${p.slug}/docs/`
    const docsPath = `projects/${p.slug}/docs/`
    const projectHref = href(lang, `projects/${p.slug}/`)

    const firstPage = col.pages[0]
    const overviewBody = renderGitBookShell({
      project: p,
      lang,
      docsRel,
      sections: col.sections,
      activeName: "__overview__",
      breadcrumb: [
        { label: t.breadcrumbHome, href: homeUrl(lang) },
        { label: p.name, href: projectHref },
        { label: t.docsIndexTitle },
      ],
      title: col.overview?.title ?? `${p.name}: ${t.docsIndexTitle}`,
      articleHtml: col.overview?.html ?? "",
      tocHeadings: selectTocHeadings(col.overview?.headings ?? []),
      sourcePath: col.overview?.sourcePath,
      next: firstPage ? { href: `/${docsRel}${firstPage.name}/`, title: firstPage.title } : undefined,
    })

    const projectContent = p.content[lang]
    const docsIndexTitle = projectContent.docsSeoTitle ?? `${p.name}: ${t.docsIndexTitle} | MiniLabs`
    const docsIndexFallback =
      projectContent.docsSeoDescription ?? t.docsIndexDescFallback.replace("{name}", p.name)
    const docsIndexDesc =
      projectContent.docsSeoDescription ?? pickDocDescription(col.overview?.description, docsIndexFallback)
    const docsIndexCanon = `${base}/${docsRel}`
    const docsIndexLd: Array<Record<string, unknown>> = [
      {
        "@type": "TechArticle",
        headline: col.overview?.title ?? `${p.name}: ${t.docsIndexTitle}`,
        description: docsIndexDesc,
        url: docsIndexCanon,
        inLanguage: lang,
        ...(col.overview?.lastModified ? { dateModified: col.overview.lastModified } : {}),
        isPartOf: { "@id": `${base}/#website` },
        author: { "@id": `${base}/#org` },
        publisher: { "@id": `${base}/#org` },
      },
      buildBreadcrumbLd([
        { name: t.breadcrumbHome, item: `${base}${homeUrl(lang)}` },
        { name: p.name, item: `${base}${projectHref}` },
        { name: t.docsIndexTitle, item: docsIndexCanon },
      ]),
    ]

    write(
      `${docsRel}index.html`,
      layout({
        lang,
        rel: docsPath,
        title: docsIndexTitle,
        desc: docsIndexDesc,
        body: overviewBody,
        routeCss: cssDocs.url,
        isSite: hasOtherDocsIndex,
        jsonLdGraph: docsIndexLd,
      }),
    )
    sitemapEntries.push({
      loc: docsIndexCanon,
      bilingualRel: hasOtherDocsIndex ? docsPath : undefined,
    })

    // Halaman Artikel Dokumentasi
    for (let idx = 0; idx < col.pages.length; idx++) {
      const d: DocPage = col.pages[idx]!
      const rel = `${docsRel}${d.name}/`
      const docPath = `${docsPath}${d.name}/`
      const isInternalDoc = Boolean(d.isInternal)
      const hasOtherLanguagePage = Boolean(otherCol?.pages.some((page) => page.name === d.name))
      const langHrefOverride: Partial<Record<Lang, string>> | undefined =
        !hasOtherLanguagePage && hasOtherDocsIndex
          ? {
              [lang]: `/${rel}`,
              [otherLang]: href(otherLang, `projects/${p.slug}/docs/`),
            }
          : undefined

      const prevLink = d.prev
        ? { href: `/${docsRel}${d.prev.name}/`, title: d.prev.title }
        : idx === 0
          ? { href: `/${docsRel}`, title: t.docsOverviewLabel }
          : undefined
      const nextLink = d.next ? { href: `/${docsRel}${d.next.name}/`, title: d.next.title } : undefined

      const docBody = renderGitBookShell({
        project: p,
        lang,
        docsRel,
        sections: col.sections,
        activeName: d.name,
        breadcrumb: [
          { label: t.breadcrumbHome, href: homeUrl(lang) },
          { label: p.name, href: projectHref },
          { label: t.docsIndexTitle, href: `/${docsRel}` },
          { label: d.sectionTitle },
        ],
        title: d.title,
        subtitle: d.subtitle,
        articleHtml: d.html,
        tocHeadings: selectTocHeadings(d.headings, 16),
        sourcePath: d.sourcePath,
        prev: prevLink,
        next: nextLink,
      })

      const docTitle = buildDocPageTitle(d, p, lang)
      const docDescFallback = t.docsArticleDescFallback
        .replace("{title}", d.title)
        .replace("{section}", d.sectionTitle)
        .replace("{name}", p.name)
      const docDesc = pickDocDescription(d.description, docDescFallback)
      const docCanon = `${base}/${rel}`
      const docLd: Array<Record<string, unknown>> = [
        {
          "@type": "TechArticle",
          headline: d.title,
          description: docDesc,
          url: docCanon,
          inLanguage: lang,
          articleSection: d.sectionTitle,
          ...(d.lastModified ? { dateModified: d.lastModified } : {}),
          isPartOf: { "@id": `${base}/#website` },
          author: { "@id": `${base}/#org` },
          publisher: { "@id": `${base}/#org` },
        },
        buildBreadcrumbLd([
          { name: t.breadcrumbHome, item: `${base}${homeUrl(lang)}` },
          { name: p.name, item: `${base}${projectHref}` },
          { name: t.docsIndexTitle, item: docsIndexCanon },
          { name: d.title, item: docCanon },
        ]),
      ]

      write(
        `${rel}index.html`,
        layout({
          lang,
          rel: docPath,
          title: docTitle,
          desc: docDesc,
          body: docBody,
          routeCss: cssDocs.url,
          isSite: hasOtherLanguagePage,
          langHrefOverride,
          robots: isInternalDoc ? "noindex,follow" : "index,follow",
          ogType: "article",
          jsonLdGraph: docLd,
        }),
      )
      if (!isInternalDoc) {
        sitemapEntries.push({
          loc: docCanon,
          bilingualRel: hasOtherLanguagePage ? docPath : undefined,
        })
        docLinksByLang[lang].push(`- [${p.name}: ${d.title}](${docCanon})`)
      }
    }
  }
}

// ── 5. Manifest discovery ARD + agent-card.json lokal ───────────────────
let agentCardCount = 0
for (const p of PROJECTS) {
  const card = buildAgentCard(p)
  if (card) {
    write(agentCardRelPath(p.slug), card)
    agentCardCount++
  }
}
write(ARD_PATH.replace(/^\//, ""), buildArdManifest())
write(AI_CATALOG_PATH.replace(/^\//, ""), buildAiCatalogManifest())

// ── 6. 404 Dwibahasa dengan Shortcut Cards ──────────────────────────────
{
  const tid = CHROME.id
  const ten = CHROME.en
  const body = `
    <article class="not-found" data-404 data-en-title="${escAttr(ten.notFoundTitle)}">
      <p class="not-found__code">404</p>
      <h1 class="gb-title" data-en-text="${escAttr(ten.notFoundHeading)}">${esc(tid.notFoundHeading)}</h1>
      <p class="not-found__body" data-en-text="${escAttr(ten.notFoundBody)}">${esc(tid.notFoundBody)}</p>
      <div class="project__actions">
        <a class="btn" href="/" data-en-href="/en/">${bi("arrow-left")}<span data-en-text="${escAttr(ten.notFoundCta)}">${esc(tid.notFoundCta)}</span></a>
        <a class="btn btn--ghost" href="/en/">English</a>
      </div>
      <section class="not-found__shortcuts">
        <h2 class="group-kicker" data-en-text="${escAttr(ten.notFoundShortcuts)}">${esc(tid.notFoundShortcuts)}</h2>
        <div class="not-found__grid">
          <a class="shortcut-card" href="/" data-en-href="/en/">
            <span class="shortcut-card__title">${bi("house")}<span data-en-text="Home">Beranda</span></span>
            <span class="shortcut-card__desc" data-en-text="List of MiniLabs projects and experiments.">Daftar proyek dan eksperimen MiniLabs.</span>
          </a>
          <a class="shortcut-card" href="/projects/${featured.slug}/" data-en-href="/en/projects/${featured.slug}/">
            <span class="shortcut-card__title">${bi(projectIconName(featured.slug))}<span>${esc(featured.name)}</span></span>
            <span class="shortcut-card__desc" data-en-text="Install the coding agent for terminal and Desktop.">Pasang coding agent untuk terminal dan Desktop.</span>
          </a>
          <a class="shortcut-card" href="/projects/${featured.slug}/docs/" data-en-href="/en/projects/${featured.slug}/docs/">
            <span class="shortcut-card__title">${bi("book")}<span data-en-text="${escAttr(ten.docsIndexTitle)}">${esc(tid.docsIndexTitle)}</span></span>
            <span class="shortcut-card__desc" data-en-text="Installation, CLI, permission, and architecture guides.">Panduan instalasi, CLI, izin, dan arsitektur.</span>
          </a>
        </div>
      </section>
    </article>`
  write(
    "404.html",
    layout({
      lang: "id",
      rel: "404.html",
      title: tid.notFoundTitle,
      desc: tid.notFoundBody,
      body,
      robots: "noindex,nofollow",
      isErrorPage: true,
      langHrefOverride: { id: "/", en: "/en/" },
    }),
  )
}

// ── 7. sitemap + robots + llms ──────────────────────────────────────────
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">` +
    sitemapEntries
      .map((entry) => {
        const links =
          entry.bilingualRel !== undefined
            ? LANGS.map(
                (L) =>
                  `<xhtml:link rel="alternate" hreflang="${L.code}" href="${base}${href(L.code, entry.bilingualRel!)}" />`,
              ).join("") +
              `<xhtml:link rel="alternate" hreflang="x-default" href="${base}${href("id", entry.bilingualRel)}" />`
            : ""
        return `<url><loc>${entry.loc}</loc>${links}</url>`
      })
      .join("") +
    `</urlset>`,
)
write(
  "robots.txt",
  `User-agent: *\nAllow: /\n\n# ARD (Agentic Resource Discovery) manifest (referenced from each page's <link rel="ard">).\n# ${base}${ARD_PATH}\n\nSitemap: ${base}/sitemap.xml\n`,
)
write(
  "llms.txt",
  [
    "# MiniLabs",
    "",
    "> An independent laboratory for experiments in making things.",
    "",
    "## Projects",
    ...PROJECTS.filter((p) => p.status !== "planned").map(
      (p) => `- [${p.name}](${base}${href("id", `projects/${p.slug}/`)}): ${p.content.id.tagline}`,
    ),
    ...PROJECTS.filter((p) => p.status !== "planned").map(
      (p) => `- [${p.name} (EN)](${base}${href("en", `projects/${p.slug}/`)}): ${p.content.en.tagline}`,
    ),
    ...(docLinksByLang.id.length ? ["", "## Documentation (Indonesian)", ...docLinksByLang.id] : []),
    ...(docLinksByLang.en.length ? ["", "## Documentation (English)", ...docLinksByLang.en] : []),
    "",
    "## Discovery",
    `- [ARD manifest](${base}${ARD_PATH})`,
    `- [AI catalog](${base}${AI_CATALOG_PATH})`,
    ...PROJECTS.filter((p) => p.discovery?.type === "application/agent-card+json" && p.status !== "planned").map(
      (p) => `- [${p.name} Agent Card](${base}/${agentCardRelPath(p.slug)})`,
    ),
    "",
  ].join("\n"),
)

// ── 8. Aset statis + CSS/JS ter-minifikasi ──────────────────────────────
write("styles.css", cssCore.content)
write("home.css", cssHome.content)
write("project.css", cssProject.content)
write("docs.css", cssDocs.content)
write("app.js", jsCoreContent)
write("hero.js", jsHeroContent)
write(
  "site.webmanifest",
  JSON.stringify(
    {
      name: "MiniLabs",
      short_name: "MiniLabs",
      description: CHROME.id.homeDesc,
      start_url: "/",
      display: "standalone",
      background_color: "#f6f5f0",
      theme_color: "#f6f5f0",
      icons: [
        { src: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
        { src: "/favicon-512x512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    null,
    2,
  ),
)
for (const f of [
  "logo.svg",
  "favicon.svg",
  "favicon.ico",
  "favicon-48x48.png",
  "favicon-192x192.png",
  "favicon-512x512.png",
  "apple-touch-icon.png",
  "CNAME",
  ...(ogFile ? [ogFile] : []),
]) {
  cpSync(join(root, f), join(staging, f))
}
cpSync(join(root, "fonts"), join(staging, "fonts"), { recursive: true })
write(".nojekyll", "")

// ── 9. Swap atomik staging → site/ ──────────────────────────────────────
const backup = join(root, `.site-old-${process.pid}-${Date.now()}`)
try {
  if (existsSync(site)) renameSync(site, backup)
  renameSync(staging, site)
} catch (err) {
  if (!existsSync(site) && existsSync(backup)) renameSync(backup, site)
  rmSync(staging, { recursive: true, force: true })
  throw err
} finally {
  rmSync(backup, { recursive: true, force: true })
}

console.log(
  `[minilabs-build] ${sitemapEntries.length} URL sitemap + ${entryCount()} entri ARD (${agentCardCount} agent-card) -> site/`,
)
