import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.resolve(process.cwd());
const SERVER_ENTRY = path.join(ROOT, ".output", "server", "index.mjs");

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6nH0AAAAASUVORK5CYII=",
  "base64",
);

function assert(condition, message) {
  if (!condition) throw new Error(message);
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
  return JSON.parse(response.text);
}

function cookieFrom(response) {
  const setCookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [response.headers.get("set-cookie") ?? ""];
  return setCookies[0] ? setCookies[0].split(";")[0] : "";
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

async function main() {
  assert(fs.existsSync(SERVER_ENTRY), `Missing build output: ${SERVER_ENTRY}`);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ccs-smoke-"));
  const dbPath = path.join(tmpRoot, "data", "ccs.db");
  const mediaDir = path.join(tmpRoot, "media");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.mkdirSync(mediaDir, { recursive: true });

  const secret = crypto.randomBytes(48).toString("base64url");
  const bootstrapToken = crypto.randomBytes(24).toString("hex");
  const marker = `smoke-marker-${crypto.randomUUID()}`;
  let server = null;

  try {
    // 1. Startup, health, homepage.
    const port = await getFreePort();
    server = startServer({
      NODE_ENV: "production",
      CCS_DB_PATH: dbPath,
      CCS_MEDIA_DIR: mediaDir,
      CCS_SESSION_SECRET: secret,
      CCS_ADMIN_BOOTSTRAP_TOKEN: bootstrapToken,
      CCS_RECRUITMENT_ENABLED: "false",
      CCS_TRUST_PROXY: "false",
      PORT: String(port),
    });
    const health = await waitForHealth(server, port);
    const healthJson = parseJson(health);
    assert(
      healthJson.ok === true && healthJson.db === "ok" && healthJson.storage === "ok",
      `Invalid health body: ${health.text}`,
    );
    const home = await request(port, "/");
    assert(home.status === 200, `Homepage returned ${home.status}`);

    // 2. Create real app data: admin, published document, uploaded media.
    const bootstrap = await request(port, "/api/auth/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "smoke-admin@example.test",
        name: "Smoke Admin",
        password: "SmokePass12345!",
        token: bootstrapToken,
      }),
    });
    assert(bootstrap.status === 201, `Bootstrap failed: ${bootstrap.status} ${bootstrap.text}`);
    const cookie = cookieFrom(bootstrap);
    assert(cookie.startsWith("ccs_session="), "Bootstrap did not set session cookie");
    const setCookie = bootstrap.headers.get("set-cookie") ?? "";
    assert(
      setCookie.includes("HttpOnly") &&
        setCookie.includes("SameSite=Lax") &&
        setCookie.includes("Secure"),
      `Session cookie missing security attributes: ${setCookie}`,
    );

    const save = await request(port, "/api/admin/documents/about", {
      method: "PUT",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ identity: marker }),
    });
    assert(save.status === 200, `Save document failed: ${save.status} ${save.text}`);

    const publish = await request(port, "/api/admin/documents/about", {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ action: "publish" }),
    });
    assert(publish.status === 200, `Publish document failed: ${publish.status} ${publish.text}`);

    const form = new FormData();
    form.append("file", new File([PNG_1X1], "smoke-marker.png", { type: "image/png" }));
    form.append("label", "Smoke marker");
    form.append("altText", "Smoke marker");
    const upload = await request(port, "/api/media/upload", {
      method: "POST",
      headers: { cookie },
      body: form,
    });
    assert(upload.status === 201, `Media upload failed: ${upload.status} ${upload.text}`);
    const media = parseJson(upload);
    assert(typeof media.id === "string" && media.id.length > 0, "Upload response missing media id");

    const mediaBeforeRestart = await request(port, `/api/media/${media.id}/file`, {
      headers: { cookie },
    });
    assert(mediaBeforeRestart.status === 200, `Media fetch failed: ${mediaBeforeRestart.status}`);
    assert(mediaBeforeRestart.body.equals(PNG_1X1), "Uploaded media bytes differ");

    await stopServer(server.child);
    server = null;

    // 3. Restart with the same data directories and verify values, not only file size.
    const port2 = await getFreePort();
    server = startServer({
      NODE_ENV: "production",
      CCS_DB_PATH: dbPath,
      CCS_MEDIA_DIR: mediaDir,
      CCS_SESSION_SECRET: secret,
      CCS_ADMIN_BOOTSTRAP_TOKEN: "",
      CCS_RECRUITMENT_ENABLED: "false",
      CCS_TRUST_PROXY: "false",
      PORT: String(port2),
    });
    const health2 = await waitForHealth(server, port2);
    const health2Json = parseJson(health2);
    assert(
      health2Json.ok === true && health2Json.db === "ok" && health2Json.storage === "ok",
      `Health after restart invalid: ${health2.text}`,
    );
    const home2 = await request(port2, "/");
    assert(home2.status === 200, `Homepage after restart returned ${home2.status}`);

    const db = new DatabaseSync(dbPath);
    let storedIdentity = "";
    let storedMediaPath = "";
    try {
      const docRow = db.prepare(`SELECT published_data FROM documents WHERE key = 'about'`).get();
      const published = docRow ? JSON.parse(String(docRow.published_data ?? "{}")) : {};
      storedIdentity = String(published.identity ?? "");
      const mediaRow = db.prepare(`SELECT storage_path FROM media WHERE id = ?`).get(media.id);
      storedMediaPath = mediaRow ? String(mediaRow.storage_path ?? "") : "";
    } finally {
      db.close();
    }
    assert(
      storedIdentity === marker,
      `SQLite document value changed after restart: ${storedIdentity}`,
    );
    assert(storedMediaPath.length > 0, "SQLite media row missing after restart");

    const mediaFile = path.join(mediaDir, storedMediaPath);
    assert(fs.existsSync(mediaFile), "Media file missing after restart");
    assert(fs.readFileSync(mediaFile).equals(PNG_1X1), "Media file content changed after restart");

    const publicContent = await request(port2, "/api/public/content");
    assert(publicContent.status === 200, `Public content failed: ${publicContent.status}`);
    assert(
      parseJson(publicContent).documents?.about?.identity === marker,
      "Public API does not return the persisted document value after restart",
    );

    const me = await request(port2, "/api/auth/me", { headers: { cookie } });
    assert(me.status === 200, `Session check failed after restart: ${me.status}`);
    assert(
      parseJson(me).user?.email === "smoke-admin@example.test",
      "Session was lost after restart",
    );

    const mediaAfterRestart = await request(port2, `/api/media/${media.id}/file`, {
      headers: { cookie },
    });
    assert(
      mediaAfterRestart.status === 200,
      `Media unavailable after restart: ${mediaAfterRestart.status}`,
    );
    assert(mediaAfterRestart.body.equals(PNG_1X1), "Media bytes changed after restart");

    await stopServer(server.child);
    server = null;

    // 4. Fail-closed: production must refuse an empty session secret for this reason.
    const fcPort = await getFreePort();
    const fcRoot = path.join(tmpRoot, "fail-closed");
    fs.mkdirSync(path.join(fcRoot, "data"), { recursive: true });
    fs.mkdirSync(path.join(fcRoot, "media"), { recursive: true });
    const failClosed = startServer({
      NODE_ENV: "production",
      CCS_DB_PATH: path.join(fcRoot, "data", "ccs.db"),
      CCS_MEDIA_DIR: path.join(fcRoot, "media"),
      CCS_SESSION_SECRET: "",
      CCS_ADMIN_BOOTSTRAP_TOKEN: "",
      CCS_RECRUITMENT_ENABLED: "false",
      CCS_TRUST_PROXY: "false",
      PORT: String(fcPort),
    });
    const fcDeadline = Date.now() + 15000;
    while (failClosed.child.exitCode === null && Date.now() < fcDeadline) {
      await sleep(100);
    }
    if (failClosed.child.exitCode === null) {
      await stopServer(failClosed.child);
      throw new Error(
        `Fail-closed check failed: server kept running with empty CCS_SESSION_SECRET. Output: ${failClosed.getOutput()}`,
      );
    }
    assert(
      failClosed.child.exitCode !== 0,
      `Fail-closed check failed: server exited with code 0. Output: ${failClosed.getOutput()}`,
    );
    assert(
      failClosed.getOutput().includes("CCS_SESSION_SECRET"),
      `Fail-closed error is not about CCS_SESSION_SECRET: ${failClosed.getOutput()}`,
    );

    console.log("SMOKE OK");
    process.exitCode = 0;
  } catch (error) {
    if (server) {
      try {
        await stopServer(server.child);
      } catch {
        // Ignore cleanup errors.
      }
    }
    console.error("SMOKE FAIL:", error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main();
