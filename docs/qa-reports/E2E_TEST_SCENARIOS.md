# E2E Test Scenarios — CCS Digital Home

## Scenario A — Pengunjung Baru
- **Cakupan**: Navigasi publik (`/`, `/about`, `/divisions`, `/divisions/coding`, `/divisions/graphic-design`, `/programs`, `/creations`, `/news`, `/gallery`, `/members`, `/recruitment`), Interest Quiz, Join CTA, dan status gate recruitment nonaktif.
- **Hasil**: Terverifikasi melalui `src/test/app-routing.test.tsx`, `src/test/quiz.test.ts`, `src/test/recruitment.test.ts`, serta production build SSR/Client.

## Scenario B/C/D — Auth, RBAC, & CMS Lifecycle
- **Cakupan**: Bootstrap admin pertama, login/logout, penegakan peran `administrator`, `content_manager`, `recruitment_manager`, CRUD koleksi, aturan showcase divisi, proteksi kategori, dan isolasi data `applicants`.
- **Hasil**: Terverifikasi melalui `src/test/backend-api.test.ts` dengan SQLite terisolasi.

## Final Acceptance Run — 22 Desember 2026 (`npm run test:acceptance`)

Dijalankan terhadap `.output/server/index.mjs` hasil `npm run build` dengan Node.js 26.15.1, database SQLite terisolasi, dan direktori media sementara.

- **PASS A — Initial install and secure bootstrap**: `/api/health` 200 (db+storage ok), homepage 200, admin API tanpa auth 401, bootstrap token salah 403, bootstrap valid 201 + cookie `HttpOnly`/`SameSite=Lax`/`Secure`, bootstrap kedua 409.
- **PASS B — Content saved and published**: admin menyimpan dokumen `about`, menerbitkan, API publik menampilkan nilai baru; field `history` dibuang.
- **PASS C1 — Media lifecycle**: upload 201, akses anonim media belum disetujui 403, admin 200, penghapusan menghapus baris DB dan berkas fisik.
- **PASS C2 — Public vs private media access (audit 23 Des 2026)**: media approved tanpa relasi konten 403; media terhubung galeri draft 403 dan tidak muncul di API publik; galeri published membuat media 200 dan muncul di API publik; unpublish mengembalikan 403; admin selalu 200.
- **PASS G1 — Restart persistence**: nilai SQLite, session, dan byte media bertahan setelah server dimatikan dan dijalankan ulang.
- **PASS D — Auth and security**: password salah 401, logout dan session kedaluwarsa tidak valid, API admin tanpa auth 401, rate limit login 429.
- **PASS E — Recruitment**: default nonaktif 503; saat diaktifkan via mekanisme env terisolasi, payload divisi tunggal 400, pendaftaran valid 201 menyimpan kedua divisi, data terlihat admin dan bertahan setelah restart.
- **PASS F — Backup/restore**: backup dibuat, data diubah setelah backup, restore mengembalikan dokumen dan media lama, media tambahan dihapus, backup sumber tetap utuh.
- **PASS G2 — Final restart**: health, session, konten publik, media, dan data pelamar tetap tersedia.

Hasil akhir: `ACCEPTANCE OK`, exit code 0. Fault injection mid-copy juga tercakup sebagai tes regresi permanen di `src/test/backup-restore.test.ts`.
