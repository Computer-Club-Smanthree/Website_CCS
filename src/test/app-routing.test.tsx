import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { NAV } from "@/content/site";
import { routeTree } from "@/routeTree.gen";

const PUBLIC_SOURCES = import.meta.glob<string>(["../routes/*.tsx", "../components/site/*.tsx"], {
  query: "?raw",
  import: "default",
  eager: true,
});

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

describe("CCS sitemap", () => {
  it.each([
    "/about",
    "/divisions",
    "/divisions/coding",
    "/divisions/graphic-design",
    "/programs",
    "/creations",
    "/news",
    "/gallery",
    "/members",
    "/recruitment",
  ])("has a page for %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

describe("CCS admin area", () => {
  it.each([
    "/admin",
    "/admin/overview",
    "/admin/pages",
    "/admin/recruitment",
    "/admin/about",
    "/admin/divisions",
    "/admin/programs",
    "/admin/creations",
    "/admin/news",
    "/admin/gallery",
    "/admin/members",
    "/admin/media",
    "/admin/settings",
  ])("has a page for %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("is not linked from the public navigation", () => {
    expect(NAV.some((item) => item.to.startsWith("/admin"))).toBe(false);
  });

  it("keeps admin code and demo data out of public pages and shared site pieces", () => {
    const publicFiles = Object.entries(PUBLIC_SOURCES).filter(
      ([file]) => !/\/routes\/(admin|__root)/.test(file),
    );
    expect(publicFiles.length).toBeGreaterThan(15);
    for (const [file, source] of publicFiles) {
      expect(/admin/i.test(source), `${file} must not reference admin code`).toBe(false);
    }
  });
});
