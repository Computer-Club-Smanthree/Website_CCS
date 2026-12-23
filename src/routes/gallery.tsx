import { createFileRoute } from "@tanstack/react-router";
import { Images, PlayCircle } from "lucide-react";
import { z } from "zod";

import { FilterChips } from "@/components/site/FilterChips";
import { JoinCta } from "@/components/site/JoinCta";
import { EmptyState, PlaceholderMedia } from "@/components/site/Placeholder";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/gallery")({
  validateSearch: z.object({ kategori: z.string().optional() }),
  head: () => pageHead("Galeri", "Galeri foto dan video kegiatan serta karya CCS SMAN 3 Kotabumi."),
  component: GalleryPage,
});

function GalleryPage() {
  const { kategori } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: content } = usePublicContent();
  const doc = content?.documents.gallery ?? {};
  const items = content?.gallery ?? [];

  usePageMetadata(
    doc,
    "Galeri | CCS SMAN 3 Kotabumi",
    "Galeri foto dan video kegiatan serta karya CCS SMAN 3 Kotabumi.",
  );

  const categories =
    content?.categories.gallery && content.categories.gallery.length > 0
      ? content.categories.gallery.map((c) => ({ id: c.id, label: c.label }))
      : [];
  const label = (id: string) => categories.find((c) => c.id === id)?.label ?? id;
  const active = categories.some((c) => c.id === kategori) ? kategori : undefined;
  const visible = items.filter((g) => !active || g.category === active);
  const photos = visible.filter((g) => g.kind === "photo");
  const videos = visible.filter((g) => g.kind === "video");
  const mediaUrl = (id: string) => content?.media.find((m) => m.id === id)?.url ?? "";

  return (
    <>
      <PageHero
        eyebrow={docText(doc, "hero.eyebrow", "Galeri")}
        title={docText(doc, "hero.title", "Galeri CCS")}
        description={docText(
          doc,
          "hero.description",
          "Foto dan video dari kegiatan dan karya CCS.",
        )}
      />

      <Section id="koleksi">
        <SectionHeading
          eyebrow={docText(doc, "collection.eyebrow", "Gallery Categories")}
          title={docText(doc, "collection.heading", "Koleksi foto dan video")}
          description={docText(
            doc,
            "collection.description",
            "Foto dan video yang menampilkan siswa hanya ditampilkan setelah ada izin publikasi.",
          )}
        />
        {categories.length > 0 ? (
          <FilterChips
            label="Filter kategori galeri"
            items={categories}
            active={active}
            onSelect={(id) =>
              navigate({
                to: ".",
                search: id ? { kategori: id } : {},
                resetScroll: false,
                replace: true,
              })
            }
          />
        ) : null}

        <h3 className="mt-10 text-2xl font-bold">{docText(doc, "photos.heading", "Foto")}</h3>
        <div className="mt-5">
          {photos.length === 0 ? (
            <EmptyState
              icon={Images}
              title={active ? "Belum ada foto di kategori ini" : "Belum ada foto"}
              description="Foto yang sudah mendapat izin dan diterbitkan akan tampil di sini."
            />
          ) : (
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {photos.map((p) => {
                const url = mediaUrl(p.mediaId);
                return (
                  <li key={p.id}>
                    <figure>
                      {url ? (
                        <img
                          src={url}
                          alt={p.altText || p.title}
                          className="aspect-video w-full rounded-2xl object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <PlaceholderMedia label={p.title} className="rounded-2xl" />
                      )}
                      <figcaption className="mt-2">
                        <span className="block font-mono text-xs uppercase tracking-wider text-muted-foreground">
                          {label(p.category)}
                        </span>
                        <span className="block text-sm font-medium">{p.title}</span>
                        {p.caption ? (
                          <span className="block text-xs text-muted-foreground">{p.caption}</span>
                        ) : null}
                      </figcaption>
                    </figure>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <h3 className="mt-12 text-2xl font-bold">{docText(doc, "videos.heading", "Video")}</h3>
        <div className="mt-5">
          {videos.length === 0 ? (
            <EmptyState
              icon={PlayCircle}
              title={active ? "Belum ada video di kategori ini" : "Belum ada video"}
              description="Video yang sudah mendapat izin dan diterbitkan akan tampil di sini."
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {videos.map((v) => {
                const url = mediaUrl(v.mediaId);
                return (
                  <li key={v.id}>
                    <figure>
                      {url ? (
                        <video
                          src={url}
                          controls
                          preload="metadata"
                          aria-label={v.altText || v.title}
                          className="aspect-video w-full rounded-2xl bg-ink"
                        >
                          {v.altText}
                        </video>
                      ) : (
                        <PlaceholderMedia
                          label={v.title}
                          icon={PlayCircle}
                          className="aspect-video rounded-2xl"
                        />
                      )}
                      <figcaption className="mt-2">
                        <span className="block font-mono text-xs uppercase tracking-wider text-muted-foreground">
                          {label(v.category)}
                        </span>
                        <span className="block text-sm font-medium">{v.title}</span>
                        {v.caption ? (
                          <span className="block text-xs text-muted-foreground">{v.caption}</span>
                        ) : null}
                      </figcaption>
                    </figure>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Section>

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
