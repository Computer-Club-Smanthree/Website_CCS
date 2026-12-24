import { createFileRoute } from "@tanstack/react-router";

import { getSessionUser, jsonError, jsonOk } from "@/server/auth";
import { listActivity } from "@/server/cms";
import { getDb } from "@/server/db";

export const Route = createFileRoute("/api/admin/activity")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const user = getSessionUser(request);
        if (!user) return jsonError(401, "Autentikasi diperlukan.");
        const db = getDb();
        return jsonOk(listActivity(db));
      },
    },
  },
});
