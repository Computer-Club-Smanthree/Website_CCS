import { createFileRoute } from "@tanstack/react-router";

import { getSessionUser, jsonOk, recordAudit, revokeSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { buildClearSessionCookie } from "@/server/security";

export const Route = createFileRoute("/api/auth/logout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const db = getDb();
        const user = getSessionUser(request);
        revokeSession(db, request);
        if (user) {
          recordAudit(db, user, "logout", "session", null, `Logout (${user.email})`);
        }
        const { isProd } = getEnv();
        return jsonOk({ ok: true }, 200, { "Set-Cookie": buildClearSessionCookie(isProd) });
      },
    },
  },
});
