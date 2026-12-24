import crypto from "node:crypto";

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { jsonError, jsonOk } from "@/server/auth";
import { MEMBERSHIP_DIVISIONS } from "@/server/cms";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { getPublishedDocument } from "@/server/cms";
import { checkRateLimit, getClientIp } from "@/server/security";
import { normalizeIndonesianPhone, toWhatsAppNumber } from "@/lib/phone";

/**
 * Every CCS member belongs to both divisions. `divisions` is accepted only when it
 * contains exactly both divisions; otherwise the payload is rejected. The optional
 * focusPreference records a learning focus only and never restricts membership.
 */
const submissionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  kelas: z.string().trim().max(40).optional().default(""),
  phone: z
    .string()
    .trim()
    .min(1)
    .max(32)
    .refine((v) => normalizeIndonesianPhone(v) !== null, {
      message: "Nomor HP/WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx.",
    }),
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
  consent: z.preprocess((v) => v === true || v === "true" || v === 1 || v === "1", z.boolean()),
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
          const consentIssue = parsed.error.issues.some((i) => i.path[0] === "consent");
          const phoneIssue = parsed.error.issues.some((i) => i.path[0] === "phone");
          return jsonError(
            400,
            divisionIssue
              ? "Keanggotaan CCS selalu mencakup Coding dan Graphic Design."
              : phoneIssue
                ? "Nomor HP/WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx."
                : consentIssue
                  ? "Persetujuan penggunaan data wajib diberikan."
                  : "Data pendaftaran tidak valid. Periksa kembali isian formulir.",
          );
        }

        if (parsed.data.consent !== true) {
          return jsonError(400, "Persetujuan penggunaan data wajib diberikan.");
        }

        const db = getDb();

        // Registration WhatsApp number must be available before accepting a submission.
        const settings = getPublishedDocument(db, "settings");
        const registrationPhoneRaw = settings?.recruitmentWhatsapp;
        const registrationPhone = normalizeIndonesianPhone(String(registrationPhoneRaw ?? ""));
        if (!registrationPhone) {
          return jsonError(
            503,
            "Nomor WhatsApp Pendaftaran belum diatur atau tidak valid. Pendaftaran tidak dapat diproses.",
          );
        }

        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        const divisions = [...MEMBERSHIP_DIVISIONS];
        const normalizedPhone = normalizeIndonesianPhone(parsed.data.phone)!;
        const consentAt = now;

        db.prepare(
          `INSERT INTO applicants (id, name, kelas, phone, divisions, focus_preference, reason, received_at, consent_at, status, notes, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '[]', ?)`,
        ).run(
          id,
          parsed.data.name,
          parsed.data.kelas,
          normalizedPhone,
          JSON.stringify(divisions),
          parsed.data.focusPreference,
          parsed.data.reason,
          now,
          consentAt,
          now,
        );

        const registrationWhatsApp = toWhatsAppNumber(registrationPhone)!;
        const message = `Halo Pengurus Pendaftaran CCS, formulir pendaftaran saya telah dikirim. ID Pendaftaran: ${id}. Terima kasih.`;
        const whatsappUrl = `https://wa.me/${registrationWhatsApp}?text=${encodeURIComponent(message)}`;

        return jsonOk(
          {
            id,
            receivedAt: now,
            name: parsed.data.name,
            kelas: parsed.data.kelas,
            divisions,
            focusPreference: parsed.data.focusPreference,
            whatsappUrl,
            whatsappLink: whatsappUrl,
          },
          201,
        );
      },
    },
  },
});
