/**
 * DEMO DATA FOR THE ADMIN PROTOTYPE — none of this is real CCS information.
 * No real applicants, members, activities, works, news or media are described here.
 * Dates in the year 2000 are ordering stand-ins, not real dates.
 * Imported only by the demo data source (src/lib/admin/demo-data-source.ts); never by public pages.
 */
import { DIVISIONS, type DivisionId } from "./divisions";
import {
  GALLERY_CATEGORIES,
  GALLERY_PHOTOS,
  GALLERY_VIDEOS,
  NEWS_CATEGORIES,
  NEWS_SLOTS,
  WORKS,
} from "./placeholders";
import { ACTIVITY_CATEGORIES, SITE } from "./site";
import type {
  AdminCollections,
  AdminDocument,
  ApplicantStatus,
  DocumentKey,
  PublishState,
} from "@/lib/admin/types";

const base = (id: string, n: number) => ({
  id,
  demo: true,
  updatedAt: `2000-01-${String(n).padStart(2, "0")}T08:00:00`,
});
const nn = (n: number) => String(n).padStart(2, "0");
const cycle = <T>(list: readonly T[], i: number, fallback: T): T =>
  list[i % list.length] ?? fallback;

const APPLICANT_SEED: readonly {
  status: ApplicantStatus;
  focusPreference: "coding" | "graphic-design" | null;
}[] = [
  { status: "new", focusPreference: "coding" },
  { status: "new", focusPreference: "graphic-design" },
  { status: "in-review", focusPreference: null },
  { status: "in-review", focusPreference: "coding" },
  { status: "contacted", focusPreference: "graphic-design" },
  { status: "closed", focusPreference: null },
];

const PUBLISH_CYCLE: readonly PublishState[] = [
  "draft",
  "published",
  "draft",
  "published",
  "archived",
];

const categories = (items: readonly { id: string; label: string }[]) =>
  items.map((c, i) => ({ ...base(c.id, i + 1), label: c.label }));

export const DEMO_COLLECTIONS: { [K in keyof AdminCollections]: AdminCollections[K][] } = {
  applicants: APPLICANT_SEED.map((a, i) => ({
    ...base(`pendaftar-${i + 1}`, i + 1),
    name: `Pendaftar Demo ${nn(i + 1)}`,
    kelas: "Kelas (demo)",
    phone: "",
    divisions: ["coding", "graphic-design"] as DivisionId[],
    focusPreference: a.focusPreference,
    reason: "Teks alasan contoh untuk meninjau tampilan — bukan jawaban pendaftar asli.",
    receivedAt: `2000-01-${nn(i + 1)}T09:30:00`,
    consentAt: `2000-01-${nn(i + 1)}T09:30:00`,
    status: a.status,
    notes: [],
  })),
  programs: ACTIVITY_CATEGORIES.map((c, i) => ({
    ...base(`kegiatan-${i + 1}`, i + 1),
    title: `Contoh kegiatan ${nn(i + 1)}`,
    category: c.id,
    date: "",
    activityStatus: (["upcoming", "planned", "done", "upcoming"] as const)[i] ?? "planned",
    divisions: i % 2 === 0 ? ["coding", "graphic-design"] : [i === 1 ? "coding" : "graphic-design"],
    description: "",
    media: "",
    publish: cycle(PUBLISH_CYCLE, i, "draft"),
  })),
  creations: WORKS.map((w, i) => ({
    ...base(w.id, i + 1),
    title: w.title,
    division: w.division,
    description: "",
    media: "",
    completed: w.completed,
    completedAt: w.completedAt ?? "",
    featured: w.featured,
    publish: w.completed && i % 5 !== 3 ? "published" : "draft",
  })),
  news: NEWS_SLOTS.map((s, i) => ({
    ...base(s.id, i + 1),
    title: `Contoh artikel ${nn(i + 1)}`,
    category: s.category,
    summary: "",
    body: "",
    publishedDate: "",
    author: "",
    coverMediaId: "",
    publish: cycle(PUBLISH_CYCLE, i, "draft"),
  })),
  gallery: [
    ...GALLERY_PHOTOS.slice(0, 4).map((p, i) => ({
      ...base(p.id, i + 1),
      title: `Contoh foto ${nn(i + 1)}`,
      caption: "",
      kind: "photo" as const,
      category: p.category,
      altText: "",
      mediaId: "",
      permissionConfirmed: false,
      publish: "draft" as const,
    })),
    ...GALLERY_VIDEOS.slice(0, 2).map((v, i) => ({
      ...base(v.id, i + 5),
      title: `Contoh video ${nn(i + 1)}`,
      caption: "",
      kind: "video" as const,
      category: v.category,
      altText: "",
      mediaId: "",
      permissionConfirmed: false,
      publish: "draft" as const,
    })),
  ],
  structureNodes: [
    {
      ...base("struktur-1", 1),
      position: "Contoh jabatan",
      name: "",
      unit: "",
      division: "" as const,
      period: "",
      sortOrder: 1,
      parentId: "",
      permissionConfirmed: false,
      publish: "draft" as const,
    },
  ],
  members: (["leadership", "leadership", "member", "division-team"] as const).map((group, i) => ({
    ...base(`profil-${i + 1}`, i + 1),
    name: `Slot profil ${nn(i + 1)}`,
    role: "",
    period: "",
    group,
    division: group === "division-team" ? ("coding" as const) : ("" as const),
    permissionConfirmed: false,
    publish: "draft" as const,
  })),
  media: [
    {
      ...base("media-logo-ccs", 1),
      label: "Logo CCS (belum diunggah)",
      kind: "ccs-logo",
      altText: "",
      approved: false,
    },
    ...[...DIVISIONS.coding.tools, ...DIVISIONS["graphic-design"].tools].map((t, i) => ({
      ...base(`media-tool-${i + 1}`, i + 2),
      label: `Logo ${t.name} (belum diunggah)`,
      kind: "tool-logo" as const,
      altText: "",
      approved: false,
    })),
    {
      ...base("media-gambar-1", 7),
      label: "Contoh slot gambar 01",
      kind: "image",
      altText: "",
      approved: false,
    },
    {
      ...base("media-video-1", 8),
      label: "Contoh slot video 01",
      kind: "video",
      altText: "",
      approved: false,
    },
  ],
  programCategories: categories(ACTIVITY_CATEGORIES),
  newsCategories: categories(NEWS_CATEGORIES),
  galleryCategories: categories(GALLERY_CATEGORIES),
};

/** Division profile: only Product Owner-approved items are prefilled; everything else stays empty. */
const divisionDocument = (id: DivisionId): AdminDocument => {
  const d = DIVISIONS[id];
  const doc: AdminDocument = {
    name: d.name,
    tagline: d.tagline,
    intro: d.intro,
    activities: d.activities.join("\n"),
    process: "",
  };
  d.focusAreas.forEach((title, i) => {
    doc[`focus.${i}.title`] = title;
    doc[`focus.${i}.description`] = "";
    doc[`focus.${i}.skills`] = "";
  });
  d.tools.forEach((tool, i) => {
    doc[`tool.${i}.name`] = tool.name;
    doc[`tool.${i}.logo`] = "";
  });
  return doc;
};

export const DEMO_DOCUMENTS: Record<DocumentKey, AdminDocument> = {
  "page-home": {},
  "page-divisions": {},
  "page-programs": {},
  "page-creations": {},
  "page-news": {},
  "page-gallery": {},
  "page-members": {},
  // Official About copy has not been supplied: every field starts empty. There is no History field.
  about: {
    identity: "",
    background: "",
    vision: "",
    mission: "",
    values: "",
    goal: "",
    objectives: "",
  },
  "division-coding": divisionDocument("coding"),
  "division-graphic-design": divisionDocument("graphic-design"),
  // Contact, social and location values are unknown and must stay empty until CCS supplies them.
  settings: {
    fullName: SITE.fullName,
    school: SITE.school,
    tagline: SITE.tagline,
    logo: "",
    "social.1.label": "",
    "social.1.url": "",
    "social.2.label": "",
    "social.2.url": "",
    "social.3.label": "",
    "social.3.url": "",
    email: "",
    whatsapp: "",
    address: "",
    footerNote: "",
  },
  // Konten editorial halaman Rekrutmen: dimulai kosong, diisi melalui Content Editor.
  recruitment: {},
};
