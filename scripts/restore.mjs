import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

function isSameOrInside(parent, child) {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function checkDbIntegrity(filePath) {
  const db = new DatabaseSync(filePath);
  try {
    const row = db.prepare("PRAGMA integrity_check;").get();
    const result = row ? Object.values(row)[0] : "unknown";
    if (result !== "ok") {
      throw new Error(`integrity_check failed: ${result}`);
    }
  } finally {
    db.close();
  }
}

function normalizePath(p) {
  const resolved = path.resolve(p);
  if (fs.existsSync(resolved)) {
    return fs.realpathSync(resolved);
  }
  const parent = path.dirname(resolved);
  if (fs.existsSync(parent)) {
    return path.join(fs.realpathSync(parent), path.basename(resolved));
  }
  return resolved;
}

export function copyDirectory(src, dest) {
  fs.cpSync(src, dest, { recursive: true });
}

const COPY_KEYS = [
  "copy",
  "copyDir",
  "copyDirectory",
  "copyMedia",
  "copyFn",
  "mediaCopy",
  "installCopy",
  "copyInstall",
];

function pickCopyFn(...sources) {
  for (const src of sources) {
    if (!src || typeof src !== "object") continue;
    for (const key of COPY_KEYS) {
      if (typeof src[key] === "function") return src[key];
    }
  }
  return null;
}

export function runRestore(options = {}) {
  const { backupDir, targetDbPath, targetMediaDir, hooks = {}, deps = {}, ...rest } = options;

  const fsImpl = { ...fs, ...(rest.fs || deps.fs || hooks.fs || {}) };

  const resolvedBackupDir = normalizePath(backupDir);
  const backupDbPath = path.join(resolvedBackupDir, "ccs.db");
  const backupMediaDir = path.join(resolvedBackupDir, "media");
  const resolvedDb = normalizePath(targetDbPath);
  const resolvedMedia = normalizePath(targetMediaDir);

  if (
    isSameOrInside(resolvedBackupDir, resolvedDb) ||
    isSameOrInside(resolvedBackupDir, resolvedMedia) ||
    isSameOrInside(resolvedMedia, resolvedBackupDir)
  ) {
    throw new Error(
      "Unsafe restore path: target and backup directories must not overlap or contain each other.",
    );
  }

  if (!fsImpl.existsSync(backupDbPath) || !fsImpl.existsSync(backupMediaDir)) {
    throw new Error(`Invalid backup directory (missing ccs.db or media/): ${resolvedBackupDir}`);
  }

  // integrity check uses DatabaseSync, unaffected by fsImpl.
  checkDbIntegrity(backupDbPath);

  const stageDir = fsImpl.mkdtempSync(path.join(os.tmpdir(), "ccs-restore-stage-"));
  const stagedDb = path.join(stageDir, "ccs.db");
  const stagedMedia = path.join(stageDir, "media");
  const stamp = Date.now();
  const oldDbBak = `${resolvedDb}.bak-${stamp}`;
  const oldMediaBak = `${resolvedMedia}.bak-${stamp}`;

  const hadOldDb = fsImpl.existsSync(resolvedDb);
  const hadOldMedia = fsImpl.existsSync(resolvedMedia);
  let movedOldDb = false;
  let movedOldMedia = false;
  let wroteNewDb = false;
  let wroteNewMedia = false;

  const injectedCopy = pickCopyFn(rest, deps, hooks);
  const installCopy =
    injectedCopy || ((src, dest) => fsImpl.cpSync(src, dest, { recursive: true }));

  try {
    fsImpl.copyFileSync(backupDbPath, stagedDb);
    checkDbIntegrity(stagedDb);
    fsImpl.cpSync(backupMediaDir, stagedMedia, { recursive: true });

    fsImpl.mkdirSync(path.dirname(resolvedDb), { recursive: true });
    // Server must be stopped before restore; clear stale WAL/SHM sidecars safely.
    for (const suffix of ["-wal", "-shm"]) {
      const p = `${resolvedDb}${suffix}`;
      if (fsImpl.existsSync(p)) fsImpl.unlinkSync(p);
    }

    if (hadOldDb) {
      fsImpl.renameSync(resolvedDb, oldDbBak);
      movedOldDb = true;
    }
    fsImpl.copyFileSync(stagedDb, resolvedDb);
    wroteNewDb = true;
    checkDbIntegrity(resolvedDb);

    hooks.afterDbInstall?.();

    if (hadOldMedia) {
      fsImpl.renameSync(resolvedMedia, oldMediaBak);
      movedOldMedia = true;
    }
    hooks.beforeMediaCopy?.();
    fsImpl.mkdirSync(resolvedMedia, { recursive: true });
    installCopy(stagedMedia, resolvedMedia);
    wroteNewMedia = true;
    hooks.afterPartialMediaCopy?.(resolvedMedia);
  } catch (err) {
    // Rollback to previous state if replacement fails, or remove partial targets if none existed.
    const rollbackErrors = [];
    try {
      // Media: remove partial target first whenever a new/partial media target may exist,
      // regardless of wroteNewMedia (cpSync can fail mid-copy). Never touch an untouched old target.
      const mediaTargetIsPartial = wroteNewMedia || !hadOldMedia || movedOldMedia;
      if (mediaTargetIsPartial && fsImpl.existsSync(resolvedMedia)) {
        fsImpl.rmSync(resolvedMedia, { recursive: true, force: true });
      }
      if (movedOldMedia && fsImpl.existsSync(oldMediaBak)) {
        fsImpl.renameSync(oldMediaBak, resolvedMedia);
      }
    } catch (rollbackErr) {
      const msg = rollbackErr instanceof Error ? rollbackErr.message : String(rollbackErr);
      rollbackErrors.push(`media: ${msg}`);
    }

    try {
      // DB: remove partial target first if old was moved (rename can fail if partial file exists).
      if (movedOldDb && fsImpl.existsSync(resolvedDb)) {
        fsImpl.unlinkSync(resolvedDb);
      } else if (wroteNewDb && fsImpl.existsSync(resolvedDb)) {
        fsImpl.unlinkSync(resolvedDb);
      } else if (!hadOldDb && fsImpl.existsSync(resolvedDb)) {
        fsImpl.unlinkSync(resolvedDb);
      }
      if (movedOldDb && fsImpl.existsSync(oldDbBak)) {
        fsImpl.renameSync(oldDbBak, resolvedDb);
      }
    } catch (rollbackErr) {
      const msg = rollbackErr instanceof Error ? rollbackErr.message : String(rollbackErr);
      rollbackErrors.push(`db: ${msg}`);
    }

    if (rollbackErrors.length > 0) {
      const preserved = [];
      if (fsImpl.existsSync(oldDbBak)) preserved.push(oldDbBak);
      if (fsImpl.existsSync(oldMediaBak)) preserved.push(oldMediaBak);
      const suffix = preserved.length ? ` (preserved backups: ${preserved.join(", ")})` : "";
      throw new Error(`Restore failed AND rollback failed: ${rollbackErrors.join("; ")}${suffix}`);
    }
    throw err;
  } finally {
    fsImpl.rmSync(stageDir, { recursive: true, force: true });
  }

  // Cleanup old backups only after restore is verified. Cleanup failure must not fail the restore.
  let cleanupWarning = null;
  try {
    hooks.beforeCleanup?.();
    if (movedOldDb && fsImpl.existsSync(oldDbBak)) fsImpl.unlinkSync(oldDbBak);
    if (movedOldMedia && fsImpl.existsSync(oldMediaBak))
      fsImpl.rmSync(oldMediaBak, { recursive: true, force: true });
  } catch (cleanupErr) {
    cleanupWarning = cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
  }

  return { ok: true, restoredDb: resolvedDb, restoredMedia: resolvedMedia, cleanupWarning };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const backupDir = process.argv[2];
  if (!backupDir) {
    console.error("Usage: node scripts/restore.mjs <backup-dir>");
    process.exit(1);
  }
  try {
    const res = runRestore({
      backupDir,
      targetDbPath: process.env.CCS_DB_PATH || "./data/ccs.db",
      targetMediaDir: process.env.CCS_MEDIA_DIR || "./storage/media",
    });
    console.log(JSON.stringify(res));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
