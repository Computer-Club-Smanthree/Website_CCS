import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NAV } from "@/content/site";
import { docText, usePublicContent } from "@/hooks/use-public-content";

import { JoinButton } from "./JoinButton";
import { Logo } from "./Logo";

const NAV_KEYS: Record<string, string> = {
  "/": "nav.home",
  "/about": "nav.about",
  "/divisions": "nav.divisions",
  "/programs": "nav.programs",
  "/creations": "nav.creations",
  "/news": "nav.news",
  "/gallery": "nav.gallery",
  "/members": "nav.members",
};

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { data: content } = usePublicContent();
  const settings = content?.documents.settings;
  const navItems = NAV.map((item) => ({
    to: item.to,
    label: docText(settings, NAV_KEYS[item.to] ?? "", item.label),
  }));
  return (
    <div className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          to="/"
          aria-label="CCS — Beranda"
          className="inline-flex min-h-11 items-center rounded-lg"
        >
          <Logo />
        </Link>
        <nav aria-label="Navigasi utama" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  activeOptions={{ exact: item.to === "/" }}
                  className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  activeProps={{ className: "bg-accent text-foreground", "aria-current": "page" }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <JoinButton variant="default" size="default" className="hidden sm:inline-flex">
            Gabung CCS
          </JoinButton>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-11 w-11 lg:hidden"
                aria-label="Buka menu"
              >
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-sm">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription>Jelajahi halaman CCS.</SheetDescription>
              </SheetHeader>
              <nav aria-label="Navigasi seluler" className="px-4 pb-6">
                <ul className="space-y-1">
                  {navItems.map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        activeOptions={{ exact: item.to === "/" }}
                        onClick={() => setOpen(false)}
                        className="block rounded-lg px-3 py-3 text-base font-medium hover:bg-accent"
                        activeProps={{
                          className: "bg-accent text-primary",
                          "aria-current": "page",
                        }}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-5" onClick={() => setOpen(false)}>
                  <JoinButton variant="default" className="min-h-11 w-full">
                    Gabung CCS
                  </JoinButton>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </div>
  );
}
