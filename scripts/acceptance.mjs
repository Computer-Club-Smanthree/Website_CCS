import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.resolve(process.cwd());
const SERVER_ENTRY = path.join(ROOT, ".output", "server", "index.mjs");
const BACKUP_SCRIPT = path.join(ROOT, "scripts", "backup.mjs");
const RESTORE_SCRIPT = path.join(ROOT, "scripts", "restore.mjs");

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6nH0AAAAASUVORK5CYII=",
  "base64",
);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function pass(name, detail = "") {
  console.log(`PASS ${name}${detail ? ` — ${detail}` : ""}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const port = srv.address().port;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
    srv.on("error", reject);
  });
}

function startServer(env) {
  const child = spawn(process.execPath, [SERVER_ENTRY], {
    cwd: ROOT,
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk.toString()));
  child.stderr.on("data", (chunk) => (output += chunk.toString()));
  return { child, getOutput: () => output };
}

async function request(port, pathname, options = {}) {
  const response = await fetch(`http://127.0.0.1:${port}${pathname}`, {
    method: options.method ?? "GET",
    headers: options.headers ?? {},
    body: options.body,
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
  });
  const body = Buffer.from(await response.arrayBuffer());
  return { status: response.status, headers: response.headers, body, text: body.toString("utf8") };
}

function parseJson(response) {
  try {
    return JSON.parse(response.text);
  } catch {
    throw new Error(`Expected JSON but got: ${response.text.slice(0, 200)}`);
  }
}

function cookieFrom(response) {
  const setCookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [response.headers.get("set-cookie") ?? ""];
  return setCookies[0] ? setCookies[0].split(";")[0] : "";
}

function cookieHeader(cookie, extra = {}) {
  return {
    "content-type": "application/json",
    cookie,
    ...extra,
  };
}

async function waitForHealth(server, port, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (server.child.exitCode !== null) {
      throw new Error(`Server exited before health check: ${server.getOutput()}`);
    }
    try {
      const response = await request(port, "/api/health");
      if (response.status === 200) return response;
    } catch {
      // Server not listening yet.
    }
    await sleep(250);
  }
  throw new Error(`Health check timed out: ${server.getOutput()}`);
}

async function stopServer(child) {
  if (!child || child.exitCode !== null) return;
  child.kill("SIGTERM");
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        // Process already stopped.
      }
      resolve();
    }, 5000);
    child.on("exit", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

function readDb(dbPath) {
  const withDb = (fn) => {
    const db = new DatabaseSync(dbPath);
    try {
      return fn(db);
    } finally {
      db.close();
    }
  };
  return {
    document: (key) =>
      withDb((db) => {
        const row = db
          .prepare(`SELECT status, published_data FROM documents WHERE key = ?`)
          .get(key);
        return row
          ? {
              status: String(row.status),
              published: JSON.parse(String(row.published_data ?? "{}")),
            }
          : null;
      }),
    mediaPath: (id) =>
      withDb((db) => {
        const row = db.prepare(`SELECT storage_path FROM media WHERE id = ?`).get(id);
        return row ? String(row.storage_path ?? "") : "";
      }),
    mediaCount: (id) =>
      withDb((db) => {
        const row = db.prepare(`SELECT COUNT(*) as c FROM media WHERE id = ?`).get(id);
        return row ? Number(row.c) : 0;
      }),
    applicant: (name) =>
      withDb((db) => {
        const row = db
          .prepare(`SELECT divisions, focus_preference FROM applicants WHERE name = ?`)
          .get(name);
        return row
          ? { divisions: JSON.parse(String(row.divisions)), focusPreference: row.focus_preference }
          : null;
      }),
    expireSession: (cookie) =>
      withDb((db) => {
        const token = decodeURIComponent(cookie.replace(/^ccs_session=/, ""));
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        db.prepare(
          `UPDATE sessions SET expires_at = '2000-01-01T00:00:00.000Z' WHERE token_hash = ?`,
        ).run(tokenHash);
      }),
  };
}

async function main() {
  assert(fs.existsSync(SERVER_ENTRY), `Missing build output: ${SERVER_ENTRY}`);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ccs-accept-"));
  const dbPath = path.join(tmpRoot, "data", "ccs.db");
  const mediaDir = path.join(tmpRoot, "media");
  const backupDir = path.join(tmpRoot, "backup");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.mkdirSync(mediaDir, { recursive: true });

  const secret = crypto.randomBytes(48).toString("base64url");
  const bootstrapToken = crypto.randomBytes(24).toString("hex");
  const marker = `acceptance-marker-${crypto.randomUUID()}`;
  const applicantName = "Pelamar Sintetis Acceptance";
  const email = "accept-admin@example.test";
  const password = "AcceptPass12345!";
  let server = null;

  async function boot(extraEnv = {}) {
    const port = await getFreePort();
    const started = startServer({
      NODE_ENV: "production",
      CCS_DB_PATH: dbPath,
      CCS_MEDIA_DIR: mediaDir,
      CCS_SESSION_SECRET: secret,
      CCS_ADMIN_BOOTSTRAP_TOKEN: "",
      CCS_RECRUITMENT_ENABLED: "false",
      CCS_TRUST_PROXY: "false",
      ...extraEnv,
      PORT: String(port),
    });
    try {
      await waitForHealth(started, port);
    } catch (err) {
      await stopServer(started.child);
      throw err;
    }
    return { server: started, port, stop: () => stopServer(started.child) };
  }

  function runScript(script, args) {
    return spawnSync(process.execPath, [script, ...args], {
      cwd: ROOT,
      env: {
        ...process.env,
        CCS_DB_PATH: dbPath,
        CCS_MEDIA_DIR: mediaDir,
        CCS_SESSION_SECRET: secret,
      },
      encoding: "utf8",
      windowsHide: true,
    });
  }

  try {
    // ---------------------------------------------------------------------
    // Scenario A — fresh install, bootstrap, unauthenticated/admin guards.
    // ---------------------------------------------------------------------
    let current = await boot({ CCS_ADMIN_BOOTSTRAP_TOKEN: bootstrapToken });
    server = current.server;
    let port = current.port;

    const health = await request(port, "/api/health");
    const healthJson = parseJson(health);
    assert(
      health.status === 200 &&
        healthJson.ok &&
        healthJson.db === "ok" &&
        healthJson.storage === "ok",
      "Fresh install health failed",
    );
    const home = await request(port, "/");
    assert(home.status === 200, `Homepage failed: ${home.status}`);
    const meAnon = await request(port, "/api/auth/me");
    assert(
      parseJson(meAnon).needsBootstrap === true && parseJson(meAnon).user === null,
      "Fresh install should need bootstrap",
    );
    const adminAnon = await request(port, "/api/admin/documents/about");
    assert(adminAnon.status === 401, `Admin API must be 401 without auth, got ${adminAnon.status}`);
    const badBootstrap = await request(port, "/api/auth/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, name: "Acceptance Admin", password, token: "wrong-token" }),
    });
    assert(
      badBootstrap.status === 403,
      `Wrong bootstrap token should be 403, got ${badBootstrap.status}`,
    );
    const bootstrap = await request(port, "/api/auth/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, name: "Acceptance Admin", password, token: bootstrapToken }),
    });
    assert(bootstrap.status === 201, `Bootstrap failed: ${bootstrap.status} ${bootstrap.text}`);
    const adminCookie = cookieFrom(bootstrap);
    const rawSetCookie = bootstrap.headers.get("set-cookie") ?? "";
    assert(
      adminCookie.startsWith("ccs_session=") &&
        rawSetCookie.includes("HttpOnly") &&
        rawSetCookie.includes("SameSite=Lax") &&
        rawSetCookie.includes("Secure") &&
        rawSetCookie.includes("Max-Age="),
      `Cookie attributes invalid: ${rawSetCookie}`,
    );
    const secondBootstrap = await request(port, "/api/auth/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "second@example.test",
        name: "Second",
        password,
        token: bootstrapToken,
      }),
    });
    assert(
      secondBootstrap.status === 409,
      `Second bootstrap should be 409, got ${secondBootstrap.status}`,
    );
    pass(
      "A — Initial install and secure bootstrap",
      "health 200, homepage 200, admin guard 401, bootstrap 201, second bootstrap 409",
    );

    // ---------------------------------------------------------------------
    // Scenario B — content create/publish, public read, SQLite persistence.
    // ---------------------------------------------------------------------
    const saveDoc = await request(port, "/api/admin/documents/about", {
      method: "PUT",
      headers: cookieHeader(adminCookie),
      body: JSON.stringify({ identity: marker, history: "must-be-stripped" }),
    });
    assert(saveDoc.status === 200, `Save about failed: ${saveDoc.status} ${saveDoc.text}`);
    assert(parseJson(saveDoc).data?.history === undefined, "About history must be stripped");
    const publishDoc = await request(port, "/api/admin/documents/about", {
      method: "PATCH",
      headers: cookieHeader(adminCookie),
      body: JSON.stringify({ action: "publish" }),
    });
    assert(
      publishDoc.status === 200 && parseJson(publishDoc).status === "published",
      "Publish about failed",
    );
    const publicBefore = await request(port, "/api/public/content");
    assert(
      parseJson(publicBefore).documents?.about?.identity === marker,
      "Public content does not show saved about",
    );
    pass(
      "B1 — Content saved and published",
      "admin PUT/PATCH 200, public API returns new identity",
    );

    // ---------------------------------------------------------------------
    // Scenario C — media upload, protected unapproved access, delete.
    // ---------------------------------------------------------------------
    const uploadForm = new FormData();
    uploadForm.append("file", new File([PNG_1X1], "acceptance-marker.png", { type: "image/png" }));
    uploadForm.append("label", "Acceptance marker");
    uploadForm.append("altText", "Acceptance marker");
    const upload = await request(port, "/api/media/upload", {
      method: "POST",
      headers: { cookie: adminCookie },
      body: uploadForm,
    });
    assert(upload.status === 201, `Media upload failed: ${upload.status} ${upload.text}`);
    const markerMedia = parseJson(upload);
    const markerId = markerMedia.id;
    const markerStoragePath = readDb(dbPath).mediaPath(markerId);
    assert(markerStoragePath.length > 0, "Uploaded media missing from DB");
    const markerFile = path.join(mediaDir, markerStoragePath);
    assert(
      fs.existsSync(markerFile) && fs.readFileSync(markerFile).equals(PNG_1X1),
      "Uploaded media file invalid",
    );

    const anonFile = await request(port, `/api/media/${markerId}/file`);
    assert(
      anonFile.status === 403,
      `Unapproved media must be 403 for anonymous, got ${anonFile.status}`,
    );
    const adminFile = await request(port, `/api/media/${markerId}/file`, {
      headers: { cookie: adminCookie },
    });
    assert(adminFile.status === 200 && adminFile.body.equals(PNG_1X1), "Admin media fetch failed");

    const tempForm = new FormData();
    tempForm.append("file", new File([PNG_1X1], "temporary.png", { type: "image/png" }));
    tempForm.append("label", "Temporary delete test");
    const tempUpload = await request(port, "/api/media/upload", {
      method: "POST",
      headers: { cookie: adminCookie },
      body: tempForm,
    });
    assert(tempUpload.status === 201, "Temporary media upload failed");
    const tempId = parseJson(tempUpload).id;
    const tempStoragePath = readDb(dbPath).mediaPath(tempId);
    const tempFile = path.join(mediaDir, tempStoragePath);
    assert(fs.existsSync(tempFile), "Temporary media file missing");
    const deleteTemp = await request(
      port,
      `/api/admin/collections/media?id=${encodeURIComponent(tempId)}`,
      {
        method: "DELETE",
        headers: { cookie: adminCookie },
      },
    );
    assert(
      deleteTemp.status === 200,
      `Media delete failed: ${deleteTemp.status} ${deleteTemp.text}`,
    );
    assert(!fs.existsSync(tempFile), "Deleted media file was not removed from storage");
    assert(readDb(dbPath).mediaCount(tempId) === 0, "Deleted media row still exists");
    pass(
      "C1 — Media upload, access control, and deletion",
      "upload 201, anonymous unapproved 403, delete removes DB row and file",
    );

    // C2 — Public media access requires approval AND a link to published content.
    const pubForm = new FormData();
    pubForm.append("file", new File([PNG_1X1], "public-media.png", { type: "image/png" }));
    pubForm.append("label", "Public access media");
    pubForm.append("altText", "Public access media");
    const pubUpload = await request(port, "/api/media/upload", {
      method: "POST",
      headers: { cookie: adminCookie },
      body: pubForm,
    });
    assert(pubUpload.status === 201, `Public media upload failed: ${pubUpload.status}`);
    const pubMediaId = parseJson(pubUpload).id;
    const approvePub = await request(port, "/api/admin/collections/media", {
      method: "POST",
      headers: cookieHeader(adminCookie),
      body: JSON.stringify({
        id: pubMediaId,
        demo: false,
        updatedAt: "",
        label: "Public access media",
        kind: "image",
        altText: "Public access media",
        approved: true,
      }),
    });
    assert(
      approvePub.status === 200,
      `Approve media failed: ${approvePub.status} ${approvePub.text}`,
    );
    const anonApprovedUnlinked = await request(port, `/api/media/${pubMediaId}/file`);
    assert(
      anonApprovedUnlinked.status === 403,
      `Approved but unlinked media must be 403 for anonymous, got ${anonApprovedUnlinked.status}`,
    );
    const publicUnlinked = await request(port, "/api/public/content");
    assert(
      !parseJson(publicUnlinked).media.some((m) => m.id === pubMediaId),
      "Public content leaked an approved but unlinked media asset",
    );

    const galleryBase = {
      id: "",
      demo: false,
      updatedAt: "",
      title: "Galeri akses media",
      caption: "Uji acceptance",
      kind: "photo",
      category: "",
      altText: "Galeri akses media",
      mediaId: pubMediaId,
      permissionConfirmed: true,
      publish: "draft",
    };
    const galleryDraft = await request(port, "/api/admin/collections/gallery", {
      method: "POST",
      headers: cookieHeader(adminCookie),
      body: JSON.stringify(galleryBase),
    });
    assert(
      galleryDraft.status === 200,
      `Gallery draft save failed: ${galleryDraft.status} ${galleryDraft.text}`,
    );
    const galleryId = parseJson(galleryDraft).id;
    const anonDraftLinked = await request(port, `/api/media/${pubMediaId}/file`);
    assert(
      anonDraftLinked.status === 403,
      `Media linked to a draft must be 403 for anonymous, got ${anonDraftLinked.status}`,
    );
    assert(
      !parseJson(await request(port, "/api/public/content")).media.some((m) => m.id === pubMediaId),
      "Public content leaked media linked to a draft gallery item",
    );

    const galleryPublish = await request(port, "/api/admin/collections/gallery", {
      method: "POST",
      headers: cookieHeader(adminCookie),
      body: JSON.stringify({ ...galleryBase, id: galleryId, publish: "published" }),
    });
    assert(
      galleryPublish.status === 200,
      `Gallery publish failed: ${galleryPublish.status} ${galleryPublish.text}`,
    );
    const anonPublished = await request(port, `/api/media/${pubMediaId}/file`);
    assert(
      anonPublished.status === 200 && anonPublished.body.equals(PNG_1X1),
      `Published media must be public, got ${anonPublished.status}`,
    );
    assert(
      parseJson(await request(port, "/api/public/content")).media.some((m) => m.id === pubMediaId),
      "Public content did not include media linked to published gallery",
    );

    const galleryUnpublish = await request(port, "/api/admin/collections/gallery", {
      method: "POST",
      headers: cookieHeader(adminCookie),
      body: JSON.stringify({ ...galleryBase, id: galleryId, publish: "draft" }),
    });
    assert(
      galleryUnpublish.status === 200,
      `Gallery unpublish failed: ${galleryUnpublish.status} ${galleryUnpublish.text}`,
    );
    const anonUnpublished = await request(port, `/api/media/${pubMediaId}/file`);
    assert(
      anonUnpublished.status === 403,
      `Unpublished media must be private again, got ${anonUnpublished.status}`,
    );
    assert(
      !parseJson(await request(port, "/api/public/content")).media.some((m) => m.id === pubMediaId),
      "Public content still leaked media after unpublish",
    );
    const adminStillReads = await request(port, `/api/media/${pubMediaId}/file`, {
      headers: { cookie: adminCookie },
    });
    assert(
      adminStillReads.status === 200 && adminStillReads.body.equals(PNG_1X1),
      "Admin must keep access to private media",
    );
    pass(
      "C2 — Public vs private media access",
      "approved+unlinked 403, draft-linked 403, published 200, unpublish 403, admin always 200",
    );

    // Restart: DB value, session, and media must persist.
    await current.stop();
    current = await boot();
    server = current.server;
    port = current.port;

    const persistedDoc = readDb(dbPath).document("about");
    assert(
      persistedDoc?.status === "published" && persistedDoc.published.identity === marker,
      "SQLite document did not persist",
    );
    const publicAfterRestart = await request(port, "/api/public/content");
    assert(
      parseJson(publicAfterRestart).documents?.about?.identity === marker,
      "Public content lost after restart",
    );
    const meAfterRestart = await request(port, "/api/auth/me", {
      headers: { cookie: adminCookie },
    });
    assert(parseJson(meAfterRestart).user?.email === email, "Session lost after restart");
    const mediaAfterRestart = await request(port, `/api/media/${markerId}/file`, {
      headers: { cookie: adminCookie },
    });
    assert(
      mediaAfterRestart.status === 200 && mediaAfterRestart.body.equals(PNG_1X1),
      "Media lost after restart",
    );
    pass(
      "G1 — Restart persistence (DB, session, media)",
      "document value, session, and media bytes survive restart",
    );

    // ---------------------------------------------------------------------
    // Scenario D — auth, session expiry, logout, RBAC guard, rate limit.
    // ---------------------------------------------------------------------
    const wrongLogin = await request(port, "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "DefinitelyWrong!1" }),
    });
    assert(wrongLogin.status === 401, `Wrong password should be 401, got ${wrongLogin.status}`);

    const login1 = await request(port, "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert(login1.status === 200, `Valid login failed: ${login1.status}`);
    const loginCookie1 = cookieFrom(login1);
    const logout = await request(port, "/api/auth/logout", {
      method: "POST",
      headers: { cookie: loginCookie1 },
    });
    assert(logout.status === 200, "Logout failed");
    const meAfterLogout = await request(port, "/api/auth/me", {
      headers: { cookie: loginCookie1 },
    });
    assert(parseJson(meAfterLogout).user === null, "Session must be invalid after logout");

    const login2 = await request(port, "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert(login2.status === 200, "Second login failed");
    const loginCookie2 = cookieFrom(login2);
    readDb(dbPath).expireSession(loginCookie2);
    const meExpired = await request(port, "/api/auth/me", { headers: { cookie: loginCookie2 } });
    assert(parseJson(meExpired).user === null, "Expired session must be rejected");

    const adminNoAuth = await request(port, "/api/admin/collections/programs");
    assert(adminNoAuth.status === 401, "Admin collections must reject anonymous access");

    let rateLimited = false;
    let attempts = 0;
    let lastRateBody = "";
    for (let i = 0; i < 15 && !rateLimited; i += 1) {
      attempts += 1;
      const response = await request(port, "/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password: "WrongPassword!1" }),
      });
      if (response.status === 429) {
        rateLimited = true;
        lastRateBody = response.text;
      } else {
        assert(
          response.status === 401 || response.status === 400,
          `Unexpected login status during rate-limit test: ${response.status}`,
        );
      }
    }
    assert(rateLimited, `Rate limit did not trigger after ${attempts} attempts: ${lastRateBody}`);
    pass(
      "D — Auth, session, RBAC guard, rate limit",
      `wrong password 401, logout/expiry invalidate, anonymous admin 401, rate limit 429 after ${attempts} attempts`,
    );

    // ---------------------------------------------------------------------
    // Scenario E — recruitment gate disabled, then enabled (isolated DB).
    // ---------------------------------------------------------------------
    const disabledSubmit = await request(port, "/api/public/recruitment", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: applicantName, kelas: "X", focusPreference: "coding" }),
    });
    assert(
      disabledSubmit.status === 503 && parseJson(disabledSubmit).enabled === false,
      "Recruitment must be disabled by default",
    );

    await current.stop();
    current = await boot({ CCS_RECRUITMENT_ENABLED: "true" });
    server = current.server;
    port = current.port;

    const publicEnabled = await request(port, "/api/public/content");
    assert(
      parseJson(publicEnabled).recruitment?.enabled === true,
      "Public content should report recruitment enabled",
    );
    const badDivisions = await request(port, "/api/public/recruitment", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: applicantName,
        kelas: "X",
        divisions: ["coding"],
        focusPreference: "coding",
      }),
    });
    assert(
      badDivisions.status === 400,
      `Single-division payload must be 400, got ${badDivisions.status}`,
    );
    const submit = await request(port, "/api/public/recruitment", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: applicantName,
        kelas: "X",
        divisions: ["coding", "graphic-design"],
        focusPreference: "coding",
        reason: "Uji acceptance lokal",
      }),
    });
    assert(submit.status === 201, `Recruitment submit failed: ${submit.status} ${submit.text}`);
    const submitJson = parseJson(submit);
    assert(
      Array.isArray(submitJson.divisions) &&
        submitJson.divisions.includes("coding") &&
        submitJson.divisions.includes("graphic-design"),
      "Applicant must store both divisions",
    );
    const adminApplicants = await request(port, "/api/admin/collections/applicants", {
      headers: { cookie: adminCookie },
    });
    assert(adminApplicants.status === 200, `Admin applicants failed: ${adminApplicants.status}`);
    assert(
      parseJson(adminApplicants).some(
        (a) => a.name === applicantName && a.focusPreference === "coding",
      ),
      "Admin applicants does not include submitted applicant",
    );
    const storedApplicant = readDb(dbPath).applicant(applicantName);
    assert(
      storedApplicant &&
        storedApplicant.divisions.length === 2 &&
        storedApplicant.focusPreference === "coding",
      "Applicant row invalid in SQLite",
    );

    await current.stop();
    current = await boot({ CCS_RECRUITMENT_ENABLED: "true" });
    server = current.server;
    port = current.port;
    const applicantsAfterRestart = await request(port, "/api/admin/collections/applicants", {
      headers: { cookie: adminCookie },
    });
    assert(
      parseJson(applicantsAfterRestart).some((a) => a.name === applicantName),
      "Applicant lost after restart",
    );
    pass(
      "E — Recruitment gate and persistence",
      "disabled 503, enabled 201, both divisions stored, persisted after restart",
    );

    // ---------------------------------------------------------------------
    // Scenario F — backup, mutate, restore, verify old data and backup intact.
    // ---------------------------------------------------------------------
    await current.stop();
    server = null;

    const backup = runScript(BACKUP_SCRIPT, [backupDir]);
    assert(backup.status === 0, `Backup failed: ${backup.stdout} ${backup.stderr}`);
    assert(fs.existsSync(path.join(backupDir, "ccs.db")), "Backup database missing");
    assert(fs.existsSync(path.join(backupDir, "media", markerStoragePath)), "Backup media missing");
    const backupDbBytes = fs.readFileSync(path.join(backupDir, "ccs.db"));
    const backupMarkerBytes = fs.readFileSync(path.join(backupDir, "media", markerStoragePath));

    current = await boot();
    server = current.server;
    port = current.port;
    const mutateSave = await request(port, "/api/admin/documents/about", {
      method: "PUT",
      headers: cookieHeader(adminCookie),
      body: JSON.stringify({ identity: "MUTATED-AFTER-BACKUP" }),
    });
    assert(mutateSave.status === 200, "Mutate document failed");
    const mutatePublish = await request(port, "/api/admin/documents/about", {
      method: "PATCH",
      headers: cookieHeader(adminCookie),
      body: JSON.stringify({ action: "publish" }),
    });
    assert(mutatePublish.status === 200, "Mutate publish failed");
    const extraForm = new FormData();
    extraForm.append("file", new File([PNG_1X1], "extra-after-backup.png", { type: "image/png" }));
    extraForm.append("label", "Extra after backup");
    const extraUpload = await request(port, "/api/media/upload", {
      method: "POST",
      headers: { cookie: adminCookie },
      body: extraForm,
    });
    assert(extraUpload.status === 201, "Extra upload failed");
    const extraId = parseJson(extraUpload).id;
    const extraStoragePath = readDb(dbPath).mediaPath(extraId);
    const extraFile = path.join(mediaDir, extraStoragePath);
    assert(fs.existsSync(extraFile), "Extra media file missing before restore");
    const deleteMarker = await request(
      port,
      `/api/admin/collections/media?id=${encodeURIComponent(markerId)}`,
      {
        method: "DELETE",
        headers: { cookie: adminCookie },
      },
    );
    assert(deleteMarker.status === 200, "Delete backup marker media failed");
    assert(!fs.existsSync(markerFile), "Marker media should be absent before restore");
    assert(
      readDb(dbPath).document("about")?.published.identity === "MUTATED-AFTER-BACKUP",
      "Mutation sanity check failed",
    );
    await current.stop();
    server = null;

    const restore = runScript(RESTORE_SCRIPT, [backupDir]);
    assert(restore.status === 0, `Restore failed: ${restore.stdout} ${restore.stderr}`);
    assert(restore.stdout.includes('"ok":true'), `Restore output unexpected: ${restore.stdout}`);
    assert(
      readDb(dbPath).document("about")?.published.identity === marker,
      "Restore did not restore old document",
    );
    assert(
      fs.existsSync(markerFile) && fs.readFileSync(markerFile).equals(PNG_1X1),
      "Restore did not restore old media",
    );
    assert(!fs.existsSync(extraFile), "Restore left stale extra media file");
    assert(
      fs.existsSync(path.join(backupDir, "ccs.db")) &&
        fs.readFileSync(path.join(backupDir, "ccs.db")).equals(backupDbBytes),
      "Backup source database changed",
    );
    assert(
      fs.existsSync(path.join(backupDir, "media", markerStoragePath)) &&
        fs.readFileSync(path.join(backupDir, "media", markerStoragePath)).equals(backupMarkerBytes),
      "Backup source media changed",
    );

    current = await boot();
    server = current.server;
    port = current.port;
    const publicRestored = await request(port, "/api/public/content");
    assert(
      parseJson(publicRestored).documents?.about?.identity === marker,
      "Public content not restored",
    );
    const loginRestored = await request(port, "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert(loginRestored.status === 200, "Login after restore failed");
    const restoredCookie = cookieFrom(loginRestored);
    const restoredMedia = await request(port, `/api/media/${markerId}/file`, {
      headers: { cookie: restoredCookie },
    });
    assert(
      restoredMedia.status === 200 && restoredMedia.body.equals(PNG_1X1),
      "Restored media is not accessible",
    );
    const restoredApplicants = await request(port, "/api/admin/collections/applicants", {
      headers: { cookie: restoredCookie },
    });
    assert(
      parseJson(restoredApplicants).some((a) => a.name === applicantName),
      "Restored database lost applicant data",
    );
    pass(
      "F — Backup and restore",
      "backup created, mutated data reverted, stale media removed, backup source intact",
    );

    // ---------------------------------------------------------------------
    // Scenario G — final restart check after restore.
    // ---------------------------------------------------------------------
    await current.stop();
    current = await boot();
    server = current.server;
    port = current.port;
    const finalHealth = await request(port, "/api/health");
    assert(parseJson(finalHealth).ok === true, "Final health check failed");
    const finalMe = await request(port, "/api/auth/me", { headers: { cookie: restoredCookie } });
    assert(parseJson(finalMe).user?.email === email, "Session lost after final restart");
    const finalContent = await request(port, "/api/public/content");
    assert(
      parseJson(finalContent).documents?.about?.identity === marker,
      "Final public content mismatch",
    );
    const finalMedia = await request(port, `/api/media/${markerId}/file`, {
      headers: { cookie: restoredCookie },
    });
    assert(
      finalMedia.status === 200 && finalMedia.body.equals(PNG_1X1),
      "Final media access failed",
    );
    const finalApplicants = await request(port, "/api/admin/collections/applicants", {
      headers: { cookie: restoredCookie },
    });
    assert(
      parseJson(finalApplicants).some((a) => a.name === applicantName),
      "Final applicant data missing",
    );
    pass(
      "G2 — Final restart persistence",
      "health, session, content, media, and applicant data persist",
    );

    console.log("ACCEPTANCE OK");
    process.exitCode = 0;
  } catch (error) {
    if (server) {
      try {
        await stopServer(server.child);
      } catch {
        // Ignore cleanup errors.
      }
    }
    console.error("ACCEPTANCE FAIL:", error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  } finally {
    if (server) {
      try {
        await stopServer(server.child);
      } catch {
        // Ignore cleanup errors.
      }
    }
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main();
