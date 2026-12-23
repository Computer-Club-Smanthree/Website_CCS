import { DEMO_COLLECTIONS, DEMO_DOCUMENTS } from "@/content/admin-demo";

import { COLLECTION_LABELS } from "./labels";
import type {
  ActivityEntry,
  AdminDataSource,
  AdminDocument,
  BaseRecord,
  DocumentEnvelope,
  DocumentKey,
  PublishState,
} from "./types";

/**
 * DEV-ONLY demo implementation of AdminDataSource: everything lives in browser memory,
 * nothing is sent anywhere. It is NOT used by the app (src/lib/admin/index.ts uses the real API).
 */
interface Db {
  collections: typeof DEMO_COLLECTIONS;
  documents: Record<DocumentKey, AdminDocument>;
  status: Record<DocumentKey, PublishState>;
  log: ActivityEntry[];
}

let db: Db | null = null;
const open = (): Db => {
  if (!db) {
    const status = Object.fromEntries(
      Object.keys(DEMO_DOCUMENTS).map((k) => [k, "draft"]),
    ) as Record<DocumentKey, PublishState>;
    db = {
      collections: structuredClone(DEMO_COLLECTIONS),
      documents: structuredClone(DEMO_DOCUMENTS),
      status,
      log: [],
    };
  }
  return db;
};

/** Short delay so loading states are visible, as they will be with a real API. */
const delay = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), 350));

const DOCUMENT_LABELS: Record<DocumentKey, string> = {
  "page-home": "Beranda",
  about: "Tentang CCS",
  "page-divisions": "Ringkasan Divisi",
  "division-coding": "Divisi Coding",
  "division-graphic-design": "Divisi Graphic Design",
  "page-programs": "Program & Kegiatan",
  "page-creations": "Karya & Proyek",
  "page-news": "Berita & Informasi",
  "page-gallery": "Galeri",
  "page-members": "Struktur Organisasi",
  settings: "Pengaturan Situs",
  recruitment: "Rekrutmen",
};

const nameOf = (r: BaseRecord): string => {
  const named = r as BaseRecord & { title?: string; name?: string; label?: string };
  return named.title ?? named.name ?? named.label ?? r.id;
};

const record = (text: string) => {
  open().log.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), text });
};

const envelope = (key: DocumentKey): DocumentEnvelope => ({
  key,
  data: open().documents[key],
  status: open().status[key],
  updatedAt: "",
  publishedAt: null,
});

export const demoDataSource: AdminDataSource = {
  list: (key) => delay(open().collections[key]),

  save: (key, input) => {
    const list: BaseRecord[] = open().collections[key];
    const isNew = input.id === "";
    const saved = {
      ...input,
      id: isNew ? crypto.randomUUID() : input.id,
      updatedAt: new Date().toISOString(),
    };
    const index = list.findIndex((r) => r.id === saved.id);
    if (index >= 0) list[index] = saved;
    else list.unshift(saved);
    record(`${COLLECTION_LABELS[key]}: "${nameOf(saved)}" ${isNew ? "dibuat" : "diperbarui"}`);
    return delay(saved);
  },

  remove: (key, id) => {
    const list: BaseRecord[] = open().collections[key];
    const index = list.findIndex((r) => r.id === id);
    const removed = index >= 0 ? list.splice(index, 1)[0] : undefined;
    if (removed) record(`${COLLECTION_LABELS[key]}: "${nameOf(removed)}" dihapus`);
    return delay(undefined);
  },

  getDocument: (key) => delay(envelope(key)),

  saveDocument: (key, doc) => {
    open().documents[key] = structuredClone(doc);
    open().status[key] = "draft";
    record(`${DOCUMENT_LABELS[key]}: draf diperbarui`);
    return delay(envelope(key));
  },

  setDocumentStatus: (key, action) => {
    open().status[key] =
      action === "publish" ? "published" : action === "unpublish" ? "draft" : "archived";
    record(`${DOCUMENT_LABELS[key]}: ${action}`);
    return delay(envelope(key));
  },

  activity: () => delay(open().log),
};
