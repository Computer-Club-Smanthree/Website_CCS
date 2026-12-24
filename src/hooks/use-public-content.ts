import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import type {
  AdminDocument,
  CategoryRecord,
  CreationRecord,
  GalleryRecord,
  NewsRecord,
  ProgramRecord,
  PublishState,
  StructureNodeRecord,
} from "@/lib/admin/types";

export interface PublicMediaAsset {
  id: string;
  label: string;
  kind: string;
  altText: string;
  url: string;
}

export interface PublicContentPayload {
  documents: {
    home: AdminDocument;
    about: AdminDocument;
    divisions: AdminDocument;
    divisionCoding: AdminDocument;
    divisionGraphicDesign: AdminDocument;
    programs: AdminDocument;
    creations: AdminDocument;
    news: AdminDocument;
    gallery: AdminDocument;
    members: AdminDocument;
    recruitment?: AdminDocument;
    settings: AdminDocument;
  };
  documentStatus?: Partial<Record<string, PublishState>>;
  programs: ProgramRecord[];
  creations: CreationRecord[];
  featuredCreations: { featured: CreationRecord | null; supporting: CreationRecord[] };
  showcase: {
    coding: { featured: CreationRecord | null; supporting: CreationRecord[] };
    graphicDesign: { featured: CreationRecord | null; supporting: CreationRecord[] };
  };
  news: NewsRecord[];
  gallery: GalleryRecord[];
  structureNodes: StructureNodeRecord[];
  media: PublicMediaAsset[];
  categories: {
    program: CategoryRecord[];
    news: CategoryRecord[];
    gallery: CategoryRecord[];
  };
  recruitment: {
    enabled: boolean;
  };
}

export function usePublicContent() {
  return useQuery<PublicContentPayload>({
    queryKey: ["public", "content"],
    queryFn: async () => {
      const res = await fetch("/api/public/content");
      if (!res.ok) throw new Error("Gagal memuat konten publik.");
      return res.json();
    },
    staleTime: 30_000,
  });
}

/**
 * Applies published page SEO title/description to the document head.
 * Fields: `seo.title` and `seo.description` in the page document.
 */
export function usePageMetadata(
  doc: AdminDocument | undefined,
  fallbackTitle: string,
  fallbackDescription: string,
) {
  const title =
    typeof doc?.["seo.title"] === "string" && String(doc["seo.title"]).trim()
      ? String(doc["seo.title"])
      : fallbackTitle;
  const description =
    typeof doc?.["seo.description"] === "string" && String(doc["seo.description"]).trim()
      ? String(doc["seo.description"])
      : fallbackDescription;
  useEffect(() => {
    document.title = title;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, [title, description]);
}

/** Reads a string field from a published page document, with a code-managed fallback. */
export function docText(doc: AdminDocument | undefined, key: string, fallback: string): string {
  const value = doc?.[key];
  return typeof value === "string" && value.trim() !== "" ? value : fallback;
}
