import type { DivisionId } from "@/content/divisions";
import type { MediaFit } from "@/lib/media-display";
import type { FocusPreference } from "@/lib/recruitment";
export type { MediaFit };

/**
 * Shapes shared by the admin UI and the server API.
 * Structured page documents store JSON values (strings, arrays of repeatable items).
 */
export type PublishState = "draft" | "published" | "archived";
export type ApplicantStatus = "new" | "in-review" | "contacted" | "closed";
export type { FocusPreference };

export interface BaseRecord {
  /** Empty string for a record that has not been saved yet. */
  id: string;
  demo: boolean;
  updatedAt: string;
}

export interface ApplicantNote {
  id: string;
  text: string;
  at: string;
}

export interface Applicant extends BaseRecord {
  name: string;
  kelas: string;
  /** Applicant phone/WhatsApp number, normalized to local form when possible. */
  phone: string;
  /** Membership always contains both divisions. */
  divisions: DivisionId[];
  focusPreference: FocusPreference | null;
  reason: string;
  receivedAt: string;
  /** ISO timestamp when the applicant gave data-use consent. */
  consentAt: string;
  status: ApplicantStatus;
  notes: ApplicantNote[];
}

export interface ProgramRecord extends BaseRecord {
  title: string;
  category: string;
  date: string;
  activityStatus: "planned" | "upcoming" | "done";
  divisions: DivisionId[];
  description: string;
  media: string;
  /** How the linked media fills the activity card frame. */
  mediaFit?: MediaFit;
  mediaPosX?: number;
  mediaPosY?: number;
  publish: PublishState;
}

export interface CreationRecord extends BaseRecord {
  title: string;
  division: DivisionId;
  description: string;
  media: string;
  mediaFit?: MediaFit;
  mediaPosX?: number;
  mediaPosY?: number;
  completed: boolean;
  completedAt: string;
  /** Division Featured Project (one per division). */
  featured: boolean;
  /** Global Proyek Utama (one active at a time), shown on the Karya page. */
  mainProject?: boolean;
  publish: PublishState;
}

export interface NewsRecord extends BaseRecord {
  title: string;
  category: string;
  summary: string;
  body: string;
  /** ISO date (YYYY-MM-DD) shown as publication date. */
  publishedDate: string;
  author: string;
  coverMediaId: string;
  mediaFit?: MediaFit;
  mediaPosX?: number;
  mediaPosY?: number;
  /** Manual main news pick (one active at a time). */
  isFeatured?: boolean;
  publish: PublishState;
}

export interface GalleryRecord extends BaseRecord {
  title: string;
  caption: string;
  kind: "photo" | "video";
  category: string;
  altText: string;
  /** Media Library asset id. */
  mediaId: string;
  mediaFit?: MediaFit;
  mediaPosX?: number;
  mediaPosY?: number;
  permissionConfirmed: boolean;
  publish: PublishState;
}

/** Legacy member profile record. Kept for stored data only; /members uses structure nodes. */
export interface MemberRecord extends BaseRecord {
  name: string;
  role: string;
  period: string;
  group: "leadership" | "member" | "division-team";
  division: "" | DivisionId;
  permissionConfirmed: boolean;
  publish: "draft" | "published";
}

/** One node in the Organization Structure hierarchy. */
export interface StructureNodeRecord extends BaseRecord {
  /** Position / title, e.g. "Ketua". */
  position: string;
  /** Person name. May only be published after permission is confirmed. */
  name: string;
  /** Optional unit / division label. */
  unit: string;
  division: "" | DivisionId;
  /** Optional period, e.g. "2026/2027". */
  period: string;
  sortOrder: number;
  /** Parent node id, empty for a root node. */
  parentId: string;
  permissionConfirmed: boolean;
  publish: PublishState;
}

export interface MediaRecord extends BaseRecord {
  label: string;
  kind: "image" | "video" | "ccs-logo" | "tool-logo";
  altText: string;
  approved: boolean;
  filename?: string;
  mimeType?: string;
  sizeBytes?: number;
  /** Original image pixel dimensions (0 when unknown, e.g. video). */
  width?: number;
  height?: number;
  url?: string;
}

export interface CategoryRecord extends BaseRecord {
  label: string;
}

export interface AdminCollections {
  applicants: Applicant;
  programs: ProgramRecord;
  creations: CreationRecord;
  news: NewsRecord;
  gallery: GalleryRecord;
  structureNodes: StructureNodeRecord;
  /** @deprecated Legacy table. Not used by the public /members page. */
  members: MemberRecord;
  media: MediaRecord;
  programCategories: CategoryRecord;
  newsCategories: CategoryRecord;
  galleryCategories: CategoryRecord;
}
export type CollectionKey = keyof AdminCollections;

/**
 * Structured page content: field key -> value. Values are strings, arrays of
 * repeatable items ({ name, description } etc.) or nested objects for SEO.
 */
export type AdminDocument = Record<string, unknown>;

/** The 10 editable public pages plus shared site settings. */
export type PageDocumentKey =
  | "page-home"
  | "about"
  | "page-divisions"
  | "division-coding"
  | "division-graphic-design"
  | "page-programs"
  | "page-creations"
  | "page-news"
  | "page-gallery"
  | "page-members"
  | "settings"
  | "recruitment";

export type DocumentKey = PageDocumentKey;

export const PAGE_DOCUMENT_KEYS: readonly PageDocumentKey[] = [
  "page-home",
  "about",
  "page-divisions",
  "division-coding",
  "division-graphic-design",
  "page-programs",
  "page-creations",
  "page-news",
  "page-gallery",
  "page-members",
  "settings",
  "recruitment",
];

/** Envelope returned by admin document endpoints. */
export interface DocumentEnvelope {
  key: DocumentKey;
  data: AdminDocument;
  status: PublishState;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ActivityEntry {
  id: string;
  at: string;
  text: string;
}

/**
 * Integration point for the admin UI. Backed by the real API in src/lib/admin/api-data-source.ts.
 */
export interface AdminDataSource {
  list<K extends CollectionKey>(key: K): Promise<AdminCollections[K][]>;
  save<K extends CollectionKey>(key: K, record: AdminCollections[K]): Promise<AdminCollections[K]>;
  remove(key: CollectionKey, id: string): Promise<void>;
  getDocument(key: DocumentKey): Promise<DocumentEnvelope>;
  saveDocument(key: DocumentKey, doc: AdminDocument): Promise<DocumentEnvelope>;
  setDocumentStatus(
    key: DocumentKey,
    action: "publish" | "unpublish" | "archive",
  ): Promise<DocumentEnvelope>;
  activity(): Promise<ActivityEntry[]>;
}
