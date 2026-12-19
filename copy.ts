// Salinan chrome antarmuka (non-konten proyek) per bahasa.
// Semua nilai di sini adalah TEKS BIASA (tanpa HTML); build.ts meng-escape-nya.

export type Lang = "id" | "en"

export interface LangMeta {
  code: Lang
  /** Prefix path: "" untuk id (root), "en" untuk en. */
  dir: string
  label: string
  htmlLang: string
}

export const LANGS: LangMeta[] = [
  { code: "id", dir: "", label: "ID", htmlLang: "id" },
  { code: "en", dir: "en", label: "EN", htmlLang: "en" },
]

export interface PrincipleItem {
  title: string
  body: string
}

export interface SiteCopy {
  navProjects: string
  navDocs: string
  navAbout: string
  brandLabel: string
  navLabel: string
  langLabel: string
  skipLink: string
  heroKicker: string
  heroLines: [string, string]
  heroSub: string
  heroCtaPrimary: string
  projectsLabel: string
  projectsTitle: string
  plannedProjectsLabel: string
  viewProjectCta: string
  aboutLabel: string
  aboutTitle: string
  aboutIntro: string
  aboutPrinciples: PrincipleItem[]
  aboutCta: string
  // Detail proyek
  projectEyebrow: string
  quickFactsTitle: string
  factStatus: string
  factSurface: string
  factRuntime: string
  factLicense: string
  factDocs: string
  factRepo: string
  factDocsCount: string
  installTitle: string
  installIntroDefault: string
  tabUnix: string
  tabWindows: string
  tabDesktop: string
  capabilitiesTitle: string
  statusLive: string
  statusBeta: string
  statusPlanned: string
  starterDocsTitle: string
  docsCta: string
  backToProjects: string
  tryActiveCta: string
  // GitBook Docs
  docsIndexTitle: string
  docsOverviewLabel: string
  docsNavLabel: string
  docsMenuToggle: string
  docsMenuShort: string
  docsCloseSheet: string
  docsAmendmentsSummary: string
  docsViewOnGithub: string
  headingAnchorAria: string
  tocLabel: string
  prevDoc: string
  nextDoc: string
  docsOtherSection: string
  docsCoreSpecsLabel: string
  breadcrumbHome: string
  breadcrumbLabel: string
  // Copy
  copyBtn: string
  copiedBtn: string
  copyCommandAria: string
  copyCodeAria: string
  // Meta & Footer
  homeTitle: string
  homeDesc: string
  docsTitleSuffix: string
  docsIndexDescFallback: string
  docsArticleDescFallback: string
  ogImageAlt: string
  footerProjects: string
  footerDocs: string
  footerGithub: string
  // 404
  notFoundTitle: string
  notFoundHeading: string
  notFoundBody: string
  notFoundCta: string
  notFoundShortcuts: string
  // Localized anchor IDs
  anchorProjects: string
  anchorAbout: string
  anchorInstall: string
  anchorCapabilities: string
  anchorDocs: string
}

export const CHROME: Record<Lang, SiteCopy> = {
  id: {
    navProjects: "Proyek",
    navDocs: "Dokumentasi",
    navAbout: "Tentang",
    brandLabel: "MiniLabs, beranda",
    navLabel: "Navigasi utama",
    langLabel: "Bahasa",
    skipLink: "Lewati ke konten",
    heroKicker: "MiniLabs, lab perangkat lunak terbuka",
    heroLines: ["Gagasan layak", "untuk dibangun."],
    heroSub:
      "Menguji gagasan menjadi perangkat lunak nyata, lalu mencatat hasilnya secara terbuka.",
    heroCtaPrimary: "Lihat proyek",
    projectsLabel: "Proyek",
    projectsTitle: "Katalog & eksperimen",
    plannedProjectsLabel: "Dalam perencanaan",
    viewProjectCta: "Detail & instalasi",
    aboutLabel: "Tentang",
    aboutTitle: "Cara kami bekerja",
    aboutIntro:
      "MiniLabs berjalan seperti bengkel perangkat lunak kecil. Tiap proyek dimulai dari satu masalah kerja yang jelas sebelum dikembangkan lebih jauh.",
    aboutPrinciples: [
      { title: "Satu persoalan dulu", body: "Fokus pada satu hipotesis atau masalah kerja nyata sebelum memperluas fitur." },
      { title: "Teruji di lapangan", body: "Setiap pendekatan diuji pada kasus pakai langsung, termasuk mencatat pendekatan yang gagal." },
      { title: "Terbuka sejak awal", body: "Kode sumber, arsitektur, dan batas sistem tersedia untuk ditinjau publik." },
      { title: "Bangun secukupnya", body: "Menambah kapabilitas hanya bila dibutuhkan untuk membuktikan gagasan inti." },
    ],
    aboutCta: "GitHub MiniLabs",
    projectEyebrow: "Proyek",
    quickFactsTitle: "Ringkasan teknis",
    factStatus: "Status",
    factSurface: "Antarmuka",
    factRuntime: "Runtime CLI",
    factLicense: "Lisensi",
    factDocs: "Dokumentasi",
    factRepo: "Repositori",
    factDocsCount: "{count} panduan",
    installTitle: "Instalasi",
    installIntroDefault: "Ikuti langkah berikut untuk memasang {name}.",
    tabUnix: "macOS / Linux",
    tabWindows: "Windows",
    tabDesktop: "Desktop App",
    capabilitiesTitle: "Kemampuan utama",
    statusLive: "Tersedia",
    statusBeta: "Beta",
    statusPlanned: "Dalam rencana",
    starterDocsTitle: "Mulai membaca",
    docsCta: "Buka dokumentasi",
    backToProjects: "Semua proyek",
    tryActiveCta: "Buka {name}",
    docsIndexTitle: "Dokumentasi",
    docsOverviewLabel: "Pengantar",
    docsNavLabel: "Navigasi dokumentasi",
    docsMenuToggle: "Menu dokumentasi",
    docsMenuShort: "Menu",
    docsCloseSheet: "Tutup panel",
    docsAmendmentsSummary: "Catatan versi & ringkasan amandemen",
    docsViewOnGithub: "Lihat sumber halaman ini di GitHub",
    headingAnchorAria: "Tautan ke bagian",
    tocLabel: "Di halaman ini",
    prevDoc: "Sebelumnya",
    nextDoc: "Berikutnya",
    docsOtherSection: "Lainnya",
    docsCoreSpecsLabel: "Spesifikasi core",
    breadcrumbHome: "MiniLabs",
    breadcrumbLabel: "Jejak navigasi",
    copyBtn: "Salin",
    copiedBtn: "Tersalin",
    copyCommandAria: "Salin perintah",
    copyCodeAria: "Salin kode",
    homeTitle: "MiniLabs | Lab & Eksperimen Perangkat Lunak Terbuka",
    homeDesc:
      "MiniLabs adalah lab perangkat lunak independen yang membangun alat sumber terbuka dari coding agent MiniCode hingga CMS, lengkap dengan dokumentasi publik.",
    docsTitleSuffix: "Dokumentasi {name}",
    docsIndexDescFallback:
      "Dokumentasi resmi {name}: panduan instalasi, penggunaan CLI dan TUI, konfigurasi provider, keamanan, sandbox, serta peta arsitektur proyek.",
    docsArticleDescFallback:
      "Panduan {title} pada bagian {section} di dokumentasi resmi {name} dari MiniLabs.",
    ogImageAlt: "MiniLabs: Exploring ideas. Engineering possibilities.",
    footerProjects: "Proyek",
    footerDocs: "Dokumentasi",
    footerGithub: "GitHub",
    notFoundTitle: "404: Halaman tidak ditemukan",
    notFoundHeading: "Halaman tidak ditemukan",
    notFoundBody: "Alamat ini tidak ditemukan atau sudah dipindah. Kembali ke beranda atau pilih tujuan di bawah.",
    notFoundCta: "Kembali ke beranda",
    notFoundShortcuts: "Tujuan utama",
    anchorProjects: "proyek",
    anchorAbout: "tentang",
    anchorInstall: "instalasi",
    anchorCapabilities: "kemampuan",
    anchorDocs: "panduan",
  },
  en: {
    navProjects: "Projects",
    navDocs: "Docs",
    navAbout: "About",
    brandLabel: "MiniLabs, home",
    navLabel: "Main navigation",
    langLabel: "Language",
    skipLink: "Skip to content",
    heroKicker: "MiniLabs, open software lab",
    heroLines: ["Ideas are meant", "to be built."],
    heroSub:
      "Turning ideas into working software, then documenting every outcome in the open.",
    heroCtaPrimary: "Explore projects",
    projectsLabel: "Projects",
    projectsTitle: "Catalog & experiments",
    plannedProjectsLabel: "Planned experiments",
    viewProjectCta: "Details & install",
    aboutLabel: "About",
    aboutTitle: "How we work",
    aboutIntro:
      "MiniLabs runs as a small software workshop. Every project begins from one clear engineering problem before expanding in scope.",
    aboutPrinciples: [
      { title: "One problem first", body: "Focus on one practical problem or hypothesis before expanding scope." },
      { title: "Field tested", body: "Every approach is tested on real workflows, including approaches that fall short." },
      { title: "Open by default", body: "Source code, architecture notes, and system boundaries stay public from day one." },
      { title: "Build only enough", body: "New capabilities enter only when required to prove the central idea." },
    ],
    aboutCta: "MiniLabs on GitHub",
    projectEyebrow: "Project",
    quickFactsTitle: "Quick facts",
    factStatus: "Status",
    factSurface: "Interfaces",
    factRuntime: "CLI runtime",
    factLicense: "License",
    factDocs: "Documentation",
    factRepo: "Repository",
    factDocsCount: "{count} guides",
    installTitle: "Installation",
    installIntroDefault: "Follow these steps to install {name}.",
    tabUnix: "macOS / Linux",
    tabWindows: "Windows",
    tabDesktop: "Desktop App",
    capabilitiesTitle: "Key capabilities",
    statusLive: "Available",
    statusBeta: "Beta",
    statusPlanned: "Planned",
    starterDocsTitle: "Start reading",
    docsCta: "Open docs",
    backToProjects: "All projects",
    tryActiveCta: "Open {name}",
    docsIndexTitle: "Documentation",
    docsOverviewLabel: "Overview",
    docsNavLabel: "Documentation navigation",
    docsMenuToggle: "Docs menu",
    docsMenuShort: "Menu",
    docsCloseSheet: "Close panel",
    docsAmendmentsSummary: "Version notes & amendment summary",
    docsViewOnGithub: "View source on GitHub",
    headingAnchorAria: "Link to section",
    tocLabel: "On this page",
    prevDoc: "Previous",
    nextDoc: "Next",
    docsOtherSection: "Other",
    docsCoreSpecsLabel: "Core specs",
    breadcrumbHome: "MiniLabs",
    breadcrumbLabel: "Breadcrumb",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    copyCommandAria: "Copy command",
    copyCodeAria: "Copy code",
    homeTitle: "MiniLabs | Open Software Lab & Experiments",
    homeDesc:
      "MiniLabs is an independent software lab building open source tools from the MiniCode coding agent to a static CMS, with transparent engineering documentation.",
    docsTitleSuffix: "{name} Documentation",
    docsIndexDescFallback:
      "Official {name} documentation covering installation, CLI and TUI workflows, provider setup, security, sandboxing, and project architecture.",
    docsArticleDescFallback:
      "{title} guide in the {section} section of the official {name} documentation by MiniLabs.",
    ogImageAlt: "MiniLabs: Exploring ideas. Engineering possibilities.",
    footerProjects: "Projects",
    footerDocs: "Docs",
    footerGithub: "GitHub",
    notFoundTitle: "404: Page not found",
    notFoundHeading: "Page not found",
    notFoundBody: "No page exists at this address. Return home or open one of the links below.",
    notFoundCta: "Back to home",
    notFoundShortcuts: "Quick links",
    anchorProjects: "projects",
    anchorAbout: "about",
    anchorInstall: "install",
    anchorCapabilities: "capabilities",
    anchorDocs: "guides",
  },
}
