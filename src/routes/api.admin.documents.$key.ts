import { createFileRoute } from "@tanstack/react-router";

import { PAGE_DOCUMENT_KEYS, type AdminDocument, type DocumentKey } from "@/lib/admin/types";
import { canAccessDocument, getSessionUser, jsonError, jsonOk } from "@/server/auth";
import { getDocumentEnvelope, saveDocument, setDocumentStatus } from "@/server/cms";
import { getDb } from "@/server/db";

const VALID_DOCS = new Set<DocumentKey>(PAGE_DOCUMENT_KEYS);

export const Route = createFileRoute("/api/admin/documents/$key")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const user = getSessionUser(request);
        if (!user) return jsonError(401, "Autentikasi diperlukan.");
        const key = params.key as DocumentKey;
        if (!VALID_DOCS.has(key)) return jsonError(404, "Dokumen tidak ditemukan.");
        if (!canAccessDocument(user, key))
          return jsonError(403, "Anda tidak memiliki izin mengakses dokumen ini.");

        const db = getDb();
        return jsonOk(getDocumentEnvelope(db, key));
      },
      PUT: async ({ request, params }) => {
        const user = getSessionUser(request);
        if (!user) return jsonError(401, "Autentikasi diperlukan.");
        const key = params.key as DocumentKey;
        if (!VALID_DOCS.has(key)) return jsonError(404, "Dokumen tidak ditemukan.");
        if (!canAccessDocument(user, key))
          return jsonError(403, "Anda tidak memiliki izin mengubah dokumen ini.");

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return jsonError(400, "Payload JSON tidak valid.");
        }
        // Accept either the raw document data or { data: {...} }.
        const doc =
          body &&
          typeof body === "object" &&
          !Array.isArray(body) &&
          "data" in body &&
          Object.keys(body).length === 1
            ? (body as { data: unknown }).data
            : body;
        if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
          return jsonError(400, "Format dokumen tidak valid.");
        }

        const db = getDb();
        try {
          const saved = saveDocument(db, key, doc as AdminDocument, user);
          return jsonOk(saved);
        } catch (err) {
          return jsonError(400, err instanceof Error ? err.message : "Gagal menyimpan dokumen.");
        }
      },
      PATCH: async ({ request, params }) => {
        const user = getSessionUser(request);
        if (!user) return jsonError(401, "Autentikasi diperlukan.");
        const key = params.key as DocumentKey;
        if (!VALID_DOCS.has(key)) return jsonError(404, "Dokumen tidak ditemukan.");
        if (!canAccessDocument(user, key))
          return jsonError(403, "Anda tidak memiliki izin mengubah dokumen ini.");

        let body: { action?: unknown };
        try {
          body = (await request.json()) as { action?: unknown };
        } catch {
          return jsonError(400, "Payload JSON tidak valid.");
        }
        const action = body.action;
        if (action !== "publish" && action !== "unpublish" && action !== "archive") {
          return jsonError(400, "Aksi tidak dikenal. Gunakan publish, unpublish, atau archive.");
        }
        try {
          const db = getDb();
          return jsonOk(setDocumentStatus(db, key, action, user));
        } catch (err) {
          return jsonError(
            400,
            err instanceof Error ? err.message : "Gagal mengubah status dokumen.",
          );
        }
      },
    },
  },
});
