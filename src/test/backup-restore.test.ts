import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";

// @ts-expect-error -- .mjs CLI script without .d.ts
import { runBackup } from "../../scripts/backup.mjs";
// @ts-expect-error -- .mjs CLI script without .d.ts
import { runRestore } from "../../scripts/restore.mjs";

const tempRoots: string[] = [];

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ccs-br-test-"));
  tempRoots.push(root);
  const dbPath = path.join(root, "src", "data", "ccs.db");
  const mediaDir = path.join(root, "src", "media");
  const backupDir = path.join(root, "backup");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.mkdirSync(mediaDir, { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL; CREATE TABLE items (id TEXT PRIMARY KEY, val TEXT);");
  db.prepare("INSERT INTO items (id, val) VALUES ('1', 'from-backup')").run();
  db.close();

  fs.writeFileSync(path.join(mediaDir, "keep.txt"), "backup-media", "utf8");
  runBackup({ dbPath, mediaDir, outRoot: backupDir });
  return { root, dbPath, mediaDir, backupDir };
}

function readItemVal(dbPath: string): string | undefined {
  const db = new DatabaseSync(dbPath);
  try {
    const row = db.prepare("SELECT val FROM items WHERE id = '1'").get() as
      { val: string } | undefined;
    return row?.val;
  } finally {
    db.close();
  }
}

afterEach(() => {
  for (const r of tempRoots.splice(0)) {
    fs.rmSync(r, { recursive: true, force: true });
  }
});

describe("backup.mjs & restore.mjs hardening", () => {
  it("rejects unsafe backup locations overlapping mediaDir or dbPath", () => {
    const { dbPath, mediaDir } = makeFixture();
    expect(() => runBackup({ dbPath, mediaDir, outRoot: mediaDir })).toThrow(
      /Unsafe backup location/,
    );
    expect(() => runBackup({ dbPath, mediaDir, outRoot: path.join(mediaDir, "sub") })).toThrow(
      /Unsafe backup location/,
    );
    expect(() => runBackup({ dbPath, mediaDir, outRoot: path.dirname(dbPath) })).toThrow(
      /Unsafe backup location/,
    );
  });

  it("keeps an existing backup intact when a forced backup fails midway", () => {
    const { root, dbPath, mediaDir, backupDir } = makeFixture();
    const originalDb = fs.readFileSync(path.join(backupDir, "ccs.db"));
    const originalMedia = fs.readFileSync(path.join(backupDir, "media", "keep.txt"), "utf8");

    expect(() =>
      runBackup({
        dbPath,
        mediaDir,
        outRoot: backupDir,
        force: true,
        deps: {
          copyDirectory: (_src: string, dest: string) => {
            fs.mkdirSync(dest, { recursive: true });
            fs.writeFileSync(path.join(dest, "partial.txt"), "partial", "utf8");
            throw new Error("Injected backup copy failure");
          },
        },
      }),
    ).toThrow(/Injected backup copy failure/);

    expect(fs.readFileSync(path.join(backupDir, "ccs.db")).equals(originalDb)).toBe(true);
    expect(fs.readFileSync(path.join(backupDir, "media", "keep.txt"), "utf8")).toBe(originalMedia);
    expect(fs.existsSync(path.join(backupDir, "media", "partial.txt"))).toBe(false);
    const leftovers = fs
      .readdirSync(root)
      .filter((name) => name.startsWith(".ccs-backup-stage-") || name.includes(".old-"));
    expect(leftovers).toEqual([]);
  });

  it("rolls back both DB and media if failure occurs after DB install", () => {
    const { root, backupDir } = makeFixture();
    const tDb = path.join(root, "target", "ccs.db");
    const tMedia = path.join(root, "target", "media");
    fs.mkdirSync(path.dirname(tDb), { recursive: true });
    fs.mkdirSync(tMedia, { recursive: true });

    const db = new DatabaseSync(tDb);
    db.exec(
      "CREATE TABLE items (id TEXT PRIMARY KEY, val TEXT); INSERT INTO items VALUES ('1', 'old-db');",
    );
    db.close();
    fs.writeFileSync(path.join(tMedia, "old.txt"), "old-media", "utf8");

    expect(() =>
      runRestore({
        backupDir,
        targetDbPath: tDb,
        targetMediaDir: tMedia,
        hooks: {
          afterDbInstall: () => {
            throw new Error("Simulated failure after DB install");
          },
        },
      }),
    ).toThrow(/Simulated failure after DB install/);

    expect(readItemVal(tDb)).toBe("old-db");
    expect(fs.existsSync(path.join(tMedia, "old.txt"))).toBe(true);
  });

  it("rolls back both DB and media if failure occurs during media replacement", () => {
    const { root, backupDir } = makeFixture();
    const tDb = path.join(root, "target", "ccs.db");
    const tMedia = path.join(root, "target", "media");
    fs.mkdirSync(path.dirname(tDb), { recursive: true });
    fs.mkdirSync(tMedia, { recursive: true });

    const db = new DatabaseSync(tDb);
    db.exec(
      "CREATE TABLE items (id TEXT PRIMARY KEY, val TEXT); INSERT INTO items VALUES ('1', 'old-db');",
    );
    db.close();
    fs.writeFileSync(path.join(tMedia, "old.txt"), "old-media", "utf8");

    expect(() =>
      runRestore({
        backupDir,
        targetDbPath: tDb,
        targetMediaDir: tMedia,
        hooks: {
          beforeMediaCopy: () => {
            throw new Error("Simulated failure during media replacement");
          },
        },
      }),
    ).toThrow(/Simulated failure during media replacement/);

    expect(readItemVal(tDb)).toBe("old-db");
    expect(fs.existsSync(path.join(tMedia, "old.txt"))).toBe(true);
  });

  it("succeeds with cleanupWarning if old backup cleanup fails", () => {
    const { root, backupDir } = makeFixture();
    const tDb = path.join(root, "target", "ccs.db");
    const tMedia = path.join(root, "target", "media");
    fs.mkdirSync(path.dirname(tDb), { recursive: true });
    fs.mkdirSync(tMedia, { recursive: true });
    const db = new DatabaseSync(tDb);
    db.exec(
      "CREATE TABLE items (id TEXT PRIMARY KEY, val TEXT); INSERT INTO items VALUES ('1', 'old-db');",
    );
    db.close();

    const res = runRestore({
      backupDir,
      targetDbPath: tDb,
      targetMediaDir: tMedia,
      hooks: {
        beforeCleanup: () => {
          throw new Error("Simulated cleanup EPERM");
        },
      },
    });

    expect(res.ok).toBe(true);
    expect(res.cleanupWarning).toContain("Simulated cleanup EPERM");
    expect(readItemVal(tDb)).toBe("from-backup");
  });

  it("cleans up partial targets if initial target did not exist and restore fails", () => {
    const { root, backupDir } = makeFixture();
    const tDb = path.join(root, "fresh", "ccs.db");
    const tMedia = path.join(root, "fresh", "media");

    expect(() =>
      runRestore({
        backupDir,
        targetDbPath: tDb,
        targetMediaDir: tMedia,
        hooks: {
          beforeMediaCopy: () => {
            throw new Error("Simulated failure on fresh target");
          },
        },
      }),
    ).toThrow(/Simulated failure on fresh target/);

    expect(fs.existsSync(tDb)).toBe(false);
    expect(fs.existsSync(tMedia)).toBe(false);
  });

  it("supports repeated restores and removes stale media files", () => {
    const { root, backupDir } = makeFixture();
    const tDb = path.join(root, "rep", "ccs.db");
    const tMedia = path.join(root, "rep", "media");

    const r1 = runRestore({ backupDir, targetDbPath: tDb, targetMediaDir: tMedia });
    expect(r1.ok).toBe(true);
    fs.writeFileSync(path.join(tMedia, "stale.txt"), "stale", "utf8");

    const r2 = runRestore({ backupDir, targetDbPath: tDb, targetMediaDir: tMedia });
    expect(r2.ok).toBe(true);
    expect(fs.existsSync(path.join(tMedia, "stale.txt"))).toBe(false);
    expect(fs.existsSync(path.join(tMedia, "keep.txt"))).toBe(true);
  });

  it("rejects restore when backupDir is inside targetMediaDir without modifying backup or target", () => {
    const { root } = makeFixture();
    const tDb = path.join(root, "safe-target", "ccs.db");
    const tMedia = path.join(root, "safe-target", "media");
    const nestedBackup = path.join(tMedia, "my-backup");
    fs.mkdirSync(path.dirname(tDb), { recursive: true });
    fs.mkdirSync(nestedBackup, { recursive: true });

    const db = new DatabaseSync(tDb);
    db.exec(
      "CREATE TABLE items (id TEXT PRIMARY KEY, val TEXT); INSERT INTO items VALUES ('1', 'keep-old-db');",
    );
    db.close();
    fs.writeFileSync(path.join(tMedia, "existing.txt"), "keep-old-media", "utf8");

    // Put a valid backup inside tMedia
    const { backupDir } = makeFixture();
    fs.cpSync(backupDir, nestedBackup, { recursive: true });

    expect(() =>
      runRestore({ backupDir: nestedBackup, targetDbPath: tDb, targetMediaDir: tMedia }),
    ).toThrow(/Unsafe restore path/);

    expect(fs.existsSync(path.join(nestedBackup, "ccs.db"))).toBe(true);
    expect(readItemVal(tDb)).toBe("keep-old-db");
    expect(fs.readFileSync(path.join(tMedia, "existing.txt"), "utf8")).toBe("keep-old-media");
  });

  it("rolls back safely when the media copy throws midway after writing a partial file", () => {
    const { root, backupDir } = makeFixture();
    const tDb = path.join(root, "mid-copy", "ccs.db");
    const tMedia = path.join(root, "mid-copy", "media");
    fs.mkdirSync(path.dirname(tDb), { recursive: true });
    fs.mkdirSync(tMedia, { recursive: true });

    const db = new DatabaseSync(tDb);
    db.exec(
      "CREATE TABLE items (id TEXT PRIMARY KEY, val TEXT); INSERT INTO items VALUES ('1', 'old-db');",
    );
    db.close();
    fs.writeFileSync(path.join(tMedia, "old.txt"), "old-media", "utf8");

    let copyStarted = false;
    expect(() =>
      runRestore({
        backupDir,
        targetDbPath: tDb,
        targetMediaDir: tMedia,
        deps: {
          copyDirectory: (src: string, dest: string) => {
            copyStarted = true;
            fs.mkdirSync(dest, { recursive: true });
            // Simulate a real mid-copy failure: write half of a backup file and then throw.
            const sourceBytes = fs.readFileSync(path.join(src, "keep.txt"));
            fs.writeFileSync(
              path.join(dest, "keep.txt"),
              sourceBytes.subarray(0, Math.floor(sourceBytes.length / 2)),
            );
            fs.writeFileSync(path.join(dest, "partial-new.txt"), "partial", "utf8");
            throw new Error("Injected failure during media copy");
          },
        },
      }),
    ).toThrow(/Injected failure during media copy/);

    expect(copyStarted).toBe(true);
    // Old database and media are restored intact.
    expect(readItemVal(tDb)).toBe("old-db");
    expect(fs.readFileSync(path.join(tMedia, "old.txt"), "utf8")).toBe("old-media");
    // Partial files from the interrupted copy are removed.
    expect(fs.existsSync(path.join(tMedia, "partial-new.txt"))).toBe(false);
    expect(fs.existsSync(path.join(tMedia, "keep.txt"))).toBe(false);
    // Source backup stays intact.
    expect(fs.existsSync(path.join(backupDir, "ccs.db"))).toBe(true);
    expect(fs.readFileSync(path.join(backupDir, "media", "keep.txt"), "utf8")).toBe("backup-media");
    // Rollback restores originals, so no .bak files are left behind.
    const leftoverBaks = fs
      .readdirSync(path.join(root, "mid-copy"))
      .filter((name) => name.includes(".bak-"));
    expect(leftoverBaks).toEqual([]);
  });

  it("rolls back DB and media and cleans up partial files when failure occurs after partial media copy", () => {
    const { root, backupDir } = makeFixture();
    const tDb = path.join(root, "partial", "ccs.db");
    const tMedia = path.join(root, "partial", "media");
    fs.mkdirSync(path.dirname(tDb), { recursive: true });
    fs.mkdirSync(tMedia, { recursive: true });

    const db = new DatabaseSync(tDb);
    db.exec(
      "CREATE TABLE items (id TEXT PRIMARY KEY, val TEXT); INSERT INTO items VALUES ('1', 'old-db');",
    );
    db.close();
    fs.writeFileSync(path.join(tMedia, "old.txt"), "old-media", "utf8");

    expect(() =>
      runRestore({
        backupDir,
        targetDbPath: tDb,
        targetMediaDir: tMedia,
        hooks: {
          afterPartialMediaCopy: (targetDir: string) => {
            fs.writeFileSync(path.join(targetDir, "partial-new.txt"), "partial", "utf8");
            throw new Error("Simulated failure after partial media copy");
          },
        },
      }),
    ).toThrow(/Simulated failure after partial media copy/);

    expect(readItemVal(tDb)).toBe("old-db");
    expect(fs.readFileSync(path.join(tMedia, "old.txt"), "utf8")).toBe("old-media");
    expect(fs.existsSync(path.join(tMedia, "partial-new.txt"))).toBe(false);
    expect(fs.existsSync(path.join(tMedia, "keep.txt"))).toBe(false);
    expect(fs.existsSync(path.join(backupDir, "ccs.db"))).toBe(true);
  });
});
