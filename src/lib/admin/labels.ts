import type {
  ApplicantStatus,
  CollectionKey,
  MemberRecord,
  MediaRecord,
  ProgramRecord,
  PublishState,
} from "./types";

/** PROVISIONAL status labels (New, In Review, Contacted, Closed) — pending CCS confirmation. */
export const APPLICANT_STATUSES: readonly { value: ApplicantStatus; label: string }[] = [
  { value: "new", label: "Baru" },
  { value: "in-review", label: "Ditinjau" },
  { value: "contacted", label: "Dihubungi" },
  { value: "closed", label: "Selesai" },
];

export const PUBLISH_STATES: readonly { value: PublishState; label: string }[] = [
  { value: "draft", label: "Draf" },
  { value: "published", label: "Diterbitkan" },
  { value: "archived", label: "Diarsipkan" },
];

export const ACTIVITY_STATUSES: readonly {
  value: ProgramRecord["activityStatus"];
  label: string;
}[] = [
  { value: "planned", label: "Direncanakan" },
  { value: "upcoming", label: "Mendatang" },
  { value: "done", label: "Selesai" },
];

export const MEMBER_GROUPS: readonly { value: MemberRecord["group"]; label: string }[] = [
  { value: "leadership", label: "Pimpinan & pengurus" },
  { value: "member", label: "Anggota" },
  { value: "division-team", label: "Tim divisi" },
];

export const MEDIA_KINDS: readonly { value: MediaRecord["kind"]; label: string }[] = [
  { value: "image", label: "Gambar" },
  { value: "video", label: "Video" },
  { value: "ccs-logo", label: "Logo CCS" },
  { value: "tool-logo", label: "Logo tool" },
];

export const DIVISION_OPTIONS = [
  { value: "coding", label: "Coding" },
  { value: "graphic-design", label: "Graphic Design" },
] as const;

export const MEDIA_FIT_OPTIONS = [
  { value: "cover", label: "Cover — penuhi area" },
  { value: "contain", label: "Contain — tampilkan utuh" },
] as const;

export const COLLECTION_LABELS: Record<CollectionKey, string> = {
  applicants: "Rekrutmen",
  programs: "Program & Kegiatan",
  creations: "Karya & Proyek",
  news: "Berita & Informasi",
  gallery: "Galeri",
  structureNodes: "Struktur Organisasi",
  members: "Profil Anggota (lama)",
  media: "Pustaka Media",
  programCategories: "Kategori program",
  newsCategories: "Kategori berita",
  galleryCategories: "Kategori galeri",
};

export function labelOf(
  options: readonly { value: string; label: string }[],
  value: string,
): string {
  return options.find((o) => o.value === value)?.label ?? value;
}
