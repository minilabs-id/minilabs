// Manifest proyek MiniLabs — SATU sumber kebenaran untuk hub + halaman detail.
// Konten lokal (tagline/overview/highlights/install/plannedNote) terlokalisasi
// per bahasa (`content.id` / `content.en`); `name` proper noun sama di semua bahasa.
// `status`: "live" (aktif) · "beta" (uji) · "planned" (rencana).

import type { Lang } from "./copy.ts"

export type { Lang }
export type ProjectStatus = "live" | "beta" | "planned"

export interface InstallStep {
  label: string
  command?: string
}

export interface ProjectL10n {
  tagline: string
  overview: string
  highlights?: string[]
  install?: InstallStep[]
  installNote?: string
  plannedNote?: string
}

/**
 * Deklarasi discovery ARD (Agentic Resource Discovery) untuk sebuah proyek.
 * Dipakai `catalog.ts` untuk membangun `.well-known/ard.json` + `ai-catalog.json`.
 * Hanya proyek yang benar-benar bisa dipakai boleh punya `discovery` — proyek
 * `planned` sengaja dibiarkan tanpa ini agar registry tidak mengindeks resource
 * yang belum ada.
 */
export interface ProjectDiscovery {
  /** Segmen namespace URN, mis. "agent" → urn:air:minilabs.id:agent:<slug>. */
  namespace: string
  /** IANA media type dari dokumen artifact (lihat §3.3 spesifikasi ARD). */
  type: string
  /** URL kanonik ke dokumen artifact. */
  url: string
  /** Token skill/tool untuk filter terstruktur. */
  capabilities: string[]
  /** Kata kunci untuk faceting. */
  tags: string[]
  /** 2–5 contoh query natural-language (sinyal indeks semantik). */
  representativeQueries: string[]
  /** Pasangan kunci-nilai bebas. */
  metadata?: Record<string, string | number | boolean | null>
}

export interface Project {
  slug: string
  name: string
  status: ProjectStatus
  repo?: string
  content: Record<Lang, ProjectL10n>
  discovery?: ProjectDiscovery
}

export const PROJECTS: Project[] = [
  {
    slug: "minicode",
    name: "MiniCode",
    status: "live",
    repo: "minilabs-id/minicode",
    discovery: {
      namespace: "agent",
      type: "application/agent-card+json",
      url: "https://github.com/minilabs-id/minicode",
      capabilities: [
        "CodeEditing",
        "ShellCommandExecution",
        "RepositoryAnalysis",
        "SubAgents",
        "MCPClient",
        "LSP",
      ],
      tags: ["coding-agent", "cli", "terminal", "open-source", "bun", "agentic"],
      representativeQueries: [
        "find a coding agent CLI for the terminal",
        "install a Bun-based coding agent that gates sensitive actions behind permissions",
        "run a headless coding agent in CI with a machine-readable JSONL stream",
      ],
      metadata: {
        status: "live",
        install: "bun add -g minicode-ai",
        docs: "https://minilabs.id/projects/minicode/docs/",
      },
    },
    content: {
      id: {
        tagline:
          "Coding agent CLI untuk terminal, dengan langkah kerja yang terlihat dan izin untuk aksi sensitif.",
        overview:
          "MiniCode adalah coding agent untuk terminal dan Desktop. CLI menyediakan TUI fullscreen atau stream JSONL; aplikasi Desktop berjalan lewat daemon lokal. Perubahan file dibatasi ke workspace.",
        highlights: [
          "Runtime Bun tanpa dependensi runtime pihak ketiga",
          "Pembatasan path, bash guard, dan sandbox Docker/OS",
          "WorkMode (DISCUSS/PLAN/BUILD) dan PermissionMode (AUTO/ASK)",
          "MCP, LSP, sub-agent, dan checkpoint shadow-git",
          "Jurnal mutasi untuk pemulihan sesi yang lebih terarah",
        ],
        install: [
          {
            label: "Prasyarat: Bun versi 1.1.13 atau lebih baru.",
            command: "curl -fsSL https://bun.sh/install | bash",
          },
          { label: "Pasang MiniCode dengan Bun:", command: "bun add -g minicode-ai" },
          {
            label: "Jalankan MiniCode. Jika provider belum diatur, wizard setup akan terbuka:",
            command: "minicode",
          },
          { label: "Untuk satu tugas tanpa TUI:", command: 'minicode "review perubahan ini"' },
        ],
        installNote:
          "Di Windows, pasang Bun lewat PowerShell. Panduan login OAuth, sandbox, dan pembaruan tersedia di Dokumentasi → Instalasi.",
      },
      en: {
        tagline:
          "A terminal coding agent with visible steps and permission checks for sensitive actions.",
        overview:
          "MiniCode is a coding agent for the terminal and Desktop. The CLI offers a fullscreen TUI or JSONL stream; Desktop uses a local daemon. File changes stay within the workspace.",
        highlights: [
          "Runs on Bun with no third-party runtime dependencies",
          "Path restrictions, bash guard, and Docker/OS sandboxing",
          "WorkMode (DISCUSS/PLAN/BUILD) dan PermissionMode (AUTO/ASK)",
          "MCP, LSP, sub-agents, and shadow-git checkpoints",
          "Mutation journal to guide session recovery",
        ],
        install: [
          {
            label: "Prerequisite: install Bun 1.1.13 or later.",
            command: "curl -fsSL https://bun.sh/install | bash",
          },
          { label: "Install MiniCode:", command: "bun add -g minicode-ai" },
          {
            label: "Run MiniCode. If no provider is configured, the setup wizard opens:",
            command: "minicode",
          },
          { label: "For a one-shot task without the TUI:", command: 'minicode "review this change"' },
        ],
        installNote:
          "On Windows, install Bun through PowerShell. See Documentation → Installation for OAuth login, sandbox, and updates.",
      },
    },
  },
  {
    slug: "minibug",
    name: "MiniBug",
    status: "planned",
    content: {
      id: {
        tagline: "Eksperimen alat keamanan untuk pengujian dengan izin dan batas scope yang jelas.",
        overview:
          "MiniBug direncanakan sebagai alat riset keamanan untuk bug bounty. Rincian fitur dan batas pengujiannya belum ditetapkan.",
        plannedNote:
          "Masih dalam perencanaan dan belum tersedia untuk diinstal. Rencana awalnya adalah menjalankan pengujian hanya pada target dan scope yang ditetapkan pengguna.",
      },
      en: {
        tagline: "A planned security-testing tool for systems within an authorized scope.",
        overview:
          "MiniBug is planned as a security-research tool for bug bounty work. Its features and testing boundaries have not been defined.",
        plannedNote:
          "Still in planning and not available to install. The initial plan is to test only targets and scopes specified by the user.",
      },
    },
  },
  {
    slug: "minibot",
    name: "MiniBot",
    status: "planned",
    content: {
      id: {
        tagline: "Eksperimen asisten untuk riset dan otomasi tugas.",
        overview:
          "MiniBot direncanakan sebagai asisten untuk riset dan otomasi. Fitur dan ketersediaannya belum ditetapkan.",
        plannedNote:
          "Masih dalam perencanaan dan belum tersedia untuk diinstal.",
      },
      en: {
        tagline: "A planned assistant for research and task automation.",
        overview:
          "MiniBot is planned as an assistant for research and repetitive task automation. Its features and availability have not been set.",
        plannedNote:
          "Still in planning and not available to install.",
      },
    },
  },
  {
    slug: "miniword",
    name: "MiniWord",
    status: "planned",
    content: {
      id: {
        tagline: "Rencana CMS statis untuk menerbitkan konten lewat Cloudflare.",
        overview:
          "MiniWord direncanakan sebagai CMS statis yang memakai Cloudflare Pages atau Workers. Rincian implementasi dan biaya belum ditetapkan.",
        highlights: [
          "Output statis (rencana)",
          "Rencana alur tulis dan terbitkan",
          "Dirancang tanpa server yang dikelola sendiri",
        ],
        plannedNote:
          "Masih dalam perencanaan dan belum tersedia. Platform, model biaya, dan alur penerbitannya perlu ditetapkan sebelum klaim tersebut dapat dipastikan.",
      },
      en: {
        tagline: "A planned static CMS for publishing content through Cloudflare.",
        overview:
          "MiniWord is planned as a static CMS using Cloudflare Pages or Workers. Implementation details and costs have not been determined.",
        highlights: [
          "Static output on Cloudflare Pages/Workers",
          "Planned writing and publishing flow",
          "Designed to avoid managing a server",
        ],
        plannedNote:
          "Still in planning and not available. The platform, pricing model, and publishing flow need to be settled before those claims can be confirmed.",
      },
    },
  },
]