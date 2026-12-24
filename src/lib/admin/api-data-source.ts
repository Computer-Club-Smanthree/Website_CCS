import type {
  ActivityEntry,
  AdminCollections,
  AdminDataSource,
  AdminDocument,
  CollectionKey,
  DocumentEnvelope,
  DocumentKey,
} from "./types";

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body instanceof FormData ? {} : { "content-type": "application/json" }),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) msg = data.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export const apiDataSource: AdminDataSource = {
  list<K extends CollectionKey>(key: K) {
    return apiFetch<AdminCollections[K][]>(`/api/admin/collections/${key}`);
  },
  save<K extends CollectionKey>(key: K, record: AdminCollections[K]) {
    return apiFetch<AdminCollections[K]>(`/api/admin/collections/${key}`, {
      method: "POST",
      body: JSON.stringify(record),
    });
  },
  async remove(key: CollectionKey, id: string) {
    await apiFetch(`/api/admin/collections/${key}?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
  getDocument(key: DocumentKey) {
    return apiFetch<DocumentEnvelope>(`/api/admin/documents/${key}`);
  },
  saveDocument(key: DocumentKey, doc: AdminDocument) {
    return apiFetch<DocumentEnvelope>(`/api/admin/documents/${key}`, {
      method: "PUT",
      body: JSON.stringify(doc),
    });
  },
  setDocumentStatus(key: DocumentKey, action: "publish" | "unpublish" | "archive") {
    return apiFetch<DocumentEnvelope>(`/api/admin/documents/${key}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
  },
  activity() {
    return apiFetch<ActivityEntry[]>("/api/admin/activity");
  },
};
