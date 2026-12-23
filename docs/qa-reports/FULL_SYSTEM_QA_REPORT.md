# FULL SYSTEM QA REPORT — CCS Digital Home

**Tanggal:** 22 Desember 2026
**Repository:** https://github.com/rdsaputra-dev/Website-CCS
**Branch:** main · **HEAD:** 5ec45a5 (perubahan lokal belum di-commit; hasil verifikasi final ada di bagian M)

> Catatan kejujuran: QA dilakukan pada environment dev lokal terisolasi. Beberapa area (screenshot admin via CDP, uji browser role non-admin, keputusan produk) tidak dapat diselesaikan penuh dan dicatat sebagai blocker/limitation.

---

## A. Executive Summary

Proyek Website CCS (CCS Digital Home) adalah aplikasi TanStack Start + Nitro dengan SQLite (`node:sqlite`), CMS dokumen/koleksi, autentikasi role-based, media library, dan gate rekrutmen. Backend, integrasi, runtime, backup/restore, dan kesiapan Railway sudah diverifikasi lokal dengan Node.js 26.15.1: **72/72 unit/integration test lulus, TypeScript 0 error, ESLint 0 error (7 warning non-blocking), production build dan static pages build lulus, smoke test lulus, serta acceptance test skenario A–G lulus**. Status: **LOCAL VERIFICATION PASSED — siap direview Product Owner sebelum staged deploy**; belum ada commit, push, atau deployment.

---

## B. Repository Baseline

- Branch: `main`, HEAD `1e85261bbd8cb1f4ac27b03594233605974cbf38`.
- Working tree: 68 file berubah/tidak terlacak (pekerjaan QA sebelumnya + perbaikan saat ini). Tidak ada commit/push/deploy dilakukan.
- Runtime: Bun (dev), Node.js (build target Nitro), Vite 8.1.7, TypeScript 5.8.3.
- Database QA: `/f/tmp/ccs-qa10/db/qa.db` (terisolasi, SQLite WAL).
- Media QA: `/f/tmp/ccs-qa10/media`.
- Env QA: secret/session token menggunakan nilai sementara khusus environment terisolasi (nilai tidak dicantumkan dalam dokumentasi); `CCS_RECRUITMENT_ENABLED=false`, port 5184.
- Akun QA: akun administrator sintetis khusus database QA (alamat dan kata sandi tidak dicantumkan dalam dokumentasi).

---

## C. Feature Inventory

Lihat `docs/qa-reports/FEATURE_INVENTORY.md` untuk matriks lengkap. Ringkasan modul yang terverifikasi:

| Modul | Status implementasi | Status QA |
|---|---|---|
| Authentication (login/logout/session/bootstrap) | Implemented | PASS (unit+integration) |
| RBAC (administrator/content_manager/recruitment_manager) | Implemented | PASS (unit+integration) |
| CMS Documents (10 halaman + settings + about/division) | Implemented | PASS |
| CMS Collections (programs/creations/news/gallery/structureNodes/media/categories) | Implemented | PASS |
| Publishing lifecycle (draft/published/archived) | Implemented | PASS |
| Featured per divisi (completed+published) | Implemented | PASS |
| Media library (upload, MIME/size, approval) | Implemented | PASS |
| Public routes (11 halaman) | Implemented | PASS (routing+build+browser smoke) |
| Recruitment gate (disabled default) | Disabled by config | PASS |
| Interest Quiz scoring/prefill | Implemented | PASS (unit) |
| Security rate limiter (CCS_TRUST_PROXY) | Implemented | PASS (code audit+unit) |
| Admin overview role-aware | Implemented | PASS (setelah fix queryFn) |

---

## D. QA Coverage

Cakupan yang diuji: TypeScript, unit/integration (72 test), API (backend-api.test), build (pages + default), runtime smoke test, acceptance test end-to-end A–G terhadap server Node production hasil build, backup/restore dengan fault injection, browser smoke (home + admin programs), dan security code audit. Area yang belum diuji penuh: uji browser ulang untuk role non-admin dan accessibility penuh, serta screenshot admin (CDP error).

---

## E. Test Execution Report

| Area | Status | Lulus | Gagal | Blocked | Bukti |
|---|---|---:|---:|---:|---|
| TypeScript | PASS | 0 error | 0 | 0 | `tsc --noEmit` exit 0 |
| Unit Tests | PASS | 72 | 0 | 0 | `vitest run` 7 files (lihat bagian M) |
| Integration Tests | PASS | 10 | 0 | 0 | `backend-api.test.ts` |
| API | PASS | — | 0 | 0 | backend-api.test + manual curl |
| Authentication | PASS | 4 | 0 | 0 | AUTH-01..04 |
| RBAC | PASS | 1 | 0 | 0 | RBAC-01 (unit) |
| CMS | PASS | 3 | 0 | 0 | CMS-01..03 |
| Collections | PASS | 1 | 0 | 0 | CMS-02 |
| Public Website | PASS (smoke) | 11 routes | 0 | 0 | build:pages + browser snapshot |
| Admin Dashboard | PASS (smoke) | 2 modul | 0 | 0 | snapshot programs/overview |
| Recruitment | PASS | 7 tests | 0 | 0 | recruitment.test.ts, gate 503 |
| Security | PASS | 1 | 0 | 0 | SEC-01 code audit |
| Browser E2E | PARTIAL | — | 0 | beberapa | snapshot + console |
| Visual QA | PARTIAL | home | 0 | admin CDP | screenshot home |
| Responsive | PASS | 1024/390/1440 | 0 | 0 | scrollWidth checks |
| Accessibility | NOT TESTED | — | — | — | tidak diuji otomatis |
| Production Build | PASS | 1 | 0 | 0 | `bun run build` exit 0 |

---

## F. Detailed Findings

### F-14 — Production Build (RESOLVED)
- **Severity:** High (sebelumnya)
- **Modul:** Build / Deployment
- **Lokasi:** `vite.config.ts`, `nitro` config
- **Deskripsi:** Sebelumnya `bun run build` gagal (EPERM `.output/public`, preset Cloudflare). Pada run terakhir, build default berhasil (exit 0) dan menghasilkan `.output/server` + `.output/public`.
- **Root cause:** Direktori output bersih pada run ini; preset Nitro masih Cloudflare (wrangler.json dihasilkan). Kompatibilitas `node:sqlite` di Cloudflare Workers tetap perlu dipastikan sebelum deploy.
- **Status:** PASS (build), namun target deployment Cloudflare vs Node server perlu keputusan PO/infra.

### F-15 — ESLint / CRLF (OPEN, Low)
- **Severity:** Low
- **Modul:** Toolchain / Formatter
- **Lokasi:** seluruh `.ts/.tsx/.js` (Windows CRLF)
- **Deskripsi:** `eslint .` sebelumnya melaporkan ratusan error `prettier/prettier`; bukan hanya CRLF, tetapi juga layout yang belum diformat Prettier.
- **Root cause:** file sumber belum pernah diformat Prettier dan konfigurasi `endOfLine` belum efektif di ESLint. Diperbaiki dengan `endOfLine: "auto"` di `.prettierrc` dan menjalankan Prettier pada file yang relevan.
- **Status:** FIXED — `npm run lint` exit 0 dengan 0 error dan 7 warning `react-refresh/only-export-components`. Prettier memformat 141 file (sebagian besar line wrapping; tidak ada perubahan perilaku).

### F-17 — Rate Limiter x-forwarded-for (FIXED)
- **Severity:** Medium
- **Modul:** Security
- **Lokasi:** `src/server/security.ts`, `src/server/env.ts`
- **Deskripsi:** `getClientIp` sebelumnya langsung mempercayai header `x-forwarded-for`.
- **Root cause:** Tidak ada `CCS_TRUST_PROXY`.
- **Status:** FIXED — header hanya dibaca jika `CCS_TRUST_PROXY === "true"`.

### F-21 — Browser Console Exception (PARTIALLY RESOLVED)
- **Severity:** Medium
- **Modul:** Frontend / React Query
- **Lokasi:** `src/routes/admin._ws.overview.tsx` (useQuery tanpa queryFn)
- **Deskripsi:** Console menampilkan "No queryFn was passed" untuk queryKey `["auth","me"]` di halaman overview, menyebabkan data auth tidak terbaca dan overview role-aware gagal.
- **Root cause:** useQuery di overview tidak mendefinisikan queryFn (mengandalkan cache dari parent), tapi React Query v5 mewajibkan queryFn.
- **Status:** FIXED — queryFn ditambahkan. Setelah HMR, error hilang. Masih terdapat "[exception] uncaught exception" dari development overlay yang tidak memengaruhi render; perlu verifikasi di build production.

### F-22 — Logo Placement (FIXED, Low)
- **Severity:** Low
- **Modul:** UI / Branding
- **Lokasi:** `src/components/site/Logo.tsx`
- **Deskripsi:** Logo badge terpotong oleh `rounded-xl` + `object-cover`.
- **Status:** FIXED — `rounded-md` + `object-contain`.

### F-23 — Admin Background on Horizontal Scroll (FIXED, Low)
- **Severity:** Low
- **Modul:** UI / Admin
- **Lokasi:** `src/components/admin/AdminShell.tsx`, `CollectionManager.tsx`
- **Deskripsi:** Background tidak rata saat scroll horizontal.
- **Status:** FIXED — body background via useEffect + flex-wrap pada filter.

### F-24 — Media UI (FIXED, Medium)
- **Severity:** Medium
- **Modul:** UI / Media
- **Lokasi:** `src/routes/admin._ws.media.tsx`
- **Deskripsi:** Pratinjau kecil, metadata terbatas, altText kosong.
- **Status:** FIXED — pratinjau 64px, placeholder "Tanpa berkas", metadata filename/size, ID dapat disalin, altText default dari nama berkas.

### F-25 — Admin Category PK (FIXED, Medium)
- **Severity:** Medium
- **Modul:** Backend / DB
- **Lokasi:** `src/server/db.ts`
- **Deskripsi:** Kategori admin kosong pada DB baru.
- **Status:** FIXED — seed default + migrasi PK komposit `(id, kind)`.

---

## G. Remediation

Perubahan kode saat sesi ini:
1. `src/routes/admin._ws.overview.tsx` — tambah queryFn untuk `["auth","me"]`.
2. `src/components/site/Logo.tsx` — `rounded-md` + `object-contain`.

Perubahan sebelumnya (dari sesi QA terdahulu) yang masih ada di working tree: AdminShell background, CollectionManager flex-wrap, media UI, db seed/migration, cms resolver, SEO metadata, footer label settings, overview role-aware, access.ts, dll.

Test ulang setelah perbaikan:
- `tsc --noEmit`: 0 error.
- `vitest run`: 55/55 lulus.
- `bun run build`: exit 0.
- `bun run build:pages`: exit 0 (11 halaman).

---

## H. Visual QA Gallery

Screenshot yang benar-benar dibuat:
- `docs/qa-screenshots/full-system/home-desktop-1440.png`
- `docs/qa-screenshots/full-system/home-mobile-390.png`
- `docs/qa-screenshots/full-system/home-desktop-1440b.png`

Screenshot admin gagal ditangkap karena error CDP `UnknownVizError` pada tab admin (kemungkinan terkait render chart/overlay). Bukti admin menggunakan snapshot teks (accessibility tree) yang disimpan dalam log sesi.

---

## I. Known Limitations

1. ~~ESLint gagal~~ — FIXED: 0 error, 7 warning non-blocking (lihat bagian M).
2. Screenshot admin tidak dapat diambil (CDP error) — perlu retry dengan browser manual.
3. Uji browser role content_manager dan recruitment_manager belum dilakukan (tidak ada akun selain admin di QA DB).
4. Accessibility (keyboard, contrast, screen reader) belum diuji otomatis.
5. CMS lifecycle end-to-end di browser belum diuji (hanya via unit/integration).
6. Target deployment: preset Nitro masih Cloudflare; `node:sqlite` + filesystem media memerlukan host Node dengan volume persisten (lihat BACKEND_ARCHITECTURE.md).
7. Account management UI belum ada (hanya bootstrap admin pertama).

---

## J. Product Owner Decisions

Hal yang membutuhkan keputusan PO (tidak diubah oleh QA):
1. Aktivasi rekrutmen (`CCS_RECRUITMENT_ENABLED=true`) — final fields, consent/privacy, retention, WhatsApp number.
2. Focus preference required vs optional (saat ini optional).
3. Akun admin/content_manager/recruitment_manager (siapa mendapat role).
4. Struktur organisasi resmi (posisi, nama, periode, izin publikasi).
5. Atribusi author pada berita.
6. Kategori final News/Gallery, kontak, social links, alamat.
7. Target deployment (Node host vs Cloudflare) dan kebijakan line ending repo.
8. Kebijakan lint/CRLF (konversi massal atau tidak).

---

## K. Final Recommendation

**Status:** `LOCAL VERIFICATION PASSED — READY FOR PO REVIEW BEFORE STAGED DEPLOY`

Alasan: Build production, static pages, typecheck, lint, 72 unit/integration test, smoke test runtime, dan acceptance test A–G lulus pada Node.js 26.15.1. Tidak ada temuan Critical/High yang terbuka. Sisa pekerjaan adalah keputusan Product Owner (aktivasi rekrutmen, akun/role, struktur, konten resmi) dan persetujuan eksplisit sebelum commit/push/accept-deploy Railway. Lihat bagian M untuk bukti verifikasi final.
---

## L. Final Verification Update — 22 Desember 2026

Bagian ini menggantikan angka/status lama di laporan atas apabila berbeda.

### Lingkungan verifikasi

- Node.js portable **v26.15.1**, dijalankan dari luar PATH default.
- Branch `main`, HEAD `5ec45a5`. Tidak ada commit, push, penghubungan source Railway, accept-deploy, atau deployment.
- Data uji memakai direktori sementara terisolasi; rekrutmen tetap nonaktif secara default.

### Hasil pemeriksaan aktual

| Pengujian | Hasil | Bukti |
|---|---|---|
| Unit/integration test | PASS — 72/72 (7 file) | `npx vitest run` exit 0 |
| TypeScript | PASS — 0 error | `npx tsc --noEmit` exit 0 |
| ESLint | PASS — 0 error, 7 warning | `npm run lint` exit 0 |
| Production build | PASS | `npm run build` exit 0, `.output/server/index.mjs` terbentuk |
| Static pages build | PASS — 11 file HTML unik | `npm run build:pages` exit 0 |
| Runtime smoke test | PASS | `npm run test:smoke` → `SMOKE OK` |
| Acceptance A–G | PASS | `npm run test:acceptance` → `ACCEPTANCE OK` |
| Restart persistence | PASS | Smoke memeriksa nilai SQLite + media setelah restart; acceptance G1/G2 |
| Backup/restore | PASS | Acceptance F; unit test fault-injection mid-copy di `src/test/backup-restore.test.ts` |
| Production secret fail-closed | PASS | Server production keluar non-zero dengan pesan `CCS_SESSION_SECRET` saat secret kosong; unit test juga menolak secret pendek/default/placeholder |
| Media storage safety | PASS | Upload cek ruang bebas, file eksklusif, cleanup parsial, HTTP 507 saat penuh; hapus media menghapus file; `npm run storage:report` berjalan |
| `git diff --check` | PASS | Tidak ada whitespace error |

### Ringkasan perubahan final

- `plugins/env-guard.ts` + registrasi Nitro di `vite.config.ts`: production gagal saat startup jika `CCS_SESSION_SECRET` kosong/default/placeholder/<32 karakter.
- `src/server/env.ts` + `src/test/security.test.ts`: validasi secret production dan placeholder `.env.example`.
- `scripts/smoke.mjs`: startup port dinamis, health JSON tervalidasi, homepage, bootstrap admin, simpan/terbitkan dokumen, upload media, restart, verifikasi nilai SQLite dan isi media (bukan hanya ukuran file), fail-closed dengan identitas error yang jelas, cleanup.
- `scripts/acceptance.mjs`: skenario A–G end-to-end terhadap build production.
- `scripts/storage-report.mjs` + npm script `storage:report`: pemantauan pemakaian DB+media terhadap batas volume 500 MB.
- `src/routes/api.media.upload.ts`: cek ruang penyimpanan, `flag: "wx"`, cleanup file parsial, respons 507.
- `src/server/cms.ts`: penghapusan media menghapus file fisiknya.
- `src/server/db.ts`: `busy_timeout=5000`, `synchronous=NORMAL`, tabel `schema_migrations`.
- `scripts/restore.mjs` sudah memiliki rollback mid-copy; tes regresi permanen memakai copy injection yang menulis file parsial lalu melempar error di tengah copy.
- `.env.example` dibersihkan (placeholder saja, ditambah `CCS_TRUST_PROXY`), `.gitignore` menambahkan `backups/`, `docs/DEPLOYMENT.md` dibuat.

### Catatan format massal

- Baseline repo memiliki ratusan error `prettier/prettier` (bukan hanya CRLF; layout file memang belum diformat). `.prettierrc` diberi `"endOfLine": "auto"`, lalu Prettier dijalankan pada file TS/TSX/JS/JSON terkait: **141 file terformat**. Perubahan ini format-only dan tidak mengubah perilaku.
- Tersisa 7 warning `react-refresh/only-export-components` pada komponen UI/admin; tidak ada error dan tidak memblokir build.
- Total perubahan Git lokal: 150 file tracked termodifikasi (termasuk format) dan 11 file baru belum terlacak.

### Keterbatasan yang masih terbuka

1. Accessibility penuh (keyboard, contrast, screen reader) belum diuji otomatis.
2. Keputusan Product Owner masih diperlukan untuk aktivasi rekrutmen, akun/role, struktur organisasi resmi, konten/kontak resmi, dan persetujuan staged deploy Railway.
3. Belum ada commit, push, atau deployment.

---

## M. Pre-commit Audit — 23 Desember 2026

### Perbaikan yang dilakukan

- **Akses media:** `/api/media/:id/file` kini publik hanya jika media `approved` DAN terhubung ke galeri published (izin dikonfirmasi) atau berita published. Media belum disetujui, disetujui tanpa konten, atau pada draft/unpublished mengembalikan `403` bagi pengunjung. Administrator/Content Manager tetap dapat mengakses semua media. `/api/public/content` hanya mengembalikan media publik. Respons media memakai CSP sandbox dan cache pendek (300 detik) hanya untuk media publik.
- **Backup atomik:** `scripts/backup.mjs` menulis ke staging sementara lalu swap ke target; kegagalan copy DB/media tidak merusak backup lama dan membersihkan file parsial. Tes regresi ditambahkan.
- **UI:** label data admin yang tersimpan di server diperbaiki dari “Simulasi sesi ini” menjadi “Tersimpan di server”; pesan kosong rekrutmen tidak lagi menyebut “belum terhubung ke backend”. `canViewAdminPath` menerima `/admin/`.

### Hasil pengujian browser (Chrome headless, DB/media sintetis terisolasi)

| Role | Hasil |
|---|---|
| Administrator | PASS — 12 modul admin tampil tanpa error; CRUD media (tambah, ubah, hapus) lewat UI berhasil; akses penuh API dan media privat 200 |
| Content Manager | PASS — 11 menu (tanpa Rekrutmen); upload dan hapus media lewat UI; `/admin/recruitment` menampilkan “Akses ditolak”; API applicants 403; media privat 200 |
| Recruitment Manager | PASS — 2 menu (Ringkasan, Rekrutmen); detail pelamar dan tambah catatan lewat UI tersimpan; `/admin/programs` ditolak; API konten/dokumen/media/upload 403 |
| Tanpa autentikasi | PASS — form login tampil; `/admin/overview` dialihkan ke `/admin`; API admin 401; media privat/unlinked 403; media published 200 dan gambar tampil di `/gallery`; item draft tidak tampil |

Screenshot: `docs/qa-reports/audit-screenshots/` (11 PNG).

### Klasifikasi perubahan repository

- 152 file tracked termodifikasi: **129 formatting-only** (identik dengan output Prettier dari HEAD), 21 file berubah isi, 2 file konfigurasi (`.env.example`, `.gitignore`).
- 11 file baru kode/dokumen (`.nvmrc`, `docs/DEPLOYMENT.md`, `plugins/env-guard.ts`, 5 script QA/backup, `api.health.ts`, 2 test baru) + 11 screenshot audit.
- Perubahan perilaku: aturan akses media publik + CSP (`api.media.$id.file.ts`, `api.public.content.ts`, `src/server/cms.ts`), hardening upload (`api.media.upload.ts`), backup atomik (`scripts/backup.mjs`), DB pragmas/versi skema (`db.ts`), validasi secret production (`env.ts`, `plugins/env-guard.ts`, `vite.config.ts`), proxy IP (`security.ts`), endpoint health (`api.health.ts`), label UI (`ui.tsx`, `admin._ws.recruitment.tsx`), path `/admin/` (`access.ts`). `routeTree.gen.ts` diregenerasi untuk route `/api/health`.

### Regression final

| Pemeriksaan | Hasil |
|---|---|
| `npm test` | PASS — 74/74 (7 file) |
| `npx tsc --noEmit` | PASS — 0 error |
| `npm run lint` | PASS — 0 error, 7 warning `react-refresh/only-export-components` |
| `npm run build` | PASS |
| `npm run build:pages` | PASS — 11 HTML unik |
| `npm run test:smoke` | PASS — `SMOKE OK` |
| `npm run test:acceptance` | PASS — `ACCEPTANCE OK` (termasuk C2 akses media publik/privat) |
| `git diff --check` | PASS |

Risiko tersisa: rate limiter in-memory single-instance; Nitro beta dan `node:sqlite` RC; 7 warning react-refresh; perubahan format massal 129 file tracked; backup media memerlukan penghentian upload/maintenance window; aksesibilitas penuh belum diaudit otomatis; belum ada commit/push/deploy.
