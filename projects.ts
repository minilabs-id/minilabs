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
  quickInstall?: string
}

export interface ProjectL10n {
  tagline: string
  overview: string
  highlights?: string[]
  installIntro?: string
  install?: InstallStep[]
  installNote?: string
  plannedNote?: string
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
      quickInstall: "bun add -g minicode-ai",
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
        "find an open-source terminal and Desktop coding agent built on Bun",
        "install a coding agent with path jail, layered permissions, and shadow-git checkpoints",
        "run a headless coding agent in CI with a machine-readable JSONL event stream",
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
          "Coding agent open-source untuk terminal (CLI/TUI) dan Desktop (Windows, Linux), dibangun di atas kernel MiniCore tanpa dependensi runtime dengan kontrol izin berlapis.",
        overview:
          "MiniCode berjalan di terminal memakai Bun (>= 1.1.13) atau sebagai aplikasi Desktop di Windows dan Linux dengan daemon lokal. Sesi interaktif memakai TUI layar penuh dengan kolom chat di tengah, sedangkan mode one-shot dan CI menulis ke scrollback atau stream JSONL. MiniCode membatasi akses file ke workspace (path jail), menahan aksi sensitif lewat WorkMode (DISCUSS/BUILD) dan aturan izin, serta tidak mengirim telemetri.",
        highlights: [
          "Berjalan di terminal (TUI layar penuh atau stream JSONL) dan sebagai aplikasi Desktop untuk Windows x64 dan Linux x64",
          "Dibangun di atas kernel MiniCore tanpa dependensi runtime pihak ketiga, hanya membutuhkan Bun >= 1.1.13",
          "Membatasi perubahan file ke workspace lewat path jail, WorkMode (DISCUSS/BUILD), dan konfirmasi untuk aksi sensitif",
          "Memakai sandbox OS otomatis bubblewrap di Linux dan seatbelt di macOS, allow-list bash di Windows, atau container Docker (--sandbox docker)",
          "Terhubung ke server MCP dan LSP, menjalankan sub-agent paralel, dan menyimpan checkpoint shadow-git untuk undo",
          "Tidak mengirim telemetri ke pihak luar; jejak run lokal di disk dapat dimatikan dengan MINICODE_TELEMETRY=0",
        ],
        installIntro:
          "Pilih platform Anda untuk memasang MiniCode CLI lewat Bun atau mengunduh paket Desktop.",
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
            label: "Windows x64 (disarankan, installer satu file)",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/win-x64-MiniCode-Headless-Setup.exe",
            hrefLabel: "Unduh Windows (.exe)",
          },
          {
            platform: "desktop",
            label: "Windows x64 (alternatif GUI / offline)",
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
        installNote:
          "CLI membutuhkan Bun 1.1.13 atau lebih baru dan berjalan di macOS, Linux, serta Windows. Paket Desktop diterbitkan untuk Windows x64 dan Linux x64. Di Windows, installer .exe memerlukan koneksi internet, memasang untuk pengguna saat ini tanpa jendela installer atau akses admin, dan tidak membuka aplikasi otomatis; untuk paket .zip, ekstrak semua isi arsip dulu lalu jalankan MiniCode-Setup.exe dari folder hasil ekstrak. Di Linux, ekstrak .tar.gz lalu jalankan ./installer.",
      },
      en: {
        tagline:
          "Open-source coding agent for the terminal (CLI/TUI) and Desktop (Windows, Linux), built on the zero-dependency MiniCore kernel with layered permissions.",
        overview:
          "MiniCode runs in the terminal on Bun (>= 1.1.13) or as a Desktop app on Windows and Linux backed by a local daemon. Interactive sessions use a fullscreen TUI with a centered chat column, while one-shot and CI runs write to shell scrollback or a machine-readable JSONL stream. MiniCode jails file access to your workspace, gates sensitive actions behind WorkMode (DISCUSS/BUILD) and permission rules, and sends no telemetry.",
        highlights: [
          "Runs in the terminal (fullscreen TUI or JSONL stream) and as a Desktop app for Windows x64 and Linux x64",
          "Built on the vendored MiniCore kernel with zero third-party runtime dependencies, requiring only Bun >= 1.1.13",
          "Jails file edits to the workspace and gates sensitive actions behind WorkMode (DISCUSS/BUILD) and permission policies",
          "Uses automatic OS sandboxing with bubblewrap on Linux and seatbelt on macOS, a bash allow-list on Windows, or optional Docker containers (--sandbox docker)",
          "Connects to MCP and LSP servers, runs parallel sub-agents, and stores durable shadow-git checkpoints for undo",
          "Sends no telemetry; local run traces stay on disk and can be disabled with MINICODE_TELEMETRY=0",
        ],
        installIntro:
          "Pick your platform to install the MiniCode CLI through Bun or download a Desktop package.",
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
            label: "Windows x64 (recommended, single-file installer)",
            href: "https://github.com/minilabs-id/minicode/releases/latest/download/win-x64-MiniCode-Headless-Setup.exe",
            hrefLabel: "Download Windows (.exe)",
          },
          {
            platform: "desktop",
            label: "Windows x64 (GUI / offline fallback)",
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
        installNote:
          "The CLI requires Bun 1.1.13 or newer and runs on macOS, Linux, and Windows. Desktop installers are published for Windows x64 and Linux x64. On Windows, the single-file .exe requires internet access, installs for the current user without an installer window or admin rights, and does not launch the app automatically; for the .zip archive, extract every file first and run MiniCode-Setup.exe from that folder. On Linux, extract the .tar.gz archive and run ./installer.",
      },
    },
  },
  {
    slug: "minibug",
    name: "MiniBug",
    status: "planned",
    content: {
      id: {
        tagline: "Rencana alat pengujian keamanan yang hanya berjalan pada target dan scope berizin.",
        overview:
          "MiniBug dirancang sebagai alat bantu riset keamanan untuk pekerjaan bug bounty, dengan rincian fitur dan batas uji yang masih disusun.",
        plannedNote:
          "MiniBug belum tersedia untuk dipasang. Rencana awalnya adalah membatasi setiap pengujian hanya pada target dan scope yang ditetapkan pengguna.",
      },
      en: {
        tagline: "Planned security-testing tool restricted to targets within an authorized scope.",
        overview:
          "We plan to build MiniBug as a security-research tool for bug bounty work. We have not finalized its features or testing limits.",
        plannedNote:
          "MiniBug is not available to install yet. The initial plan is to restrict all checks to targets and scopes defined by the user.",
      },
    },
  },
  {
    slug: "minibot",
    name: "MiniBot",
    status: "planned",
    content: {
      id: {
        tagline: "Rencana asisten untuk riset dan otomasi tugas berulang.",
        overview:
          "MiniBot disiapkan sebagai asisten untuk riset dan otomasi tugas berulang, sementara fitur serta jadwal rilisnya belum ditetapkan.",
        plannedNote:
          "MiniBot masih dalam tahap perencanaan dan belum tersedia untuk dipasang.",
      },
      en: {
        tagline: "Planned assistant for research and repetitive task automation.",
        overview:
          "We plan to build MiniBot as an assistant for research and repetitive task automation. We have not set its features or release schedule.",
        plannedNote:
          "MiniBot is still in planning and is not available to install yet.",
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
          "MiniWord disiapkan sebagai CMS statis untuk menulis dan menerbitkan tulisan, dengan pilihan platform, alur kerja, dan model biaya yang masih terbuka.",
        plannedNote:
          "MiniWord masih dalam tahap perencanaan dan belum tersedia. Kami belum memutuskan platform, alur penerbitan, maupun model biayanya.",
      },
      en: {
        tagline: "Planned static CMS for writing and publishing content.",
        overview:
          "We plan to build MiniWord as a static CMS for writing and publishing content. We have not decided on its platform, workflow, or pricing model.",
        plannedNote:
          "MiniWord is still in planning and is not available yet. We have not decided on its platform, publishing workflow, or pricing model.",
      },
    },
  },
]
