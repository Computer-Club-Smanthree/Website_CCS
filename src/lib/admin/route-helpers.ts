import type { FilterParam, ListFilters } from "./filters";

/** Head for an admin screen. Admin pages are internal: never indexed. */
export function adminHead(title: string) {
  const full = `${title} | Admin CCS`;
  return {
    meta: [
      { title: full },
      { name: "description", content: "Ruang kerja internal CCS." },
      { property: "og:title", content: full },
      { property: "og:description", content: "Ruang kerja internal CCS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  };
}

export type LooseFilters = { [P in FilterParam]?: string | undefined };

/** Drops empty and undefined filter values. */
export function cleanFilters(loose: LooseFilters): ListFilters {
  const next: ListFilters = {};
  for (const key of ["q", "status", "divisi", "kategori"] as const) {
    const v = loose[key];
    if (v) next[key] = v;
  }
  return next;
}

export function formatDateTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}
