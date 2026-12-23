import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Preview statis khusus GitHub Pages. Server API dan database tidak dipublikasikan.
export default defineConfig({
  vite: {
    base: "/Website_demo/",
  },
  nitro: false,
  tanstackStart: {
    server: { entry: "server" },
    prerender: {
      enabled: true,
      autoStaticPathsDiscovery: true,
      crawlLinks: true,
      failOnError: true,
      filter: ({ path }: { path: string }) => {
        const normalizedPath = path.replace(/^\/Website_demo(?=\/|$)/, "");
        return !/^\/(admin|api)(\/|$)/.test(normalizedPath);
      },
    },
  },
});
