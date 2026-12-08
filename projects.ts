// Manifest proyek MiniLabs — SATU sumber kebenaran untuk hub + halaman detail.
// Konten lokal (tagline/overview/highlights/install/plannedNote) terlokalisasi
// per bahasa (`content.id` / `content.en`); `name` proper noun sama di semua bahasa.
// `status`: "live" (aktif) · "beta" (uji) · "planned" (rencana).

import type { Lang } from "./copy.ts"

export type { Lang }
export type ProjectStatus = "live" | "beta" | "planned"

export interface InstallStep {
  label: string
  /** Perintah terminal yang disalin (blok kode). */
  command?: string
  /** Tautan unduh (mis. installer Desktop); ditampilkan sebagai tombol. */
  href?: string
  /** Label untuk tombol `href`. Wajib bila `href` diisi. */
  hrefLabel?: string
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
        "DesktopApp",
      ],
      tags: ["coding-agent", "cli", "terminal", "desktop", "open-source", "bun", "agentic"],
      representativeQueries: [
        "find a coding agent for the terminal and Desktop",
        "install a Bun-based coding agent that gates sensitive actions behind permissions",
        "run a headless coding agent in CI with a machine-readable JSONL stream",
        "download the MiniCode Desktop app for Windows or Linux",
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
          "Coding agent untuk terminal dan Desktop, dengan langkah kerja yang terlihat dan aksi sensitif mengikuti mode izin.",
        overview:
          "MiniCode adalah coding agent open-source yang berjalan di terminal (CLI) maupun sebagai aplikasi Desktop. Di terminal, setiap langkah tampil di layar — TUI fullscreen untuk sesi interaktif, atau output JSONL untuk otomasi; versi Desktop memakai daemon lokal. Akses file mengikuti workspace dan kebijakan akses yang aktif; aksi sensitif mengikuti mode izin yang dipilih.",
        highlights: [
          "Berjalan di terminal dan Desktop — CLI, TUI, atau aplikasi",
          "Aksi sensitif mengikuti mode izin; akses file mengikuti workspace dan kebijakan aktif",
          "Pilihan eksekusi mencakup sandbox Docker/OS atau tanpa sandbox",
          "Terhubung ke MCP dan LSP; sub-agent untuk pekerjaan paralel",
          "Tidak mengirim telemetri; jejak run lokal dapat dimatikan",
        ],
        install: [
          {
            label: "CLI — pasang Bun 1.1.13+ jika belum tersedia (Windows PowerShell):",
            command: 'powershell -c "irm bun.sh/install.ps1 | iex"',
          },
          {
            label: "CLI — pasang Bun 1.1.13+ jika belum tersedia (macOS / Linux):",
            command: "curl -fsSL https://bun.sh/install | bash",
          },
          {
            label: "Pasang MiniCode CLI:",
            command: "bun add -g minicode-ai",
          },
          { label: "Jalankan CLI di terminal:", command: "minicode" },
          {
            label: "Desktop Windows x64:",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/win-x64-MiniCode-Headless-Setup.exe",
            hrefLabel: "Unduh Windows (.exe)",
          },
          {
            label: "Desktop Linux x64:",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/linux-x64-MiniCode-Setup.tar.gz",
            hrefLabel: "Unduh Linux (.tar.gz)",
          },
        ],
        installNote:
          "CLI memerlukan Bun 1.1.13 atau lebih baru. Windows: jalankan installer satu file; instalasi berlangsung untuk pengguna saat ini tanpa jendela installer atau akses admin. Buka MiniCode setelah instalasi selesai. Linux: ekstrak TAR.GZ lalu jalankan ./installer. Dokumentasi mencakup login OAuth, sandbox, dan pembaruan.",
      },
      en: {
        tagline:
          "A coding agent for the terminal and Desktop, with visible steps and sensitive actions governed by the selected permission mode.",
        overview:
          "MiniCode is an open-source coding agent that runs in the terminal (CLI) or as a Desktop app. The terminal offers a fullscreen TUI or JSONL stream; the Desktop build uses a local daemon. File access follows the active workspace and permission policy; sensitive actions follow the selected permission mode.",
        highlights: [
          "Runs in the terminal and Desktop — CLI, TUI, or app",
          "Sensitive actions follow the permission mode; file access follows the active workspace and policy",
          "Choose Docker/OS sandboxing or run without a sandbox",
          "Connects to MCP and LSP; sub-agents for parallel work",
          "No telemetry is sent; local run traces can be disabled",
        ],
        install: [
          {
            label: "CLI — install Bun 1.1.13+ if needed (Windows PowerShell):",
            command: 'powershell -c "irm bun.sh/install.ps1 | iex"',
          },
          {
            label: "CLI — install Bun 1.1.13+ if needed (macOS / Linux):",
            command: "curl -fsSL https://bun.sh/install | bash",
          },
          {
            label: "Install the MiniCode CLI:",
            command: "bun add -g minicode-ai",
          },
          { label: "Run the CLI in your terminal:", command: "minicode" },
          {
            label: "Desktop for Windows x64:",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/win-x64-MiniCode-Headless-Setup.exe",
            hrefLabel: "Download Windows (.exe)",
          },
          {
            label: "Desktop for Linux x64:",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/linux-x64-MiniCode-Setup.tar.gz",
            hrefLabel: "Download Linux (.tar.gz)",
          },
        ],
        installNote:
          "The CLI requires Bun 1.1.13 or newer. Windows: run the single-file installer; it installs for the current user without an installer window or admin access. Open MiniCode after installation finishes. Linux: extract the TAR.GZ and run ./installer. The documentation covers OAuth login, sandboxing, and updates.",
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
        tagline: "Rencana CMS statis untuk menulis dan menerbitkan konten.",
        overview:
          "MiniWord direncanakan sebagai CMS statis. Platform, alur kerja, dan model biaya belum ditetapkan.",
        plannedNote:
          "Masih dalam perencanaan dan belum tersedia. Platform, alur penerbitan, dan model biaya belum diputuskan.",
      },
      en: {
        tagline: "A planned static CMS for writing and publishing content.",
        overview:
          "MiniWord is planned as a static CMS. Its platform, workflow, and cost model have not been set.",
        plannedNote:
          "Still in planning and not available. Its platform, publishing workflow, and cost model have not been decided.",
      },
    },
  },
]
