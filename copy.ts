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
  heroSub: string
  heroCtaPrimary: string
  heroCtaSecondary: string
  projectsLabel: string
  projectsTitle: string
  activeProjectsLabel: string
  plannedProjectsLabel: string
  plannedProjectsNote: string
  viewProjectCta: string
  aboutLabel: string
  aboutTitle: string
  aboutP1: string
  aboutP2: string
  aboutPrinciples: PrincipleItem[]
  aboutMetaTotal: string
  aboutMetaLive: string
  aboutMetaBeta: string
  aboutMetaPlanned: string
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
  factAvailability: string
  factNotReleased: string
  installTitle: string
  installCta: string
  installIntroDefault: string
  tabUnix: string
  tabWindows: string
  tabDesktop: string
  capabilitiesTitle: string
  roadmapTitle: string
  statusTitle: string
  statusLive: string
  statusBeta: string
  statusPlanned: string
  sourceTitle: string
  sourceIntro: string
  starterDocsTitle: string
  githubCta: string
  docsCta: string
  backToLabs: string
  backToProjects: string
  tryActiveCta: string
  // GitBook Docs
  docsIndexTitle: string
  docsOverviewLabel: string
  docsBack: string
  docsNavLabel: string
  docsMenuToggle: string
  docsDirectoryTitle: string
  docsInternalGroupNote: string
  docsAmendmentsSummary: string
  docsViewOnGithub: string
  headingAnchorAria: string
  tocLabel: string
  prevDoc: string
  nextDoc: string
  docsOtherSection: string
  breadcrumbHome: string
  breadcrumbLabel: string
  quickInstallLabel: string
  // Copy
  copyBtn: string
  copiedBtn: string
  copyCommandAria: string
  copyCodeAria: string
  // Meta & Footer
  homeTitle: string
  homeDesc: string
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
  anchorRoadmap: string
  anchorStatus: string
  anchorSource: string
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
    heroKicker: "Lab perangkat lunak independen",
    heroSub:
      "Kami membangun perangkat lunak dari gagasan yang ingin diuji, lalu mencatat hasil pemakaiannya secara terbuka, termasuk bagian yang gagal.",
    heroCtaPrimary: "Lihat semua proyek",
    heroCtaSecondary: "Cara kami bekerja",
    projectsLabel: "Proyek",
    projectsTitle: "Proyek yang kami kerjakan",
    activeProjectsLabel: "Tersedia sekarang",
    plannedProjectsLabel: "Dalam perencanaan",
    plannedProjectsNote:
      "Untuk tiga rencana berikut, kami masih merumuskan masalah yang ingin diselesaikan dan batas pengerjaannya.",
    viewProjectCta: "Detail & instalasi",
    aboutLabel: "Tentang",
    aboutTitle: "Cara kami bekerja",
    aboutP1:
      "MiniLabs bekerja seperti bengkel kecil perangkat lunak. Tiap proyek dimulai dari satu pertanyaan praktis yang ingin dijawab dengan kode yang bisa langsung dijalankan.",
    aboutP2:
      "Bidang kerjanya bisa beragam, dari alat bantu pemrograman sampai penerbitan statis. Semua catatan perubahan dan hasil uji kami buka agar langkah selanjutnya berpijak pada apa yang benar-benar terjadi.",
    aboutPrinciples: [
      { title: "Satu persoalan dulu", body: "Setiap proyek dibatasi pada satu gagasan utama agar pengujiannya tidak melebar." },
      { title: "Catatan jujur", body: "Hasil uji ditulis apa adanya, termasuk saat suatu pendekatan menemui jalan buntu." },
      { title: "Riwayat terbuka", body: "Perubahan kode, temuan lapangan, dan batas sistem ikut didokumentasikan sejak awal." },
      { title: "Bangun secukupnya", body: "Fitur hanya ditambahkan bila memang diperlukan untuk membuktikan gagasan inti." },
    ],
    aboutMetaTotal: "{total} proyek & eksperimen",
    aboutMetaLive: "{count} tersedia",
    aboutMetaBeta: "{count} beta",
    aboutMetaPlanned: "{count} dalam perencanaan",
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
    factAvailability: "Ketersediaan",
    factNotReleased: "Belum dirilis",
    installTitle: "Instalasi",
    installCta: "Pasang sekarang",
    installIntroDefault: "Ikuti langkah berikut untuk memasang {name}.",
    tabUnix: "macOS / Linux",
    tabWindows: "Windows",
    tabDesktop: "Desktop App",
    capabilitiesTitle: "Kemampuan utama",
    roadmapTitle: "Rencana",
    statusTitle: "Status & rencana awal",
    statusLive: "Tersedia",
    statusBeta: "Beta",
    statusPlanned: "Dalam rencana",
    sourceTitle: "Dokumentasi & kode sumber",
    sourceIntro: "Baca panduan lengkap atau periksa kode sumber {name} langsung di GitHub.",
    starterDocsTitle: "Mulai membaca",
    githubCta: "Buka GitHub",
    docsCta: "Buka dokumentasi",
    backToLabs: "MiniLabs",
    backToProjects: "Semua proyek",
    tryActiveCta: "Buka {name} (Tersedia)",
    docsIndexTitle: "Dokumentasi",
    docsOverviewLabel: "Pengantar",
    docsBack: "Semua dokumentasi",
    docsNavLabel: "Navigasi dokumentasi",
    docsMenuToggle: "Menu dokumentasi",
    docsDirectoryTitle: "Daftar isi dokumentasi",
    docsInternalGroupNote: "Spesifikasi internal dan kontrak kernel yang dibekukan untuk referensi kontributor.",
    docsAmendmentsSummary: "Catatan versi & ringkasan amandemen",
    docsViewOnGithub: "Lihat sumber halaman ini di GitHub",
    headingAnchorAria: "Tautan ke bagian",
    tocLabel: "Di halaman ini",
    prevDoc: "Sebelumnya",
    nextDoc: "Berikutnya",
    docsOtherSection: "Lainnya",
    breadcrumbHome: "MiniLabs",
    breadcrumbLabel: "Jejak navigasi",
    quickInstallLabel: "Pasang cepat",
    copyBtn: "Salin",
    copiedBtn: "Tersalin",
    copyCommandAria: "Salin perintah",
    copyCodeAria: "Salin kode",
    homeTitle: "MiniLabs | Proyek dan eksperimen perangkat lunak",
    homeDesc:
      "Kami membangun proyek dan eksperimen perangkat lunak di MiniLabs, mulai dari coding agent hingga CMS, lalu mencatat hasilnya secara terbuka.",
    ogImageAlt: "MiniLabs: Exploring ideas. Engineering possibilities.",
    footerProjects: "Proyek",
    footerDocs: "Dokumentasi",
    footerGithub: "GitHub",
    notFoundTitle: "404: Halaman tidak ditemukan",
    notFoundHeading: "Halaman tidak ditemukan",
    notFoundBody: "Halaman di alamat ini tidak ada atau sudah dipindah. Kembali ke beranda atau buka salah satu tujuan di bawah.",
    notFoundCta: "Kembali ke beranda",
    notFoundShortcuts: "Tujuan utama",
    anchorProjects: "proyek",
    anchorAbout: "tentang",
    anchorInstall: "instalasi",
    anchorCapabilities: "kemampuan",
    anchorRoadmap: "rencana",
    anchorStatus: "status",
    anchorSource: "sumber",
  },
  en: {
    navProjects: "Projects",
    navDocs: "Docs",
    navAbout: "About",
    brandLabel: "MiniLabs, home",
    navLabel: "Main navigation",
    langLabel: "Language",
    skipLink: "Skip to content",
    heroKicker: "Independent software lab",
    heroSub:
      "We turn ideas into working software to test them in practice, then record the findings openly, including where an approach fails.",
    heroCtaPrimary: "Explore projects",
    heroCtaSecondary: "How we work",
    projectsLabel: "Projects",
    projectsTitle: "Projects we build",
    activeProjectsLabel: "Available now",
    plannedProjectsLabel: "Planned experiments",
    plannedProjectsNote: "These three projects are still in problem definition and scope planning.",
    viewProjectCta: "Details & install",
    aboutLabel: "About",
    aboutTitle: "How we work",
    aboutP1:
      "MiniLabs is an independent software workshop. Each project begins with one practical question we want to answer through code that runs.",
    aboutP2:
      "The topics vary from developer tooling to static publishing. Every change log and test note stays public so the next decision rests on observed results.",
    aboutPrinciples: [
      { title: "One problem first", body: "Each project stays focused on a single core idea so testing stays clear." },
      { title: "Honest notes", body: "Test outcomes are written as observed, including approaches that hit a dead end." },
      { title: "Open history", body: "Code changes, field notes, and system boundaries are documented from the start." },
      { title: "Build only enough", body: "Features are added only when required to prove the underlying idea." },
    ],
    aboutMetaTotal: "{total} projects & experiments",
    aboutMetaLive: "{count} available",
    aboutMetaBeta: "{count} beta",
    aboutMetaPlanned: "{count} planned",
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
    factAvailability: "Availability",
    factNotReleased: "Not yet released",
    installTitle: "Installation",
    installCta: "Install now",
    installIntroDefault: "Follow these steps to install {name}.",
    tabUnix: "macOS / Linux",
    tabWindows: "Windows",
    tabDesktop: "Desktop App",
    capabilitiesTitle: "Key capabilities",
    roadmapTitle: "Roadmap",
    statusTitle: "Status & initial scope",
    statusLive: "Available",
    statusBeta: "Beta",
    statusPlanned: "Planned",
    sourceTitle: "Documentation & source code",
    sourceIntro: "Read the full guides or inspect the {name} source code directly on GitHub.",
    starterDocsTitle: "Start reading",
    githubCta: "Open GitHub",
    docsCta: "Open docs",
    backToLabs: "MiniLabs",
    backToProjects: "All projects",
    tryActiveCta: "Open {name} (Available)",
    docsIndexTitle: "Documentation",
    docsOverviewLabel: "Overview",
    docsBack: "All documentation",
    docsNavLabel: "Documentation navigation",
    docsMenuToggle: "Docs menu",
    docsDirectoryTitle: "Documentation directory",
    docsInternalGroupNote: "Frozen internal specifications and kernel contracts for contributors.",
    docsAmendmentsSummary: "Version notes & amendment summary",
    docsViewOnGithub: "View source on GitHub",
    headingAnchorAria: "Link to section",
    tocLabel: "On this page",
    prevDoc: "Previous",
    nextDoc: "Next",
    docsOtherSection: "Other",
    breadcrumbHome: "MiniLabs",
    breadcrumbLabel: "Breadcrumb",
    quickInstallLabel: "Quick install",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    copyCommandAria: "Copy command",
    copyCodeAria: "Copy code",
    homeTitle: "MiniLabs | Software projects and experiments",
    homeDesc:
      "We build software projects and experiments at MiniLabs, from coding agents to a CMS, and record what the tests show.",
    ogImageAlt: "MiniLabs: Exploring ideas. Engineering possibilities.",
    footerProjects: "Projects",
    footerDocs: "Docs",
    footerGithub: "GitHub",
    notFoundTitle: "404: Page not found",
    notFoundHeading: "Page not found",
    notFoundBody: "No page exists at this address. Return to the home page or open one of the links below.",
    notFoundCta: "Back to home",
    notFoundShortcuts: "Quick links",
    anchorProjects: "projects",
    anchorAbout: "about",
    anchorInstall: "install",
    anchorCapabilities: "capabilities",
    anchorRoadmap: "roadmap",
    anchorStatus: "status",
    anchorSource: "source",
  },
}
