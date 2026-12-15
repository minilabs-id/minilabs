// Manifest discovery ARD (Agentic Resource Discovery) + generator agent-card lokal.
// Menghasilkan dua dokumen yang setara (spesifikasi ARD §5.1):
//   - .well-known/ard.json        → path kanonik ARD (RFC 8615 well-known).
//   - .well-known/ai-catalog.json → path pendahulu (predecessor), untuk konsumen lama.
// Serta dokumen `projects/<slug>/agent-card.json` agar entri bertipe
// `application/agent-card+json` mengarah ke respons JSON valid, bukan HTML.

import { PROJECTS, type Project } from "./projects.ts"

export const SITE_BASE = "https://minilabs.id"
/** Path kanonik manifest ARD (spesifikasi §5.1). */
export const ARD_PATH = "/.well-known/ard.json"
/** Path pendahulu yang masih dihormati konsumen lama (§5.1). */
export const AI_CATALOG_PATH = "/.well-known/ai-catalog.json"
/** Konteks dasar ARD (§4.1). */
export const ARD_CONTEXT = "https://agenticresourcediscovery.org/context/v1"

export const agentCardRelPath = (slug: string): string => `projects/${slug}/agent-card.json`

export interface CatalogEntry {
  "@context"?: string
  identifier: string
  displayName: string
  type: string
  url: string
  description: string
  capabilities?: string[]
  tags?: string[]
  representativeQueries?: string[]
  metadata?: Record<string, string | number | boolean | null>
}

export interface CatalogHost {
  displayName: string
  documentationUrl: string
  logoUrl: string
}

export function catalogHost(): CatalogHost {
  return {
    displayName: "MiniLabs",
    documentationUrl: `${SITE_BASE}/`,
    logoUrl: `${SITE_BASE}/logo.svg`,
  }
}

/** Semua entri yang boleh ditemukan registry. */
export function catalogEntries(): CatalogEntry[] {
  const entries: CatalogEntry[] = [
    {
      identifier: "urn:air:minilabs.id:catalog:labs",
      displayName: "MiniLabs Catalog",
      type: "application/ai-catalog+json",
      url: `${SITE_BASE}${ARD_PATH}`,
      description:
        "Federated catalog for MiniLabs, an independent lab building open source developer tools and experiments.",
      tags: ["minilabs", "laboratory", "experiments", "catalog"],
      representativeQueries: [
        "what software projects MiniLabs builds and documents",
        "find an open source Bun coding agent for the terminal and Desktop",
      ],
    },
  ]

  for (const p of PROJECTS) {
    const d = p.discovery
    if (!d || p.status === "planned") continue
    entries.push({
      identifier: `urn:air:minilabs.id:${d.namespace}:${p.slug}`,
      displayName: p.name,
      type: d.type,
      url: d.url,
      description: p.content.en.tagline,
      capabilities: d.capabilities,
      tags: d.tags,
      representativeQueries: d.representativeQueries,
      metadata: d.metadata,
    })
  }

  return entries
}

function stableStringify(value: unknown): string {
  const json = JSON.stringify(value, null, 2)
  return json
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n")
}

/**
 * Dokumen `agent-card.json` lokal untuk proyek aktif dengan `discovery.type === "application/agent-card+json"`.
 */
export function buildAgentCard(project: Project): string | null {
  const d = project.discovery
  if (!d || project.status === "planned" || d.type !== "application/agent-card+json") return null

  const downloads = (project.content.en.install ?? [])
    .filter((s) => Boolean(s.href && s.hrefLabel))
    .map((s) => ({ label: s.hrefLabel!, url: s.href! }))

  const card = {
    "@context": ARD_CONTEXT,
    schemaVersion: "1.0",
    identifier: `urn:air:minilabs.id:${d.namespace}:${project.slug}`,
    name: project.name,
    description: project.content.en.overview,
    summary: project.content.en.tagline,
    status: project.status,
    url: `${SITE_BASE}/en/projects/${project.slug}/`,
    documentationUrl: `${SITE_BASE}/en/projects/${project.slug}/docs/`,
    ...(project.repo ? { repositoryUrl: `https://github.com/${project.repo}` } : {}),
    provider: {
      name: "MiniLabs",
      url: `${SITE_BASE}/`,
    },
    capabilities: d.capabilities,
    tags: d.tags,
    representativeQueries: d.representativeQueries,
    ...(d.metadata ? { metadata: d.metadata } : {}),
    ...(downloads.length ? { downloads } : {}),
  }

  return stableStringify(card) + "\n"
}

/**
 * `.well-known/ard.json` — manifest ARD (§5.1).
 */
export function buildArdManifest(): string {
  const doc = {
    "@context": ARD_CONTEXT,
    specVersion: "1.0",
    host: catalogHost(),
    entries: catalogEntries().map((e) => ({ "@context": ARD_CONTEXT, ...e })),
  }
  return stableStringify(doc) + "\n"
}

/**
 * `.well-known/ai-catalog.json` — manifest pendahulu (AICatalogManifest).
 */
export function buildAiCatalogManifest(): string {
  const doc = {
    specVersion: "1.0",
    host: catalogHost(),
    entries: catalogEntries(),
  }
  return stableStringify(doc) + "\n"
}

/** Jumlah entri (untuk log build / llms.txt). */
export function entryCount(): number {
  return catalogEntries().length
}
