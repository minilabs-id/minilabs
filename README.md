# MiniLabs

Situs publik MiniLabs: hub statis (bilingual **id/en**) untuk proyek &
eksperimen MiniLabs — MiniCode, MiniBug, MiniBot, MiniWord — plus halaman
dokumentasi yang dirender otomatis dari repo tiap proyek.

Situs statis dibuat dengan Bun dan API bawaan Node.js, tanpa
bundler dan tanpa framework. Semua HTML, XML, dan JSON di bawah `site/` adalah
dibuat oleh [`build.ts`](./build.ts); jangan edit hasil di `site/` secara manual.

## Prasyarat

- [Bun](https://bun.sh) `>= 1.1.13` (lihat `engines` di `package.json`)
- `git` (dipakai untuk mengambil dokumentasi proyek saat build)

## Perintah

```sh
bun build.ts     # atau: bun run build  → generate situs ke ./site
bun server.ts    # atau: bun run dev    → dev server + rebuild otomatis (PORT, default 4321)
bun check.ts     # atau: bun run check  → build lalu validasi output (smoke test)
```

`bun check.ts` membangun situs dan memeriksa berkas wajib serta manifest
ARD/ai-catalog, struktur HTML (satu `<h1>`, `<html lang>`, hook no-JS),
konsistensi tautan internal, `sitemap.xml`, dan `robots.txt`. Jalankan perintah ini
sebelum push. CI menjalankan pemeriksaan yang sama.

## Struktur

| Path | Peran |
| :-- | :-- |
| `build.ts` | Generator situs (entry point). Menulis seluruh `site/`. |
| `projects.ts` | **Satu sumber kebenaran** daftar proyek + metadata discovery ARD. |
| `copy.ts` | Salinan/teks antarmuka per bahasa (navigasi, hero, seksi, 404). |
| `catalog.ts` | Pembangun manifest ARD `ard.json` + `ai-catalog.json`. |
| `docs.ts` | Renderer markdown minimal + pengambil `docs/**` dari repo proyek. |
| `server.ts` | Dev server (sajikan `site/`, rebuild saat sumber berubah). |
| `check.ts` | Validator/smoke test output build. |
| `styles.css` | CSS sumber — diminifikasi dan diberi hash konten (`/styles.css?v=…`) untuk cache 1 tahun. |
| `minify.ts` | Minifier CSS zero-dependency. |
| `fonts/` | Font self-hosted (Inter woff2, subset latin) — disalin ke `site/fonts/`. |
| `app.js`, `logo.svg`, `CNAME` | Aset statis yang disalin ke `site/`. |
| `site/`, `.docs-cache/` | Hasil build & cache klon (gitignored). |

## Menambah / mengubah proyek

Edit hanya [`projects.ts`](./projects.ts): tambahkan objek `Project` ke array
`PROJECTS`. `content.id` dan `content.en` masing-masing berisi `tagline`,
`overview`, dan opsional `highlights`, `install` (dengan `command`), serta
`plannedNote`.

- `status`: `"live"`, `"beta"`, atau `"planned"`.
- `repo`: slug `owner/name` GitHub. Jika ada, halaman dokumentasi dibangun dari
  `docs/**.md` (id) dan `docs-en/**.md` (en) repo tersebut; setiap
  bahasa dirender pada namespace-nya sendiri.

## Discovery resource (ARD)

Situs mempublikasikan **[Agentic Resource Discovery](https://github.com/ards-project/ard-spec)**
(ARD) manifest agar agen dan registry dapat menemukan resource yang tersedia di MiniLabs:

- `/.well-known/ard.json` — path kanonik ARD (spesifikasi §5.1).
- `/.well-known/ai-catalog.json` — path pendahulu; isinya setara.
- Tiap halaman menyertakan `<link rel="ard" ...>` dan `<link rel="ai-catalog" ...>`.
- `robots.txt` mencantumkan URL manifest di komentar; tiap halaman juga
  menautkannya lewat `<link rel="ard" ...>`.

Manifest dibangun dari [`catalog.ts`](./catalog.ts) dengan sumber data
`discovery` di [`projects.ts`](./projects.ts). Hanya proyek berstatus `live`
yang punya blok `discovery` yang diiklankan — proyek `planned` sengaja
dikeluarkan agar registry tidak mengindeks resource yang belum ada.

Untuk mendaftarkan proyek yang tersedia, tambahkan blok
`discovery` (lihat tipe `ProjectDiscovery`): `namespace` (segmen URN, mis.
`agent`), `type` (IANA media type, mis. `application/agent-card+json`), `url`
kanonik dokumen artifact, `capabilities`, `tags`, dan `representativeQueries`
(2–5 contoh query natural-language sebagai contoh pertanyaan pencarian).

## Deploy

`.github/workflows/deploy-pages.yml` men-deploy ke **GitHub Pages** pada push ke
`main`, dispatch manual, `repository_dispatch` (`update-docs` dari repo proyek),
dan jadwal harian. Workflow menyimpan cache dokumentasi proyek agar build tidak
selalu klon dari nol.

Cloudflare dipakai **hanya sebagai CDN** di depan GitHub Pages — bukan host
alternatif, dan situs tidak dipindahkan. GitHub Pages tidak mendukung header
kustom (selalu `Cache-Control: max-age=600`), jadi cache panjang diatur lewat
Cache Rules zona `minilabs.id`.

Panduan langkah demi langkah untuk DNS, nameserver, record, proxy, TLS, Cache
Rules, dan verifikasi ada di [`cloudflare/README.md`](./cloudflare/README.md).

Langkah-langkah tersebut juga bisa lewat script idempoten:

```sh
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ZONE=minilabs.id bun cloudflare/setup.ts
```

Aset (`app.js`, `logo.svg`, font, ikon, OG) diberi query `?v=<hash isi>` oleh
build, jadi aman di-cache setahun: perubahan berkas otomatis menghasilkan URL
baru. HTML tidak diberi `?v=` dan tetap revalidasi.

## Lisensi

[MIT](./LICENSE) © 2026 MiniLabs
