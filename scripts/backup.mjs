import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

function isSameOrInside(parent, child) {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function countFiles(dir) {
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) count += countFiles(full);
    else if (entry.isFile()) count += 1;
  }
  return count;
}

export function runBackup({ dbPath, mediaDir, outRoot, force = false, deps = {} }) {
  const resolvedDb = path.resolve(dbPath);
  const resolvedMedia = path.resolve(mediaDir);
  const resolvedOut = path.resolve(outRoot);
  const copyDirectory =
    deps.copyDirectory || ((src, dest) => fs.cpSync(src, dest, { recursive: true }));

  if (!fs.existsSync(resolvedDb)) {
    throw new Error(`Source database not found: ${resolvedDb}`);
  }

  if (isSameOrInside(resolvedMedia, resolvedOut) || isSameOrInside(resolvedOut, resolvedMedia)) {
    throw new Error(
      `Unsafe backup location: output (${resolvedOut}) must not overlap media directory (${resolvedMedia}).`,
    );
  }

  if (
    resolvedOut === resolvedDb ||
    isSameOrInside(resolvedOut, resolvedDb) ||
    resolvedOut === path.join(path.dirname(resolvedDb), "ccs.db")
  ) {
    throw new Error(
      `Unsafe backup location: output (${resolvedOut}) must not overlap source database (${resolvedDb}).`,
    );
  }

  if (fs.existsSync(resolvedOut) && fs.readdirSync(resolvedOut).length > 0 && !force) {
    throw new Error(
      `Backup target already exists and is not empty: ${resolvedOut}. Pass --force to overwrite.`,
    );
  }

  // Build the backup in a sibling staging directory first. A failure during DB or media
  // copy leaves any existing backup at resolvedOut untouched and removes partial files.
  const parentDir = path.dirname(resolvedOut);
  fs.mkdirSync(parentDir, { recursive: true });
  const stageDir = fs.mkdtempSync(path.join(parentDir, ".ccs-backup-stage-"));
  const stageDbPath = path.join(stageDir, "ccs.db");
  const stageMediaDir = path.join(stageDir, "media");
  let committed = false;
  let mediaFiles = 0;

  try {
    // Use SQLite VACUUM INTO for a transactionally consistent snapshot even while WAL is active.
    const db = new DatabaseSync(resolvedDb);
    try {
      const escaped = stageDbPath.replace(/'/g, "''");
      db.exec(`VACUUM INTO '${escaped}';`);
    } finally {
      db.close();
    }

    const verifyDb = new DatabaseSync(stageDbPath);
    try {
      const row = verifyDb.prepare("PRAGMA integrity_check;").get();
      const result = row ? Object.values(row)[0] : "unknown";
      if (result !== "ok") {
        throw new Error(`Backup integrity_check failed: ${result}`);
      }
    } finally {
      verifyDb.close();
    }

    fs.mkdirSync(stageMediaDir, { recursive: true });
    if (fs.existsSync(resolvedMedia)) {
      copyDirectory(resolvedMedia, stageMediaDir);
    }
    mediaFiles = countFiles(stageMediaDir);

    let movedOld = null;
    if (fs.existsSync(resolvedOut)) {
      movedOld = `${resolvedOut}.old-${Date.now()}`;
      fs.renameSync(resolvedOut, movedOld);
    }
    try {
      fs.renameSync(stageDir, resolvedOut);
      committed = true;
    } catch (err) {
      if (movedOld && fs.existsSync(movedOld) && !fs.existsSync(resolvedOut)) {
        fs.renameSync(movedOld, resolvedOut);
      }
      throw err;
    }
    if (movedOld) {
      try {
        fs.rmSync(movedOld, { recursive: true, force: true });
      } catch {
        // The new backup is already in place; a leftover .old directory is only cleanup debt.
      }
    }
  } finally {
    if (!committed) {
      fs.rmSync(stageDir, { recursive: true, force: true });
    }
  }

  return {
    ok: true,
    backupDir: resolvedOut,
    db: path.join(resolvedOut, "ccs.db"),
    media: path.join(resolvedOut, "media"),
    mediaFiles,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const positional = args.filter((a) => a !== "--force");
  const defaultOut = `./backups/ccs-backup-${new Date().toISOString().replace(/[:.]/g, "-")}`;
  try {
    const res = runBackup({
      dbPath: process.env.CCS_DB_PATH || "./data/ccs.db",
      mediaDir: process.env.CCS_MEDIA_DIR || "./storage/media",
      outRoot: positional[0] || process.env.CCS_BACKUP_DIR || defaultOut,
      force,
    });
    console.log(JSON.stringify(res));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
