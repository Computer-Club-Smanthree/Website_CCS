import fs from "node:fs";
import path from "node:path";

import { createFileRoute } from "@tanstack/react-router";

import { getSessionUser, hasRole, jsonError } from "@/server/auth";
import { isMediaPublic } from "@/server/cms";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";

export const Route = createFileRoute("/api/media/$id/file")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const db = getDb();
        const row = db
          .prepare(`SELECT approved, mime_type, storage_path, filename FROM media WHERE id = ?`)
          .get(params.id) as
          | { approved: number; mime_type: string; storage_path: string; filename: string }
          | undefined;

        if (!row || !row.storage_path) {
          return jsonError(404, "Berkas media tidak ditemukan.");
        }

        const user = getSessionUser(request);
        const canManage = Boolean(user && hasRole(user, "content_manager"));
        // Public visitors only get approved media linked to published gallery/news content.
        if (!canManage && !isMediaPublic(db, params.id)) {
          return jsonError(403, "Media ini tidak tersedia untuk akses publik.");
        }

        const { mediaDir } = getEnv();
        const fullPath = path.join(mediaDir, path.basename(row.storage_path));
        if (!fs.existsSync(fullPath)) {
          return jsonError(404, "Berkas fisik tidak ditemukan.");
        }

        const data = fs.readFileSync(fullPath);
        return new Response(data, {
          status: 200,
          headers: {
            "content-type": row.mime_type || "application/octet-stream",
            "cache-control": canManage ? "private, no-store" : "public, max-age=300",
            "x-content-type-options": "nosniff",
            "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
          },
        });
      },
    },
  },
});
