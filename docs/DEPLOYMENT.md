# CCS Digital Home — Railway Deployment Runbook

Target arsitektur: **Railway Node App + Persistent Volume + SQLite** (satu instance, region Singapore, volume 500 MB di `/app/ccs-data`, Node.js 26.15.1).

> Status: konfigurasi Railway masih staged dan belum di-deploy. Jangan menjalankan accept-deploy, menghubungkan source, atau membuat domain tanpa persetujuan Product Owner.

## 1. Membuat secret

Buat nilai acak minimal 32 karakter, misalnya dengan Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

- Simpan `CCS_SESSION_SECRET` hanya di Railway Variables. Jangan commit ke repository atau tulis di dokumentasi.
- Buat `CCS_ADMIN_BOOTSTRAP_TOKEN` acak terpisah (juga minimal 16 karakter acak) untuk membuat Administrator pertama.
- Jangan gunakan placeholder dari `.env.example`, nilai default, atau secret yang kurang dari 32 karakter. Server production menolak start jika nilai ini tidak aman.

## 2. Mengisi environment variables

| Variable | Nilai production |
|---|---|
| `NODE_ENV` | `production` |
| `CCS_DB_PATH` | `/app/ccs-data/data/ccs.db` |
| `CCS_MEDIA_DIR` | `/app/ccs-data/media` |
| `CCS_SESSION_SECRET` | `<secret acak 32+ karakter>` |
| `CCS_ADMIN_BOOTSTRAP_TOKEN` | `<token satu kali; kosongkan setelah admin dibuat>` |
| `CCS_RECRUITMENT_ENABLED` | `false` |
| `CCS_TRUST_PROXY` | `true` (hanya di belakang proxy Railway) |
| `PORT` | Diisi otomatis oleh Railway; lokal default 3000 |

`.env.example` hanya berisi nama variabel dan placeholder. Jangan membuat `.env` berisi secret nyata di repository.

## 3. Menghubungkan source

1. Buat repository deployment dari branch `main` yang sudah lulus verifikasi.
2. Di Railway, hubungkan source repository ke service `website-ccs-app` (region Singapore, 1 replica).
3. Jangan menjalankan langkah ini sebelum Product Owner menyetujui patch staged.

## 4. Mengaktifkan volume

- Mount persistent volume 500 MB di `/app/ccs-data` (kapasitas sesuai keputusan Product Owner; jangan diubah tanpa persetujuan).
- Pastikan direktori `data/` dan `media/` dapat ditulis oleh proses aplikasi. Aplikasi membuat direktori dan skema SQLite secara otomatis saat start.
- Jangan menyimpan backup permanen di dalam volume ini.

## 5. Menjalankan deployment

- Build command: `npm run build`
- Start command: `npm start` (`node .output/server/index.mjs`)
- Node.js: `26.15.1` (exact di `.nvmrc` dan `package.json` `engines.node`; Railpack memprioritaskan `engines.node`)
- Health check path: `/api/health`
- Setelah deploy, buka `/admin` dan buat Administrator pertama dengan token bootstrap, lalu hapus `CCS_ADMIN_BOOTSTRAP_TOKEN` dari Railway Variables dan restart service.

## 6. Memeriksa health

```bash
curl -fsS https://<domain>/api/health
```

Respons `200` berisi `{"ok":true,"db":"ok","storage":"ok",...}`. Status `503` berarti SQLite atau direktori media gagal diakses; periksa log deploy dan permission volume.

## 7. Membuat backup

**Prosedur maintenance upload (wajib):**

- Hentikan seluruh upload media (tutup akses admin sementara atau gunakan maintenance window) selama proses backup berjalan. Database diambil dengan `VACUUM INTO` sehingga konsisten saat aplikasi hidup, tetapi penyalinan file media tidak atomik terhadap upload baru. Upload yang masuk saat penyalinan bisa membuat backup tidak sinkron dengan DB.
- Untuk data production, paling aman: hentikan service/aplikasi, jalankan backup ke direktori ekspor di luar `/app/ccs-data`, lalu jalankan service kembali. Jika aplikasi tetap hidup, pastikan tidak ada upload selama backup dan verifikasi hasilnya.
- Jangan menyimpan backup di dalam volume `/app/ccs-data` (batas 500 MB). Ekspor ke luar volume, lalu salin ke storage eksternal/off-container.

Jalankan di dalam service/container (atau terhadap volume yang ter-mount):

```bash
node scripts/backup.mjs /app/ccs-data-export/backup-YYYYMMDD-HHmm
```

Atau dari mesin lokal dengan environment path yang sesuai:

```bash
CCS_DB_PATH=./data/ccs.db CCS_MEDIA_DIR=./storage/media node scripts/backup.mjs ./backups/backup-YYYYMMDD-HHmm
```

- Backup memakai SQLite `VACUUM INTO` + `PRAGMA integrity_check` lalu menyalin media.
- Backup ditulis ke direktori staging sementara di sebelah target. Jika copy DB/media gagal di tengah jalan, target backup lama tetap utuh, file parsial dihapus, dan error dilaporkan. Target hanya diganti setelah backup baru lengkap dan lolos `integrity_check`.
- Salin hasil backup ke storage eksternal/off-container. Jangan hanya menyimpannya di volume 500 MB.
- Railway Volume snapshots (Daily/Weekly/Monthly) adalah fitur plan Pro dan ditagih terpisah.
- `backups/` sudah di-ignore oleh Git.

## 8. Melakukan restore

1. Hentikan service/aplikasi terlebih dahulu. Semua upload/proses yang menulis ke DB atau media harus berhenti; restore mengganti seluruh direktori media.
2. Pastikan backup memiliki `ccs.db` dan direktori `media/`.
3. Jalankan:

```bash
CCS_DB_PATH=/app/ccs-data/data/ccs.db CCS_MEDIA_DIR=/app/ccs-data/media node scripts/restore.mjs /path/to/backup-dir
```

Restore memeriksa integritas backup, memindahkan data lama ke `.bak-<timestamp>`, mengganti DB dan media, menghapus media lama yang tidak ada di backup, dan rollback otomatis jika terjadi kegagalan (termasuk kegagalan di tengah copy media). Jika rollback gagal, error akan menyebutkan lokasi `.bak-<timestamp>` yang dipertahankan.

4. Jalankan kembali service dan cek `/api/health`.

## 9. Memeriksa storage

- `GET /api/health` memeriksa SQLite dan uji tulis/baca/hapus di direktori media.
- Hitung pemakaian DB + media terhadap batas volume:

```bash
CCS_DB_PATH=/app/ccs-data/data/ccs.db CCS_MEDIA_DIR=/app/ccs-data/media CCS_VOLUME_LIMIT_MB=500 npm run storage:report
```

Output `status` berubah menjadi `warning` pada 80% dan `critical` pada 95% (exit code 1 untuk `critical`). Upload ditolak dengan HTTP 507 jika ruang penyimpanan tidak cukup; file parsial dibersihkan.

## 10. Menangani kegagalan deployment

1. Periksa log deploy Railway. Kesalahan `CCS_SESSION_SECRET must be set to a strong random value...` berarti environment variable belum benar.
2. Periksa `GET /api/health`. Jika `db` atau `storage` bernilai `error`, periksa mount volume, permission, dan ruang disk.
3. Jika build gagal, jalankan `npm run build` lokal dengan Node 26.15.1 untuk melihat error.
4. Jangan menghapus volume atau data lama saat mencoba perbaikan. Perbaiki environment lalu redeploy.

## 11. Melakukan rollback aplikasi

- Railway menyimpan deployment sebelumnya. Rollback aplikasi dilakukan dengan redeploy deployment terakhir yang sehat (atau redeploy commit yang sudah diverifikasi) melalui dashboard Railway.
- Rollback aplikasi **tidak** mengembalikan data SQLite/media. Jika perubahan skema/data perlu dibatalkan, lakukan restore dari backup yang sesuai setelah aplikasi dihentikan.

## 12. Memulihkan database dan media

1. Hentikan service.
2. Salin backup eksternal terverifikasi ke host/container.
3. Jalankan `scripts/restore.mjs` seperti pada bagian 8.
4. Jika `.bak-<timestamp>` tertinggal karena rollback gagal, jangan hapus; gunakan sebagai sumber pemulihan manual setelah memeriksa isi direktori.
5. Jalankan service, cek `/api/health`, login admin, dan verifikasi konten publik serta media. Pertahankan backup sumber sampai verifikasi selesai.

## 13. Hasil audit pre-commit — 23 Desember 2026

- **Akses media:** berkas `/api/media/:id/file` hanya publik bila media `approved` DAN terhubung ke galeri published (dengan izin dikonfirmasi) atau berita published. Media belum disetujui, media disetujui tanpa konten, atau media pada draft/unpublished mengembalikan `403` untuk pengunjung. `administrator` dan `content_manager` tetap dapat mengakses semua media. Daftar `media` di `/api/public/content` hanya memuat aset yang memenuhi aturan tersebut. Respons media memakai `X-Content-Type-Options: nosniff` dan CSP sandbox.
- **Verifikasi browser (Chrome headless, data sintetis):** administrator membuka 12 modul dan CRUD media lewat UI; content manager melihat 11 menu (tanpa Rekrutmen), upload/hapus media lewat UI, dan ditolak di `/admin/recruitment` serta API applicants (403); recruitment manager melihat 2 menu, membuka detail pelamar dan menambah catatan lewat UI, serta ditolak di `/admin/programs` dan API konten/media (403); pengunjung anonim melihat form login, dialihkan dari `/admin/overview`, mendapat 401/403 pada API admin/media privat, dan melihat gambar galeri published di `/gallery` tanpa melihat item draft.
- **Bukti screenshot:** `docs/qa-reports/audit-screenshots/` (11 file PNG untuk keempat role).
- **Klasifikasi perubahan repo:** 152 file tracked termodifikasi (129 file terbukti formatting-only karena identik dengan output Prettier dari HEAD; 21 file berubah isi + 2 file konfigurasi `.env.example`/`.gitignore`), 11 file baru kode/dokumen, dan 11 screenshot audit. Perubahan perilaku utama: media access rule/CSP (`api.media.$id.file.ts`, `api.public.content.ts`, `cms.ts`), hardening upload (`api.media.upload.ts`), `db.ts` (busy_timeout/synchronous/schema_migrations), `env.ts` (validasi secret), `security.ts` (X-Real-IP), `vite.config.ts` + `plugins/env-guard.ts` (fail-closed), `api.health.ts`, `backup.mjs`/`restore.mjs`/`smoke.mjs`/`acceptance.mjs`/`storage-report.mjs`, `ui.tsx`/`access.ts`/`admin._ws.recruitment.tsx` (label data server + path `/admin/`).
- **Backup/storage:** `backup.mjs` memakai staging atomik dan mempertahankan backup lama jika gagal di tengah copy (tes regresi ditambahkan). `storage-report.mjs` diverifikasi dengan data sintetis: DB 1.052.672 byte (termasuk WAL) + media 526.336 byte = 1.579.008 byte (0,3% dari 500 MB), status `ok`. Restore/rollback mid-copy tetap lulus.
- **Regression final (Node v26.15.1):** `npm test` 74/74 lulus (7 file), `npx tsc --noEmit` 0 error, `npm run lint` 0 error + 7 warning `react-refresh/only-export-components`, `npm run build` lulus, `npm run build:pages` lulus (11 HTML unik), `npm run test:smoke` `SMOKE OK`, `npm run test:acceptance` `ACCEPTANCE OK` (termasuk C2 akses media publik/privat), `git diff --check` lulus.
- **Batas tindakan:** tidak ada commit, push, reset/clean, koneksi source Railway, accept-deploy, deployment, domain publik, atau perubahan paket/pembayaran Railway. Volume tetap 500 MB dan belum ada deployment.
