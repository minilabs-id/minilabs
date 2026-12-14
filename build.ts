// MiniLabs — SSG minim: hub + halaman detail proyek + dokumentasi gaya GitBook, bilingual (id/en).
// Zero-dependency (node:fs/path). Baca projects.ts + copy.ts → generate site/ secara atomik.
// Dokumentasi dirender dari `docs/` (id) dan `docs-en/` (en) berbasis SUMMARY.md + README.md.
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { dirname, join } from "node:path"
import { PROJECTS, type InstallStep, type Project } from "./projects.ts"
import {
  type DocCollection,
  type DocHeading,
  type DocPage,
  type SummarySection,
  esc,
  escAttr,
  fetchProjectDocs,
  selectTocHeadings,
} from "./docs.ts"
import { CHROME, LANGS, type Lang } from "./copy.ts"
import { minifyCss } from "./minify.ts"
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
const appJsUrl = assetUrl("app.js")
const logoUrl = assetUrl("logo.svg")
const iconIcoUrl = assetUrl("favicon.ico")
const icon48Url = assetUrl("favicon-48x48.png")
const icon192Url = assetUrl("favicon-192x192.png")
const appleTouchUrl = assetUrl("apple-touch-icon.png")

// Dimensi intrinsik logo (dari viewBox) untuk atribut width/height pada <img> (mencegah CLS).
const logoSize = (() => {
  const svg = readFileSync(join(root, "logo.svg"), "utf8")
  const m = /viewBox\s*=\s*["']\s*-?[\d.eE+-]+[\s,]+-?[\d.eE+-]+[\s,]+([\d.eE+-]+)[\s,]+([\d.eE+-]+)/.exec(svg)
  if (!m) return null
  const w = Math.round(Number(m[1]))
  const h = Math.round(Number(m[2]))
  return Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0 ? { w, h } : null
})()

// Stylesheet eksternal diminifikasi & diberi hash konten agar bisa di-cache 1 tahun di Cloudflare.
const rawCss = readFileSync(join(root, "styles.css"), "utf8").replace(
  /\/fonts\/([\w.-]+\.woff2)/g,
  (_, file: string) => fontUrl(file),
)
const minifiedCss = minifyCss(rawCss)
const stylesUrl = `/styles.css?v=${sha10(minifiedCss)}`

// Identitas brand (Bahasa Inggris, sama di semua locale).
const HERO_LINES = ["Ideas are meant", "to be built."]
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

// ── 2. Siapkan direktori staging ────────────────────────────────────────
rmSync(staging, { recursive: true, force: true })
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

function renderCodeBlock(command: string, lang: Lang, codeLang = "sh"): string {
  const t = CHROME[lang]
  return `<div class="codeblock">
    <div class="codeblock__bar">
      <span class="codeblock__lang">${esc(codeLang)}</span>
      <button type="button" class="copy-btn" data-copy data-copied-label="${escAttr(t.copiedBtn)}" aria-label="${escAttr(`${t.copyCommandAria}: ${command}`)}"><span class="copy-btn__icon copy-btn__icon--idle">${bi("clipboard")}</span><span class="copy-btn__icon copy-btn__icon--done">${bi("check2")}</span><span class="copy-btn__text">${esc(t.copyBtn)}</span></button>
    </div>
    <pre><code>${esc(command)}</code></pre>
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

// ── Chrome halaman ──────────────────────────────────────────────────────
function layout(opts: {
  lang: Lang
  rel: string
  title: string
  desc: string
  body: string
  isSite?: boolean
  langHrefOverride?: Partial<Record<Lang, string>>
  noindex?: boolean
}): string {
  const { lang, rel, title, desc, body, isSite = false, langHrefOverride, noindex = false } = opts
  const canon = `${base}${href(lang, rel)}`
  const alts = isSite
    ? LANGS.map(
        (L) =>
          `<link rel="alternate" hreflang="${L.code}" href="${base}${href(L.code, rel)}" />`,
      ).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${base}${href("id", rel)}" />`
    : rel.includes("/docs/")
      ? `<link rel="alternate" hreflang="${lang}" href="${canon}" />\n<link rel="alternate" hreflang="x-default" href="${canon}" />`
      : ""
  const htmlLang = LANGS.find((L) => L.code === lang)?.htmlLang ?? "id"
  const t = CHROME[lang]
  const showLang = isSite || Boolean(langHrefOverride)

  // JSON-LD hanya di beranda (WebSite + Organization dengan logo PNG raster untuk Google Search).
  const jsonLd =
    rel === ""
      ? `<script type="application/ld+json">${JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": `${base}/#org`,
              name: "MiniLabs",
              url: `${base}/`,
              logo: {
                "@type": "ImageObject",
                url: `${base}/favicon-192x192.png`,
                width: 192,
                height: 192,
              },
            },
            {
              "@type": "WebSite",
              "@id": `${base}/#website`,
              url: `${canon}`,
              name: "MiniLabs",
              description: t.homeDesc,
              inLanguage: htmlLang === "en" ? "en" : "id",
              publisher: { "@id": `${base}/#org` },
            },
          ],
        }).replace(/</g, "\\u003c")}</script>`
      : ""

  return `<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escAttr(title)}</title>
<meta name="description" content="${escAttr(desc)}" />
<meta name="robots" content="${noindex ? "noindex,nofollow" : "index,follow"}" />
${noindex ? "" : `<link rel="canonical" href="${canon}" />\n`}${alts}
<link rel="ard" href="${ARD_PATH}" />
<link rel="ai-catalog" href="${AI_CATALOG_PATH}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="MiniLabs" />
<meta property="og:locale" content="${htmlLang === "en" ? "en_US" : "id_ID"}" />
<meta property="og:title" content="${escAttr(title)}" />
<meta property="og:description" content="${escAttr(desc)}" />
${noindex ? "" : `<meta property="og:url" content="${canon}" />\n`}<meta property="og:image" content="${ogImage}" />
<meta property="og:image:alt" content="${escAttr(t.ogImageAlt)}" />
${ogMeta.type ? `<meta property="og:image:type" content="${ogMeta.type}" />\n` : ""}${ogMeta.width ? `<meta property="og:image:width" content="${ogMeta.width}" />\n` : ""}${ogMeta.height ? `<meta property="og:image:height" content="${ogMeta.height}" />\n` : ""}<meta name="twitter:card" content="${ogFile ? "summary_large_image" : "summary"}" />
<meta name="twitter:title" content="${escAttr(title)}" />
<meta name="twitter:description" content="${escAttr(desc)}" />
<meta name="twitter:image" content="${ogImage}" />
<meta name="twitter:image:alt" content="${escAttr(t.ogImageAlt)}" />
<meta name="theme-color" content="#f6f5f0" />
<link rel="icon" href="${iconIcoUrl}" sizes="any" />
<link rel="icon" type="image/png" sizes="48x48" href="${icon48Url}" />
<link rel="icon" type="image/png" sizes="192x192" href="${icon192Url}" />
<link rel="apple-touch-icon" sizes="180x180" href="${appleTouchUrl}" />
<link rel="preload" href="${fontUrl("inter-latin-standard-normal.woff2")}" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="${stylesUrl}" />
<script>document.documentElement.classList.add("js")</script>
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
</body>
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
      <div class="footer__links-main">
        <a href="${homeUrl(lang)}#${t.anchorProjects}">${esc(t.footerProjects)}</a>
        ${hasFeaturedDocs ? `<a href="${featuredDocsHref}">${esc(t.footerDocs)}</a>` : ""}
        <a class="link-with-icon" href="${ORG}" rel="noopener noreferrer"><span>${esc(t.footerGithub)}</span>${bi("box-arrow-up-right")}</a>
      </div>
      <span class="meta-sep footer__sep" aria-hidden="true">/</span>
      <div class="footer__links-meta">
        <a href="/llms.txt">llms.txt</a>
        <a href="${ARD_PATH}">ARD</a>
      </div>
    </div>
  </div>
</footer>`
}

// ── Seksi Halaman Detail Proyek ─────────────────────────────────────────
function renderCommandSteps(steps: InstallStep[], lang: Lang): string {
  const items = steps
    .filter((s) => Boolean(s.command))
    .map(
      (s) => `
      <li class="step">
        <span class="step__label">${esc(s.label)}</span>
        ${renderCodeBlock(s.command!, lang, s.platform === "windows" ? "powershell" : "sh")}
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
      </div>`,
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

  if (p.status === "planned") {
    rows.push({ label: t.factAvailability, valueHtml: esc(t.factNotReleased) })
  } else {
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
        valueHtml: `<a class="link-with-icon" href="https://github.com/${p.repo}" rel="noopener noreferrer"><span>${esc(p.repo)}</span>${bi("box-arrow-up-right")}</a>`,
      })
    }
  }

  const quickInstallHtml = p.facts?.quickInstall
    ? `<div class="facts-card__install">
        <span class="facts-card__install-label">${esc(t.quickInstallLabel)}</span>
        ${renderCodeBlock(p.facts.quickInstall, lang, "sh")}
      </div>`
    : ""

  return `<aside class="facts-card" aria-label="${escAttr(t.quickFactsTitle)}">
    <h2 class="facts-card__title">${esc(t.quickFactsTitle)}</h2>
    <dl class="facts-list">
      ${rows
        .map((r) => `<div class="facts-list__row"><dt>${esc(r.label)}</dt><dd>${r.valueHtml}</dd></div>`)
        .join("")}
    </dl>
    ${quickInstallHtml}
  </aside>`
}

function detailSections(p: Project, lang: Lang): string {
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
  } else if (c.plannedNote) {
    sections.push({
      id: t.anchorStatus,
      title: t.statusTitle,
      body: `<p class="planned-note">${esc(c.plannedNote)}</p>
        <div class="project__links">
          <a class="btn" href="${href(lang, `projects/${featured.slug}/`)}"><span>${esc(t.tryActiveCta.replace("{name}", featured.name))}</span>${bi("arrow-right")}</a>
          <a class="btn btn--ghost" href="${homeUrl(lang)}#${t.anchorProjects}">${bi("arrow-left")}<span>${esc(t.backToProjects)}</span></a>
          <a class="btn btn--ghost" href="${ORG}" rel="noopener noreferrer"><span>${esc(t.aboutCta)}</span>${bi("box-arrow-up-right")}</a>
        </div>`,
    })
  }

  if (c.highlights && c.highlights.length) {
    const isLive = p.status === "live"
    sections.push({
      id: isLive ? t.anchorCapabilities : t.anchorRoadmap,
      title: isLive ? t.capabilitiesTitle : t.roadmapTitle,
      body: `<ul class="highlights">${c.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`,
    })
  }

  if (p.repo) {
    const starterPages = (col?.pages ?? []).slice(0, 4)
    const starterHtml = starterPages.length
      ? `<div class="starter-docs">
          <h3 class="starter-docs__title">${esc(t.starterDocsTitle)}</h3>
          <div class="starter-docs__grid">
            ${starterPages
              .map(
                (pg) => `<a class="starter-doc-card" href="${docsHref}${pg.name}/">
                  <span class="starter-doc-card__section">${esc(pg.sectionTitle)}</span>
                  <span class="starter-doc-card__title">${esc(pg.title)}</span>
                </a>`,
              )
              .join("")}
          </div>
        </div>`
      : ""

    sections.push({
      id: t.anchorSource,
      title: t.sourceTitle,
      body: `<p class="pblock__intro">${esc(t.sourceIntro.replace("{name}", p.name))}</p>
        ${starterHtml}
        <div class="project__links">
          ${hasDocs ? `<a class="btn" href="${docsHref}">${bi("book")}<span>${esc(t.docsCta)}</span></a>` : ""}
          <a class="btn btn--ghost" href="https://github.com/${p.repo}" rel="noopener noreferrer"><span>${esc(t.githubCta)}</span>${bi("box-arrow-up-right")}</a>
        </div>`,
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

function renderAboutMeta(lang: Lang): string {
  const t = CHROME[lang]
  const liveCount = PROJECTS.filter((p) => p.status === "live").length
  const betaCount = PROJECTS.filter((p) => p.status === "beta").length
  const plannedCount = PROJECTS.filter((p) => p.status === "planned").length
  const parts: string[] = []
  if (liveCount > 0) parts.push(t.aboutMetaLive.replace("{count}", String(liveCount)))
  if (betaCount > 0) parts.push(t.aboutMetaBeta.replace("{count}", String(betaCount)))
  if (plannedCount > 0) parts.push(t.aboutMetaPlanned.replace("{count}", String(plannedCount)))
  const totalPart = t.aboutMetaTotal.replace("{total}", String(PROJECTS.length))
  return parts.length ? `${totalPart}: ${parts.join(", ")}.` : `${totalPart}.`
}

// ── Helper GitBook Dokumentasi (Sidebar + TOC + Prev/Next) ──────────────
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
        ${sec.items
          .map((item) => {
            const url = item.localName ? `/${docsRel}${item.localName}/` : item.href!
            const isActive = Boolean(item.localName && item.localName === activeName)
            const badge = item.badge ? `<span class="doc-lang-tag">${esc(item.badge)}</span>` : ""
            return `<li><a class="gb-nav__link${isActive ? " is-active" : ""}" href="${escAttr(url)}"${isActive ? ' aria-current="page"' : ""}><span>${esc(item.title)}</span>${badge}</a></li>`
          })
          .join("")}
      </ul>`

      if (sec.isInternal) {
        return `<details class="gb-internal-group"${hasActive ? " open" : ""}>
          <summary>${esc(sec.title)}</summary>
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

  const mobileTools = `<div class="gb-mobile-tools">
    <details class="docs-mobile-panel docs-nav-mobile">
      <summary>${esc(t.docsMenuToggle)}</summary>
      <div class="docs-mobile-panel__body">
        <nav aria-label="${escAttr(t.docsNavLabel)}">${sidebarNav}</nav>
      </div>
    </details>
    ${
      hasToc
        ? `<details class="docs-mobile-panel docs-toc-mobile">
            <summary>${esc(t.tocLabel)}</summary>
            <div class="docs-mobile-panel__body">${tocList}</div>
          </details>`
        : ""
    }
  </div>`

  const amendmentsHtml = subtitle
    ? `<details class="doc-amendments">
        <summary>${esc(t.docsAmendmentsSummary)}</summary>
        <p class="doc-amendments__body">${esc(subtitle)}</p>
      </details>`
    : ""

  const githubFooter =
    project.repo && sourcePath
      ? `<div class="doc-meta-footer">
          <a class="inline-link inline-link--muted" href="https://github.com/${project.repo}/blob/HEAD/${escAttr(sourcePath)}" rel="noopener noreferrer"><span>${esc(t.docsViewOnGithub)}</span>${bi("box-arrow-up-right")}</a>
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
        <div class="gb-sidebar__project">${esc(project.name)} · ${esc(t.docsIndexTitle)}</div>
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
  </div>`
}

const urls: string[] = []
const docLinksByLang: Record<Lang, string[]> = { id: [], en: [] }

// ── 3. Beranda (Hub) + Halaman Detail Proyek (id + en) ──────────────────
for (const L of LANGS) {
  const lang = L.code
  const t = CHROME[lang]
  const home = homeUrl(lang)
  const heroTitleLang = lang === "id" ? ' lang="en"' : ""

  const activeProjects = PROJECTS.filter((p) => p.status !== "planned")
  const plannedProjects = PROJECTS.filter((p) => p.status === "planned")

  const heroReveal = renderTextReveal(HERO_LINES, { staggerMs: 45, durationMs: 620 })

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
      const pHasDocs = Boolean(p.repo && DOCS_AVAILABLE.get(p.slug)?.[lang])
      const pHref = href(lang, `projects/${p.slug}/`)
      const pDocsHref = href(lang, `projects/${p.slug}/docs/`)
      return `<article class="project-feature">
        <div class="project-feature__main">
          <div class="project-feature__head">
            <h3 class="project-feature__name"><a href="${pHref}">${esc(p.name)}</a></h3>
            <span class="status status--${p.status}">${esc(statusLabel(lang, p.status))}</span>
          </div>
          <p class="project-feature__tagline">${esc(p.content[lang].tagline)}</p>
          ${renderFactsInline(p)}
        </div>
        <div class="project-feature__aside">
          <a class="btn project-feature__cta" href="${pHref}"><span>${esc(t.viewProjectCta)}</span>${bi("arrow-right")}</a>
          ${pHasDocs ? `<a class="inline-link inline-link--muted project-feature__docs" href="${pDocsHref}">${bi("book")}<span>${esc(t.docsCta)}</span></a>` : ""}
        </div>
      </article>`
    })
    .join("\n")

  const plannedStripHtml = plannedProjects.length
    ? `<div class="planned-block">
        <h3 class="group-kicker">${esc(t.plannedProjectsLabel)}</h3>
        <p class="planned-block__note">${esc(t.plannedProjectsNote)}</p>
        <div class="planned-strip">
          ${plannedProjects
            .map(
              (p) => `<a class="planned-card" href="${href(lang, `projects/${p.slug}/`)}">
                <div class="planned-card__head">
                  <span class="planned-card__name">${esc(p.name)}</span>
                  <span class="status status--${p.status}">${esc(statusLabel(lang, p.status))}</span>
                </div>
                <p class="planned-card__tagline">${esc(p.content[lang].tagline)}</p>
              </a>`,
            )
            .join("\n")}
        </div>
      </div>`
    : ""

  const aboutMeta = esc(renderAboutMeta(lang))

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
        <h1 class="hero-title ui-trv"${heroTitleLang} data-hero-reveal style="${escAttr(heroReveal.styleAttr)}">${heroReveal.html}</h1>
        <p class="hero-sub">${esc(t.heroSub)}</p>
        <div class="hero__cta">
          <a class="btn" href="#${escAttr(t.anchorProjects)}"><span>${esc(t.heroCtaPrimary)}</span>${bi("arrow-down")}</a>
          <a class="btn btn--ghost" href="#${escAttr(t.anchorAbout)}">${bi("layers")}<span>${esc(t.heroCtaSecondary)}</span></a>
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
      <h3 class="group-kicker">${esc(t.activeProjectsLabel)}</h3>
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
        <p>${esc(t.aboutP1)}</p>
        <p>${esc(t.aboutP2)}</p>
      </div>
      <ol class="principles">
        ${t.aboutPrinciples
          .map(
            (pr, idx) => `<li><span class="principle__num">${String(idx + 1).padStart(2, "0")}</span><div class="principle__copy"><strong class="principle__title">${esc(pr.title)}</strong><p class="principle__body">${esc(pr.body)}</p></div></li>`,
          )
          .join("")}
      </ol>
      <div class="about__foot">
        <p class="about__meta">${aboutMeta}</p>
        <a class="btn btn--ghost about__cta" href="${ORG}" rel="noopener noreferrer"><span>${esc(t.aboutCta)}</span>${bi("box-arrow-up-right")}</a>
      </div>
    </div>
  </section>`

  write(
    `${prefix(lang)}index.html`,
    layout({ lang, rel: "", title: t.homeTitle, desc: t.homeDesc, body: hubBody, isSite: true }),
  )
  urls.push(`${base}${href(lang, "")}`)

  // Detail per proyek (aktif & direncanakan)
  for (const [index, p] of PROJECTS.entries()) {
    const c = p.content[lang]
    const rel = `projects/${p.slug}/`
    const hasInstall = Boolean(c.install && c.install.length)
    const hasDocs = Boolean(p.repo && DOCS_AVAILABLE.get(p.slug)?.[lang])

    const heroActions =
      p.status === "planned"
        ? `<div class="project__actions">
            <a class="btn" href="${href(lang, `projects/${featured.slug}/`)}"><span>${esc(t.tryActiveCta.replace("{name}", featured.name))}</span>${bi("arrow-right")}</a>
            <a class="btn btn--ghost" href="${home}#${t.anchorProjects}">${bi("arrow-left")}<span>${esc(t.backToProjects)}</span></a>
          </div>`
        : `<div class="project__actions">
            ${hasInstall ? `<a class="btn" href="#${escAttr(t.anchorInstall)}">${bi("download")}<span>${esc(t.installCta)}</span></a>` : ""}
            ${hasDocs ? `<a class="btn btn--ghost" href="${href(lang, `projects/${p.slug}/docs/`)}">${bi("book")}<span>${esc(t.docsCta)}</span></a>` : ""}
          </div>`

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
      <div class="project-hero-grid">
        <header class="project__hero">
          <div class="meta-row">
            <span>${esc(t.projectEyebrow)} ${String(index + 1).padStart(2, "0")}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="status status--${p.status}">${esc(statusLabel(lang, p.status))}</span>
          </div>
          <h1 class="project__name">${esc(p.name)}</h1>
          <p class="project__tagline">${esc(c.tagline)}</p>
          <p class="project__overview">${esc(c.overview)}</p>
          ${heroActions}
        </header>
        ${renderQuickFactsCard(p, lang)}
      </div>
      ${detailSections(p, lang)}
    </article>`

    write(
      `${prefix(lang)}${rel}index.html`,
      layout({ lang, rel, title: `${p.name} | MiniLabs`, desc: c.tagline, body: detailBody, isSite: true }),
    )
    urls.push(`${base}${href(lang, rel)}`)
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

    // Direktori terstruktur untuk halaman Overview (/docs/)
    const userSections = col.sections.filter((s) => !s.isInternal)
    const internalSections = col.sections.filter((s) => s.isInternal)

    const renderSectionList = (sec: SummarySection, cols = false) =>
      `<ul class="doclist${cols ? " doclist--cols" : ""}">
        ${sec.items
          .map((item) => {
            const url = item.localName ? `/${docsRel}${item.localName}/` : item.href!
            const badge = item.badge ? `<span class="doc-lang-tag">${esc(item.badge)}</span>` : ""
            return `<li><a href="${escAttr(url)}"><span>${esc(item.title)}</span>${badge}</a></li>`
          })
          .join("\n")}
      </ul>`

    const directoryHtml = `<section class="gb-directory" aria-label="${escAttr(t.docsDirectoryTitle)}">
      <h2 class="gb-directory__title">${esc(t.docsDirectoryTitle)}</h2>
      <div class="docgroups">
        ${userSections
          .map(
            (sec) => `<section class="docgroup">
              <h3 class="docgroup__title">${esc(sec.title)}</h3>
              ${renderSectionList(sec)}
            </section>`,
          )
          .join("\n")}
      </div>
      ${internalSections
        .map(
          (sec) => `<section class="docgroup--internal">
            <h3 class="docgroup__title">${esc(sec.title)}</h3>
            <p class="docgroup__note">${esc(t.docsInternalGroupNote)}</p>
            ${renderSectionList(sec, true)}
          </section>`,
        )
        .join("\n")}
    </section>`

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
      extraAfterProse: directoryHtml,
      tocHeadings: selectTocHeadings(col.overview?.headings ?? []),
      sourcePath: col.overview?.sourcePath,
      next: firstPage ? { href: `/${docsRel}${firstPage.name}/`, title: firstPage.title } : undefined,
    })

    write(
      `${docsRel}index.html`,
      layout({
        lang,
        rel: docsPath,
        title: `${p.name}: ${t.docsIndexTitle}`,
        desc: `${t.docsIndexTitle} ${p.name}.`,
        body: overviewBody,
        isSite: hasOtherDocsIndex,
      }),
    )
    urls.push(`${base}/${docsRel}`)

    // Halaman Artikel Dokumentasi
    for (let idx = 0; idx < col.pages.length; idx++) {
      const d: DocPage = col.pages[idx]!
      const rel = `${docsRel}${d.name}/`
      const docPath = `${docsPath}${d.name}/`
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

      write(
        `${rel}index.html`,
        layout({
          lang,
          rel: docPath,
          title: `${d.title} | ${p.name}`,
          desc: `${t.docsIndexTitle} ${p.name}: ${d.title}.`,
          body: docBody,
          isSite: hasOtherLanguagePage,
          langHrefOverride,
        }),
      )
      urls.push(`${base}/${rel}`)
      docLinksByLang[lang].push(`- [${p.name}: ${d.title}](${base}/${rel})`)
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
      <p class="planned-note" data-en-text="${escAttr(ten.notFoundBody)}">${esc(tid.notFoundBody)}</p>
      <div class="project__links">
        <a class="btn" href="/" data-en-href="/en/">${bi("arrow-left")}<span data-en-text="${escAttr(ten.notFoundCta)}">${esc(tid.notFoundCta)}</span></a>
        <a class="btn btn--ghost" href="/en/">English</a>
      </div>
      <section class="not-found__shortcuts">
        <h2 class="group-kicker" data-en-text="${escAttr(ten.notFoundShortcuts)}">${esc(tid.notFoundShortcuts)}</h2>
        <div class="not-found__grid">
          <a class="shortcut-card" href="/" data-en-href="/en/">
            <span class="shortcut-card__title" data-en-text="Home">Beranda</span>
            <span class="shortcut-card__desc" data-en-text="List of MiniLabs projects and experiments.">Daftar proyek dan eksperimen MiniLabs.</span>
          </a>
          <a class="shortcut-card" href="/projects/${featured.slug}/" data-en-href="/en/projects/${featured.slug}/">
            <span class="shortcut-card__title">${esc(featured.name)}</span>
            <span class="shortcut-card__desc" data-en-text="Install the coding agent for terminal and Desktop.">Pasang coding agent untuk terminal dan Desktop.</span>
          </a>
          <a class="shortcut-card" href="/projects/${featured.slug}/docs/" data-en-href="/en/projects/${featured.slug}/docs/">
            <span class="shortcut-card__title" data-en-text="${escAttr(ten.docsIndexTitle)}">${esc(tid.docsIndexTitle)}</span>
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
      noindex: true,
      langHrefOverride: { id: "/", en: "/en/" },
    }),
  )
}

// ── 7. sitemap + robots + llms ──────────────────────────────────────────
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    urls.map((u) => `<url><loc>${u}</loc></url>`).join("") +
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
    ...PROJECTS.map((p) => `- [${p.name}](${base}${href("id", `projects/${p.slug}/`)}): ${p.content.id.tagline}`),
    ...PROJECTS.map((p) => `- [${p.name} (EN)](${base}${href("en", `projects/${p.slug}/`)}): ${p.content.en.tagline}`),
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

// ── 8. Aset statis + styles.css ter-minifikasi ──────────────────────────
write("styles.css", minifiedCss)
for (const f of [
  "app.js",
  "logo.svg",
  "favicon.ico",
  "favicon-48x48.png",
  "favicon-192x192.png",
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
  `[minilabs-build] ${urls.length} halaman + ${entryCount()} entri ARD (${agentCardCount} agent-card) -> site/`,
)
