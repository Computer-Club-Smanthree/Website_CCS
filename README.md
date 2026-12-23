# CCS Digital Home

Website resmi **Computer Club SMAN 3 Kotabumi (CCS)** untuk memperkenalkan organisasi, divisi, program, karya, aktivitas, informasi, dan proses penerimaan anggota.

## Fitur

- Halaman publik untuk profil organisasi, divisi Coding dan Graphic Design, program, karya, berita, galeri, anggota, dan rekrutmen.
- Dashboard administrasi untuk mengelola konten website.
- Pengelolaan konten dengan status publikasi `draft`, `published`, dan `archived`.
- Autentikasi pengguna dan Role-Based Access Control (RBAC).
- Pengunggahan dan penyajian media melalui endpoint terkontrol.
- Audit log untuk aktivitas perubahan data.
- API publik yang hanya menyajikan konten yang memenuhi aturan publikasi dan izin.

## Teknologi dan arsitektur

- **Aplikasi web:** TanStack Start, React, dan TypeScript.
- **Styling:** Tailwind CSS.
- **Server/API:** TanStack Start Server Routes dan runtime Nitro.
- **Database:** SQLite melalui modul bawaan Node.js `node:sqlite` (`DatabaseSync`), dengan mode WAL dan foreign key.
- **Autentikasi:** session cookie `HttpOnly` dan `SameSite=Lax`, password hashing menggunakan `scrypt`, serta pemeriksaan peran di sisi server.
- **Media:** filesystem lokal yang ditentukan melalui `CCS_MEDIA_DIR`.

Skema database dibuat dan diperbarui otomatis ketika server melakukan inisialisasi.

## Persyaratan

- Node.js **26.15.1** (dipatok exact di `.nvmrc` dan `package.json` `engines.node`), dengan dukungan modul bawaan `node:sqlite`.
- npm.
- Sistem operasi yang dapat menjalankan aplikasi Node.js.

## Menjalankan secara lokal

1. Clone repository dan masuk ke direktori proyek:

   ```bash
   git clone https://github.com/CCS-SMAN3-Kotabumi/Website_demo.git
   cd Website_demo
   ```

2. Pasang dependensi:

   ```bash
   npm install
   ```

   Jika menggunakan lockfile npm yang tersedia, `npm ci` dapat digunakan untuk instalasi yang lebih konsisten.

3. Buat file konfigurasi lokal:

   **PowerShell**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS/Linux**
   ```bash
   cp .env.example .env
   ```

4. Edit file `.env`. Ganti nilai secret dan token bootstrap dengan nilai acak yang hanya diketahui pengelola. Contoh membuat nilai acak melalui Node.js:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

5. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

   Buka alamat lokal yang ditampilkan di terminal.

## Membuat Administrator pertama

1. Pastikan `CCS_ADMIN_BOOTSTRAP_TOKEN` sudah diisi di file `.env`.
2. Buka halaman `/admin`.
3. Saat belum ada akun pengguna, formulir **Buat Administrator Pertama** akan tersedia.
4. Masukkan nama, email, kata sandi minimal 8 karakter, dan token bootstrap.
5. Setelah Administrator berhasil dibuat, kosongkan `CCS_ADMIN_BOOTSTRAP_TOKEN` pada `.env`, lalu restart server.

Belum ada layar manajemen akun di antarmuka admin. Penambahan akun dan peran (`content_manager`, `recruitment_manager`) memerlukan keputusan dan prosedur Product Owner; jangan membagikan token bootstrap.

## Environment variables

| Variabel | Fungsi | Default |
|---|---|---|
| `CCS_DB_PATH` | Lokasi file database SQLite | `./data/ccs.db` |
| `CCS_MEDIA_DIR` | Direktori penyimpanan media | `./storage/media` |
| `CCS_SESSION_SECRET` | Secret untuk keamanan sesi | Wajib diatur untuk production |
| `CCS_ADMIN_BOOTSTRAP_TOKEN` | Token satu kali untuk membuat Administrator pertama | Kosong |
| `CCS_RECRUITMENT_ENABLED` | Mengaktifkan penerimaan pendaftaran publik | `false` |
| `CCS_TRUST_PROXY` | Percayai header `X-Real-IP` hanya di belakang proxy tepercaya (Railway) | `false` |

Lihat [`.env.example`](.env.example) untuk format konfigurasi. Jangan mengunggah file `.env` ke repository.

## API

Endpoint utama yang tersedia:

| Area | Endpoint |
|---|---|
| Autentikasi | `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/bootstrap` |
| Administrasi | `/api/admin/collections/:key`, `/api/admin/documents/:key`, `/api/admin/activity` |
| Media | `/api/media/upload`, `/api/media/:id/file` |
| Konten publik | `/api/public/content` |
| Rekrutmen publik | `/api/public/recruitment` |

Kontrak API dan rincian operasional tersedia di [`docs/BACKEND_ARCHITECTURE.md`](docs/BACKEND_ARCHITECTURE.md).

## Pengembangan dan pemeriksaan

Perintah yang tersedia (gunakan Node 26.15.1):

```bash
npm run dev
npm run build
npm test
npm run lint
npx tsc --noEmit
npm run build:pages
npm run test:smoke
npm run test:acceptance
npm run storage:report
```

## Preview statis di GitHub Pages

Repository ini menyediakan preview statis pada:

`https://ccs-sman3-kotabumi.github.io/Website_demo/`

Preview dibangun melalui GitHub Actions setiap ada perubahan pada branch `main`. Untuk build lokal:

```bash
npm run build:pages
```

Hasil statis berada di `dist/client`. Workflow menerbitkan direktori ini melalui GitHub Actions.

**Batasan preview:** GitHub Pages hanya menyajikan halaman publik yang sudah di-prerender. Route Admin dan endpoint API tidak diterbitkan. Login Administrator, operasi CMS, database SQLite, upload media, audit log, serta penyimpanan data rekrutmen tidak berjalan di GitHub Pages. Formulir rekrutmen tetap merupakan simulasi dan submission nonaktif sampai kebijakan CCS disetujui.

Untuk website operasional lengkap, jalankan aplikasi full-stack pada hosting Node.js dengan filesystem persisten sesuai panduan production di bawah ini. Jangan arahkan `CCS_DB_PATH` atau `CCS_MEDIA_DIR` ke GitHub Pages.

## Menjalankan di production

1. Gunakan lingkungan hosting yang mendukung runtime Node.js yang kompatibel dengan `node:sqlite`.
2. Pastikan filesystem untuk `CCS_DB_PATH` dan `CCS_MEDIA_DIR` bersifat persisten dan dapat ditulis oleh proses aplikasi.
3. Atur seluruh environment variables production, terutama `CCS_SESSION_SECRET` (wajib acak 32+ karakter), dan `CCS_TRUST_PROXY=true` hanya jika berada di belakang proxy tepercaya seperti Railway.
4. Jalankan build:

   ```bash
   npm run build
   ```

5. Jalankan server produksi:

   ```bash
   npm start
   ```

   Server membaca `PORT` dan bind ke `0.0.0.0`. Panduan lengkap ada di [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

Jangan mengandalkan filesystem sementara/ephemeral untuk database atau media. Untuk konfigurasi SQLite lokal ini, gunakan satu instance aplikasi yang mengakses direktori data persisten yang sama. Siapkan backup rutin untuk database dan direktori media; gunakan prosedur backup SQLite yang konsisten saat database aktif.

## Keamanan dan kebijakan operasional

- Jangan commit `.env`, database lokal, file upload, token, atau secret.
- Gunakan secret acak yang kuat untuk `CCS_SESSION_SECRET`.
- Kosongkan `CCS_ADMIN_BOOTSTRAP_TOKEN` setelah Administrator pertama dibuat.
- Media hanya dapat diakses publik jika sudah disetujui DAN terhubung ke galeri/berita berstatus published. Media pada draft, media belum disetujui, dan media yang belum terhubung ke konten publik tetap privat (403 untuk pengunjung). Administrator dan Content Manager tetap dapat mengelola seluruh media.
- Endpoint rekrutmen publik **nonaktif secara default**. Jangan mengaktifkannya sebelum aturan kelayakan, teks persetujuan dan privasi, masa retensi data, serta petugas penerima disetujui oleh CCS.
- Lengkapi kontak resmi, WhatsApp, tautan media sosial, dan informasi organisasi melalui pengaturan website setelah data resminya tersedia.

## Audit pre-commit — 23 Desember 2026

Audit akhir sebelum commit dilakukan pada Node.js 26.15.1 dengan database dan media sintetis terisolasi:

- Akses media publik/privat diuji lewat unit test, acceptance C2, dan browser: media published+approved tampil di galeri publik; draft/unapproved/unlinked ditolak (403) dan tidak muncul di API publik; admin tetap punya akses penuh.
- Pengujian browser Chrome headless untuk Administrator, Content Manager, Recruitment Manager, dan pengunjung tanpa autentikasi lulus; screenshot tersimpan di [`docs/qa-reports/audit-screenshots/`](docs/qa-reports/audit-screenshots/).
- Repository: 152 file tracked termodifikasi (129 formatting-only hasil Prettier, 21 perubahan isi, 2 konfigurasi), 11 file baru kode/dokumen, dan 11 screenshot audit. Tidak ada commit/push/deploy.
- Regression final: `npm test` 74/74, `npx tsc --noEmit` 0 error, `npm run lint` 0 error (7 warning `react-refresh`), `npm run build`, `npm run build:pages` (11 HTML), `npm run test:smoke` (`SMOKE OK`), `npm run test:acceptance` (`ACCEPTANCE OK`), `git diff --check` lulus.
- Backup kini memakai staging atomik; laporan storage menghitung DB+WAL/SHM/journal+media. Prosedur maintenance upload dan ekspor backup ke luar volume 500 MB dijelaskan di [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Struktur direktori

```text
src/
  components/     Komponen antarmuka
  hooks/          Hooks aplikasi
  lib/            Logika aplikasi dan data admin
  routes/         Halaman publik, admin, dan API server routes
  server/         Autentikasi, database, keamanan, dan CMS
  test/           Automated tests
docs/
  BACKEND_ARCHITECTURE.md
public/           Aset statis
```
