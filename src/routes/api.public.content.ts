import { createFileRoute } from "@tanstack/react-router";

import { jsonOk } from "@/server/auth";
import {
  getDocumentEnvelope,
  getHomepageFeaturedCreations,
  getPublishedDocument,
  getPublicDivisionShowcase,
  listCollection,
  listPublicMedia,
  listPublishedStructure,
} from "@/server/cms";
import type { DocumentKey } from "@/lib/admin/types";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";

export const Route = createFileRoute("/api/public/content")({
  server: {
    handlers: {
      GET: async () => {
        const db = getDb();
        const { recruitmentEnabled } = getEnv();

        // Only published records leave this endpoint.
        const programs = listCollection(db, "programs").filter((p) => p.publish === "published");
        const creations = listCollection(db, "creations").filter((c) => c.publish === "published");
        const news = listCollection(db, "news").filter((n) => n.publish === "published");
        const gallery = listCollection(db, "gallery").filter(
          (g) => g.publish === "published" && g.permissionConfirmed && Boolean(g.mediaId),
        );
        const structureNodes = listPublishedStructure(db);

        // Page documents: only published content. Draft documents return {}.
        const homeDoc = getPublishedDocument(db, "page-home");
        const pageDocKeys: DocumentKey[] = [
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
        ];
        const pages = Object.fromEntries(pageDocKeys.map((k) => [k, getPublishedDocument(db, k)]));

        // Recruitment page document: only the published snapshot leaves this endpoint.
        const recruitmentDoc = getPublishedDocument(db, "recruitment");

        // Only approved media linked to published gallery/news content leaves this endpoint.
        const media = listPublicMedia(db).map((m) => ({
          id: m.id,
          label: m.label,
          kind: m.kind,
          altText: m.altText,
          url: m.url,
        }));

        const draftStatus = Object.fromEntries(
          (["page-home", ...pageDocKeys, "recruitment"] as const).map((k) => [
            k,
            getDocumentEnvelope(db, k).status,
          ]),
        );

        return jsonOk({
          documents: {
            home: homeDoc,
            about: pages.about,
            divisions: pages["page-divisions"],
            divisionCoding: pages["division-coding"],
            divisionGraphicDesign: pages["division-graphic-design"],
            programs: pages["page-programs"],
            creations: pages["page-creations"],
            news: pages["page-news"],
            gallery: pages["page-gallery"],
            members: pages["page-members"],
            recruitment: recruitmentDoc,
            settings: pages.settings,
          },
          documentStatus: draftStatus,
          programs,
          creations,
          featuredCreations: getHomepageFeaturedCreations(db, homeDoc),
          showcase: {
            coding: getPublicDivisionShowcase(db, "coding"),
            graphicDesign: getPublicDivisionShowcase(db, "graphic-design"),
          },
          news,
          gallery,
          structureNodes,
          media,
          categories: {
            program: listCollection(db, "programCategories"),
            news: listCollection(db, "newsCategories"),
            gallery: listCollection(db, "galleryCategories"),
          },
          recruitment: {
            enabled: recruitmentEnabled,
          },
        });
      },
    },
  },
});
