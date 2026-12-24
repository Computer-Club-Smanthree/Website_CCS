import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";

import type { DivisionId } from "@/content/divisions";
import { clampPercent, normalizeMediaFit } from "@/lib/media-display";
import type {
  ActivityEntry,
  AdminCollections,
  AdminDocument,
  Applicant,
  ApplicantNote,
  ApplicantStatus,
  CategoryRecord,
  CollectionKey,
  CreationRecord,
  DocumentEnvelope,
  DocumentKey,
  FocusPreference,
  GalleryRecord,
  MediaRecord,
  MemberRecord,
  NewsRecord,
  ProgramRecord,
  PublishState,
  StructureNodeRecord,
} from "@/lib/admin/types";

import { recordAudit, type SessionUser } from "./auth";
import { getEnv } from "./env";

/** Membership is always both divisions. */
export const MEMBERSHIP_DIVISIONS: readonly DivisionId[] = ["coding", "graphic-design"];

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeFocus(value: unknown): FocusPreference | null {
  return value === "coding" || value === "graphic-design" ? value : null;
}

interface DisplaySettings {
  mediaFit: "cover" | "contain";
  mediaPosX: number;
  mediaPosY: number;
}

/** Normalizes per-content image display settings from client input or a DB row. */
function displaySettings(input: {
  mediaFit?: unknown;
  mediaPosX?: unknown;
  mediaPosY?: unknown;
  media_fit?: unknown;
  media_pos_x?: unknown;
  media_pos_y?: unknown;
}): DisplaySettings {
  return {
    mediaFit: normalizeMediaFit(input.mediaFit ?? input.media_fit),
    mediaPosX: clampPercent(input.mediaPosX ?? input.media_pos_x),
    mediaPosY: clampPercent(input.mediaPosY ?? input.media_pos_y),
  };
}

export function listCollection<K extends CollectionKey>(
  db: DatabaseSync,
  key: K,
): AdminCollections[K][] {
  switch (key) {
    case "applicants": {
      const rows = db.prepare(`SELECT * FROM applicants ORDER BY received_at DESC`).all() as Record<
        string,
        unknown
      >[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        name: String(r.name),
        kelas: String(r.kelas),
        phone: String(r.phone || ""),
        divisions: [...MEMBERSHIP_DIVISIONS],
        focusPreference: normalizeFocus(r.focus_preference),
        reason: String(r.reason),
        receivedAt: String(r.received_at),
        consentAt: String(r.consent_at || ""),
        status: String(r.status) as ApplicantStatus,
        notes: parseJson<ApplicantNote[]>(String(r.notes), []),
      })) as AdminCollections[K][];
    }
    case "programs": {
      const rows = db.prepare(`SELECT * FROM programs ORDER BY updated_at DESC`).all() as Record<
        string,
        unknown
      >[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        title: String(r.title),
        category: String(r.category),
        date: String(r.date),
        activityStatus: String(r.activity_status) as ProgramRecord["activityStatus"],
        divisions: parseJson<DivisionId[]>(String(r.divisions), []),
        description: String(r.description),
        media: String(r.media),
        ...displaySettings(r),
        publish: String(r.publish) as PublishState,
      })) as AdminCollections[K][];
    }
    case "creations": {
      const rows = db.prepare(`SELECT * FROM creations ORDER BY updated_at DESC`).all() as Record<
        string,
        unknown
      >[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        title: String(r.title),
        division: String(r.division) as DivisionId,
        description: String(r.description),
        media: String(r.media),
        ...displaySettings(r),
        completed: Boolean(r.completed),
        completedAt: String(r.completed_at),
        featured: Boolean(r.featured),
        mainProject: Boolean(r.main_project),
        publish: String(r.publish) as PublishState,
      })) as AdminCollections[K][];
    }
    case "news": {
      const rows = db.prepare(`SELECT * FROM news ORDER BY updated_at DESC`).all() as Record<
        string,
        unknown
      >[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        title: String(r.title),
        category: String(r.category),
        summary: String(r.summary),
        body: String(r.body),
        publishedDate: String(r.published_date || ""),
        author: String(r.author || ""),
        coverMediaId: String(r.cover_media_id || ""),
        ...displaySettings(r),
        isFeatured: Boolean(r.is_featured),
        publish: String(r.publish) as PublishState,
      })) as AdminCollections[K][];
    }
    case "gallery": {
      const rows = db.prepare(`SELECT * FROM gallery ORDER BY updated_at DESC`).all() as Record<
        string,
        unknown
      >[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        title: String(r.title),
        caption: String(r.caption || ""),
        kind: String(r.kind) as GalleryRecord["kind"],
        category: String(r.category),
        altText: String(r.alt_text),
        mediaId: String(r.media_id || ""),
        ...displaySettings(r),
        permissionConfirmed: Boolean(r.permission_confirmed),
        publish: String(r.publish) as PublishState,
      })) as AdminCollections[K][];
    }
    case "structureNodes": {
      const rows = db
        .prepare(`SELECT * FROM structure_nodes ORDER BY sort_order ASC, updated_at ASC`)
        .all() as Record<string, unknown>[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        position: String(r.position),
        name: String(r.name),
        unit: String(r.unit),
        division: String(r.division) as StructureNodeRecord["division"],
        period: String(r.period),
        sortOrder: Number(r.sort_order || 0),
        parentId: String(r.parent_id || ""),
        permissionConfirmed: Boolean(r.permission_confirmed),
        publish: String(r.publish) as PublishState,
      })) as AdminCollections[K][];
    }
    case "members": {
      const rows = db.prepare(`SELECT * FROM members ORDER BY updated_at DESC`).all() as Record<
        string,
        unknown
      >[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        name: String(r.name),
        role: String(r.role),
        period: String(r.period),
        group: String(r.group_type) as MemberRecord["group"],
        division: String(r.division) as MemberRecord["division"],
        permissionConfirmed: Boolean(r.permission_confirmed),
        publish: String(r.publish) as MemberRecord["publish"],
      })) as AdminCollections[K][];
    }
    case "media": {
      const rows = db.prepare(`SELECT * FROM media ORDER BY updated_at DESC`).all() as Record<
        string,
        unknown
      >[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        label: String(r.label),
        kind: String(r.kind) as MediaRecord["kind"],
        altText: String(r.alt_text),
        approved: Boolean(r.approved),
        filename: String(r.filename || ""),
        mimeType: String(r.mime_type || ""),
        sizeBytes: Number(r.size_bytes || 0),
        width: Number(r.width || 0),
        height: Number(r.height || 0),
        url: r.storage_path ? `/api/media/${String(r.id)}/file` : "",
      })) as AdminCollections[K][];
    }
    case "programCategories":
    case "newsCategories":
    case "galleryCategories": {
      const kind =
        key === "programCategories" ? "program" : key === "newsCategories" ? "news" : "gallery";
      const rows = db
        .prepare(`SELECT * FROM categories WHERE kind = ? ORDER BY label ASC`)
        .all(kind) as Record<string, unknown>[];
      return rows.map((r) => ({
        id: String(r.id),
        demo: false,
        updatedAt: String(r.updated_at),
        label: String(r.label),
      })) as AdminCollections[K][];
    }
  }
}

function mediaExists(db: DatabaseSync, id: string): boolean {
  if (!id) return false;
  const row = db.prepare(`SELECT 1 AS ok FROM media WHERE id = ?`).get(id) as
    { ok: number } | undefined;
  return Boolean(row);
}

export function saveCollectionRecord<K extends CollectionKey>(
  db: DatabaseSync,
  key: K,
  record: AdminCollections[K],
  actor: SessionUser,
): AdminCollections[K] {
  const now = new Date().toISOString();
  const isNew = !record.id;
  const id = record.id || crypto.randomUUID();

  switch (key) {
    case "applicants": {
      const r = record as Applicant;
      if (!r.name.trim()) throw new Error("Nama pelamar wajib diisi.");
      const focusPreference = normalizeFocus(r.focusPreference);
      // Every membership record always contains both divisions.
      const divisions = [...MEMBERSHIP_DIVISIONS];
      if (isNew) {
        db.prepare(
          `INSERT INTO applicants (id, name, kelas, phone, divisions, focus_preference, reason, received_at, consent_at, status, notes, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          id,
          r.name.trim(),
          r.kelas.trim(),
          (r.phone || "").trim(),
          JSON.stringify(divisions),
          focusPreference,
          r.reason.trim(),
          r.receivedAt || now,
          r.consentAt || "",
          r.status || "new",
          JSON.stringify(r.notes ?? []),
          now,
        );
      } else {
        db.prepare(
          `UPDATE applicants SET name = ?, kelas = ?, phone = ?, divisions = ?, focus_preference = ?, reason = ?, received_at = ?, consent_at = ?, status = ?, notes = ?, updated_at = ?
           WHERE id = ?`,
        ).run(
          r.name.trim(),
          r.kelas.trim(),
          (r.phone || "").trim(),
          JSON.stringify(divisions),
          focusPreference,
          r.reason.trim(),
          r.receivedAt || now,
          r.consentAt || "",
          r.status,
          JSON.stringify(r.notes ?? []),
          now,
          id,
        );
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "update",
        "applicant",
        id,
        `${isNew ? "Menambah" : "Memperbarui"} data pelamar (${r.status})`,
      );
      return {
        ...r,
        id,
        divisions,
        focusPreference,
        phone: (r.phone || "").trim(),
        consentAt: r.consentAt || "",
        demo: false,
        updatedAt: now,
      } as AdminCollections[K];
    }

    case "programs": {
      const r = record as ProgramRecord;
      if (!r.title.trim()) throw new Error("Judul program wajib diisi.");
      if (r.publish === "published" && !r.description.trim()) {
        throw new Error("Deskripsi wajib diisi sebelum program diterbitkan.");
      }
      // `media` holds an optional Media Library asset id (not a free-text label).
      const mediaId = (r.media || "").trim();
      if (mediaId && !mediaExists(db, mediaId)) {
        throw new Error("Aset media tidak ditemukan di Pustaka Media.");
      }
      const display = displaySettings(r);
      const saved = { ...r, media: mediaId, ...display };
      const publishedAt = r.publish === "published" ? now : null;
      if (isNew) {
        db.prepare(
          `INSERT INTO programs (id, title, category, date, activity_status, divisions, description, media, media_fit, media_pos_x, media_pos_y, publish, updated_at, published_at, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          id,
          r.title.trim(),
          r.category,
          r.date,
          r.activityStatus,
          JSON.stringify(r.divisions ?? []),
          r.description.trim(),
          mediaId,
          display.mediaFit,
          display.mediaPosX,
          display.mediaPosY,
          r.publish,
          now,
          publishedAt,
          actor.id,
        );
      } else {
        db.prepare(
          `UPDATE programs SET title = ?, category = ?, date = ?, activity_status = ?, divisions = ?, description = ?, media = ?, media_fit = ?, media_pos_x = ?, media_pos_y = ?, publish = ?, updated_at = ?, published_at = COALESCE(published_at, ?), updated_by = ?
           WHERE id = ?`,
        ).run(
          r.title.trim(),
          r.category,
          r.date,
          r.activityStatus,
          JSON.stringify(r.divisions ?? []),
          r.description.trim(),
          mediaId,
          display.mediaFit,
          display.mediaPosX,
          display.mediaPosY,
          r.publish,
          now,
          publishedAt,
          actor.id,
          id,
        );
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "publish",
        "program",
        id,
        `${isNew ? "Membuat" : "Memperbarui"} program "${r.title.trim()}" (${r.publish})`,
      );
      return { ...saved, id, demo: false, updatedAt: now } as AdminCollections[K];
    }

    case "creations": {
      const r = record as CreationRecord;
      if (!r.title.trim()) throw new Error("Judul karya wajib diisi.");
      if (r.publish === "published" && !r.description.trim()) {
        throw new Error("Deskripsi wajib diisi sebelum karya diterbitkan.");
      }
      if (r.featured && (!r.completed || r.publish !== "published")) {
        throw new Error(
          "Hanya karya yang selesai dan diterbitkan yang dapat dijadikan Featured Project.",
        );
      }
      const mainProject = Boolean(r.mainProject);
      if (mainProject && r.publish !== "published") {
        throw new Error("Proyek Utama harus berstatus Diterbitkan.");
      }

      // `media` holds an optional Media Library asset id (not a free-text label).
      const mediaId = (r.media || "").trim();
      if (mediaId && !mediaExists(db, mediaId)) {
        throw new Error("Aset media tidak ditemukan di Pustaka Media.");
      }
      const display = displaySettings(r);
      const saved = { ...r, media: mediaId, ...display, mainProject };

      const publishedAt = r.publish === "published" ? now : null;
      db.exec("BEGIN");
      try {
        if (r.featured) {
          db.prepare(`UPDATE creations SET featured = 0 WHERE division = ? AND id != ?`).run(
            r.division,
            id,
          );
        }
        if (mainProject) {
          db.prepare(`UPDATE creations SET main_project = 0 WHERE id != ?`).run(id);
        }
        if (isNew) {
          db.prepare(
            `INSERT INTO creations (id, title, division, description, media, media_fit, media_pos_x, media_pos_y, completed, completed_at, featured, main_project, publish, updated_at, published_at, updated_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            id,
            r.title.trim(),
            r.division,
            r.description.trim(),
            mediaId,
            display.mediaFit,
            display.mediaPosX,
            display.mediaPosY,
            r.completed ? 1 : 0,
            r.completedAt,
            r.featured ? 1 : 0,
            mainProject ? 1 : 0,
            r.publish,
            now,
            publishedAt,
            actor.id,
          );
        } else {
          db.prepare(
            `UPDATE creations SET title = ?, division = ?, description = ?, media = ?, media_fit = ?, media_pos_x = ?, media_pos_y = ?, completed = ?, completed_at = ?, featured = ?, main_project = ?, publish = ?, updated_at = ?, published_at = COALESCE(published_at, ?), updated_by = ?
             WHERE id = ?`,
          ).run(
            r.title.trim(),
            r.division,
            r.description.trim(),
            mediaId,
            display.mediaFit,
            display.mediaPosX,
            display.mediaPosY,
            r.completed ? 1 : 0,
            r.completedAt,
            r.featured ? 1 : 0,
            mainProject ? 1 : 0,
            r.publish,
            now,
            publishedAt,
            actor.id,
            id,
          );
        }
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "update",
        "creation",
        id,
        `${isNew ? "Membuat" : "Memperbarui"} karya "${r.title.trim()}" (${r.publish})`,
      );
      return { ...saved, id, demo: false, updatedAt: now } as AdminCollections[K];
    }

    case "news": {
      const r = record as NewsRecord;
      if (!r.title.trim()) throw new Error("Judul berita wajib diisi.");
      if (r.publish === "published" && (!r.summary.trim() || !r.body.trim() || !r.publishedDate)) {
        throw new Error(
          "Ringkasan, isi, dan tanggal terbit berita wajib diisi sebelum diterbitkan.",
        );
      }
      const coverMediaId = (r.coverMediaId || "").trim();
      if (coverMediaId && !mediaExists(db, coverMediaId)) {
        throw new Error("Media sampul tidak ditemukan di Pustaka Media.");
      }
      const isFeatured = Boolean(r.isFeatured);
      if (isFeatured && r.publish !== "published") {
        throw new Error("Hanya berita yang sudah diterbitkan yang dapat dijadikan berita utama.");
      }
      const display = displaySettings(r);
      const saved = { ...r, coverMediaId, ...display, isFeatured };
      const publishedAt = r.publish === "published" ? now : null;
      db.exec("BEGIN");
      try {
        if (isFeatured) {
          db.prepare(`UPDATE news SET is_featured = 0 WHERE id != ?`).run(id);
        }
        if (isNew) {
          db.prepare(
            `INSERT INTO news (id, title, category, summary, body, published_date, author, cover_media_id, media_fit, media_pos_x, media_pos_y, is_featured, publish, updated_at, published_at, updated_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            id,
            r.title.trim(),
            r.category,
            r.summary.trim(),
            r.body.trim(),
            r.publishedDate || "",
            r.author.trim(),
            coverMediaId,
            display.mediaFit,
            display.mediaPosX,
            display.mediaPosY,
            isFeatured ? 1 : 0,
            r.publish,
            now,
            publishedAt,
            actor.id,
          );
        } else {
          db.prepare(
            `UPDATE news SET title = ?, category = ?, summary = ?, body = ?, published_date = ?, author = ?, cover_media_id = ?, media_fit = ?, media_pos_x = ?, media_pos_y = ?, is_featured = ?, publish = ?, updated_at = ?, published_at = COALESCE(published_at, ?), updated_by = ?
             WHERE id = ?`,
          ).run(
            r.title.trim(),
            r.category,
            r.summary.trim(),
            r.body.trim(),
            r.publishedDate || "",
            r.author.trim(),
            coverMediaId,
            display.mediaFit,
            display.mediaPosX,
            display.mediaPosY,
            isFeatured ? 1 : 0,
            r.publish,
            now,
            publishedAt,
            actor.id,
            id,
          );
        }
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "update",
        "news",
        id,
        `${isNew ? "Membuat" : "Memperbarui"} berita "${r.title.trim()}" (${r.publish})`,
      );
      return { ...saved, id, demo: false, updatedAt: now } as AdminCollections[K];
    }

    case "gallery": {
      const r = record as GalleryRecord;
      if (!r.title.trim()) throw new Error("Judul galeri wajib diisi.");
      if (r.publish === "published" && !r.permissionConfirmed) {
        throw new Error("Izin publikasi harus dikonfirmasi sebelum item galeri diterbitkan.");
      }
      if (r.publish === "published" && !r.altText.trim()) {
        throw new Error("Teks alternatif wajib diisi sebelum item galeri diterbitkan.");
      }
      if (r.publish === "published" && !r.mediaId) {
        throw new Error("Item galeri harus terhubung ke aset Pustaka Media sebelum diterbitkan.");
      }
      if (r.mediaId && !mediaExists(db, r.mediaId)) {
        throw new Error("Aset media tidak ditemukan di Pustaka Media.");
      }
      const display = displaySettings(r);
      const mediaId = (r.mediaId || "").trim();
      const saved = { ...r, mediaId, ...display };
      const publishedAt = r.publish === "published" ? now : null;
      if (isNew) {
        db.prepare(
          `INSERT INTO gallery (id, title, caption, kind, category, alt_text, media_id, media_fit, media_pos_x, media_pos_y, permission_confirmed, publish, updated_at, published_at, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          id,
          r.title.trim(),
          (r.caption || "").trim(),
          r.kind,
          r.category,
          r.altText.trim(),
          mediaId,
          display.mediaFit,
          display.mediaPosX,
          display.mediaPosY,
          r.permissionConfirmed ? 1 : 0,
          r.publish,
          now,
          publishedAt,
          actor.id,
        );
      } else {
        db.prepare(
          `UPDATE gallery SET title = ?, caption = ?, kind = ?, category = ?, alt_text = ?, media_id = ?, media_fit = ?, media_pos_x = ?, media_pos_y = ?, permission_confirmed = ?, publish = ?, updated_at = ?, published_at = COALESCE(published_at, ?), updated_by = ?
           WHERE id = ?`,
        ).run(
          r.title.trim(),
          (r.caption || "").trim(),
          r.kind,
          r.category,
          r.altText.trim(),
          mediaId,
          display.mediaFit,
          display.mediaPosX,
          display.mediaPosY,
          r.permissionConfirmed ? 1 : 0,
          r.publish,
          now,
          publishedAt,
          actor.id,
          id,
        );
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "update",
        "gallery",
        id,
        `${isNew ? "Membuat" : "Memperbarui"} galeri "${r.title.trim()}" (${r.publish})`,
      );
      return { ...saved, id, demo: false, updatedAt: now } as AdminCollections[K];
    }

    case "structureNodes": {
      const r = record as StructureNodeRecord;
      if (!r.position.trim()) throw new Error("Nama jabatan wajib diisi.");
      if (r.publish === "published" && !r.permissionConfirmed) {
        throw new Error(
          "Node struktur hanya bisa diterbitkan setelah izin publikasi dikonfirmasi.",
        );
      }
      if (r.parentId === id) throw new Error("Node tidak dapat menjadi induk dirinya sendiri.");
      if (r.parentId) {
        const parent = db.prepare(`SELECT id FROM structure_nodes WHERE id = ?`).get(r.parentId) as
          { id: string } | undefined;
        if (!parent) throw new Error("Node induk tidak ditemukan.");
        // Walk up to prevent cycles.
        let cursor = r.parentId;
        const seen = new Set<string>([id]);
        while (cursor) {
          if (seen.has(cursor)) throw new Error("Hierarki struktur tidak boleh berulang (siklus).");
          seen.add(cursor);
          const next = db
            .prepare(`SELECT parent_id FROM structure_nodes WHERE id = ?`)
            .get(cursor) as { parent_id: string } | undefined;
          cursor = next?.parent_id ?? "";
        }
      }
      const publishedAt = r.publish === "published" ? now : null;
      const sortOrder = Number.isFinite(Number(r.sortOrder)) ? Number(r.sortOrder) : 0;
      if (isNew) {
        db.prepare(
          `INSERT INTO structure_nodes (id, position, name, unit, division, period, sort_order, parent_id, permission_confirmed, publish, updated_at, published_at, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          id,
          r.position.trim(),
          (r.name || "").trim(),
          (r.unit || "").trim(),
          r.division,
          (r.period || "").trim(),
          sortOrder,
          r.parentId || "",
          r.permissionConfirmed ? 1 : 0,
          r.publish,
          now,
          publishedAt,
          actor.id,
        );
      } else {
        db.prepare(
          `UPDATE structure_nodes SET position = ?, name = ?, unit = ?, division = ?, period = ?, sort_order = ?, parent_id = ?, permission_confirmed = ?, publish = ?, updated_at = ?, published_at = COALESCE(published_at, ?), updated_by = ?
           WHERE id = ?`,
        ).run(
          r.position.trim(),
          (r.name || "").trim(),
          (r.unit || "").trim(),
          r.division,
          (r.period || "").trim(),
          sortOrder,
          r.parentId || "",
          r.permissionConfirmed ? 1 : 0,
          r.publish,
          now,
          publishedAt,
          actor.id,
          id,
        );
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "update",
        "structure_node",
        id,
        `${isNew ? "Menambah" : "Memperbarui"} jabatan struktur "${r.position.trim()}" (${r.publish})`,
      );
      return { ...r, id, sortOrder, demo: false, updatedAt: now } as AdminCollections[K];
    }

    case "members": {
      const r = record as MemberRecord;
      if (!r.name.trim()) throw new Error("Nama anggota wajib diisi.");
      if (r.publish === "published" && !r.permissionConfirmed) {
        throw new Error("Izin publikasi profil harus dikonfirmasi sebelum anggota diterbitkan.");
      }
      const publishedAt = r.publish === "published" ? now : null;
      if (isNew) {
        db.prepare(
          `INSERT INTO members (id, name, role, period, group_type, division, permission_confirmed, publish, updated_at, published_at, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          id,
          r.name.trim(),
          r.role.trim(),
          r.period.trim(),
          r.group,
          r.division,
          r.permissionConfirmed ? 1 : 0,
          r.publish,
          now,
          publishedAt,
          actor.id,
        );
      } else {
        db.prepare(
          `UPDATE members SET name = ?, role = ?, period = ?, group_type = ?, division = ?, permission_confirmed = ?, publish = ?, updated_at = ?, published_at = COALESCE(published_at, ?), updated_by = ?
           WHERE id = ?`,
        ).run(
          r.name.trim(),
          r.role.trim(),
          r.period.trim(),
          r.group,
          r.division,
          r.permissionConfirmed ? 1 : 0,
          r.publish,
          now,
          publishedAt,
          actor.id,
          id,
        );
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "update",
        "member",
        id,
        `${isNew ? "Menambah" : "Memperbarui"} anggota "${r.name.trim()}" (${r.publish})`,
      );
      return { ...r, id, demo: false, updatedAt: now } as AdminCollections[K];
    }

    case "media": {
      const r = record as MediaRecord;
      if (!r.label.trim()) throw new Error("Label media wajib diisi.");
      if (isNew) {
        db.prepare(
          `INSERT INTO media (id, label, kind, alt_text, approved, uploaded_by, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).run(id, r.label.trim(), r.kind, r.altText.trim(), r.approved ? 1 : 0, actor.id, now);
      } else {
        db.prepare(
          `UPDATE media SET label = ?, kind = ?, alt_text = ?, approved = ?, updated_at = ?
           WHERE id = ?`,
        ).run(r.label.trim(), r.kind, r.altText.trim(), r.approved ? 1 : 0, now, id);
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "update",
        "media",
        id,
        `${isNew ? "Menambah" : "Memperbarui"} media "${r.label.trim()}"`,
      );
      const dims = db.prepare(`SELECT width, height FROM media WHERE id = ?`).get(id) as
        { width: number; height: number } | undefined;
      return {
        ...r,
        id,
        width: Number(dims?.width ?? r.width ?? 0),
        height: Number(dims?.height ?? r.height ?? 0),
        demo: false,
        updatedAt: now,
      } as AdminCollections[K];
    }

    case "programCategories":
    case "newsCategories":
    case "galleryCategories": {
      const r = record as CategoryRecord;
      if (!r.label.trim()) throw new Error("Label kategori wajib diisi.");
      const kind =
        key === "programCategories" ? "program" : key === "newsCategories" ? "news" : "gallery";
      if (isNew) {
        db.prepare(`INSERT INTO categories (id, kind, label, updated_at) VALUES (?, ?, ?, ?)`).run(
          id,
          kind,
          r.label.trim(),
          now,
        );
      } else {
        db.prepare(`UPDATE categories SET label = ?, updated_at = ? WHERE id = ? AND kind = ?`).run(
          r.label.trim(),
          now,
          id,
          kind,
        );
      }
      recordAudit(
        db,
        actor,
        isNew ? "create" : "update",
        "category",
        id,
        `${isNew ? "Menambah" : "Memperbarui"} kategori "${r.label.trim()}"`,
      );
      return { ...r, id, demo: false, updatedAt: now } as AdminCollections[K];
    }
  }
}

export function removeCollectionRecord(
  db: DatabaseSync,
  key: CollectionKey,
  id: string,
  actor: SessionUser,
): void {
  if (key === "programCategories") {
    const used = db.prepare(`SELECT COUNT(*) as c FROM programs WHERE category = ?`).get(id) as {
      c: number;
    };
    if (used.c > 0) throw new Error("Kategori masih digunakan oleh program.");
    db.prepare(`DELETE FROM categories WHERE id = ? AND kind = 'program'`).run(id);
  } else if (key === "newsCategories") {
    const used = db.prepare(`SELECT COUNT(*) as c FROM news WHERE category = ?`).get(id) as {
      c: number;
    };
    if (used.c > 0) throw new Error("Kategori masih digunakan oleh berita.");
    db.prepare(`DELETE FROM categories WHERE id = ? AND kind = 'news'`).run(id);
  } else if (key === "galleryCategories") {
    const used = db.prepare(`SELECT COUNT(*) as c FROM gallery WHERE category = ?`).get(id) as {
      c: number;
    };
    if (used.c > 0) throw new Error("Kategori masih digunakan oleh galeri.");
    db.prepare(`DELETE FROM categories WHERE id = ? AND kind = 'gallery'`).run(id);
  } else if (key === "structureNodes") {
    const children = db
      .prepare(`SELECT COUNT(*) as c FROM structure_nodes WHERE parent_id = ?`)
      .get(id) as { c: number };
    if (children.c > 0)
      throw new Error("Node masih memiliki turunan. Pindahkan atau hapus turunan lebih dulu.");
    db.prepare(`DELETE FROM structure_nodes WHERE id = ?`).run(id);
  } else if (key === "media") {
    const used =
      (db.prepare(`SELECT COUNT(*) as c FROM gallery WHERE media_id = ?`).get(id) as { c: number })
        .c +
      (
        db.prepare(`SELECT COUNT(*) as c FROM news WHERE cover_media_id = ?`).get(id) as {
          c: number;
        }
      ).c +
      (db.prepare(`SELECT COUNT(*) as c FROM creations WHERE media = ?`).get(id) as { c: number })
        .c +
      (db.prepare(`SELECT COUNT(*) as c FROM programs WHERE media = ?`).get(id) as { c: number }).c;
    if (used > 0) throw new Error("Media masih dipakai oleh galeri, berita, karya, atau program.");
    const row = db.prepare(`SELECT storage_path FROM media WHERE id = ?`).get(id) as
      { storage_path: string } | undefined;
    const storagePath = row?.storage_path ?? "";
    if (storagePath) {
      const { mediaDir } = getEnv();
      const fullPath = path.join(mediaDir, path.basename(storagePath));
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch (err) {
          throw new Error(
            `Gagal menghapus berkas media: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    }
    db.prepare(`DELETE FROM media WHERE id = ?`).run(id);
  } else {
    const table =
      key === "applicants"
        ? "applicants"
        : key === "programs"
          ? "programs"
          : key === "creations"
            ? "creations"
            : key === "news"
              ? "news"
              : key === "gallery"
                ? "gallery"
                : "members";
    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
  }
  recordAudit(db, actor, "delete", key, id, `Menghapus data ${key} (${id})`);
}

// ---------------------------------------------------------------------------
// Page documents (structured JSON) + publishing lifecycle
// ---------------------------------------------------------------------------

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** Deep-clones JSON content with a depth/size guard. Does not mutate input. */
function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 6) return undefined;
  if (typeof value === "string") return value.slice(0, 20_000);
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "boolean" || value === null) return value;
  if (Array.isArray(value)) {
    return value
      .slice(0, 200)
      .map((item) => sanitizeValue(item, depth + 1))
      .filter((v) => v !== undefined);
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(k) || k.startsWith("$")) continue;
      const clean = sanitizeValue(v, depth + 1);
      if (clean !== undefined) out[k] = clean;
    }
    return out;
  }
  return undefined;
}

function sanitizeDocument(key: DocumentKey, doc: AdminDocument): AdminDocument {
  const clean = sanitizeValue(doc);
  const result = (
    clean && typeof clean === "object" && !Array.isArray(clean) ? clean : {}
  ) as AdminDocument;
  if (key === "about") delete result.history;
  return result;
}

export function getDocumentEnvelope(db: DatabaseSync, key: DocumentKey): DocumentEnvelope {
  const row = db
    .prepare(`SELECT data, status, updated_at, published_at FROM documents WHERE key = ?`)
    .get(key) as
    { data: string; status: string; updated_at: string; published_at: string | null } | undefined;
  if (!row) {
    return { key, data: {}, status: "draft", updatedAt: "", publishedAt: null };
  }
  return {
    key,
    data: parseJson<AdminDocument>(row.data, {}),
    status: row.status as PublishState,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

/** Draft data for the admin editor. */
export function getDocument(db: DatabaseSync, key: DocumentKey): AdminDocument {
  return getDocumentEnvelope(db, key).data;
}

/** Published data for public pages. Draft/archived documents return an empty object. */
export function getPublishedDocument(db: DatabaseSync, key: DocumentKey): AdminDocument {
  const row = db.prepare(`SELECT status, published_data FROM documents WHERE key = ?`).get(key) as
    { status: string; published_data: string | null } | undefined;
  if (!row || row.status !== "published" || !row.published_data) return {};
  return parseJson<AdminDocument>(row.published_data, {});
}

export function saveDocument(
  db: DatabaseSync,
  key: DocumentKey,
  doc: AdminDocument,
  actor: SessionUser,
): DocumentEnvelope {
  const sanitized = sanitizeDocument(key, doc);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO documents (key, data, status, updated_at, updated_by)
     VALUES (?, ?, 'draft', ?, ?)
     ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
  ).run(key, JSON.stringify(sanitized), now, actor.id);
  recordAudit(db, actor, "update", "document", key, `Menyimpan draf dokumen ${key}`);
  return getDocumentEnvelope(db, key);
}

export function setDocumentStatus(
  db: DatabaseSync,
  key: DocumentKey,
  action: "publish" | "unpublish" | "archive",
  actor: SessionUser,
): DocumentEnvelope {
  const now = new Date().toISOString();
  const current = getDocumentEnvelope(db, key);
  if (action === "publish") {
    if (Object.keys(current.data).length === 0) {
      throw new Error("Dokumen kosong tidak dapat diterbitkan.");
    }
    db.prepare(
      `UPDATE documents SET status = 'published', published_data = data, published_at = ?, updated_at = ?, updated_by = ? WHERE key = ?`,
    ).run(now, now, actor.id, key);
    recordAudit(db, actor, "publish", "document", key, `Menerbitkan dokumen ${key}`);
  } else if (action === "unpublish") {
    db.prepare(
      `UPDATE documents SET status = 'draft', updated_at = ?, updated_by = ? WHERE key = ?`,
    ).run(now, actor.id, key);
    recordAudit(db, actor, "unpublish", "document", key, `Menarik publikasi dokumen ${key}`);
  } else {
    db.prepare(
      `UPDATE documents SET status = 'archived', updated_at = ?, updated_by = ? WHERE key = ?`,
    ).run(now, actor.id, key);
    recordAudit(db, actor, "archive", "document", key, `Mengarsipkan dokumen ${key}`);
  }
  return getDocumentEnvelope(db, key);
}

/** Media IDs referenced by published public content (gallery, news, creations). */
function getPublishedMediaIds(db: DatabaseSync): Set<string> {
  const rows = db
    .prepare(
      `SELECT media_id AS id FROM gallery
       WHERE publish = 'published' AND permission_confirmed = 1 AND media_id != ''
       UNION
       SELECT cover_media_id AS id FROM news
       WHERE publish = 'published' AND cover_media_id != ''
       UNION
       SELECT media AS id FROM creations
       WHERE publish = 'published' AND media != ''
       UNION
       SELECT media AS id FROM programs
       WHERE publish = 'published' AND media != ''`,
    )
    .all() as { id: string }[];
  return new Set(rows.map((r) => String(r.id)));
}

/**
 * A media asset is public only when it is approved AND linked to published content
 * (gallery item, news cover, or creation image).
 * Approved assets that are unreferenced or only used in drafts stay private.
 */
export function isMediaPublic(db: DatabaseSync, id: string): boolean {
  const row = db.prepare(`SELECT approved, storage_path FROM media WHERE id = ?`).get(id) as
    { approved: number; storage_path: string | null } | undefined;
  if (!row || !row.approved || !row.storage_path) return false;
  return getPublishedMediaIds(db).has(id);
}

/** Approved media linked to published public content, for the public API. */
export function listPublicMedia(db: DatabaseSync): MediaRecord[] {
  const referenced = getPublishedMediaIds(db);
  return listCollection(db, "media").filter(
    (m) => m.approved && Boolean(m.url) && referenced.has(m.id),
  );
}

export function listActivity(db: DatabaseSync, limit = 50): ActivityEntry[] {
  const rows = db
    .prepare(`SELECT id, created_at, summary FROM audit_logs ORDER BY created_at DESC LIMIT ?`)
    .all(limit) as { id: string; created_at: string; summary: string }[];
  return rows.map((r) => ({ id: r.id, at: r.created_at, text: r.summary }));
}

export function getPublicDivisionShowcase(db: DatabaseSync, division: DivisionId) {
  const rows = db
    .prepare(
      `SELECT * FROM creations
       WHERE division = ? AND completed = 1 AND publish = 'published'
       ORDER BY featured DESC, completed_at DESC, updated_at DESC`,
    )
    .all(division) as Record<string, unknown>[];

  const mapped: CreationRecord[] = rows.map((r) => ({
    id: String(r.id),
    demo: false,
    updatedAt: String(r.updated_at),
    title: String(r.title),
    division: String(r.division) as DivisionId,
    description: String(r.description),
    media: String(r.media),
    ...displaySettings(r),
    completed: Boolean(r.completed),
    completedAt: String(r.completed_at),
    featured: Boolean(r.featured),
    mainProject: Boolean(r.main_project),
    publish: "published",
  }));

  const featured = mapped.find((c) => c.featured) ?? null;
  const supporting = mapped.filter((c) => c.id !== featured?.id);
  return { featured, supporting };
}

/**
 * Homepage global Featured Creations: editorial selection stored in the Homepage
 * document (`featuredCreations.featuredId`, `featuredCreations.supportingIds`).
 * Only published creations are returned. The completed-only rule does not apply here.
 */
export function getHomepageFeaturedCreations(db: DatabaseSync, homeDoc: AdminDocument) {
  // Editor field keys are flat: "featuredCreations.featuredId" / "featuredCreations.supportingIds".
  // Nested objects are still accepted for older stored data.
  const section = (homeDoc.featuredCreations ?? {}) as Record<string, unknown>;
  const rawFeaturedId = homeDoc["featuredCreations.featuredId"] ?? section.featuredId;
  const featuredId = typeof rawFeaturedId === "string" ? rawFeaturedId : "";
  const rawSupporting = homeDoc["featuredCreations.supportingIds"] ?? section.supportingIds;
  const supportingIds = Array.isArray(rawSupporting)
    ? rawSupporting.filter((v): v is string => typeof v === "string")
    : typeof rawSupporting === "string"
      ? rawSupporting
          .split(/[\n,]/)
          .map((v) => v.trim())
          .filter(Boolean)
      : [];
  const published = listCollection(db, "creations").filter((c) => c.publish === "published");
  const featured = featuredId ? (published.find((c) => c.id === featuredId) ?? null) : null;
  const supporting = supportingIds
    .filter((id) => id !== featured?.id)
    .map((id) => published.find((c) => c.id === id))
    .filter((c): c is CreationRecord => Boolean(c));
  return { featured, supporting };
}

/** Public organization structure: published, permission-confirmed nodes in order. */
export function listPublishedStructure(db: DatabaseSync): StructureNodeRecord[] {
  return listCollection(db, "structureNodes").filter(
    (n) => n.publish === "published" && n.permissionConfirmed,
  );
}
