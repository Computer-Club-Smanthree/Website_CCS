import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminHead } from "@/lib/admin/route-helpers";

export const Route = createFileRoute("/admin/")({
  head: () => adminHead("Masuk"),
  component: AdminEntry,
});

interface AuthMeResponse {
  user: { id: string; email: string; name: string; roles: string[] } | null;
  needsBootstrap: boolean;
}

function AdminEntry() {
  const navigate = useNavigate();
  const { data: authState } = useQuery<AuthMeResponse>({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (!res.ok) return { user: null, needsBootstrap: false };
      return res.json();
    },
  });

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [bootstrapToken, setBootstrapToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (authState?.user) {
    void navigate({ to: "/admin/overview" });
    return null;
  }

  const isBootstrap = Boolean(authState?.needsBootstrap);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = isBootstrap ? "/api/auth/bootstrap" : "/api/auth/login";
      const payload = isBootstrap
        ? { email, name, password, token: bootstrapToken }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        return;
      }
      await navigate({ to: "/admin/overview" });
    } catch {
      setError("Terjadi kesalahan jaringan. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="surface-ink bg-grid flex min-h-screen items-center justify-center px-4 py-10">
      <main className="w-full max-w-md rounded-2xl bg-card p-6 text-card-foreground shadow-lg sm:p-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
          CCS · Ruang kerja internal
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold">
          {isBootstrap ? "Buat Administrator Pertama" : "Masuk Admin CCS"}
        </h1>
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {isBootstrap && (
            <div className="space-y-1.5">
              <Label htmlFor="name">Nama lengkap</Label>
              <Input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Administrator"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ccs.sch.id"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Kata sandi</Label>
            <Input
              id="password"
              type="password"
              required
              autoComplete={isBootstrap ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          {isBootstrap && (
            <div className="space-y-1.5">
              <Label htmlFor="bootstrap-token">Token Bootstrap</Label>
              <Input
                id="bootstrap-token"
                type="password"
                required
                value={bootstrapToken}
                onChange={(e) => setBootstrapToken(e.target.value)}
                placeholder="Token dari CCS_ADMIN_BOOTSTRAP_TOKEN"
              />
            </div>
          )}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Memproses..." : isBootstrap ? "Buat Akun & Masuk" : "Masuk"}
          </Button>
        </form>
      </main>
    </div>
  );
}
