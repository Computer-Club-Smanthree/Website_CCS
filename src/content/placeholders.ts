/**
 * TEMPORARY PLACEHOLDER DATA — none of this is real CCS content.
 * Every entry is a layout slot so the pages can be reviewed. Replace the whole
 * file's contents with approved CCS material before launch.
 */
import type { DivisionId } from "./divisions";

export interface WorkItem {
  id: string;
  division: DivisionId;
  title: string;
  description: string;
  /** Only completed works may appear in a division showcase. */
  completed: boolean;
  /** Editorial pick by the Product Owner / CCS manager. One per division. */
  featured: boolean;
  /** ISO date the work was completed; null while unknown or unfinished. */
  completedAt: string | null;
}

const slot = (
  division: DivisionId,
  n: number,
  opts: { featured?: boolean; completed?: boolean } = {},
): WorkItem => {
  const completed = opts.completed ?? true;
  return {
    id: `${division}-${n}`,
    division,
    title: `Slot karya ${division === "coding" ? "Coding" : "Graphic Design"} ${String(n).padStart(2, "0")}`,
    description: "Judul, gambar, dan deskripsi singkat karya asli CCS akan mengisi slot ini.",
    completed,
    featured: opts.featured ?? false,
    // Ordering stand-in only, so "newest first" can be demonstrated. Not a real date.
    completedAt: completed ? `2000-01-${String(n).padStart(2, "0")}` : null,
  };
};

export const WORKS: readonly WorkItem[] = [
  slot("coding", 1, { featured: true }),
  slot("coding", 2),
  slot("coding", 3),
  slot("coding", 4),
  slot("coding", 5, { completed: false }),
  slot("graphic-design", 1, { featured: true }),
  slot("graphic-design", 2),
  slot("graphic-design", 3),
  slot("graphic-design", 4),
  slot("graphic-design", 5, { completed: false }),
];

/** Tentative news categories — not final. */
export const NEWS_CATEGORIES = [
  { id: "pengumuman", label: "Pengumuman organisasi" },
  { id: "kegiatan", label: "Informasi kegiatan" },
  { id: "kompetisi", label: "Kompetisi" },
  { id: "rekrutmen", label: "Rekrutmen" },
  { id: "umum", label: "Informasi umum" },
] as const;

export const NEWS_SLOTS = NEWS_CATEGORIES.map((c, i) => ({
  id: `berita-${i + 1}`,
  category: c.id as string,
  categoryLabel: c.label as string,
  title: `Slot berita ${String(i + 1).padStart(2, "0")}`,
}));

/** Example gallery categories — not final. */
export const GALLERY_CATEGORIES = [
  { id: "kegiatan", label: "Kegiatan" },
  { id: "karya", label: "Karya" },
  { id: "organisasi", label: "Organisasi" },
] as const;

export const GALLERY_PHOTOS = Array.from({ length: 6 }, (_, i) => {
  const c = GALLERY_CATEGORIES[i % GALLERY_CATEGORIES.length];
  return {
    id: `foto-${i + 1}`,
    category: (c?.id ?? "kegiatan") as string,
    categoryLabel: (c?.label ?? "Kegiatan") as string,
    title: `Slot foto ${String(i + 1).padStart(2, "0")}`,
  };
});

export const GALLERY_VIDEOS = Array.from({ length: 3 }, (_, i) => {
  const c = GALLERY_CATEGORIES[i % GALLERY_CATEGORIES.length];
  return {
    id: `video-${i + 1}`,
    category: (c?.id ?? "kegiatan") as string,
    categoryLabel: (c?.label ?? "Kegiatan") as string,
    title: `Slot video ${String(i + 1).padStart(2, "0")}`,
  };
});
