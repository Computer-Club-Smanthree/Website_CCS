import { createFileRoute } from "@tanstack/react-router";

import { getSessionUser, hasAnyAdminUser, jsonOk } from "@/server/auth";
import { getDb } from "@/server/db";

export const Route = createFileRoute("/api/auth/me")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const db = getDb();
        const user = getSessionUser(request);
        const needsBootstrap = !hasAnyAdminUser(db);
        return jsonOk({ user, needsBootstrap });
      },
    },
  },
});
