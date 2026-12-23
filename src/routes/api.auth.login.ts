import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { createSession, jsonError, jsonOk, recordAudit, type AdminRole } from "@/server/auth";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { buildSessionCookie, checkRateLimit, getClientIp, verifyPassword } from "@/server/security";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const Route = createFileRoute("/api/auth/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = getClientIp(request);
        const limit = checkRateLimit(`login:${ip}`, 10, 60_000);
        if (!limit.allowed) {
          return jsonError(
            429,
            `Terlalu banyak percobaan login. Coba lagi dalam ${limit.retryAfterSec} detik.`,
          );
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return jsonError(400, "Payload JSON tidak valid.");
        }

        const parsed = loginSchema.safeParse(body);
        if (!parsed.success) {
          return jsonError(400, "Email dan kata sandi wajib diisi.");
        }

        const db = getDb();
        const email = parsed.data.email.trim().toLowerCase();
        const row = db
          .prepare(
            `SELECT id, email, name, password_hash, roles, is_active FROM users WHERE email = ?`,
          )
          .get(email) as
          | {
              id: string;
              email: string;
              name: string;
              password_hash: string;
              roles: string;
              is_active: number;
            }
          | undefined;

        if (!row || !row.is_active || !verifyPassword(parsed.data.password, row.password_hash)) {
          return jsonError(401, "Email atau kata sandi salah.");
        }

        const roles = JSON.parse(row.roles) as AdminRole[];
        const { token, maxAgeSeconds } = createSession(db, row.id);
        const { isProd } = getEnv();
        recordAudit(
          db,
          { id: row.id, email: row.email },
          "login",
          "session",
          null,
          `Login berhasil (${row.email})`,
        );

        return jsonOk({ user: { id: row.id, email: row.email, name: row.name, roles } }, 200, {
          "Set-Cookie": buildSessionCookie(token, maxAgeSeconds, isProd),
        });
      },
    },
  },
});
