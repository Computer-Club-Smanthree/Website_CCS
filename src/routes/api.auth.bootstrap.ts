import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { bootstrapFirstAdmin, createSession, jsonError, jsonOk } from "@/server/auth";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { buildSessionCookie } from "@/server/security";

const bootstrapSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(8),
  token: z.string().min(1),
});

export const Route = createFileRoute("/api/auth/bootstrap")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return jsonError(400, "Payload JSON tidak valid.");
        }
        const parsed = bootstrapSchema.safeParse(body);
        if (!parsed.success) {
          return jsonError(400, "Data bootstrap tidak valid (kata sandi minimal 8 karakter).");
        }

        const db = getDb();
        const result = bootstrapFirstAdmin(db, parsed.data);
        if (!result.ok) {
          return jsonError(result.status, result.error);
        }

        const { token, maxAgeSeconds } = createSession(db, result.user.id);
        const { isProd } = getEnv();
        return jsonOk({ user: result.user }, 201, {
          "Set-Cookie": buildSessionCookie(token, maxAgeSeconds, isProd),
        });
      },
    },
  },
});
