import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

import type { CollectionKey, DocumentKey } from "@/lib/admin/types";

import { getDb } from "./db";
import { getEnv } from "./env";
import {
  generateToken,
  hashPassword,
  hashToken,
  parseCookies,
  SESSION_COOKIE_NAME,
} from "./security";

export type AdminRole = "administrator" | "content_manager" | "recruitment_manager";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  roles: AdminRole[];
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function getSessionUser(request: Request): SessionUser | null {
  const cookies = parseCookies(request.headers.get("cookie"));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;

  const db = getDb();
  const tokenHash = hashToken(token);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.roles, u.is_active, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash) as
    | {
        id: string;
        email: string;
        name: string;
        roles: string;
        is_active: number;
        expires_at: string;
      }
    | undefined;

  if (!row || !row.is_active || row.expires_at <= nowIso) {
    return null;
  }

  let roles: AdminRole[] = [];
  try {
    roles = JSON.parse(row.roles) as AdminRole[];
  } catch {
    roles = [];
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    roles,
  };
}

export function createSession(
  db: DatabaseSync,
  userId: string,
): { token: string; maxAgeSeconds: number } {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(crypto.randomUUID(), userId, tokenHash, expiresAt.toISOString(), now.toISOString());

  return { token, maxAgeSeconds: SESSION_TTL_SECONDS };
}

export function revokeSession(db: DatabaseSync, request: Request): void {
  const cookies = parseCookies(request.headers.get("cookie"));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return;
  db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(token));
}

export function hasRole(user: SessionUser, role: AdminRole): boolean {
  return user.roles.includes("administrator") || user.roles.includes(role);
}

export function canAccessCollection(user: SessionUser, collection: CollectionKey): boolean {
  if (user.roles.includes("administrator")) return true;
  if (collection === "applicants") {
    return user.roles.includes("recruitment_manager");
  }
  return user.roles.includes("content_manager");
}

export function canAccessDocument(user: SessionUser, _docKey: DocumentKey): boolean {
  if (user.roles.includes("administrator")) return true;
  return user.roles.includes("content_manager");
}

export function jsonError(
  status: number,
  error: string,
  details?: Record<string, unknown>,
): Response {
  return new Response(JSON.stringify({ error, ...details }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export function jsonOk(data: unknown, status = 200, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}

export function recordAudit(
  db: DatabaseSync,
  actor: Pick<SessionUser, "id" | "email"> | null,
  action: string,
  targetType: string,
  targetId: string | null,
  summary: string,
): void {
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, actor_email, action, target_type, target_id, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    crypto.randomUUID(),
    actor?.id ?? null,
    actor?.email ?? null,
    action,
    targetType,
    targetId,
    summary,
    new Date().toISOString(),
  );
}

export function hasAnyAdminUser(db: DatabaseSync): boolean {
  const row = db.prepare(`SELECT COUNT(*) as count FROM users`).get() as { count: number };
  return row.count > 0;
}

export function bootstrapFirstAdmin(
  db: DatabaseSync,
  input: { email: string; name: string; password: string; token: string },
): { ok: true; user: SessionUser } | { ok: false; status: number; error: string } {
  const { bootstrapToken } = getEnv();
  if (!bootstrapToken) {
    return {
      ok: false,
      status: 403,
      error: "Bootstrap dinonaktifkan (CCS_ADMIN_BOOTSTRAP_TOKEN belum diatur).",
    };
  }
  const expected = Buffer.from(bootstrapToken, "utf8");
  const provided = Buffer.from(input.token, "utf8");
  if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
    return { ok: false, status: 403, error: "Token bootstrap tidak valid." };
  }
  if (hasAnyAdminUser(db)) {
    return { ok: false, status: 409, error: "Administrator pertama sudah dibuat." };
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const passwordHash = hashPassword(input.password);
  const roles: AdminRole[] = ["administrator"];

  db.prepare(
    `INSERT INTO users (id, email, name, password_hash, roles, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
  ).run(id, email, name, passwordHash, JSON.stringify(roles), now, now);

  recordAudit(
    db,
    { id, email },
    "bootstrap_admin",
    "user",
    id,
    `Membuat akun Administrator pertama (${email})`,
  );

  return { ok: true, user: { id, email, name, roles } };
}
