# CCS Digital Home — Backend Architecture & Operations Guide
_Updated 23 December 2026._

## 1. Architecture Summary
- **Runtime**: TanStack Start + Nitro (Node.js) server routes in `src/routes/api.*.ts`.
- **Database**: SQLite via Node's built-in `node:sqlite` (`DatabaseSync`), WAL mode, foreign keys on, `busy_timeout=5000`, `synchronous=NORMAL` (`src/server/db.ts`). Migrations run automatically and idempotently on startup; new columns are added only when missing, and the schema version is recorded in `schema_migrations`.
- **Auth & RBAC**: HttpOnly `SameSite=Lax` session cookie (`ccs_session`), scrypt password hashing, server-side role checks (`administrator`, `content_manager`, `recruitment_manager`) in `src/server/auth.ts`.
- **Media storage**: local filesystem (`CCS_MEDIA_DIR`), served through `/api/media/:id/file`. A file is public only when the asset is approved AND linked to published public content (gallery item with confirmed permission, or news cover). Unapproved assets, approved-but-unlinked assets, and assets used only in drafts/unpublished content return `403` for visitors; Content Managers/Administrators can always read all assets. `/api/public/content` exposes only public media. Responses use `X-Content-Type-Options: nosniff`, a sandbox CSP, and short public cache (300s) only for public media.
- **Content model**:
  - `documents` — 10 page documents + shared `settings`, JSON data, separate `status` and `published_data` snapshot (draft → published → archived). Public API reads only `published_data` of published documents.
  - Collections — `programs`, `creations`, `news`, `gallery`, `structure_nodes`, `media`, `categories`, `applicants` (+ legacy `members` table, no longer public).
- **Audit log**: `audit_logs` records actor, action, target, summary, timestamp for document publish/unpublish/archive, collection changes, uploads, login.

## 2. Environment Variables
Copy `.env.example` to `.env`:
- `CCS_DB_PATH` (default `./data/ccs.db`)
- `CCS_MEDIA_DIR` (default `./storage/media`)
- `CCS_SESSION_SECRET` — long random secret for production
- `CCS_ADMIN_BOOTSTRAP_TOKEN` — one-time token for the first Administrator; clear it after use
- `CCS_RECRUITMENT_ENABLED` — feature gate, `false` by default
- `CCS_TRUST_PROXY` — trust `X-Real-IP` only behind a configured trusted proxy (Railway edge); `false` by default

## 3. First Administrator
1. Set `CCS_ADMIN_BOOTSTRAP_TOKEN` and start the server.
2. Open `/admin`; when no user exists the form shows **Buat Administrator Pertama**.
3. Submit email, name, password (min 8 chars), and the token.
4. Clear the token from `.env`. Session lasts 7 days.
Note: there is no admin account-management screen yet. Additional accounts/roles need a follow-up decision from the Product Owner.

## 4. Backup & Restore
- **Application-level consistent backup (works on any plan):**
  ```bash
  node scripts/backup.mjs [output-dir] [--force]
  ```
  Uses SQLite `VACUUM INTO` for a transactionally consistent snapshot while WAL is active, runs `PRAGMA integrity_check`, and copies `CCS_MEDIA_DIR`. Backup is written to a sibling staging directory and swapped in only after completion; a mid-copy failure keeps any previous backup intact and removes partial files. Refuses to overwrite a non-empty target without `--force`.
  - **Important (500 MB volume limit):** Do **not** store permanent backups inside `/app/ccs-data`; export backups to external storage (local machine/off-platform). Stop/pause media uploads during backup (or stop the app) so DB and media stay in sync; the media copy is not atomic against concurrent uploads. See `docs/DEPLOYMENT.md` section 7 for the maintenance procedure.
- **Restore (stop server first):**
  ```bash
  node scripts/restore.mjs <backup-dir>
  ```
  Validates `PRAGMA integrity_check` and `media/` before touching targets, stages into a temporary directory, removes old media files not present in the backup, and keeps `.bak-<timestamp>` copies until replacement succeeds (with automatic rollback on failure). If restore fails, verify disk space and permissions, check whether `.bak-<timestamp>` remains, and re-run `restore.mjs` from a verified external backup.
- **Recovery regression tests:** `npm test` includes backup/restore tests with real mid-copy failure injection; `npm run test:acceptance` verifies backup, mutation, restore, stale-media removal, and backup-source integrity end to end.
- **Railway Volume Backups:** Automated/manual volume snapshots (Daily 6d / Weekly 27d / Monthly 89d) are a **Pro** plan feature (not included in Hobby) and are billed separately for incremental data.

## 5. Production Node.js & Railway Deployment (Pending PO Approval)
- **Runtime:** Node.js `26.15.1` (Active LTS; exact pin in `.nvmrc` and `package.json` `engines.node`).
- **Build & Start:** `npm run build` (Nitro `node-server` preset) → `npm start` (`node .output/server/index.mjs`, binds `0.0.0.0` on `PORT`). Static preview `npm run build:pages` remains separate.
- **Startup validation:** Nitro plugin `plugins/env-guard.ts` calls `getEnv()` at server startup; production exits non-zero with a `CCS_SESSION_SECRET` error when the secret is empty, default/placeholder, or shorter than 32 characters.
- **Media safety:** upload checks free space, uses exclusive file creation, cleans partial files on failure, returns `507` when storage is insufficient or full; deleting media removes its stored file. `npm run storage:report` reports usage against the 500 MB volume limit.
- **Deployment runbook:** see `docs/DEPLOYMENT.md` for secret generation, environment, volume, deployment, health, backup, restore, storage check, failure, app rollback, and data recovery steps.
- **Health Check:** `GET /api/health` runs `SELECT 1` on SQLite and a write/read/delete probe in `CCS_MEDIA_DIR` (returns `200` or `503`).
- **Railway Mount & Env (Singapore `asia-southeast1-eqsg3a`, 1 replica):**
  - Mount volume at `/app/ccs-data`
  - `NODE_ENV=production`
  - `CCS_DB_PATH=/app/ccs-data/data/ccs.db`
  - `CCS_MEDIA_DIR=/app/ccs-data/media`
  - `CCS_SESSION_SECRET=<32+ char random secret>` (startup fails closed if missing/default)
  - `CCS_TRUST_PROXY=true` (behind Railway edge proxy; rate limiter is single-instance in-memory)
  - `CCS_RECRUITMENT_ENABLED=false`
  - `CCS_ADMIN_BOOTSTRAP_TOKEN=<one-time>` (remove from Railway env and restart after first Admin is created)

## 6. Publishing rules
- Documents: save = draft; publish copies the draft into the published snapshot; unpublish returns to draft; archive hides it. An empty document cannot be published.
- Public API (`/api/public/content`) filters collections to `publish = 'published'`; gallery additionally requires `permission_confirmed = 1` and a linked media asset; structure nodes require `permission_confirmed = 1`; media list includes only approved assets linked to published gallery/news content. A published gallery item referencing an unapproved asset does not expose that file.
- Division showcases: completed + published only, one manual Featured per division, newest supporting works excluding Featured.
- Homepage and Creations page featured works are editorial ID selections in their page documents; the global Creations page is not completed-only.

## 7. Membership policy (server-enforced)
- Every member/registration record stores both divisions (`coding`, `graphic-design`). `POST /api/public/recruitment` rejects any payload whose divisions are not exactly both.
- `focusPreference` (`coding | graphic-design | null`) is stored separately and is optional.
- Stored applicant rows are normalized to both divisions when read or written, including legacy rows.

## 8. Pending Product Owner Decisions (blockers)
- Public recruitment activation (`CCS_RECRUITMENT_ENABLED=true`): final fields, eligibility, consent/privacy text, retention/deletion policy, responsible staff, official WhatsApp number and handoff copy.
- Focus preference required vs optional (currently optional).
- Named account holders for Administrator / Content Manager / Recruitment Manager; account-management UI.
- Approved Organization Structure positions, names, periods and publication permissions.
- News author attribution policy; final News/Gallery category lists; official contact, social links, address.
- Production hosting target for persistent SQLite + local media (e.g. a single Node host with a persistent volume); Vercel/serverless without persistent disk is not suitable.

## 9. Pre-commit Audit Result — 23 December 2026

- **Media access:** verified with unit tests (`src/test/backend-api.test.ts`), production acceptance scenario C2, and browser/API checks. Public access requires `approved = 1` AND a link from a published gallery item (permission confirmed) or published news cover; unpublished/draft, unapproved, and approved-but-unlinked assets return `403` to visitors. Admin/Content Manager keeps full media access; public API media list excludes private assets.
- **Role browser audit (Chrome headless, isolated synthetic DB/media):** Administrator opened all 12 admin modules and completed media create/edit/delete via UI. Content Manager saw 11 menus (no Recruitment), uploaded and deleted a file in the media UI, was blocked at `/admin/recruitment`, and got `403` from applicants API. Recruitment Manager saw 2 menus (Ringkasan, Rekrutmen), opened an applicant sheet and saved an internal note, and got `403` from content/document/media APIs and upload. Anonymous visitor got the login form, was redirected from `/admin/overview`, got `401`/`403` on admin/private media endpoints, and saw the published gallery image on `/gallery` while the draft item stayed hidden.
- **Screenshots:** `docs/qa-reports/audit-screenshots/` (11 PNG files covering all four roles).
- **Repository classification:** 152 tracked modified files = 129 formatting-only (verified as exact Prettier output of HEAD) + 21 content-changed files + 2 config files (`.env.example`, `.gitignore`). 11 new code/doc files plus 11 audit screenshots are untracked. Behavior changes: public media rule/CSP (`api.media.$id.file.ts`, `api.public.content.ts`, `cms.ts`), upload storage safety (`api.media.upload.ts`), DB pragmas/version table (`db.ts`), production secret validation (`env.ts`, `plugins/env-guard.ts`, `vite.config.ts`), proxy IP handling (`security.ts`), health endpoint (`api.health.ts`), atomic backup (`backup.mjs`), test/QA scripts, and two UI copy fixes (`ui.tsx`: “Tersimpan di server”; `admin._ws.recruitment.tsx`) plus `/admin/` path handling (`access.ts`). `routeTree.gen.ts` regenerated to include `/api/health`.
- **Backup/storage:** atomic staging backup verified; storage report counts DB + WAL/SHM/journal + media recursively (synthetic check: 1,579,008 bytes total, 0.3% of 500 MB). Restore rollback tests (after DB install and mid media copy) pass; server must be stopped and uploads halted before restore.
- **Final regression (Node v26.15.1):** 74/74 tests pass (7 files), TypeScript 0 errors, ESLint 0 errors / 7 `react-refresh/only-export-components` warnings, production build pass, static pages build pass (11 unique HTML), smoke `SMOKE OK`, acceptance `ACCEPTANCE OK` (A–G including C2 media access), `git diff --check` pass. No commit/push/deploy/Railway change performed.

## 10. Verification Commands (Node 26.15.1)

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
npm run build:pages
npm run test:smoke
npm run test:acceptance
npm run storage:report
```

- `test:smoke` checks runtime startup on an ephemeral port, `/api/health`, homepage, SQLite value persistence after restart, media persistence after restart, and fail-closed empty `CCS_SESSION_SECRET` error identity.
- `test:acceptance` runs isolated end-to-end scenarios A–G (install/bootstrap, content publish, media lifecycle, auth/security, recruitment gate, backup/restore, restart persistence) against the built Node server.
- Do not commit, push, connect Railway source, accept staged patches, or deploy without Product Owner approval.
