import { createFileRoute } from "@tanstack/react-router";
import { Newspaper } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { DetailDialog } from "@/components/site/DetailDialog";
import { FilterChips } from "@/components/site/FilterChips";
import { JoinCta } from "@/components/site/JoinCta";
import { EmptyState, ProjectImage } from "@/components/site/Placeholder";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/news")({
  validateSearch: z.object({ kategori: z.string().optional() }),
  head: () =>
    pageHead(
      "Berita & Informasi",
      "Berita, pengumuman, dan informasi terbaru dari CCS SMAN 3 Kotabumi.",
    ),
  component: NewsPage,
});

function NewsPage() {
  const { kategori } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: content } = usePublicContent();
  const doc = content?.documents.news ?? {};
  const news = [...(content?.news ?? [])].sort((a, b) =>
    (b.publishedDate || "").localeCompare(a.publishedDate || ""),
  );

  usePageMetadata(
    doc,
    "Berita & Informasi | CCS SMAN 3 Kotabumi",
    "Berita, pengumuman, dan informasi terbaru dari CCS SMAN 3 Kotabumi.",
  );

  const categories =
    content?.categories.news && content.categories.news.length > 0
      ? content.categories.news.map((c) => ({ id: c.id, label: c.label }))
      : [];
  const label = (id: string) => categories.find((c) => c.id === id)?.label ?? id;
  const active = categories.some((c) => c.id === kategori) ? kategori : undefined;
  const visible = news.filter((n) => !active || n.category === active);
  // Manual main news wins; when none is set, keep the existing latest-news fallback.
  const featured = visible.find((n) => n.isFeatured) ?? visible[0] ?? null;
  const list = visible.filter((n) => n.id !== featured?.id);
  const open = news.find((n) => n.id === openId) ?? null;
  const mediaUrl = (id: string) => content?.media.find((m) => m.id === id)?.url ?? "";

  return (
    <>
      <PageHero
        eyebrow={docText(doc, "hero.eyebrow", "Berita & Informasi")}
        title={docText(doc, "hero.title", "Berita dan informasi CCS")}
        description={docText(
          doc,
          "hero.description",
          "Pengumuman dan kabar terbaru dari CCS akan dimuat di halaman ini.",
        )}
      />

      <Section id="unggulan">
        <SectionHeading
          eyebrow={docText(doc, "featured.eyebrow", "Featured News")}
          title={docText(doc, "featured.heading", "Berita utama")}
        />
        {featured ? (
          <article className="grid overflow-hidden rounded-3xl border border-border bg-card md:grid-cols-2">
            <ProjectImage
              src={mediaUrl(featured.coverMediaId)}
              alt={featured.title}
              label={featured.title}
              fit={featured.mediaFit}
              posX={featured.mediaPosX}
              posY={featured.mediaPosY}
              className="aspect-video w-full border-0 md:aspect-auto md:h-full md:min-h-56"
            />
            <div className="flex flex-col justify-center p-6 sm:p-10">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                {label(featured.category)}
              </p>
              <h3 className="mt-3 text-2xl font-bold sm:text-3xl">{featured.title}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{featured.summary}</p>
              <p className="mt-3 text-xs text-muted-foreground">
                {[featured.publishedDate, featured.author].filter(Boolean).join(" · ")}
              </p>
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
            icon={Newspaper}
            title="Belum ada berita diterbitkan"
            description="Berita dan pengumuman resmi CCS akan tampil di sini setelah diterbitkan."
          />
        )}
      </Section>

      <Section id="daftar" tone="muted">
        <SectionHeading
          eyebrow={docText(doc, "list.eyebrow", "News & Announcements")}
          title={docText(doc, "list.heading", "Berita dan pengumuman")}
        />
        {categories.length > 0 ? (
          <FilterChips
            label="Filter kategori berita"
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
        <div className="mt-6">
          {visible.length === 0 ? (
            <EmptyState
              icon={Newspaper}
              title={active ? "Belum ada berita di kategori ini" : "Belum ada berita"}
              description="Berita akan tampil di sini setelah diterbitkan."
            />
          ) : list.length === 0 ? null : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(n.id)}
                    className="flex h-full w-full flex-col rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ProjectImage
                      src={mediaUrl(n.coverMediaId)}
                      alt={n.title}
                      label={n.title}
                      fit={n.mediaFit}
                      posX={n.mediaPosX}
                      posY={n.mediaPosY}
                      className="aspect-video rounded-xl"
                    />
                    <span className="mt-4 font-mono text-xs uppercase tracking-wider text-primary">
                      {label(n.category)}
                    </span>
                    <span className="mt-1 text-lg font-semibold">{n.title}</span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {n.summary}
                    </span>
                    <span className="mt-3 text-xs text-muted-foreground">
                      {[n.publishedDate, n.author].filter(Boolean).join(" · ")}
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
        kind="Detail artikel"
        title={open?.title ?? ""}
        mediaUrl={open ? mediaUrl(open.coverMediaId) : undefined}
        mediaAlt={open?.title}
        fields={[
          { label: "Kategori", value: open ? label(open.category) : "" },
          { label: "Tanggal terbit", value: open?.publishedDate ?? "" },
          { label: "Penulis", value: open?.author ?? "" },
          { label: "Ringkasan", value: open?.summary ?? "" },
          { label: "Isi artikel", value: open?.body ?? "" },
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
