import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { CreationRecord, NewsRecord } from "@/lib/admin/types";
import {
  bootstrapFirstAdmin,
  canAccessCollection,
  canAccessDocument,
  type SessionUser,
} from "@/server/auth";
import {
  getDocument,
  getHomepageFeaturedCreations,
  getPublicDivisionShowcase,
  getPublishedDocument,
  isMediaPublic,
  listActivity,
  listCollection,
  listPublicMedia,
  listPublishedStructure,
  removeCollectionRecord,
  saveCollectionRecord,
  saveDocument,
  setDocumentStatus,
} from "@/server/cms";
import { getDb } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/security";

describe("Backend security, RBAC, and CMS persistence", () => {
  let tmpDir: string;
  let adminUser: SessionUser;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ccs-test-"));
    process.env.CCS_DB_PATH = path.join(tmpDir, "test.db");
    process.env.CCS_MEDIA_DIR = path.join(tmpDir, "media");
    process.env.CCS_ADMIN_BOOTSTRAP_TOKEN = "test-bootstrap-secret-token";
  });

  afterAll(() => {
    try {
      getDb().close();
    } catch {
      // ignore
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("StrongPass123!");
    expect(verifyPassword("StrongPass123!", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("bootstraps the first administrator only once with a valid token", () => {
    const db = getDb();
    const bad = bootstrapFirstAdmin(db, {
      email: "admin@ccs.sch.id",
      name: "Admin",
      password: "Password123!",
      token: "wrong-token",
    });
    expect(bad.ok).toBe(false);

    const ok = bootstrapFirstAdmin(db, {
      email: "admin@ccs.sch.id",
      name: "Admin Utama",
      password: "Password123!",
      token: "test-bootstrap-secret-token",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) adminUser = ok.user;

    const second = bootstrapFirstAdmin(db, {
      email: "admin2@ccs.sch.id",
      name: "Admin 2",
      password: "Password123!",
      token: "test-bootstrap-secret-token",
    });
    expect(second.ok).toBe(false);
  });

  it("enforces RBAC for administrator, content_manager, and recruitment_manager", () => {
    const contentMgr: SessionUser = {
      id: "u2",
      email: "cm@ccs.sch.id",
      name: "CM",
      roles: ["content_manager"],
    };
    const recruitMgr: SessionUser = {
      id: "u3",
      email: "rm@ccs.sch.id",
      name: "RM",
      roles: ["recruitment_manager"],
    };

    expect(canAccessCollection(contentMgr, "programs")).toBe(true);
    expect(canAccessCollection(contentMgr, "applicants")).toBe(false);
    expect(canAccessDocument(contentMgr, "about")).toBe(true);

    expect(canAccessCollection(recruitMgr, "applicants")).toBe(true);
    expect(canAccessCollection(recruitMgr, "programs")).toBe(false);
    expect(canAccessDocument(recruitMgr, "settings")).toBe(false);
  });

  it("enforces atomic featured project showcase rules and completed-only filter", () => {
    const db = getDb();
    const c1 = saveCollectionRecord(
      db,
      "creations",
      {
        id: "",
        demo: false,
        updatedAt: "",
        title: "Web Portal v1",
        division: "coding",
        description: "Portal sekolah",
        media: "",
        completed: true,
        completedAt: "2026-01-10",
        featured: true,
        publish: "published",
      },
      adminUser,
    );

    const c2 = saveCollectionRecord(
      db,
      "creations",
      {
        id: "",
        demo: false,
        updatedAt: "",
        title: "Web Portal v2",
        division: "coding",
        description: "Portal sekolah v2",
        media: "",
        completed: true,
        completedAt: "2026-02-10",
        featured: true,
        publish: "published",
      },
      adminUser,
    );

    // Draft / incomplete should not appear in showcase
    saveCollectionRecord(
      db,
      "creations",
      {
        id: "",
        demo: false,
        updatedAt: "",
        title: "WIP Bot",
        division: "coding",
        description: "Sedang dikerjakan",
        media: "",
        completed: false,
        completedAt: "",
        featured: false,
        publish: "published",
      },
      adminUser,
    );

    const showcase = getPublicDivisionShowcase(db, "coding");
    expect(showcase.featured?.id).toBe(c2.id);
    expect(showcase.supporting.map((s) => s.id)).toEqual([c1.id]);
  });

  it("prevents deleting categories in use and strips history from about document", () => {
    const db = getDb();
    const cat = saveCollectionRecord(
      db,
      "programCategories",
      { id: "", demo: false, updatedAt: "", label: "Workshop" },
      adminUser,
    );

    saveCollectionRecord(
      db,
      "programs",
      {
        id: "",
        demo: false,
        updatedAt: "",
        title: "Workshop Git",
        category: cat.id,
        date: "2026-03-01",
        activityStatus: "planned",
        divisions: ["coding"],
        description: "Belajar Git",
        media: "",
        publish: "draft",
      },
      adminUser,
    );

    expect(() => removeCollectionRecord(db, "programCategories", cat.id, adminUser)).toThrow();

    saveDocument(
      db,
      "about",
      { identity: "CCS SMAN 3 Kotabumi", history: "Should be stripped" },
      adminUser,
    );
    const about = getDocument(db, "about");
    expect(about.identity).toBe("CCS SMAN 3 Kotabumi");
    expect(about.history).toBeUndefined();

    expect(listCollection(db, "programs").length).toBeGreaterThan(0);
    expect(listActivity(db).length).toBeGreaterThan(0);
  });

  it("publishes page documents separately from drafts and keeps structured values", () => {
    const db = getDb();
    saveDocument(
      db,
      "page-home",
      {
        "hero.title": "Judul draf",
        "join.benefits": [{ title: "Manfaat", text: "Ikut belajar" }],
        history: "should not exist on about only",
      },
      adminUser,
    );
    // Draft content is not public.
    expect(getPublishedDocument(db, "page-home")).toEqual({});

    // Empty documents cannot be published.
    expect(() => setDocumentStatus(db, "page-news", "publish", adminUser)).toThrow();

    setDocumentStatus(db, "page-home", "publish", adminUser);
    const published = getPublishedDocument(db, "page-home");
    expect(published["hero.title"]).toBe("Judul draf");
    expect(Array.isArray(published["join.benefits"])).toBe(true);

    // Editing the draft after publishing does not change the published copy.
    saveDocument(db, "page-home", { "hero.title": "Judul baru" }, adminUser);
    expect(getPublishedDocument(db, "page-home")["hero.title"]).toBe("Judul draf");

    setDocumentStatus(db, "page-home", "unpublish", adminUser);
    expect(getPublishedDocument(db, "page-home")).toEqual({});
    setDocumentStatus(db, "page-home", "publish", adminUser);
    setDocumentStatus(db, "page-home", "archive", adminUser);
    expect(getPublishedDocument(db, "page-home")).toEqual({});
  });

  it("enforces permission and hierarchy for organization structure nodes", () => {
    const db = getDb();
    const root = saveCollectionRecord(
      db,
      "structureNodes",
      {
        id: "",
        demo: false,
        updatedAt: "",
        position: "Ketua",
        name: "",
        unit: "",
        division: "",
        period: "",
        sortOrder: 1,
        parentId: "",
        permissionConfirmed: true,
        publish: "published",
      },
      adminUser,
    );
    expect(() =>
      saveCollectionRecord(
        db,
        "structureNodes",
        {
          id: "",
          demo: false,
          updatedAt: "",
          position: "Wakil",
          name: "Nama",
          unit: "",
          division: "",
          period: "",
          sortOrder: 2,
          parentId: root.id,
          permissionConfirmed: false,
          publish: "published",
        },
        adminUser,
      ),
    ).toThrow();

    const child = saveCollectionRecord(
      db,
      "structureNodes",
      {
        id: "",
        demo: false,
        updatedAt: "",
        position: "Wakil",
        name: "",
        unit: "",
        division: "",
        period: "",
        sortOrder: 2,
        parentId: root.id,
        permissionConfirmed: false,
        publish: "draft",
      },
      adminUser,
    );
    const published = listPublishedStructure(db);
    expect(published.map((n) => n.id)).toEqual([root.id]);
    expect(published.some((n) => n.id === child.id)).toBe(false);
    expect(() => removeCollectionRecord(db, "structureNodes", root.id, adminUser)).toThrow();
  });

  it("validates news date and gallery media relations before publishing", () => {
    const db = getDb();
    const baseNews = {
      id: "",
      demo: false,
      updatedAt: "",
      title: "Berita",
      category: "",
      summary: "Ringkasan",
      body: "Isi",
      publishedDate: "",
      author: "",
      coverMediaId: "",
      publish: "published" as const,
    };
    expect(() => saveCollectionRecord(db, "news", baseNews, adminUser)).toThrow();
    const savedNews = saveCollectionRecord(
      db,
      "news",
      { ...baseNews, publishedDate: "2026-12-22" },
      adminUser,
    );
    expect(savedNews.publishedDate).toBe("2026-12-22");

    const galleryBase = {
      id: "",
      demo: false,
      updatedAt: "",
      title: "Foto",
      caption: "",
      kind: "photo" as const,
      category: "",
      altText: "Dokumentasi",
      mediaId: "",
      permissionConfirmed: true,
      publish: "published" as const,
    };
    expect(() => saveCollectionRecord(db, "gallery", galleryBase, adminUser)).toThrow();

    const mediaId = "media-test-1";
    db.prepare(
      `INSERT INTO media (id, label, kind, alt_text, approved, filename, mime_type, size_bytes, storage_path, uploaded_by, updated_at)
       VALUES (?, 'Foto', 'image', 'Foto', 1, 'foto.jpg', 'image/jpeg', 10, 'foto.jpg', ?, ?)`,
    ).run(mediaId, adminUser.id, new Date().toISOString());
    const savedGallery = saveCollectionRecord(
      db,
      "gallery",
      { ...galleryBase, mediaId },
      adminUser,
    );
    expect(savedGallery.mediaId).toBe(mediaId);
    expect(() => removeCollectionRecord(db, "media", mediaId, adminUser)).toThrow();
  });

  it("keeps media private unless approved and linked to published public content", () => {
    const db = getDb();
    const now = new Date().toISOString();
    const insertMedia = (id: string, approved: number) =>
      db
        .prepare(
          `INSERT INTO media (id, label, kind, alt_text, approved, filename, mime_type, size_bytes, storage_path, uploaded_by, updated_at)
           VALUES (?, ?, 'image', ?, ?, ?, 'image/png', 10, ?, ?, ?)`,
        )
        .run(id, id, id, approved, `${id}.png`, `${id}.png`, adminUser.id, now);
    insertMedia("media-public", 1);
    insertMedia("media-unapproved", 0);

    // Approved but unreferenced media is not public.
    expect(isMediaPublic(db, "media-public")).toBe(false);
    expect(listPublicMedia(db).some((m) => m.id === "media-public")).toBe(false);

    const baseGallery = {
      id: "",
      demo: false,
      updatedAt: "",
      title: "Foto publik",
      caption: "",
      kind: "photo" as const,
      category: "",
      altText: "Dokumentasi",
      mediaId: "media-public",
      permissionConfirmed: true,
      publish: "draft" as const,
    };
    const draft = saveCollectionRecord(db, "gallery", baseGallery, adminUser);
    expect(isMediaPublic(db, "media-public")).toBe(false);

    saveCollectionRecord(db, "gallery", { ...draft, publish: "published" }, adminUser);
    expect(isMediaPublic(db, "media-public")).toBe(true);
    expect(listPublicMedia(db).some((m) => m.id === "media-public")).toBe(true);

    // A published item still cannot expose an unapproved asset.
    const unapprovedGallery = saveCollectionRecord(
      db,
      "gallery",
      { ...baseGallery, title: "Foto belum disetujui", mediaId: "media-unapproved" },
      adminUser,
    );
    saveCollectionRecord(db, "gallery", { ...unapprovedGallery, publish: "published" }, adminUser);
    expect(isMediaPublic(db, "media-unapproved")).toBe(false);

    // Unpublishing the content closes public access again.
    saveCollectionRecord(db, "gallery", { ...draft, publish: "draft" }, adminUser);
    expect(isMediaPublic(db, "media-public")).toBe(false);

    // Published news cover follows the same rule.
    const news = saveCollectionRecord(
      db,
      "news",
      {
        id: "",
        demo: false,
        updatedAt: "",
        title: "Berita publik",
        category: "",
        summary: "Ringkasan",
        body: "Isi",
        publishedDate: "2026-12-23",
        author: "",
        coverMediaId: "media-public",
        publish: "published",
      },
      adminUser,
    );
    expect(isMediaPublic(db, "media-public")).toBe(true);
    saveCollectionRecord(db, "news", { ...news, publish: "draft" }, adminUser);
    expect(isMediaPublic(db, "media-public")).toBe(false);
  });

  it("resolves the homepage featured selection from published creations only", () => {
    const db = getDb();
    const make = (title: string, publish: "draft" | "published") =>
      saveCollectionRecord(
        db,
        "creations",
        {
          id: "",
          demo: false,
          updatedAt: "",
          title,
          division: "graphic-design" as const,
          description: "Deskripsi",
          media: "",
          completed: false,
          completedAt: "",
          featured: false,
          publish,
        },
        adminUser,
      );
    const shown = make("Karya tampil", "published");
    make("Karya draf", "draft");
    const result = getHomepageFeaturedCreations(db, {
      featuredCreations: { featuredId: shown.id, supportingIds: "" },
    });
    expect(result.featured?.id).toBe(shown.id);
    expect(result.supporting).toEqual([]);

    // Flat editor keys (as saved by the Admin document editor) resolve the same way.
    const support = make("Karya pendukung", "published");
    const flat = getHomepageFeaturedCreations(db, {
      "featuredCreations.featuredId": shown.id,
      "featuredCreations.supportingIds": `${support.id}\nmissing-id`,
    });
    expect(flat.featured?.id).toBe(shown.id);
    expect(flat.supporting.map((c) => c.id)).toEqual([support.id]);
  });

  it("stores both divisions for every applicant and keeps focus preference separate", () => {
    const db = getDb();
    const saved = saveCollectionRecord(
      db,
      "applicants",
      {
        id: "",
        demo: false,
        updatedAt: "",
        name: "Pelamar Uji",
        kelas: "X",
        phone: "081234567890",
        divisions: ["coding"],
        focusPreference: "coding",
        reason: "",
        receivedAt: "",
        consentAt: "",
        status: "new",
        notes: [],
      },
      adminUser,
    );
    expect(saved.divisions).toEqual(["coding", "graphic-design"]);
    expect(saved.focusPreference).toBe("coding");
  });

  it("links creation images to approved media only through published creations", () => {
    const db = getDb();
    const now = new Date().toISOString();
    const mediaId = "media-creation-image";
    db.prepare(
      `INSERT INTO media (id, label, kind, alt_text, approved, filename, mime_type, size_bytes, storage_path, uploaded_by, updated_at)
       VALUES (?, 'Gambar proyek', 'image', 'Gambar proyek', 1, 'proyek.png', 'image/png', 10, 'proyek.png', ?, ?)`,
    ).run(mediaId, adminUser.id, now);

    const baseCreation = {
      id: "",
      demo: false,
      updatedAt: "",
      title: "Proyek bergambar",
      division: "coding" as const,
      description: "Proyek dengan gambar",
      media: mediaId,
      completed: true,
      completedAt: "2026-12-24",
      featured: false,
      publish: "draft" as const,
    };

    // Unknown media ids are rejected instead of being stored as free text.
    expect(() =>
      saveCollectionRecord(
        db,
        "creations",
        { ...baseCreation, media: "media-tidak-ada" },
        adminUser,
      ),
    ).toThrow(/Pustaka Media/);

    // A draft keeps an approved image private.
    const draft = saveCollectionRecord(db, "creations", baseCreation, adminUser);
    expect(draft.media).toBe(mediaId);
    expect(isMediaPublic(db, mediaId)).toBe(false);
    expect(listPublicMedia(db).some((m) => m.id === mediaId)).toBe(false);

    // Publishing exposes the image to the public API and showcase.
    const published = saveCollectionRecord(
      db,
      "creations",
      { ...draft, publish: "published" },
      adminUser,
    );
    expect(isMediaPublic(db, mediaId)).toBe(true);
    expect(listPublicMedia(db).some((m) => m.id === mediaId)).toBe(true);
    const showcase = getPublicDivisionShowcase(db, "coding");
    expect([showcase.featured, ...showcase.supporting].some((c) => c?.media === mediaId)).toBe(
      true,
    );

    // Media used by a creation cannot be deleted.
    expect(() => removeCollectionRecord(db, "media", mediaId, adminUser)).toThrow(/karya/);

    // Unapproved assets stay private even when the creation is published.
    db.prepare(`UPDATE media SET approved = 0 WHERE id = ?`).run(mediaId);
    expect(isMediaPublic(db, mediaId)).toBe(false);
    db.prepare(`UPDATE media SET approved = 1 WHERE id = ?`).run(mediaId);

    // Unpublishing the creation closes public access to its image again.
    saveCollectionRecord(db, "creations", { ...published, publish: "draft" }, adminUser);
    expect(isMediaPublic(db, mediaId)).toBe(false);

    // A creation without an image stays valid (placeholder fallback).
    const plain = saveCollectionRecord(
      db,
      "creations",
      { ...baseCreation, title: "Tanpa gambar", media: "" },
      adminUser,
    );
    expect(plain.media).toBe("");
  });

  it("links program images to approved media only through published programs", () => {
    const db = getDb();
    const now = new Date().toISOString();
    const mediaId = "media-program-image";
    db.prepare(
      `INSERT INTO media (id, label, kind, alt_text, approved, filename, mime_type, size_bytes, storage_path, uploaded_by, updated_at)
       VALUES (?, 'Gambar kegiatan', 'image', 'Gambar kegiatan', 1, 'kegiatan.png', 'image/png', 10, 'kegiatan.png', ?, ?)`,
    ).run(mediaId, adminUser.id, now);
    const base = {
      id: "",
      demo: false,
      updatedAt: "",
      title: "Kegiatan bergambar",
      category: "",
      date: "2026-12-24",
      activityStatus: "upcoming" as const,
      divisions: ["coding" as const],
      description: "Kegiatan dengan gambar",
      media: mediaId,
      publish: "draft" as const,
    };

    // Old payloads without display settings get safe defaults; unknown media is rejected.
    expect(() =>
      saveCollectionRecord(db, "programs", { ...base, media: "media-tidak-ada" }, adminUser),
    ).toThrow(/Pustaka Media/);
    const draft = saveCollectionRecord(db, "programs", base, adminUser);
    expect(draft.media).toBe(mediaId);
    expect(draft.mediaFit).toBe("cover");
    expect(draft.mediaPosX).toBe(50);
    expect(draft.mediaPosY).toBe(50);
    expect(isMediaPublic(db, mediaId)).toBe(false);
    expect(listPublicMedia(db).some((m) => m.id === mediaId)).toBe(false);

    const published = saveCollectionRecord(
      db,
      "programs",
      { ...draft, publish: "published", mediaFit: "contain", mediaPosX: 20, mediaPosY: 80 },
      adminUser,
    );
    expect(published.mediaFit).toBe("contain");
    expect(published.mediaPosX).toBe(20);
    expect(published.mediaPosY).toBe(80);
    expect(isMediaPublic(db, mediaId)).toBe(true);
    expect(listPublicMedia(db).some((m) => m.id === mediaId)).toBe(true);
    expect(listCollection(db, "programs").find((p) => p.id === published.id)).toMatchObject({
      mediaFit: "contain",
      mediaPosX: 20,
      mediaPosY: 80,
    });

    // Media used by a program cannot be deleted.
    expect(() => removeCollectionRecord(db, "media", mediaId, adminUser)).toThrow(/program/);

    // Unpublishing closes public access again.
    saveCollectionRecord(db, "programs", { ...published, publish: "draft" }, adminUser);
    expect(isMediaPublic(db, mediaId)).toBe(false);
  });

  it("keeps one Proyek Utama active and stores per-project display settings", () => {
    const db = getDb();
    const make = (title: string, over: Partial<CreationRecord> = {}) =>
      saveCollectionRecord(
        db,
        "creations",
        {
          id: "",
          demo: false,
          updatedAt: "",
          title,
          division: "coding",
          description: "Deskripsi",
          media: "",
          completed: false,
          completedAt: "",
          featured: false,
          publish: "published",
          ...over,
        },
        adminUser,
      );

    const first = make("Utama A", {
      mainProject: true,
      mediaFit: "contain",
      mediaPosX: 10,
      mediaPosY: 90,
    });
    const second = make("Utama B", { mainProject: true });
    const list = listCollection(db, "creations");
    expect(list.filter((c) => c.mainProject).map((c) => c.id)).toEqual([second.id]);
    expect(list.find((c) => c.id === first.id)).toMatchObject({
      mainProject: false,
      mediaFit: "contain",
      mediaPosX: 10,
      mediaPosY: 90,
    });
    expect(() => make("Draf utama", { mainProject: true, publish: "draft" })).toThrow(
      /Proyek Utama/,
    );

    // Values are clamped; unknown fit falls back to cover.
    const odd = make("Nilai aneh", {
      mediaFit: "stretch" as never,
      mediaPosX: 500,
      mediaPosY: -10,
    });
    expect(odd.mediaFit).toBe("cover");
    expect(odd.mediaPosX).toBe(100);
    expect(odd.mediaPosY).toBe(0);
  });

  it("keeps one manual main news and stores gallery display settings", () => {
    const db = getDb();
    const now = new Date().toISOString();
    const makeNews = (title: string, over: Partial<NewsRecord> = {}) =>
      saveCollectionRecord(
        db,
        "news",
        {
          id: "",
          demo: false,
          updatedAt: "",
          title,
          category: "",
          summary: "Ringkasan",
          body: "Isi",
          publishedDate: "2026-12-24",
          author: "",
          coverMediaId: "",
          publish: "published",
          ...over,
        },
        adminUser,
      );

    const first = makeNews("Utama pertama", {
      isFeatured: true,
      mediaFit: "contain",
      mediaPosX: 30,
      mediaPosY: 70,
    });
    const second = makeNews("Utama kedua", { isFeatured: true });
    const news = listCollection(db, "news");
    expect(news.filter((n) => n.isFeatured).map((n) => n.id)).toEqual([second.id]);
    expect(news.find((n) => n.id === first.id)).toMatchObject({
      isFeatured: false,
      mediaFit: "contain",
      mediaPosX: 30,
      mediaPosY: 70,
    });
    expect(() => makeNews("Draf utama", { isFeatured: true, publish: "draft" })).toThrow(
      /berita utama/,
    );

    const mediaId = "media-gallery-fit";
    db.prepare(
      `INSERT INTO media (id, label, kind, alt_text, approved, filename, mime_type, size_bytes, width, height, storage_path, uploaded_by, updated_at)
       VALUES (?, 'Foto galeri', 'image', 'Foto galeri', 1, 'galeri.png', 'image/png', 10, 1600, 900, 'galeri.png', ?, ?)`,
    ).run(mediaId, adminUser.id, now);
    const gallery = saveCollectionRecord(
      db,
      "gallery",
      {
        id: "",
        demo: false,
        updatedAt: "",
        title: "Galeri posisi",
        caption: "",
        kind: "photo",
        category: "",
        altText: "Dokumentasi",
        mediaId,
        mediaFit: "contain",
        mediaPosX: 15,
        mediaPosY: 85,
        permissionConfirmed: true,
        publish: "published",
      },
      adminUser,
    );
    expect(gallery).toMatchObject({ mediaFit: "contain", mediaPosX: 15, mediaPosY: 85 });
    const listedMedia = listCollection(db, "media").find((m) => m.id === mediaId);
    expect(listedMedia).toMatchObject({ width: 1600, height: 900 });
  });
});
