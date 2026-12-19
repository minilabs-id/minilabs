// Manifest proyek MiniLabs: satu sumber kebenaran untuk hub + halaman detail.
// Konten lokal terlokalisasi per bahasa (`content.id` / `content.en`);
// `name` proper noun sama di semua bahasa.
// `status`: "live" (aktif) | "beta" (uji) | "planned" (rencana).

import type { Lang } from "./copy.ts"

export type { Lang }
export type ProjectStatus = "live" | "beta" | "planned"
export type InstallPlatform = "unix" | "windows" | "desktop" | "all"

export interface InstallStep {
  label: string
  /** Target tab platform untuk mengelompokkan langkah instalasi. */
  platform?: InstallPlatform
  /** Perintah terminal yang disalin (blok kode). */
  command?: string
  /** Tautan unduh (mis. installer Desktop); ditampilkan sebagai tombol. */
  href?: string
  /** Label untuk tombol `href`. Wajib bila `href` diisi. */
  hrefLabel?: string
}

export interface ProjectFacts {
  surface?: string
  runtime?: string
  license?: string
}

export interface ProjectL10n {
  tagline: string
  overview: string
  seoTitle?: string
  seoDescription?: string
  docsSeoTitle?: string
  docsSeoDescription?: string
  highlights?: string[]
  installIntro?: string
  install?: InstallStep[]
  installNote?: string
  installNoteDesktop?: string
}

export interface ProjectDiscovery {
  namespace: string
  type: string
  url: string
  capabilities: string[]
  tags: string[]
  representativeQueries: string[]
  metadata?: Record<string, string | number | boolean | null>
}

export interface Project {
  slug: string
  name: string
  status: ProjectStatus
  repo?: string
  facts?: ProjectFacts
  content: Record<Lang, ProjectL10n>
  discovery?: ProjectDiscovery
}

export const PROJECTS: Project[] = [
  {
    slug: "minicode",
    name: "MiniCode",
    status: "live",
    repo: "minilabs-id/minicode",
    facts: {
      surface: "CLI, TUI, Desktop (Win/Linux)",
      runtime: "Bun >= 1.1.13",
      license: "MIT",
    },
    discovery: {
      namespace: "agent",
      type: "application/agent-card+json",
      url: "https://minilabs.id/projects/minicode/agent-card.json",
      capabilities: [
        "CodeEditing",
        "ShellCommandExecution",
        "RepositoryAnalysis",
        "ShadowGitCheckpoints",
        "SubAgents",
        "MCPClient",
        "LSP",
        "DesktopApp",
      ],
      tags: ["coding-agent", "cli", "terminal", "desktop", "open-source", "bun", "mcp", "lsp"],
      representativeQueries: [
        "find an open source terminal and Desktop coding agent built on Bun",
        "install a coding agent with path jail, layered permissions, and shadow git checkpoints",
        "run a headless coding agent in CI with a machine readable JSONL event stream",
        "download the MiniCode Desktop installer for Windows x64 or Linux x64",
      ],
      metadata: {
        status: "live",
        license: "MIT",
        runtime: "Bun >= 1.1.13",
        install: "bun add -g minicode-ai",
        docs: "https://minilabs.id/projects/minicode/docs/",
        repository: "https://github.com/minilabs-id/minicode",
      },
    },
    content: {
      id: {
        tagline:
          "Agent koding terbuka untuk terminal dan Desktop, dengan kendali penuh atas kode, model, dan ruang kerja.",
        overview:
          "Tidak ada editor yang mengunci Anda, tidak ada telemetri yang mengintip diam-diam, dan tidak ada satu vendor yang menentukan arah kerja. MiniCode berjalan langsung di mesin Anda di atas kernel MiniCore: buka TUI layar penuh saat ingin merancang bersama, atau lepas di mode headless dan CI dengan aliran JSONL yang bersih. Anda bebas mengganti provider model, memasang server MCP dan LSP pilihan sendiri, lalu mengatur batas gerak agen lewat path jail dan sandbox.",
        seoTitle: "MiniCode: Coding Agent Bebas & Terbuka | MiniLabs",
        seoDescription:
          "Kendalikan terminal, Desktop, dan model pilihan Anda dengan MiniCode, coding agent sumber terbuka berbasis Bun dengan sandbox, MCP, LSP, dan tanpa telemetri.",
        docsSeoTitle: "Dokumentasi MiniCode: CLI, TUI & Desktop | MiniLabs",
        docsSeoDescription:
          "Panduan resmi MiniCode: instalasi CLI dan Desktop, mode interaktif TUI, otomatisasi CI, konfigurasi provider bebas, MCP, LSP, izin berlapis, dan sandbox.",
        highlights: [
          "Bebas bergerak, aman melangkah: setiap edit berkas dikurung di dalam workspace lewat path jail, WorkMode (DISCUSS/BUILD), dan izin berlapis yang Anda atur sendiri",
          "Bebas memilih batas eksekusi: isolasi perintah shell memakai bubblewrap di Linux, seatbelt di macOS, daftar izin di Windows, atau Docker (--sandbox docker)",
          "Bebas merangkai ekosistem sendiri: sambungkan server MCP dan LSP pilihan Anda, jalankan subagen paralel, dan putar balik perubahan kapan saja dengan shadow git checkpoint",
          "Bebas dari beban tersembunyi: berjalan di atas kernel MiniCore tanpa dependensi pihak ketiga dan tanpa telemetri bawaan",
        ],
        installIntro:
          "Pasang MiniCode CLI lewat Bun, atau unduh Desktop untuk Windows dan Linux. Tanpa daftar tunggu, tanpa penguncian.",
        install: [
          {
            platform: "unix",
            label: "Pasang Bun 1.1.13+ jika belum ada di macOS atau Linux:",
            command: "curl -fsSL https://bun.sh/install | bash",
          },
          {
            platform: "windows",
            label: "Pasang Bun 1.1.13+ jika belum ada di Windows PowerShell:",
            command: 'powershell -c "irm bun.sh/install.ps1 | iex"',
          },
          {
            platform: "all",
            label: "Pasang MiniCode CLI secara global lewat Bun:",
            command: "bun add -g minicode-ai",
          },
          {
            platform: "all",
            label: "Jalankan MiniCode di direktori proyek Anda:",
            command: "minicode",
          },
          {
            platform: "desktop",
            label: "Windows x64 (installer langsung)",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/win-x64-MiniCode-Headless-Setup.exe",
            hrefLabel: "Unduh Windows (.exe)",
          },
          {
            platform: "desktop",
            label: "Windows x64 (paket offline .zip)",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/win-x64-MiniCode-Setup.zip",
            hrefLabel: "Unduh Windows (.zip)",
          },
          {
            platform: "desktop",
            label: "Linux x64",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/linux-x64-MiniCode-Setup.tar.gz",
            hrefLabel: "Unduh Linux (.tar.gz)",
          },
        ],
        installNoteDesktop:
          "Installer .exe mengunduh paket per pengguna secara senyap. Untuk arsip .zip, ekstrak semua berkas lalu jalankan MiniCode-Setup.exe; di Linux, ekstrak .tar.gz lalu jalankan ./installer.",
      },
      en: {
        tagline:
          "Open source coding agent for terminal and Desktop, with full control over your code, models, and workspace.",
        overview:
          "No editor locking you in, no silent telemetry watching your work, and no single vendor calling the shots. MiniCode runs locally on the MiniCore kernel directly on your machine: open a fullscreen TUI when you want to think side by side, or run headless in CI with a clean JSONL event stream. Swap model providers whenever you like, wire up your own MCP and LSP servers, and decide exactly how wide the sandbox opens through path jail and layered permissions.",
        seoTitle: "MiniCode: Terminal & Desktop Coding Agent | MiniLabs",
        seoDescription:
          "Own your terminal, Desktop, and model stack with MiniCode, an open source Bun coding agent featuring sandboxing, MCP, LSP, shadow git undo, and zero telemetry.",
        docsSeoTitle: "MiniCode Documentation: CLI, TUI & Desktop | MiniLabs",
        docsSeoDescription:
          "Official MiniCode documentation covering CLI and Desktop setup, fullscreen TUI, CI automation, custom model providers, MCP, LSP, permissions, and sandboxing.",
        highlights: [
          "Move fast without losing your footing: every file edit stays inside the workspace through path jail, WorkMode (DISCUSS/BUILD), and permission rules you define",
          "Pick your own isolation boundary: run shell commands inside Linux bubblewrap, macOS seatbelt, a Windows allowlist, or Docker (--sandbox docker)",
          "Extend the stack on your terms: plug in any MCP or LSP server, dispatch parallel subagents, and roll back freely using durable shadow git checkpoints",
          "Zero baggage by default: powered by the dependency free MiniCore kernel with no third party packages and no built in telemetry",
        ],
        installIntro:
          "Install the MiniCode CLI through Bun in your favorite terminal, or download the Desktop build for Windows and Linux. No waitlist, no lock in.",
        install: [
          {
            platform: "unix",
            label: "Install Bun 1.1.13+ if needed on macOS or Linux:",
            command: "curl -fsSL https://bun.sh/install | bash",
          },
          {
            platform: "windows",
            label: "Install Bun 1.1.13+ if needed in Windows PowerShell:",
            command: 'powershell -c "irm bun.sh/install.ps1 | iex"',
          },
          {
            platform: "all",
            label: "Install the MiniCode CLI globally with Bun:",
            command: "bun add -g minicode-ai",
          },
          {
            platform: "all",
            label: "Run MiniCode inside your project directory:",
            command: "minicode",
          },
          {
            platform: "desktop",
            label: "Windows x64 (recommended installer)",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/win-x64-MiniCode-Headless-Setup.exe",
            hrefLabel: "Download Windows (.exe)",
          },
          {
            platform: "desktop",
            label: "Windows x64 (offline .zip archive)",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/win-x64-MiniCode-Setup.zip",
            hrefLabel: "Download Windows (.zip)",
          },
          {
            platform: "desktop",
            label: "Linux x64",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/linux-x64-MiniCode-Setup.tar.gz",
            hrefLabel: "Download Linux (.tar.gz)",
          },
        ],
        installNoteDesktop:
          "The .exe installer fetches packages silently per user. For .zip archives, extract all files and run MiniCode-Setup.exe; on Linux, extract .tar.gz and run ./installer.",
      },
    },
  },
  {
    slug: "minibug",
    name: "MiniBug",
    status: "planned",
    content: {
      id: {
        tagline: "Alat uji keamanan yang hanya berjalan pada target berizin.",
        overview:
          "Fokus utama proyek ini adalah memetakan alur pengujian keamanan berizin agar verifikasi kerentanan tetap terkendali sesuai kontrak ruang lingkup serta jejak auditnya.",
        seoTitle: "MiniBug: Uji Keamanan Terbatas Izin | MiniLabs",
        seoDescription:
          "Rencana proyek MiniBug dari MiniLabs: alat pengujian keamanan yang terkendali pada target berizin, dilengkapi verifikasi ruang lingkup dan jejak audit.",
      },
      en: {
        tagline: "Security testing tool scoped strictly to approved targets.",
        overview:
          "Current scoping focuses on how authorized security checks verify scope boundaries, capture reproducible evidence, and leave a clear audit trail.",
        seoTitle: "MiniBug: Authorized Security Testing | MiniLabs",
        seoDescription:
          "Planned MiniBug project by MiniLabs: a security testing tool scoped strictly to authorized targets with verifiable boundaries and audit trails.",
      },
    },
  },
  {
    slug: "minibot",
    name: "MiniBot",
    status: "planned",
    content: {
      id: {
        tagline: "Asisten riset dan otomasi tugas berulang secara lokal.",
        overview:
          "Riset awal memetakan alur penjadwalan tugas berulang dan penyimpanan konteks lokal tanpa bergantung pada layanan awan eksternal.",
        seoTitle: "MiniBot: Asisten Riset & Otomasi Lokal | MiniLabs",
        seoDescription:
          "Rencana proyek MiniBot dari MiniLabs: asisten riset dan otomasi tugas berulang secara lokal tanpa ketergantungan pada layanan awan eksternal.",
      },
      en: {
        tagline: "Assistant for research and repetitive task automation.",
        overview:
          "Early scoping maps how recurring task schedules, research notes, and local state stay private on your machine without external cloud sync.",
        seoTitle: "MiniBot: Local Research & Task Assistant | MiniLabs",
        seoDescription:
          "Planned MiniBot project by MiniLabs: a local assistant for research workflows and recurring task automation without external cloud sync.",
      },
    },
  },
  {
    slug: "miniword",
    name: "MiniWord",
    status: "planned",
    content: {
      id: {
        tagline: "CMS statis ringan untuk menulis dan menerbitkan karya.",
        overview:
          "Perancangan awal menilai format konten datar, antarmuka penyuntingan ringan, dan proses publikasi statis yang cepat untuk situs kecil hingga menengah.",
        seoTitle: "MiniWord: CMS Statis Ringan & Cepat | MiniLabs",
        seoDescription:
          "Rencana proyek MiniWord dari MiniLabs: CMS statis ringan berbasis berkas datar dengan editor fokus dan alur publikasi cepat untuk web kecil menengah.",
      },
      en: {
        tagline: "Lightweight static CMS for writing and publishing.",
        overview:
          "Initial design evaluates flat content formats, a distraction free editor, and static publishing pipelines suited for small and mid sized sites.",
        seoTitle: "MiniWord: Lightweight Static CMS | MiniLabs",
        seoDescription:
          "Planned MiniWord project by MiniLabs: a lightweight flat-file static CMS with a focused editor and fast publishing pipeline for small to mid-sized sites.",
      },
    },
  },
]
