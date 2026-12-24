import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { createFileRoute } from "@tanstack/react-router";

import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        const timestamp = new Date().toISOString();
        let dbStatus: "ok" | "error" = "error";
        let storageStatus: "ok" | "error" = "error";

        try {
          const db = getDb();
          db.prepare("SELECT 1 AS ok").get();
          dbStatus = "ok";
        } catch {
          dbStatus = "error";
        }

        try {
          const { mediaDir } = getEnv();
          fs.mkdirSync(mediaDir, { recursive: true });
          const probeName = `.health-${crypto.randomUUID()}.tmp`;
          const probePath = path.join(mediaDir, probeName);
          const token = crypto.randomUUID();
          fs.writeFileSync(probePath, token, "utf8");
          const readBack = fs.readFileSync(probePath, "utf8");
          fs.unlinkSync(probePath);
          if (readBack === token) {
            storageStatus = "ok";
          }
        } catch {
          storageStatus = "error";
        }

        const healthy = dbStatus === "ok" && storageStatus === "ok";
        return new Response(
          JSON.stringify({
            ok: healthy,
            db: dbStatus,
            storage: storageStatus,
            timestamp,
          }),
          {
            status: healthy ? 200 : 503,
            headers: {
              "content-type": "application/json; charset=utf-8",
              "cache-control": "no-store",
            },
          },
        );
      },
    },
  },
});
