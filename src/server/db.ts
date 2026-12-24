import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { ACTIVITY_CATEGORIES } from "@/content/site";
import { GALLERY_CATEGORIES, NEWS_CATEGORIES } from "@/content/placeholders";
import { imageDimensionsFromBuffer } from "@/lib/image-meta";

import { getEnv } from "./env";

let dbInstance: DatabaseSync | null = null;
const SCHEMA_VERSION = 3;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const { dbPath } = getEnv();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA synchronous = NORMAL;");
  runMigrations(db);
  dbInstance = db;
  return db;
}

/** Adds a column only when it is missing (safe migration for existing databases). */
function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function runMigrations(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      roles TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      key TEXT PRIMARY KEY,
      data TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
      published_data TEXT,
      published_at TEXT,
      published_by TEXT,
      updated_at TEXT NOT NULL,
      updated_by TEXT
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('program', 'news', 'gallery')),
      label TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (id, kind)
    );

    CREATE TABLE IF NOT EXISTS programs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL DEFAULT '',
      activity_status TEXT NOT NULL DEFAULT 'planned',
      divisions TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL DEFAULT '',
      media TEXT NOT NULL DEFAULT '',
      media_fit TEXT NOT NULL DEFAULT 'cover',
      media_pos_x INTEGER NOT NULL DEFAULT 50,
      media_pos_y INTEGER NOT NULL DEFAULT 50,
      publish TEXT NOT NULL DEFAULT 'draft' CHECK (publish IN ('draft', 'published', 'archived')),
      updated_at TEXT NOT NULL,
      published_at TEXT,
      updated_by TEXT
    );

    CREATE TABLE IF NOT EXISTS creations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      division TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      media TEXT NOT NULL DEFAULT '',
      media_fit TEXT NOT NULL DEFAULT 'cover',
      media_pos_x INTEGER NOT NULL DEFAULT 50,
      media_pos_y INTEGER NOT NULL DEFAULT 50,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      main_project INTEGER NOT NULL DEFAULT 0,
      publish TEXT NOT NULL DEFAULT 'draft' CHECK (publish IN ('draft', 'published', 'archived')),
      updated_at TEXT NOT NULL,
      published_at TEXT,
      updated_by TEXT
    );

    CREATE TABLE IF NOT EXISTS news (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      published_date TEXT NOT NULL DEFAULT '',
      author TEXT NOT NULL DEFAULT '',
      cover_media_id TEXT NOT NULL DEFAULT '',
      media_fit TEXT NOT NULL DEFAULT 'cover',
      media_pos_x INTEGER NOT NULL DEFAULT 50,
      media_pos_y INTEGER NOT NULL DEFAULT 50,
      is_featured INTEGER NOT NULL DEFAULT 0,
      publish TEXT NOT NULL DEFAULT 'draft' CHECK (publish IN ('draft', 'published', 'archived')),
      updated_at TEXT NOT NULL,
      published_at TEXT,
      updated_by TEXT
    );

    CREATE TABLE IF NOT EXISTS gallery (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'photo' CHECK (kind IN ('photo', 'video')),
      category TEXT NOT NULL DEFAULT '',
      alt_text TEXT NOT NULL DEFAULT '',
      media_id TEXT NOT NULL DEFAULT '',
      media_fit TEXT NOT NULL DEFAULT 'cover',
      media_pos_x INTEGER NOT NULL DEFAULT 50,
      media_pos_y INTEGER NOT NULL DEFAULT 50,
      permission_confirmed INTEGER NOT NULL DEFAULT 0,
      publish TEXT NOT NULL DEFAULT 'draft' CHECK (publish IN ('draft', 'published', 'archived')),
      updated_at TEXT NOT NULL,
      published_at TEXT,
      updated_by TEXT
    );

    CREATE TABLE IF NOT EXISTS structure_nodes (
      id TEXT PRIMARY KEY,
      position TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      unit TEXT NOT NULL DEFAULT '',
      division TEXT NOT NULL DEFAULT '',
      period TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      parent_id TEXT NOT NULL DEFAULT '',
      permission_confirmed INTEGER NOT NULL DEFAULT 0,
      publish TEXT NOT NULL DEFAULT 'draft' CHECK (publish IN ('draft', 'published', 'archived')),
      updated_at TEXT NOT NULL,
      published_at TEXT,
      updated_by TEXT
    );

    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT '',
      period TEXT NOT NULL DEFAULT '',
      group_type TEXT NOT NULL DEFAULT 'member' CHECK (group_type IN ('leadership', 'member', 'division-team')),
      division TEXT NOT NULL DEFAULT '',
      permission_confirmed INTEGER NOT NULL DEFAULT 0,
      publish TEXT NOT NULL DEFAULT 'draft' CHECK (publish IN ('draft', 'published')),
      updated_at TEXT NOT NULL,
      published_at TEXT,
      updated_by TEXT
    );

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'image' CHECK (kind IN ('image', 'video', 'ccs-logo', 'tool-logo')),
      alt_text TEXT NOT NULL DEFAULT '',
      approved INTEGER NOT NULL DEFAULT 0,
      filename TEXT NOT NULL DEFAULT '',
      mime_type TEXT NOT NULL DEFAULT '',
      size_bytes INTEGER NOT NULL DEFAULT 0,
      width INTEGER NOT NULL DEFAULT 0,
      height INTEGER NOT NULL DEFAULT 0,
      storage_path TEXT NOT NULL DEFAULT '',
      uploaded_by TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS applicants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      kelas TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      divisions TEXT NOT NULL DEFAULT '["coding","graphic-design"]',
      focus_preference TEXT,
      reason TEXT NOT NULL DEFAULT '',
      received_at TEXT NOT NULL,
      consent_at TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      notes TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_email TEXT,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  // Incremental columns for databases created by earlier versions.
  ensureColumn(db, "documents", "status", "TEXT NOT NULL DEFAULT 'draft'");
  ensureColumn(db, "documents", "published_data", "TEXT");
  ensureColumn(db, "documents", "published_at", "TEXT");
  ensureColumn(db, "documents", "published_by", "TEXT");
  ensureColumn(db, "news", "published_date", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "news", "author", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "news", "cover_media_id", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "gallery", "caption", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "gallery", "media_id", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "applicants", "focus_preference", "TEXT");
  ensureColumn(db, "applicants", "phone", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "applicants", "consent_at", "TEXT NOT NULL DEFAULT ''");
  // Per-content display settings (fit + focal position) and media dimensions.
  ensureColumn(db, "media", "width", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "media", "height", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "programs", "media_fit", "TEXT NOT NULL DEFAULT 'cover'");
  ensureColumn(db, "programs", "media_pos_x", "INTEGER NOT NULL DEFAULT 50");
  ensureColumn(db, "programs", "media_pos_y", "INTEGER NOT NULL DEFAULT 50");
  ensureColumn(db, "creations", "media_fit", "TEXT NOT NULL DEFAULT 'cover'");
  ensureColumn(db, "creations", "media_pos_x", "INTEGER NOT NULL DEFAULT 50");
  ensureColumn(db, "creations", "media_pos_y", "INTEGER NOT NULL DEFAULT 50");
  ensureColumn(db, "creations", "main_project", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "news", "media_fit", "TEXT NOT NULL DEFAULT 'cover'");
  ensureColumn(db, "news", "media_pos_x", "INTEGER NOT NULL DEFAULT 50");
  ensureColumn(db, "news", "media_pos_y", "INTEGER NOT NULL DEFAULT 50");
  ensureColumn(db, "news", "is_featured", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "gallery", "media_fit", "TEXT NOT NULL DEFAULT 'cover'");
  ensureColumn(db, "gallery", "media_pos_x", "INTEGER NOT NULL DEFAULT 50");
  ensureColumn(db, "gallery", "media_pos_y", "INTEGER NOT NULL DEFAULT 50");

  backfillMediaDimensions(db);
  migrateCategoriesPrimaryKey(db);
  seedDefaultCategories(db);
  recordSchemaVersion(db);
}

/**
 * Reads original pixel dimensions for media rows created before dimensions existed.
 * The master file is only read, never modified; existing rows keep their data and defaults.
 */
function backfillMediaDimensions(db: DatabaseSync) {
  const rows = db
    .prepare(
      `SELECT id, storage_path, mime_type FROM media
       WHERE (width = 0 OR height = 0) AND storage_path != ''`,
    )
    .all() as { id: string; storage_path: string; mime_type: string }[];
  if (rows.length === 0) return;
  const { mediaDir } = getEnv();
  for (const row of rows) {
    if (!/^image\//i.test(row.mime_type || "")) continue;
    try {
      const fullPath = path.join(mediaDir, path.basename(row.storage_path));
      if (!fs.existsSync(fullPath)) continue;
      const dims = imageDimensionsFromBuffer(fs.readFileSync(fullPath), row.mime_type);
      if (dims) {
        db.prepare(`UPDATE media SET width = ?, height = ? WHERE id = ?`).run(
          dims.width,
          dims.height,
          row.id,
        );
      }
    } catch {
      // Dimensions are optional metadata; a missing/unreadable file keeps 0.
    }
  }
}

/** Records the current idempotent schema level; safe to run on every startup. */
function recordSchemaVersion(db: DatabaseSync) {
  db.prepare(`INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)`).run(
    SCHEMA_VERSION,
    new Date().toISOString(),
  );
}

/** Seeds provisional default categories on a fresh database so admin selects are usable. Idempotent: only fills a kind that has no categories. */
function seedDefaultCategories(db: DatabaseSync) {
  const now = new Date().toISOString();
  const seeds: { kind: string; items: readonly { id: string; label: string }[] }[] = [
    { kind: "program", items: ACTIVITY_CATEGORIES },
    { kind: "news", items: NEWS_CATEGORIES },
    { kind: "gallery", items: GALLERY_CATEGORIES },
  ];
  for (const { kind, items } of seeds) {
    const count = (
      db.prepare(`SELECT COUNT(*) as c FROM categories WHERE kind = ?`).get(kind) as { c: number }
    ).c;
    if (count > 0) continue;
    for (const item of items) {
      db.prepare(
        `INSERT OR IGNORE INTO categories (id, kind, label, updated_at) VALUES (?, ?, ?, ?)`,
      ).run(item.id, kind, item.label, now);
    }
  }
}

/** Migrates an older categories table (id-only primary key) to a composite (id, kind) key so the same id can exist for different kinds. */
function migrateCategoriesPrimaryKey(db: DatabaseSync) {
  const row = db
    .prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'categories'`)
    .get() as { sql: string } | undefined;
  if (!row || !row.sql) return;
  if (row.sql.includes("PRIMARY KEY (id, kind)") || row.sql.includes("PRIMARY KEY(id, kind)"))
    return;
  db.exec("BEGIN");
  try {
    db.exec(
      `CREATE TABLE categories_new (id TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('program', 'news', 'gallery')), label TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (id, kind))`,
    );
    db.exec(
      `INSERT OR IGNORE INTO categories_new (id, kind, label, updated_at) SELECT id, kind, label, updated_at FROM categories`,
    );
    db.exec(`DROP TABLE categories`);
    db.exec(`ALTER TABLE categories_new RENAME TO categories`);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
