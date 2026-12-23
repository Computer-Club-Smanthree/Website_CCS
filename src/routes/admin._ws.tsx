import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { AdminShell } from "@/components/admin/AdminShell";
import { canViewAdminPath } from "@/lib/admin/access";

export const Route = createFileRoute("/admin/_ws")({
  component: AdminWorkspaceGuard,
});

function AdminWorkspaceGuard() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data, isLoading } = useQuery<{
    user: { id: string; email: string; name: string; roles: string[] } | null;
  }>({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (!res.ok) return { user: null };
      return res.json();
    },
    retry: false,
  });

  useEffect(() => {
    if (!isLoading && !data?.user) {
      void navigate({ to: "/admin" });
    }
  }, [isLoading, data, navigate]);

  if (isLoading || !data?.user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary/40 text-sm text-muted-foreground">
        Memeriksa sesi admin...
      </div>
    );
  }

  const allowed = canViewAdminPath(data.user.roles, pathname);

  return (
    <AdminShell user={data.user}>
      {allowed ? (
        <Outlet />
      ) : (
        <div
          role="alert"
          className="rounded-lg border border-border bg-card px-6 py-10 text-center"
        >
          <p className="font-display text-lg font-semibold">Akses ditolak</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Peran Anda tidak memiliki izin untuk membuka modul ini.
          </p>
          <Link
            to="/admin/overview"
            className="mt-4 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Kembali ke Ringkasan
          </Link>
        </div>
      )}
    </AdminShell>
  );
}
