import { z } from "zod";

/** URL search params shared by every admin list page. */
export const listSearchSchema = z.object({
  q: z.string().optional(),
  status: z.string().optional(),
  divisi: z.string().optional(),
  kategori: z.string().optional(),
});

export interface ListFilters {
  q?: string;
  status?: string;
  divisi?: string;
  kategori?: string;
}
export type FilterParam = keyof ListFilters;

/** Returns the filters with one param set, dropping it when the value is empty. */
export function withFilter(
  filters: ListFilters,
  param: FilterParam,
  value: string | undefined,
): ListFilters {
  const next: ListFilters = {};
  for (const key of ["q", "status", "divisi", "kategori"] as const) {
    const v = key === param ? value : filters[key];
    if (v) next[key] = v;
  }
  return next;
}
