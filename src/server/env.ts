import path from "node:path";

const DEV_INSECURE_SECRET = "dev-insecure-session-secret-change-in-prod";
const INSECURE_SECRETS = new Set([
  DEV_INSECURE_SECRET,
  "change-me-to-a-long-random-secret-in-production",
  "replace-with-a-random-secret-at-least-32-chars",
]);

export function getEnv() {
  const isProd = process.env.NODE_ENV === "production";
  const rawSecret = process.env.CCS_SESSION_SECRET?.trim() || "";

  if (isProd) {
    if (!rawSecret || INSECURE_SECRETS.has(rawSecret) || rawSecret.length < 32) {
      throw new Error(
        "CCS_SESSION_SECRET must be set to a strong random value (at least 32 characters) in production.",
      );
    }
  }

  return {
    dbPath: path.resolve(process.env.CCS_DB_PATH || "./data/ccs.db"),
    mediaDir: path.resolve(process.env.CCS_MEDIA_DIR || "./storage/media"),
    sessionSecret: rawSecret || DEV_INSECURE_SECRET,
    bootstrapToken: process.env.CCS_ADMIN_BOOTSTRAP_TOKEN || "",
    recruitmentEnabled: process.env.CCS_RECRUITMENT_ENABLED === "true",
    trustProxy: process.env.CCS_TRUST_PROXY === "true",
    isProd,
  };
}
