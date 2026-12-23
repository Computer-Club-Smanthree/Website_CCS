import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { adminData } from "@/lib/admin";
import { useScenario, type Scenario } from "@/lib/admin/scenario";
import type {
  AdminCollections,
  AdminDocument,
  CollectionKey,
  DocumentEnvelope,
  DocumentKey,
} from "@/lib/admin/types";

/** Toast for admin actions backed by the real server. */
export function simToast(message: string) {
  toast.success(message);
}

/** Applies the reviewer's chosen display state on top of the data source. */
function simulate<T>(scenario: Scenario, read: () => Promise<T>, empty?: T): Promise<T> {
  if (scenario === "loading") return new Promise<T>(() => {});
  if (scenario === "error") {
    return new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("Galat simulasi")), 350),
    );
  }
  if (scenario === "empty" && empty !== undefined) return Promise.resolve(empty);
  return read();
}

export function useCollection<K extends CollectionKey>(key: K, options?: { enabled?: boolean }) {
  const { scenario } = useScenario();
  return useQuery({
    queryKey: ["admin", scenario, "collection", key],
    queryFn: () => simulate<AdminCollections[K][]>(scenario, () => adminData.list(key), []),
    enabled: options?.enabled ?? true,
    retry: false,
  });
}

export function useSaveRecords<K extends CollectionKey>(key: K) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ records }: { records: AdminCollections[K][]; message: string }) => {
      for (const r of records) await adminData.save(key, r);
    },
    onSuccess: (_, { message }) => {
      simToast(message);
      return queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Perubahan gagal diproses. Coba lagi."),
  });
}

export function useRemoveRecord(key: CollectionKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminData.remove(key, id),
    onSuccess: () => {
      simToast("Data dihapus.");
      return queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Data gagal dihapus. Coba lagi."),
  });
}

export function useDocument(key: DocumentKey) {
  const { scenario } = useScenario();
  return useQuery({
    queryKey: ["admin", scenario, "document", key],
    queryFn: () => simulate(scenario, () => adminData.getDocument(key)),
    retry: false,
  });
}

export function useSaveDocument(key: DocumentKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ doc }: { doc: AdminDocument; message: string }) =>
      adminData.saveDocument(key, doc),
    onSuccess: (_, { message }) => {
      simToast(message);
      return queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Konten gagal disimpan. Coba lagi."),
  });
}

export function useDocumentStatus(key: DocumentKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action }: { action: "publish" | "unpublish" | "archive"; message: string }) =>
      adminData.setDocumentStatus(key, action),
    onSuccess: (_, { message }) => {
      simToast(message);
      return queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Status gagal diubah. Coba lagi."),
  });
}

export function useActivity() {
  const { scenario } = useScenario();
  return useQuery({
    queryKey: ["admin", scenario, "activity"],
    queryFn: () => simulate(scenario, () => adminData.activity(), []),
    retry: false,
  });
}

export type { DocumentEnvelope };
