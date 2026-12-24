import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { createFileRoute } from "@tanstack/react-router";

import { imageDimensionsFromBuffer } from "@/lib/image-meta";
import { hasRole, getSessionUser, jsonError, jsonOk, recordAudit } from "@/server/auth";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
  "video/mp4",
  "video/webm",
]);

export const Route = createFileRoute("/api/media/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = getSessionUser(request);
        if (!user) return jsonError(401, "Autentikasi diperlukan.");
        if (!hasRole(user, "content_manager")) {
          return jsonError(403, "Anda tidak memiliki izin mengunggah media.");
        }

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return jsonError(400, "FormData tidak valid.");
        }

        const file = form.get("file");
        if (!(file instanceof File)) {
          return jsonError(400, "Berkas wajib dipilih.");
        }
        if (file.size <= 0 || file.size > MAX_BYTES) {
          return jsonError(400, "Ukuran berkas harus antara 1 byte dan 10 MB.");
        }
        if (!ALLOWED_MIMES.has(file.type)) {
          return jsonError(400, `Tipe berkas tidak didukung (${file.type || "unknown"}).`);
        }

        const label = String(form.get("label") || file.name).trim();
        const kind = String(
          form.get("kind") || (file.type.startsWith("video/") ? "video" : "image"),
        );
        const altText = String(form.get("altText") || "").trim();

        const id = crypto.randomUUID();
        const safeExt = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
        const storageName = `${id}${safeExt}`;
        const { mediaDir } = getEnv();
        fs.mkdirSync(mediaDir, { recursive: true });

        // Fail early with a clear 507 instead of leaving a partial write when the volume is full.
        try {
          const stat = fs.statfsSync(mediaDir);
          const freeBytes = Number(stat.bavail) * Number(stat.bsize);
          if (Number.isFinite(freeBytes) && freeBytes < file.size + 1024 * 1024) {
            return jsonError(507, "Ruang penyimpanan tidak cukup untuk mengunggah berkas ini.");
          }
        } catch {
          // Some filesystems do not support statfs; the write below still reports ENOSPC.
        }

        const fullPath = path.join(mediaDir, storageName);
        const buf = Buffer.from(await file.arrayBuffer());
        const now = new Date().toISOString();
        let wroteFile = false;
        // Read original dimensions; the master file is stored unchanged.
        const dims = file.type.startsWith("image/")
          ? imageDimensionsFromBuffer(buf, file.type)
          : null;
        const width = dims?.width ?? 0;
        const height = dims?.height ?? 0;

        try {
          fs.writeFileSync(fullPath, buf, { flag: "wx" });
          wroteFile = true;
          const db = getDb();
          db.prepare(
            `INSERT INTO media (id, label, kind, alt_text, approved, filename, mime_type, size_bytes, width, height, storage_path, uploaded_by, updated_at)
             VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            id,
            label,
            kind,
            altText,
            file.name,
            file.type,
            file.size,
            width,
            height,
            storageName,
            user.id,
            now,
          );
          recordAudit(
            db,
            user,
            "upload",
            "media",
            id,
            `Mengunggah media "${label}" (${file.name})`,
          );
        } catch (err) {
          if (wroteFile) {
            try {
              fs.unlinkSync(fullPath);
            } catch {
              // Leave a clear error even if the cleanup itself fails.
            }
          }
          const code =
            err && typeof err === "object" && "code" in err
              ? String((err as { code?: unknown }).code)
              : "";
          if (code === "ENOSPC" || code === "EDQUOT") {
            return jsonError(507, "Penyimpanan penuh. Hubungi pengelola CCS.");
          }
          return jsonError(500, "Gagal menyimpan media.");
        }

        return jsonOk(
          {
            id,
            demo: false,
            updatedAt: now,
            label,
            kind,
            altText,
            approved: false,
            filename: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
            width,
            height,
            url: `/api/media/${id}/file`,
          },
          201,
        );
      },
    },
  },
});
