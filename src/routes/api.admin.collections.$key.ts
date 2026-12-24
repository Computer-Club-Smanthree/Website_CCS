import { createFileRoute } from "@tanstack/react-router";

import type { CollectionKey } from "@/lib/admin/types";
import { canAccessCollection, getSessionUser, jsonError, jsonOk } from "@/server/auth";
import { listCollection, removeCollectionRecord, saveCollectionRecord } from "@/server/cms";
import { getDb } from "@/server/db";

const VALID_KEYS = new Set<CollectionKey>([
  "applicants",
  "programs",
  "creations",
  "news",
  "gallery",
  "structureNodes",
  "members",
  "media",
  "programCategories",
  "newsCategories",
  "galleryCategories",
]);

export const Route = createFileRoute("/api/admin/collections/$key")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const user = getSessionUser(request);
        if (!user) return jsonError(401, "Autentikasi diperlukan.");
        const key = params.key as CollectionKey;
        if (!VALID_KEYS.has(key)) return jsonError(404, "Koleksi tidak ditemukan.");
        if (!canAccessCollection(user, key))
          return jsonError(403, "Anda tidak memiliki izin mengakses koleksi ini.");

        const db = getDb();
        return jsonOk(listCollection(db, key));
      },
      POST: async ({ request, params }) => {
        const user = getSessionUser(request);
        if (!user) return jsonError(401, "Autentikasi diperlukan.");
        const key = params.key as CollectionKey;
        if (!VALID_KEYS.has(key)) return jsonError(404, "Koleksi tidak ditemukan.");
        if (!canAccessCollection(user, key))
          return jsonError(403, "Anda tidak memiliki izin mengubah koleksi ini.");

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return jsonError(400, "Payload JSON tidak valid.");
        }

        try {
          const db = getDb();
          const saved = saveCollectionRecord(db, key, body as never, user);
          return jsonOk(saved);
        } catch (err) {
          return jsonError(400, err instanceof Error ? err.message : "Gagal menyimpan data.");
        }
      },
      DELETE: async ({ request, params }) => {
        const user = getSessionUser(request);
        if (!user) return jsonError(401, "Autentikasi diperlukan.");
        const key = params.key as CollectionKey;
        if (!VALID_KEYS.has(key)) return jsonError(404, "Koleksi tidak ditemukan.");
        if (!canAccessCollection(user, key))
          return jsonError(403, "Anda tidak memiliki izin menghapus data ini.");

        const url = new URL(request.url);
        const id = url.searchParams.get("id");
        if (!id) return jsonError(400, "Parameter id wajib diisi.");

        try {
          const db = getDb();
          removeCollectionRecord(db, key, id, user);
          return jsonOk({ ok: true });
        } catch (err) {
          return jsonError(400, err instanceof Error ? err.message : "Gagal menghapus data.");
        }
      },
    },
  },
});
