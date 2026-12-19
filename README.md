# MiniLabs

Situs publik MiniLabs: hub statis bilingual (**id/en**) untuk proyek dan eksperimen MiniLabs (MiniCode, MiniBug, MiniBot, MiniWord), lengkap dengan halaman dokumentasi gaya GitBook yang dirender otomatis dari repositori tiap proyek.

Situs statis dibangun dengan Bun dan API bawaan Node.js tanpa framework frontend. Satu-satunya dependensi pengembangan adalah `bootstrap-icons` (dibaca saat build untuk menyematkan ikon SVG inline). Seluruh HTML, XML, JSON, CSS, dan JS di bawah `site/` dihasilkan oleh [`build.ts`](./build.ts); jangan ubah berkas di `site/` secara manual.

## Prasyarat

- [Bun](https://bun.sh) `>= 1.1.13` (lihat `engines` di `package.json`)
- `git` (dipakai untuk mengambil dokumentasi proyek dan tanggal komit terakhirnya saat build)

## Perintah

```sh
bun install              # pasang devDependency bootstrap-icons
bun build.ts             # atau: bun run build   → generate situs ke ./site
bun server.ts            # atau: bun run dev     → dev server + rebuild otomatis (PORT, default 4321)
bun check.ts             # atau: bun run check   → build lalu validasi penuh output
bun test docs.test.ts    # jalankan unit test parser markdown, excerpt, minifier, dan utilitas
```

`bun check.ts` memeriksa:

- Kelengkapan berkas wajib (`index.html`, `en/index.html`, `404.html`, stylesheet terpecah, skrip ter-minifikasi, font, ikon, `sitemap.xml`, `robots.txt`, `llms.txt`, `CNAME`, dan manifest ARD).
- Validitas skema `.well-known/ard.json`, `.well-known/ai-catalog.json`, serta berkas lokal `agent-card.json`.
- Struktur HTML tiap halaman (satu `<h1>`, `<html lang>`, hook no-JS, tidak ada `<nav>` bersarang, tidak ada skema URL berbahaya, tabel HTML asli di docs, tautan eksternal ber-`rel="noopener noreferrer"`).
- Standar SEO (arahan `robots`, `hreflang` dwibahasa tanpa duplikasi *self-only*, `og:locale:alternate`, `og:type="article"` pada artikel docs, halaman `404.html` bersih tanpa `og:image`, validitas JSON-LD `@graph`, dan `sitemap.xml` dengan `xmlns:xhtml` tanpa `<lastmod>` palsu maupun halaman `noindex`).
- Keutuhan semua tautan internal lintas halaman dan aset.

Jalankan `bun test docs.test.ts && bun run check` sebelum push.

## Struktur

| Path | Peran |
| :-- | :-- |
| `build.ts` | Generator situs (entry point). Menulis seluruh `site/` secara atomik lewat direktori staging. |
| `projects.ts` | **Satu sumber kebenaran** daftar proyek, narasi, langkah instalasi, metadata SEO, dan discovery ARD. |
| `copy.ts` | Salinan teks antarmuka per bahasa (navigasi, hero, seksi, label docs, 404, fallback SEO). |
| `catalog.ts` | Pembangun manifest ARD (`ard.json`, `ai-catalog.json`) dan `agent-card.json`. |
| `docs.ts` | Pengambil repo docs via git shallow clone, parser `SUMMARY.md`, renderer Markdown ke HTML, ekstraktor excerpt SEO, dan pembaca tanggal komit git. |
| `icons.ts` | Pemuat ikon SVG inline dari `node_modules/bootstrap-icons/icons/`. |
| `logo-grid.ts` | Pembaca matriks 14×9 dari `logo.svg` untuk animasi logo modular di beranda. |
| `motion.ts` | Pembangun markup *text reveal* per kata untuk judul hero. |
| `minify.ts` | Minifier CSS zero-dependency dan bundler/minifier JS berbasis `Bun.build`. |
| `styles.css` | CSS inti lintas halaman (token warna, tipografi, header, footer, tombol). |
| `home.css` | CSS khusus beranda (grid hero, fisika logo modular, katalog proyek, tentang). |
| `project.css` | CSS khusus halaman detail proyek (hero 2 kolom, kartu fakta cepat, tab platform instalasi, daftar kemampuan). |
| `docs.css` | CSS khusus dokumentasi gaya GitBook (sidebar, TOC kanan, pager, tabel responsif, `content-visibility`). |
| `app.js` | Interaksi ringan lintas halaman (salin kode, tab platform, kloning navigasi mobile docs, deteksi bahasa 404). |
| `hero.js` | Efek gerak dan interaksi pointer logo modular khusus beranda (tidak dimuat di halaman lain). |
| `server.ts` | Dev server lokal yang menyajikan `site/` dan membangun ulang otomatis saat berkas sumber berubah. |
| `check.ts` | Validator otomatis dan smoke test output build. |
| `docs.test.ts` | Unit test berbasis `node:test` untuk Markdown, `resolveDocLink`, `extractExcerpt`, `parseSummary`, minifier, ARD, dan logo grid. |
| `docs/WRITING_SKILL.md` | Panduan gaya penulisan dokumentasi dan prinsip audit UI/UX repositori. |
| `fonts/` | Font self-hosted Inter (woff2 subset latin & latin-ext). |
| `logo.svg`, `favicon.svg`, `og.png`, `CNAME`, ikon | Aset statis yang disalin ke `site/` (`favicon.svg` adaptif light/dark; `favicon-48/192/512`, `favicon.ico`, `apple-touch-icon.png`, plus `site.webmanifest` hasil build). |
| `cloudflare/` | Panduan dan skrip idempoten `setup.ts` untuk konfigurasi CDN Cloudflare di depan GitHub Pages. |
| `site/`, `.docs-cache/` | Output build dan cache klon docs (gitignored). |

## Menambah atau mengubah proyek

Sunting [`projects.ts`](./projects.ts) dan tambahkan atau ubah entri `Project` pada array `PROJECTS`:

- `status`: `"live"`, `"beta"`, atau `"planned"`. Proyek berstatus `"planned"` otomatis ditandai `noindex,follow`, dikeluarkan dari `sitemap.xml`, `llms.txt`, dan manifest ARD, namun tetap tampil di katalog beranda.
- `repo`: slug `owner/name` GitHub. Bila diisi, dokumentasi dibangun otomatis dari `docs/**/*.md` (`id`) dan `docs-en/**/*.md` (`en`).
- `facts`: objek opsional `surface`, `runtime`, dan `license` untuk kartu ringkasan teknis dan schema `SoftwareApplication`.
- `content.id` dan `content.en`: berisi `tagline`, `overview`, serta opsional `seoTitle`, `seoDescription`, `docsSeoTitle`, `docsSeoDescription`, `highlights`, `installIntro`, `install` (dengan `platform`: `"unix" | "windows" | "desktop" | "all"`), `installNote`, dan `installNoteDesktop`.

## Arsitektur SEO

Seluruh sinyal SEO dibangun langsung dari `build.ts`, `docs.ts`, `copy.ts`, dan `projects.ts`:

- **Judul & deskripsi terlokalisasi**: setiap halaman memiliki `<title>` unik (tanpa duplikasi antarbahasa) dan `<meta name="description">` informatif. Halaman indeks docs memakai deskripsi terkurasi bila tersedia, sementara artikel docs memakai `extractExcerpt()` dari paragraf prosa pertama Markdown.
- **Kontrol indeks**: proyek `planned`, dokumen spesifikasi internal (`isInternal` dari `SUMMARY.md`), dan `404.html` ditandai `noindex` dan dikecualikan dari `sitemap.xml` serta `llms.txt`.
- **Dwibahasa & sosial**: `<link rel="alternate" hreflang>` dan `og:locale:alternate` hanya dipancarkan pada halaman indexable yang benar-benar memiliki pasangan `id`/`en`. Artikel docs memakai `og:type="article"`. Halaman `404.html` tidak memuat `og:type`, `og:image`, atau `twitter:card`.
- **Structured data (JSON-LD `@graph`)**: beranda memuat `Organization` (dengan `sameAs` GitHub) dan `WebSite`; halaman proyek aktif memuat `SoftwareApplication` dan `BreadcrumbList`; halaman dokumentasi memuat `TechArticle` (dengan `dateModified` dari komit git repo sumber, bukan waktu build) dan `BreadcrumbList`.
- **Sitemap**: `sitemap.xml` menyertakan `xmlns:xhtml` dengan `<xhtml:link rel="alternate" hreflang="id|en|x-default">` untuk setiap URL dwibahasa yang dapat diindeks. Tidak ada tag `<lastmod>` palsu berbasis waktu build.

## Performa & cache aset

- CSS dipecah berdasarkan rute (`/styles.css` + satu stylesheet halaman: `/home.css`, `/project.css`, atau `/docs.css`) dan diminifikasi saat build.
- JS dipecah menjadi `/app.js` (lintas halaman) dan `/hero.js` (khusus beranda), lalu diminifikasi lewat `Bun.build`.
- Seluruh aset statis (CSS, JS, font, `logo.svg`, ikon, `og.png`) diberi parameter `?v=<hash isi>`, sehingga aman di-cache 1 tahun di edge Cloudflare. HTML tidak diberi hash dan tetap direvalidasi.
- Panel menu dan daftar isi mobile pada halaman docs dikloning secara *lazy* saat dibuka agar DOM awal tetap ringan.

## Discovery resource (ARD)

Situs mempublikasikan manifest **[Agentic Resource Discovery](https://github.com/ards-project/ard-spec)** (ARD) dari [`catalog.ts`](./catalog.ts) dan blok `discovery` di [`projects.ts`](./projects.ts):

- `/.well-known/ard.json` — path kanonik ARD.
- `/.well-known/ai-catalog.json` — path pendahulu yang setara.
- `/projects/<slug>/agent-card.json` — kartu agen lokal untuk proyek aktif yang mendeklarasikan `application/agent-card+json`.
- Setiap halaman menautkan manifest lewat `<link rel="ard">` dan `<link rel="ai-catalog">`.

Hanya proyek aktif berstatus non-`planned` yang diiklankan di ARD, `agent-card.json`, dan `llms.txt`.

## Deploy & catatan CI

`.github/workflows/deploy-pages.yml` men-deploy `./site` ke **GitHub Pages** pada push ke `main`, dispatch manual, `repository_dispatch` (`update-docs` dari repo proyek), dan jadwal harian, dengan cache `.docs-cache` agar tidak selalu klon ulang dari nol.

> **Catatan penting CI**: karena `icons.ts` membaca berkas SVG dari `node_modules/bootstrap-icons/icons/`, pastikan langkah `bun install --frozen-lockfile` tersedia di workflow sebelum menjalankan `bun build.ts` agar build di runner bersih berjalan sukses.

Cloudflare dipakai **hanya sebagai CDN** di depan GitHub Pages untuk proxy, TLS **Full (strict)**, dan Cache Rules aset 1 tahun (karena GitHub Pages selalu mengirim `Cache-Control: max-age=600`). Panduan lengkap tersedia di [`cloudflare/README.md`](./cloudflare/README.md), atau jalankan skrip idempoten:

```sh
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ZONE=minilabs.id bun cloudflare/setup.ts --dry-run
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ZONE=minilabs.id bun cloudflare/setup.ts
```

## Lisensi

[MIT](./LICENSE) © 2026 MiniLabs
