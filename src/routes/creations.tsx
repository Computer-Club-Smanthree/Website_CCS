import { createFileRoute } from "@tanstack/react-router";
import { Layers } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { DetailDialog } from "@/components/site/DetailDialog";
import { FilterChips } from "@/components/site/FilterChips";
import { JoinCta } from "@/components/site/JoinCta";
import { EmptyState, ProjectImage, TempBadge } from "@/components/site/Placeholder";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { DIVISIONS, DIVISION_LIST } from "@/content/divisions";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/creations")({
  validateSearch: z.object({ divisi: z.string().optional() }),
  head: () =>
    pageHead(
      "Karya & Proyek",
      "Kumpulan karya dan proyek anggota CCS dari divisi Coding dan Graphic Design.",
    ),
  component: CreationsPage,
});

const CATEGORIES = DIVISION_LIST.map((d) => ({ id: d.id as string, label: d.shortName }));

function CreationsPage() {
  const { divisi } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: content } = usePublicContent();
  const doc = content?.documents.creations ?? {};
  const all = content?.creations ?? [];
  // Only media that the public API exposes (approved and linked to published content).
  const mediaUrl = (id: string) => content?.media.find((m) => m.id === id)?.url ?? "";

  usePageMetadata(
    doc,
    "Karya & Proyek | CCS SMAN 3 Kotabumi",
    "Kumpulan karya dan proyek anggota CCS dari divisi Coding dan Graphic Design.",
  );

  const active = CATEGORIES.some((c) => c.id === divisi) ? divisi : undefined;
  // The manual main-project pick wins; older page-document selection stays as fallback.
  const mainProject = all.find((w) => w.mainProject) ?? null;
  const editorialFeaturedId = typeof doc.featuredId === "string" ? doc.featuredId : "";
  const featured =
    mainProject ??
    (editorialFeaturedId ? (all.find((w) => w.id === editorialFeaturedId) ?? null) : null);
  const collection = all.filter((w) => w.id !== featured?.id && (!active || w.division === active));
  const open = all.find((w) => w.id === openId) ?? null;

  return (
    <>
      <PageHero
        eyebrow={docText(doc, "hero.eyebrow", "Karya & Proyek")}
        title={docText(doc, "hero.title", "Karya dan proyek anggota CCS")}
        description={docText(
          doc,
          "hero.description",
          "Tempat menampilkan hasil karya dari divisi Coding dan Graphic Design.",
        )}
      />

      <Section id="unggulan">
        <SectionHeading
          eyebrow={docText(doc, "featured.eyebrow", "Featured Creation")}
          title={docText(doc, "featured.heading", "Karya unggulan")}
          description={docText(doc, "featured.description", "Karya pilihan pengelola CCS.")}
        />
        {featured ? (
          <article className="grid overflow-hidden rounded-3xl border border-border bg-card md:grid-cols-2">
            <ProjectImage
              src={mediaUrl(featured.media)}
              alt={featured.title}
              label={featured.title}
              fit={featured.mediaFit}
              posX={featured.mediaPosX}
              posY={featured.mediaPosY}
              className="aspect-video w-full border-0 md:aspect-auto md:h-full md:min-h-56"
            />
            <div className="flex flex-col justify-center p-6 sm:p-10">
              <TempBadge className="self-start">{DIVISIONS[featured.division].shortName}</TempBadge>
              <h3 className="mt-3 text-2xl font-bold sm:text-3xl">{featured.title}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{featured.description}</p>
              <Button
                className="mt-6 min-h-11 self-start"
                variant="outline"
                onClick={() => setOpenId(featured.id)}
              >
                Lihat detail
              </Button>
            </div>
          </article>
        ) : (
          <EmptyState
            icon={Layers}
            title="Belum ada karya unggulan"
            description="Karya unggulan yang dipilih pengelola CCS akan tampil di sini setelah diterbitkan."
          />
        )}
      </Section>

      <Section id="koleksi" tone="muted">
        <SectionHeading
          eyebrow={docText(doc, "collection.eyebrow", "Project Collection")}
          title={docText(doc, "collection.heading", "Koleksi proyek")}
          description={docText(doc, "collection.description", "Saring berdasarkan divisi.")}
        />
        <FilterChips
          label="Filter divisi"
          items={CATEGORIES}
          active={active}
          onSelect={(id) =>
            navigate({
              to: ".",
              search: id ? { divisi: id } : {},
              resetScroll: false,
              replace: true,
            })
          }
        />
        <div className="mt-6">
          {collection.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="Belum ada karya di kategori ini"
              description="Karya akan tampil di sini setelah diterbitkan."
            />
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {collection.map((w) => (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(w.id)}
                    className="flex h-full w-full flex-col rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ProjectImage
                      src={mediaUrl(w.media)}
                      alt={w.title}
                      label={w.title}
                      fit={w.mediaFit}
                      posX={w.mediaPosX}
                      posY={w.mediaPosY}
                      className="aspect-video rounded-xl"
                    />
                    <span className="mt-4 font-mono text-xs uppercase tracking-wider text-primary">
                      {DIVISIONS[w.division].shortName}
                    </span>
                    <span className="mt-1 text-lg font-semibold">{w.title}</span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {w.description}
                    </span>
                    <span className="mt-3 text-xs text-muted-foreground">
                      {w.completed ? "Selesai" : "Sedang dikerjakan"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>

      <DetailDialog
        open={!!open}
        onOpenChange={(o) => !o && setOpenId(null)}
        kind="Detail proyek"
        title={open?.title ?? ""}
        mediaUrl={open ? mediaUrl(open.media) : undefined}
        mediaAlt={open?.title}
        allowFullscreen
        fields={[
          { label: "Divisi", value: open ? DIVISIONS[open.division].name : "" },
          {
            label: "Status penyelesaian",
            value: open ? (open.completed ? "Selesai" : "Belum selesai") : "",
          },
          { label: "Tanggal / periode", value: open?.completedAt ?? "" },
          { label: "Deskripsi", value: open?.description ?? "" },
        ]}
      />

      <JoinCta
        eyebrow={docText(doc, "join.eyebrow", "Rekrutmen · Always Open")}
        title={docText(doc, "join.heading", "Pendaftaran CCS selalu terbuka")}
        text={docText(
          doc,
          "join.description",
          "Tertarik bergabung dengan CCS? Isi formulir pendaftaran dan pengurus CCS akan membantu langkah berikutnya.",
        )}
        buttonLabel={docText(doc, "join.ctaLabel", "Gabung CCS")}
      />
    </>
  );
}
