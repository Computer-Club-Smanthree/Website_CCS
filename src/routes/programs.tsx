import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Handshake, MapPinned, Presentation, Wrench } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { DetailDialog } from "@/components/site/DetailDialog";
import { FilterChips } from "@/components/site/FilterChips";
import { JoinCta } from "@/components/site/JoinCta";
import { EmptyState, PendingText, ProjectImage } from "@/components/site/Placeholder";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import { ACTIVITY_CATEGORIES } from "@/content/site";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/programs")({
  validateSearch: z.object({ kategori: z.string().optional() }),
  head: () =>
    pageHead(
      "Program & Kegiatan",
      "Program dan kegiatan CCS: latihan divisi, proyek kolaborasi, showcase karya, dan kegiatan eksternal.",
    ),
  component: ProgramsPage,
});

const ICONS = [Wrench, Handshake, Presentation, MapPinned];

function ProgramsPage() {
  const { kategori } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: content } = usePublicContent();
  const doc = content?.documents.programs ?? {};
  const programs = content?.programs ?? [];

  usePageMetadata(
    doc,
    "Program & Kegiatan | CCS SMAN 3 Kotabumi",
    "Program dan kegiatan CCS: latihan divisi, proyek kolaborasi, showcase karya, dan kegiatan eksternal.",
  );

  const categories =
    content?.categories.program && content.categories.program.length > 0
      ? content.categories.program.map((c) => ({ id: c.id, label: c.label }))
      : ACTIVITY_CATEGORIES.map((c) => ({ id: c.id as string, label: c.label as string }));

  const active = categories.some((c) => c.id === kategori) ? kategori : undefined;
  const visible = programs.filter((p) => !active || p.category === active);
  const upcoming = visible.filter((p) => p.activityStatus !== "done");
  const past = visible.filter((p) => p.activityStatus === "done");
  const open = programs.find((p) => p.id === openId) ?? null;
  const categoryLabel = (id: string) => categories.find((c) => c.id === id)?.label ?? id;
  const mediaUrl = (id: string) => content?.media.find((m) => m.id === id)?.url ?? "";

  return (
    <>
      <PageHero
        eyebrow={docText(doc, "hero.eyebrow", "Program & Kegiatan")}
        title={docText(doc, "hero.title", "Program dan kegiatan CCS")}
        description={docText(
          doc,
          "hero.description",
          "Tempat melihat kegiatan CCS: yang akan datang dan yang sudah berlangsung.",
        )}
      />

      <Section id="kategori">
        <SectionHeading
          eyebrow={docText(doc, "categories.eyebrow", "Kategori program")}
          title={docText(doc, "categories.heading", "Kategori kegiatan")}
        />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c, i) => {
            const Icon = ICONS[i] ?? Wrench;
            const desc = docText(doc, `category.${c.id}.description`, "");
            return (
              <li key={c.id} className="rounded-2xl border border-border bg-card p-6">
                <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{c.label}</h3>
                {desc ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{desc}</p>
                ) : (
                  <PendingText className="mt-4">Penjelasan kategori belum diberikan.</PendingText>
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      {programs.length === 0 ? (
        <Section id="daftar">
          <EmptyState
            icon={CalendarClock}
            title="Belum ada kegiatan diterbitkan"
            description="Kegiatan yang sudah dikonfirmasi dan diterbitkan pengurus CCS akan tampil di sini."
          />
        </Section>
      ) : (
        <>
          <Section id="akan-datang" tone="muted">
            <SectionHeading
              eyebrow={docText(doc, "upcoming.eyebrow", "Upcoming Activities")}
              title={docText(doc, "upcoming.heading", "Kegiatan mendatang")}
            />
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Belum ada kegiatan terjadwal"
                description="Kegiatan mendatang akan tampil di sini setelah diterbitkan."
              />
            ) : (
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {upcoming.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-col rounded-2xl border border-border bg-card p-5"
                  >
                    <ProjectImage
                      src={mediaUrl(p.media)}
                      alt={p.title}
                      label={p.title}
                      fit={p.mediaFit}
                      posX={p.mediaPosX}
                      posY={p.mediaPosY}
                      className="aspect-video rounded-xl"
                    />
                    <span className="mt-4 font-mono text-xs uppercase tracking-wider text-primary">
                      {categoryLabel(p.category)}
                    </span>
                    <h3 className="mt-1 text-lg font-semibold">{p.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {p.description}
                    </p>
                    {p.date ? <p className="mt-3 text-xs text-muted-foreground">{p.date}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section id="sudah-berlangsung">
            <SectionHeading
              eyebrow={docText(doc, "past.eyebrow", "Past Activities")}
              title={docText(doc, "past.heading", "Kegiatan yang sudah berlangsung")}
              description={docText(
                doc,
                "past.description",
                "Dokumentasi kegiatan yang sudah selesai.",
              )}
            />
            <FilterChips
              label="Filter kategori kegiatan"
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
            <div className="mt-6">
              {past.length === 0 ? (
                <EmptyState
                  icon={CalendarClock}
                  title="Belum ada kegiatan selesai"
                  description="Kegiatan yang sudah berlangsung akan tampil di sini."
                />
              ) : (
                <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {past.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setOpenId(p.id)}
                        className="flex h-full w-full flex-col rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ProjectImage
                          src={mediaUrl(p.media)}
                          alt={p.title}
                          label={p.title}
                          fit={p.mediaFit}
                          posX={p.mediaPosX}
                          posY={p.mediaPosY}
                          className="aspect-video rounded-xl"
                        />
                        <span className="mt-4 font-mono text-xs uppercase tracking-wider text-primary">
                          {categoryLabel(p.category)}
                        </span>
                        <span className="mt-1 text-lg font-semibold">{p.title}</span>
                        <span className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {p.description}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Section>
        </>
      )}

      <DetailDialog
        open={!!open}
        onOpenChange={(o) => !o && setOpenId(null)}
        kind="Detail kegiatan"
        title={open?.title ?? ""}
        mediaUrl={open ? mediaUrl(open.media) : undefined}
        mediaAlt={open?.title}
        fields={[
          { label: "Kategori", value: open ? categoryLabel(open.category) : "" },
          { label: "Tanggal & waktu", value: open?.date ?? "" },
          {
            label: "Divisi terkait",
            value: open?.divisions.length ? open.divisions.join(", ") : "",
          },
          { label: "Status", value: open?.activityStatus ?? "" },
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
