import type { DivisionId } from "@/content/divisions";
import type { WorkItem } from "@/content/placeholders";

/**
 * Division showcase rule: completed works only. The featured project is the
 * editorial pick; supporting works are the newest completed works, without it.
 */
export function selectShowcase(
  works: readonly WorkItem[],
  division: DivisionId,
  supportingCount = 3,
) {
  const completed = works.filter((w) => w.division === division && w.completed);
  const featured = completed.find((w) => w.featured) ?? null;
  const supporting = completed
    .filter((w) => w.id !== featured?.id)
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
    .slice(0, supportingCount);
  return { featured, supporting };
}
