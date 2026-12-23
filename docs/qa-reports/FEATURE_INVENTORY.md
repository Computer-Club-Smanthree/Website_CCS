# Feature Inventory & QA Coverage Matrix — CCS Digital Home

Status implementasi: Implemented / Partially Implemented / Not Implemented / Disabled by Configuration / Unknown.
Status QA: PASS / FAIL / BLOCKED / NOT TESTED / NOT APPLICABLE.

| ID | Modul | Fitur | Lokasi | Status Implementasi | Metode Pengujian | Status QA |
|---|---|---|---|---|---|---|
| AUTH-01 | Authentication | Login Admin | `src/routes/api.auth.login.ts`, `src/routes/admin.index.tsx` | Implemented | Unit + Integration + Browser | PASS |
| AUTH-02 | Authentication | Logout & Revoke Session | `src/routes/api.auth.logout.ts` | Implemented | Integration | PASS |
| AUTH-03 | Authentication | Session Check (`/api/auth/me`) | `src/routes/api.auth.me.ts` | Implemented | Integration | PASS |
| AUTH-04 | Authentication | Bootstrap Admin Pertama | `src/routes/api.auth.bootstrap.ts` | Implemented | Integration | PASS |
| RBAC-01 | Authorization | Role-based Access (administrator, content_manager, recruitment_manager) | `src/server/auth.ts`, `src/routes/api.admin.*` | Implemented | Unit + Integration | PASS |
| RBAC-02 | Authorization | Route guard Admin (`/admin/_ws`) | `src/routes/admin._ws.tsx` | Implemented | Browser smoke | PASS |
| CMS-01 | CMS Documents | Editor 10 Halaman Publik + about/division/settings | `src/server/cms.ts`, `src/routes/api.admin.documents.$key.ts` | Implemented | Integration | PASS |
| CMS-02 | CMS Collections | CRUD Programs, Creations, News, Gallery, StructureNodes, Media, Categories | `src/server/cms.ts`, `src/routes/api.admin.collections.$key.ts` | Implemented | Integration | PASS |
| CMS-03 | Publishing Lifecycle | Draft / Published / Archived + validasi | `src/server/cms.ts` | Implemented | Integration | PASS |
| CMS-04 | CMS | Document editor UI (field groups, repeatable items, preview) | `src/components/admin/DocumentEditor.tsx`, `src/lib/admin/page-fields.ts` | Implemented | Browser smoke | PASS |
| SHOW-01 | Project Showcase | Featured per divisi (1 aktif, completed & published) | `src/server/cms.ts` | Implemented | Integration | PASS |
| SHOW-02 | Project Showcase | Featured global Beranda (ID selection) | `src/routes/index.tsx`, page-home doc | Implemented | Integration | PASS |
| MEDIA-01 | Media Library | Upload, validasi MIME/ukuran, approval gate | `src/routes/api.media.upload.ts`, `src/routes/api.media.$id.file.ts` | Implemented | Integration + Browser | PASS |
| MEDIA-02 | Media Library | Media picker / referensi di konten | `src/routes/admin._ws.media.tsx` | Partially Implemented | Browser | NOT TESTED |
| PUB-01 | Public Website | 11 Route Publik | `src/routes/*.tsx` | Implemented | Routing + Build + Browser smoke | PASS |
| PUB-02 | Public Website | Interest Quiz (scoring, prefill fokus) | `src/lib/quiz.ts`, `src/components/site/Quiz.tsx` | Implemented | Unit | PASS |
| PUB-03 | Public Website | Join CTA (prefill fokus) | `src/components/site/JoinCta.tsx`, `JoinButton.tsx` | Implemented | Browser smoke | PASS |
| PUB-04 | Public Website | Struktur Organisasi (hierarchy, izin) | `src/routes/members.tsx`, structureNodes | Implemented | Integration | PASS |
| REC-01 | Recruitment | Gate nonaktif default & API submission | `src/routes/api.public.recruitment.ts`, `src/routes/recruitment.tsx` | Disabled by Configuration | Unit + Integration | PASS |
| REC-02 | Recruitment | Focus preference radio (coding/graphic-design/belum tahu) | `src/routes/recruitment.tsx`, `src/lib/recruitment.ts` | Implemented | Unit | PASS |
| SEC-01 | Security | Rate limiter & CCS_TRUST_PROXY guard | `src/server/security.ts`, `src/server/env.ts` | Implemented | Code Audit + Unit | PASS |
| SEC-02 | Security | Input validation (collections, media, structureNodes) | `src/server/cms.ts` | Implemented | Integration | PASS |
| SEC-03 | Security | XSS/SQLi/IDOR audit | `src/server/*` | Implemented | Code audit | PARTIAL |
| ADMIN-01 | Admin | Overview role-aware (counts, drafts) | `src/routes/admin._ws.overview.tsx` | Implemented | Browser smoke | PASS |
| ADMIN-02 | Admin | Programs CRUD + kategori + status | `src/routes/admin._ws.programs.tsx` | Implemented | Browser smoke | PASS |
| ADMIN-03 | Admin | Creations CRUD + featured | `src/routes/admin._ws.creations.tsx` | Implemented | NOT TESTED (browser) | NOT TESTED |
| ADMIN-04 | Admin | News CRUD + cover media | `src/routes/admin._ws.news.tsx` | Implemented | NOT TESTED (browser) | NOT TESTED |
| ADMIN-05 | Admin | Gallery CRUD + izin publikasi | `src/routes/admin._ws.gallery.tsx` | Implemented | NOT TESTED (browser) | NOT TESTED |
| ADMIN-06 | Admin | Structure Nodes CRUD + siklus | `src/routes/admin._ws.members.tsx` | Implemented | NOT TESTED (browser) | NOT TESTED |
| ADMIN-07 | Admin | Media Library UI (preview, metadata, ID salin) | `src/routes/admin._ws.media.tsx` | Implemented | Browser smoke | PASS |
| ADMIN-08 | Admin | Site Settings (identitas, nav, kontak, SEO) | `src/routes/admin._ws.settings.tsx` | Implemented | NOT TESTED (browser) | NOT TESTED |
| ADMIN-09 | Admin | Recruitment Management (applicants) | `src/routes/admin._ws.recruitment.tsx` | Implemented | NOT TESTED (browser) | NOT TESTED |
| ADMIN-10 | Admin | Pages editor (10 halaman CMS) | `src/routes/admin._ws.pages.tsx` | Implemented | NOT TESTED (browser) | NOT TESTED |
| BUILD-01 | Build | TypeScript check | `tsc --noEmit` | Implemented | Toolchain | PASS |
| BUILD-02 | Build | Unit test | `vitest run` | Implemented | Toolchain | PASS |
| BUILD-03 | Build | Lint | `eslint .` | Implemented | Toolchain | FAIL (CRLF) |
| BUILD-04 | Build | Build halaman publik | `vite build --config vite.pages.config.ts` | Implemented | Toolchain | PASS |
| BUILD-05 | Build | Build default | `vite build` | Implemented | Toolchain | PASS |