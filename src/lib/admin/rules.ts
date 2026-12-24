import type { DivisionId } from "@/content/divisions";
import type { WorkItem } from "@/content/placeholders";
import { selectShowcase } from "@/lib/showcase";

import type {
  Applicant,
  CreationRecord,
  GalleryRecord,
  MemberRecord,
  NewsRecord,
  ProgramRecord,
  StructureNodeRecord,
} from "./types";

/** A Featured Project must be a completed work: division showcases show completed works only. */
export function creationProblem(draft: CreationRecord): string | null {
  if (draft.featured && !draft.completed) {
    return "Hanya karya yang sudah selesai yang bisa dijadikan Featured Project.";
  }
  if (draft.mainProject && draft.publish !== "published") {
    return "Proyek Utama harus berstatus Diterbitkan.";
  }
  return null;
}

/** One global Proyek Utama: selecting a work releases the previous pick. */
export function mainProjectCompanions(
  all: readonly CreationRecord[],
  draft: CreationRecord,
): CreationRecord[] {
  if (!draft.mainProject) return [];
  return all
    .filter((w) => w.id !== draft.id && w.mainProject)
    .map((w) => ({ ...w, mainProject: false }));
}

/** One Featured Project per division: featuring a work un-features the previous pick of that division. */
export function featureCompanions(
  all: readonly CreationRecord[],
  draft: CreationRecord,
): CreationRecord[] {
  if (!draft.featured) return [];
  return all
    .filter((w) => w.id !== draft.id && w.division === draft.division && w.featured)
    .map((w) => ({ ...w, featured: false }));
}

/**
 * What a division showcase would show: published + completed works only, the manual
 * Featured pick, then the newest completed works without it. Applies to division
 * showcases ONLY — the global Creations & Projects page rule is still undecided.
 */
export function showcasePreview(records: readonly CreationRecord[], division: DivisionId) {
  const items: WorkItem[] = records
    .filter((r) => r.publish === "published")
    .map((r) => ({
      id: r.id,
      division: r.division,
      title: r.title,
      description: r.description,
      completed: r.completed,
      featured: r.featured,
      completedAt: r.completedAt || null,
    }));
  return selectShowcase(items, division);
}

/** Manual main news must be published; it is independent from the publication date order. */
export function newsProblem(draft: NewsRecord): string | null {
  if (draft.isFeatured && draft.publish !== "published") {
    return "Hanya berita yang sudah diterbitkan yang dapat dijadikan berita utama.";
  }
  return null;
}

/** One main news: selecting another article releases the previous pick. */
export function newsMainCompanions(all: readonly NewsRecord[], draft: NewsRecord): NewsRecord[] {
  if (!draft.isFeatured) return [];
  return all
    .filter((n) => n.id !== draft.id && n.isFeatured)
    .map((n) => ({ ...n, isFeatured: false }));
}

/** Structure nodes stay unpublished unless publication permission is explicitly confirmed. */
export function structureNodeProblem(draft: StructureNodeRecord): string | null {
  if (!draft.position.trim()) return "Nama jabatan wajib diisi.";
  if (draft.publish === "published" && !draft.permissionConfirmed) {
    return "Node struktur hanya bisa diterbitkan setelah izin publikasi dikonfirmasi.";
  }
  return null;
}

/** Member profiles stay unpublished unless publication permission is explicitly confirmed. */
export function memberProblem(draft: MemberRecord): string | null {
  if (draft.publish === "published" && !draft.permissionConfirmed) {
    return "Profil hanya bisa diterbitkan setelah izin publikasi dikonfirmasi.";
  }
  return null;
}

export interface ApplicantFilters {
  q?: string;
  status?: string;
  divisi?: string;
}

export function filterApplicants(list: readonly Applicant[], f: ApplicantFilters): Applicant[] {
  const q = (f.q ?? "").trim().toLowerCase();
  return list.filter(
    (a) =>
      (!q || a.name.toLowerCase().includes(q) || a.kelas.toLowerCase().includes(q)) &&
      (!f.status || a.status === f.status) &&
      (!f.divisi || a.divisions.some((d) => d === f.divisi)),
  );
}

export function overviewCounts(data: {
  applicants: readonly Applicant[];
  programs: readonly ProgramRecord[];
  creations: readonly CreationRecord[];
  news: readonly NewsRecord[];
  gallery: readonly GalleryRecord[];
  members: readonly MemberRecord[];
  structureNodes?: readonly StructureNodeRecord[];
}) {
  const draft = (list: readonly { publish: string }[]) =>
    list.filter((r) => r.publish === "draft").length;
  const unpublished = {
    programs: draft(data.programs),
    creations: draft(data.creations),
    news: draft(data.news),
    gallery: draft(data.gallery),
    members: draft(data.members) + draft(data.structureNodes ?? []),
  };
  return {
    newApplicants: data.applicants.filter((a) => a.status === "new").length,
    followUp: data.applicants.filter((a) => a.status === "in-review").length,
    unpublished,
    unpublishedTotal: Object.values(unpublished).reduce((sum, n) => sum + n, 0),
    upcoming: data.programs.filter((p) => p.activityStatus === "upcoming"),
  };
}
