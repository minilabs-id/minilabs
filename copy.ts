// Salinan chrome antarmuka (non-konten proyek) per bahasa.
// `<html lang>`, navigasi, hero, section, footer, label seksi detail, dan meta.
// konten proyek (tagline/overview/dst) terlokalisasi terpisah di projects.ts.
// Semua nilai di sini adalah TEKS BIASA (tanpa HTML) — build.ts meng-escape-nya.
//
// Posisi MiniLabs: kotak pasir untuk menguji ide-ide liar lewat baris kode.
// Sengaja digeneralkan — TIDAK mengklaim "open source" sebagai identitas,
// dan TIDAK mengklaim semua proyeknya soal AI.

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

export interface SiteCopy {
  navProjects: string
  navAbout: string
  /** aria-label tautan logo. */
  brandLabel: string
  /** aria-label navigasi utama. */
  navLabel: string
  /** aria-label pemilih bahasa. */
  langLabel: string
  /** Teks skip-link. */
  skipLink: string
  /** Kicker kecil di atas judul hero. */
  heroKicker: string
  heroSub: string
  /** CTA utama; `{name}` diganti nama proyek unggulan di build.ts. */
  heroCtaPrimary: string
  heroCtaSecondary: string
  projectsLabel: string
  projectsTitle: string
  aboutLabel: string
  aboutTitle: string
  aboutP1: string
  aboutP2: string
  aboutPrinciples: string[]
  // {total}/{live}/{planned} diganti di build.ts
  aboutMeta: string
  aboutCta: string
  projectEyebrow: string
  installTitle: string
  installCta: string
  installIntro: string
  capabilitiesTitle: string
  roadmapTitle: string
  statusTitle: string
  statusLive: string
  statusBeta: string
  statusPlanned: string
  sourceTitle: string
  sourceIntro: string
  githubCta: string
  docsCta: string
  docsCtaNote: string
  backToLabs: string
  docsIndexTitle: string
  docsBack: string
  homeTitle: string
  homeDesc: string
  /** alt untuk og:image / twitter:image. */
  ogImageAlt: string
  // 404
  notFoundTitle: string
  notFoundHeading: string
  notFoundBody: string
  notFoundCta: string
  // Anchor id seksi halaman detail (dilokalisasi agar konsisten dengan <html lang>).
  anchorInstall: string
  anchorCapabilities: string
  anchorRoadmap: string
  anchorStatus: string
  anchorSource: string
}

export const CHROME: Record<Lang, SiteCopy> = {
  id: {
    navProjects: "Proyek",
    navAbout: "Tentang",
    brandLabel: "MiniLabs — beranda",
    navLabel: "Navigasi utama",
    langLabel: "Bahasa",
    skipLink: "Lewati ke konten",
    heroKicker: "Eksperimen independen",
    heroSub:
      "Kami menguji ide dengan merancang, membangun, dan melihat hasilnya.",
    heroCtaPrimary: "Lihat {name} →",
    heroCtaSecondary: "Semua proyek",
    projectsLabel: "Proyek",
    projectsTitle: "Proyek MiniLabs",
    aboutLabel: "Tentang",
    aboutTitle: "Tentang MiniLabs",
    aboutP1:
      "MiniLabs adalah ruang kerja independen untuk menguji gagasan lewat perangkat lunak. Kami memilih satu persoalan, merancang solusi, lalu membangun secukupnya untuk melihat apakah gagasan itu berguna.",
    aboutP2:
      "Proyeknya mencakup berbagai bidang. Kami mencatat perubahan dan hasil pengujian agar keputusan berikutnya bertumpu pada apa yang benar-benar terjadi.",
    aboutPrinciples: [
      "Fokus: Tiap proyek dibatasi pada gagasan yang sedang diuji.",
      "Berbasis hasil: Catat bukti, termasuk saat pendekatan tidak berhasil.",
      "Terdokumentasi: Catat perubahan dan temuan selama pengerjaan.",
      "Sederhana: Bangun hanya bagian yang dibutuhkan untuk menguji gagasan.",
    ],
    aboutMeta: "{total} proyek & eksperimen — {live} aktif, {planned} dalam perencanaan.",
    aboutCta: "GitHub ↗",
    projectEyebrow: "Proyek",
    installTitle: "Instalasi",
    installCta: "Cara instal",
    installIntro: "Pasang CLI dengan Bun, atau unduh installer Windows dan Linux langsung dari sini.",
    capabilitiesTitle: "Kemampuan",
    roadmapTitle: "Rencana",
    statusTitle: "Status",
    statusLive: "Tersedia",
    statusBeta: "Beta",
    statusPlanned: "Dalam rencana",
    sourceTitle: "Kode sumber",
    sourceIntro: "Lihat kode sumber MiniCode.",
    githubCta: "GitHub ↗",
    docsCta: "Dokumentasi →",
    docsCtaNote: "",
    backToLabs: "← MiniLabs",
    docsIndexTitle: "Dokumentasi",
    docsBack: "← Dokumentasi",
    homeTitle: "MiniLabs — proyek dan eksperimen perangkat lunak",
    homeDesc:
      "MiniLabs membangun proyek dan eksperimen perangkat lunak, dari coding agent hingga CMS. Setiap proyek menguji gagasan tertentu dan berkembang sesuai hasilnya.",
    ogImageAlt: "MiniLabs — Exploring ideas. Engineering possibilities.",
    notFoundTitle: "404 — Halaman tidak ditemukan",
    notFoundHeading: "Halaman tidak ditemukan",
    notFoundBody: "Alamat ini tidak ditemukan. Periksa tautan atau kembali ke beranda MiniLabs.",
    notFoundCta: "Kembali ke beranda",
    anchorInstall: "instalasi",
    anchorCapabilities: "kemampuan",
    anchorRoadmap: "rencana",
    anchorStatus: "status",
    anchorSource: "sumber",
  },
  en: {
    navProjects: "Projects",
    navAbout: "About",
    brandLabel: "MiniLabs — home",
    navLabel: "Main navigation",
    langLabel: "Language",
    skipLink: "Skip to content",
    heroKicker: "Independent experiments",
    heroSub:
      "We test ideas by designing, building, and checking what works.",
    heroCtaPrimary: "See {name} →",
    heroCtaSecondary: "All projects",
    projectsLabel: "Projects",
    projectsTitle: "Built here.",
    aboutLabel: "About",
    aboutTitle: "About MiniLabs",
    aboutP1:
      "MiniLabs is an independent workspace for testing ideas through software. We choose a problem, design a solution, then build only enough to see whether the idea is useful.",
    aboutP2:
      "Our projects span different fields. We record changes and test results so the next decision reflects what actually happened.",
    aboutPrinciples: [
      "Focused: Each project is scoped around the idea being tested.",
      "Evidence-led: Record what the test shows, including when an approach fails.",
      "Documented: Record changes and findings as the work progresses.",
      "Simple: Build only what is needed to test the idea.",
    ],
    aboutMeta: "{total} projects & experiments — {live} live, {planned} planned.",
    aboutCta: "GitHub ↗",
    projectEyebrow: "Project",
    installTitle: "Install",
    installCta: "Install guide",
    installIntro: "Install the CLI with Bun, or download the Windows and Linux installers directly here.",
    capabilitiesTitle: "Capabilities",
    roadmapTitle: "Roadmap",
    statusTitle: "Status",
    statusLive: "Available",
    statusBeta: "Beta",
    statusPlanned: "Planned",
    sourceTitle: "Source code",
    sourceIntro: "View the MiniCode source code.",
    githubCta: "GitHub ↗",
    docsCta: "Documentation →",
    docsCtaNote: "",
    backToLabs: "← MiniLabs",
    docsIndexTitle: "Documentation",
    docsBack: "← Documentation",
    homeTitle: "MiniLabs — software projects and experiments",
    homeDesc:
      "MiniLabs builds software projects and experiments, from coding agents to a CMS. Each project tests a specific idea and develops according to what the results show.",
    ogImageAlt: "MiniLabs — Exploring ideas. Engineering possibilities.",
    notFoundTitle: "404 — Page not found",
    notFoundHeading: "Page not found",
    notFoundBody: "This address was not found. Check the link or return to the MiniLabs home page.",
    notFoundCta: "Back to home",
    anchorInstall: "install",
    anchorCapabilities: "capabilities",
    anchorRoadmap: "roadmap",
    anchorStatus: "status",
    anchorSource: "source",
  },
}
