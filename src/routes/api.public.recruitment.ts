import crypto from "node:crypto";

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonError, jsonOk } from "@/server/auth";
import { MEMBERSHIP_DIVISIONS } from "@/server/cms";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { checkRateLimit, getClientIp } from "@/server/security";

/**
 * Every CCS member belongs to both divisions. `divisions` is accepted only when it
 * contains exactly both divisions; otherwise the payload is rejected. The optional
 * focusPreference records a learning focus only and never restricts membership.
 */
const submissionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  kelas: z.string().trim().max(40).optional().default(""),
  divisions: z
    .array(z.enum(["coding", "graphic-design"]))
    .optional()
    .refine(
      (v) =>
        v === undefined || (v.length === 2 && v.includes("coding") && v.includes("graphic-design")),
      {
        message: "Keanggotaan CCS selalu mencakup Coding dan Graphic Design.",
      },
    ),
  focusPreference: z.enum(["coding", "graphic-design"]).nullable().optional().default(null),
  reason: z.string().trim().max(1000).optional().default(""),
});

export const Route = createFileRoute("/api/public/recruitment")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { recruitmentEnabled } = getEnv();
        if (!recruitmentEnabled) {
          return jsonError(503, "Pendaftaran online belum diaktifkan oleh pengurus CCS.", {
            enabled: false,
          });
        }

        const ip = getClientIp(request);
        const limit = checkRateLimit(`recruit:${ip}`, 5, 60_000);
        if (!limit.allowed) {
          return jsonError(
            429,
            `Terlalu banyak pengiriman. Coba lagi dalam ${limit.retryAfterSec} detik.`,
          );
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return jsonError(400, "Payload JSON tidak valid.");
        }

        const parsed = submissionSchema.safeParse(body);
        if (!parsed.success) {
          const divisionIssue = parsed.error.issues.some((i) => i.path[0] === "divisions");
          return jsonError(
            400,
            divisionIssue
              ? "Keanggotaan CCS selalu mencakup Coding dan Graphic Design."
              : "Data pendaftaran tidak valid. Periksa kembali isian formulir.",
          );
        }

        const db = getDb();
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        const divisions = [...MEMBERSHIP_DIVISIONS];

        db.prepare(
          `INSERT INTO applicants (id, name, kelas, divisions, focus_preference, reason, received_at, status, notes, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'new', '[]', ?)`,
        ).run(
          id,
          parsed.data.name,
          parsed.data.kelas,
          JSON.stringify(divisions),
          parsed.data.focusPreference,
          parsed.data.reason,
          now,
          now,
        );

        return jsonOk(
          {
            id,
            receivedAt: now,
            name: parsed.data.name,
            kelas: parsed.data.kelas,
            divisions,
            focusPreference: parsed.data.focusPreference,
          },
          201,
        );
      },
    },
  },
});
