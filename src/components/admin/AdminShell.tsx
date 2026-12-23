import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CalendarDays,
  FolderKanban,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Settings,
  Shapes,
  FileText,
  UserPlus,
  Users,
  Library,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ADMIN_IS_DEMO } from "@/lib/admin";
import { canViewAdminPath } from "@/lib/admin/access";
import { SCENARIOS, useScenario, type Scenario } from "@/lib/admin/scenario";

const NAV = [
  { to: "/admin/overview", label: "Ringkasan", icon: LayoutDashboard },
  { to: "/admin/recruitment", label: "Rekrutmen", icon: UserPlus },
  { to: "/admin/pages", label: "Konten Halaman", icon: FileText },
  { to: "/admin/about", label: "Organisasi & Tentang", icon: Building2 },
  { to: "/admin/divisions", label: "Divisi", icon: Shapes },
  { to: "/admin/programs", label: "Program & Kegiatan", icon: CalendarDays },
  { to: "/admin/creations", label: "Karya & Proyek", icon: FolderKanban },
  { to: "/admin/news", label: "Berita & Informasi", icon: Newspaper },
  { to: "/admin/gallery", label: "Galeri", icon: Images },
  { to: "/admin/members", label: "Struktur Organisasi", icon: Users },
  { to: "/admin/media", label: "Pustaka Media", icon: Library },
  { to: "/admin/settings", label: "Pengaturan Situs", icon: Settings },
] as const;

const ROLE_LABELS: Record<string, string> = {
  administrator: "Administrator",
  content_manager: "Pengelola konten",
  recruitment_manager: "Pengelola rekrutmen",
};

function NavList({ onNavigate, roles }: { onNavigate?: () => void; roles: readonly string[] }) {
  const items = NAV.filter((item) => canViewAdminPath(roles, item.to));
  return (
    <nav aria-label="Navigasi admin" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="space-y-1">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              {...(onNavigate ? { onClick: onNavigate } : {})}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground/80 outline-hidden transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              activeProps={{
                className:
                  "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground",
                "aria-current": "page",
              }}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Brand() {
  return (
    <div className="border-b border-sidebar-border px-5 py-4">
      <p className="font-display text-lg font-semibold text-sidebar-foreground">CCS · Admin</p>
      <p className="font-mono text-[11px] uppercase tracking-wider text-sidebar-primary">
        CMS &amp; Operasional
      </p>
    </div>
  );
}

interface AdminUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
}

function SidebarFooter({ user }: { user: AdminUser | undefined }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    await queryClient.invalidateQueries({ queryKey: ["auth"] });
    await navigate({ to: "/admin" });
  };

  return (
    <div className="space-y-3 border-t border-sidebar-border p-4 text-xs text-sidebar-foreground/75">
      <p>
        <span className="font-semibold text-sidebar-foreground">{user?.name || "Admin"}</span>
        <br />
        <span className="text-[11px]">
          {user?.roles.map((role) => ROLE_LABELS[role] ?? role).join(", ") || "Pengguna"}
        </span>
      </p>
      <button
        type="button"
        onClick={onLogout}
        className="inline-flex items-center gap-2 rounded-md px-2 py-1 font-medium text-sidebar-foreground outline-hidden hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <LogOut className="size-3.5" aria-hidden /> Keluar
      </button>
    </div>
  );
}

/** Internal workspace shell: navy sidebar, reviewer scenario switch. */
export function AdminShell({ children, user }: { children: ReactNode; user?: AdminUser }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { scenario, setScenario } = useScenario();

  // Keep the workspace background even across horizontal scroll.
  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = "oklch(0.955 0.018 258 / 0.4)";
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, []);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = NAV.find((item) => pathname.startsWith(item.to));

  return (
    <div className="min-h-screen bg-secondary/40">
      <a
        href="#admin-konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Lewati ke konten
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar lg:flex">
        <Brand />
        <NavList roles={user?.roles ?? []} />
        <SidebarFooter user={user} />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-background px-4 py-3 sm:px-6">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Buka menu admin"
              >
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="flex w-72 flex-col border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
            >
              <SheetHeader className="sr-only">
                <SheetTitle>Menu admin</SheetTitle>
                <SheetDescription>Navigasi modul ruang kerja admin.</SheetDescription>
              </SheetHeader>
              <Brand />
              <NavList roles={user?.roles ?? []} onNavigate={() => setMenuOpen(false)} />
              <SidebarFooter user={user} />
            </SheetContent>
          </Sheet>
          <div className="hidden lg:block" />
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Ruang kerja internal CCS</p>
            <p className="truncate font-display text-sm font-semibold text-foreground">
              {current?.label ?? "Admin"}
            </p>
          </div>
          {ADMIN_IS_DEMO ? (
            <div className="flex items-center gap-2">
              <Label htmlFor="scenario" className="hidden text-xs text-muted-foreground md:block">
                Tampilan data (alat uji)
              </Label>
              <Select value={scenario} onValueChange={(v) => setScenario(v as Scenario)}>
                <SelectTrigger
                  id="scenario"
                  aria-label="Tampilan data (alat uji)"
                  className="h-9 w-32"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SCENARIOS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div />
          )}
        </header>
        <main id="admin-konten" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
