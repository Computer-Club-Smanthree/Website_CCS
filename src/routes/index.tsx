import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Handshake,
  Layers,
  MapPinned,
  Presentation,
  Rocket,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";

import { HeroArt } from "@/components/site/HeroArt";
import { JoinButton } from "@/components/site/JoinButton";
import { EmptyState, PendingText, ProjectImage, TempBadge } from "@/components/site/Placeholder";
import { Container, Section, SectionHeading } from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { DIVISION_LIST } from "@/content/divisions";
import { ACTIVITY_CATEGORIES, JOIN_BENEFITS, SITE } from "@/content/site";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Beranda",
      "CCS adalah Computer Club SMAN 3 Kotabumi. Kenali divisi Coding dan Graphic Design, lihat karya, dan daftar kapan saja.",
    ),
  component: Index,
});

const ACTIVITY_ICONS = [Wrench, Handshake, Presentation, MapPinned];
const BENEFIT_ICONS = [Rocket, Layers, Users, Sparkles];

interface Benefit {
  title: string;
  text: string;
}

function benefitList(doc: Record<string, unknown> | undefined): Benefit[] {
  const raw = doc?.["join.benefits"];
  if (!Array.isArray(raw)) return JOIN_BENEFITS.map((b) => ({ title: b.title, text: b.text }));
  const list = raw
    .map((r) => {
      const o = (r ?? {}) as Record<string, unknown>;
      return { title: String(o.title ?? ""), text: String(o.text ?? "") };
    })
    .filter((b) => b.title.trim() !== "");
  return list.length > 0 ? list : JOIN_BENEFITS.map((b) => ({ title: b.title, text: b.text }));
}

function Index() {
  const { data: content } = usePublicContent();
  const home = content?.documents.home ?? {};
  const about = content?.documents.about ?? {};
  const settings = content?.documents.settings ?? {};
  const codingDoc = content?.documents.divisionCoding ?? {};
  const designDoc = content?.documents.divisionGraphicDesign ?? {};
  const divisionDocs = { coding: codingDoc, "graphic-design": designDoc } as const;
  const cardCopy = { coding: "", "graphic-design": "" } as Record<string, string>;
  const cardText = (id: string, fallback: string) =>
    docText(home, `divisions.card.${id}.text`, fallback);
  const cardCta = (id: string, fallback: string) =>
    docText(home, `divisions.card.${id}.ctaLabel`, fallback);

  usePageMetadata(
    home,
    "Beranda | CCS SMAN 3 Kotabumi",
    "CCS adalah Computer Club SMAN 3 Kotabumi. Kenali divisi Coding dan Graphic Design, lihat karya, dan daftar kapan saja.",
  );

  const shortName = docText(settings, "shortName", SITE.shortName);
  const fullName = docText(settings, "fullName", SITE.fullName);
  const school = docText(settings, "school", SITE.school);
  const benefits = benefitList(home);
  const featured = content?.featuredCreations.featured ?? null;
  const supporting = content?.featuredCreations.supporting ?? [];
  const activities = (content?.programs ?? []).slice(0, 4);
  const activityCategories = content?.categories.program ?? [];
  const mediaUrl = (id: string) => content?.media.find((m) => m.id === id)?.url ?? "";

  return (
    <>
      {/* 1. Hero */}
      <header className="surface-ink relative overflow-hidden">
        <div className="bg-grid absolute inset-0 opacity-60" aria-hidden="true" />
        <div
          className="absolute -left-32 top-10 size-96 rounded-full bg-primary/50 blur-3xl"
          aria-hidden="true"
        />
        <Container className="relative grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.15fr_1fr]">
          <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
            <p className="inline-flex flex-wrap items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              {docText(home, "hero.eyebrow", `${shortName} · ${fullName}`)}
            </p>
            <h1 className="mt-5 text-4xl font-bold text-balance sm:text-5xl lg:text-6xl">
              {docText(home, "hero.title", "Tempat ide menjadi")}{" "}
              <span className="text-gold">{docText(home, "hero.titleAccent1", "kode")}</span>{" "}
              {docText(home, "hero.titleConjunction", "dan")}{" "}
              <span className="text-gold">
                {docText(home, "hero.titleAccent2", "karya visual")}
              </span>
              .
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
              {docText(
                home,
                "hero.description",
                `CCS adalah klub komputer ${school} — ruang bagi siswa untuk menjelajahi teknologi dan kreativitas lewat dua divisi: Coding dan Graphic Design.`,
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <JoinButton>
                {docText(home, "hero.ctaPrimary", "Gabung CCS")} <ArrowRight aria-hidden="true" />
              </JoinButton>
              <Button asChild size="lg" variant="onInk">
                <Link to="/divisions">{docText(home, "hero.ctaSecondary", "Jelajahi divisi")}</Link>
              </Button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-sm sm:max-w-md lg:max-w-none">
            <HeroArt />
          </div>
        </Container>
      </header>

      {/* 2. Divisions */}
      <Section id="divisi">
        <SectionHeading
          eyebrow={docText(home, "divisions.eyebrow", "Divisi")}
          title={docText(home, "divisions.heading", "Dua divisi, dua cara berkarya")}
          description={docText(
            home,
            "divisions.description",
            "Kenali bidang yang dipelajari bersama di CCS, lalu temukan minat utama yang paling cocok untukmu.",
          )}
        />
        <div className="grid gap-6 md:grid-cols-2">
          {DIVISION_LIST.map((d) => {
            const isCoding = d.id === "coding";
            const doc = divisionDocs[d.id];
            return (
              <article
                key={d.id}
                className={
                  isCoding
                    ? "surface-ink flex flex-col rounded-3xl p-7 sm:p-9"
                    : "flex flex-col rounded-3xl bg-gold-soft p-7 text-foreground sm:p-9"
                }
              >
                <p
                  className={
                    isCoding
                      ? "font-mono text-xs uppercase tracking-[0.18em] text-gold"
                      : "font-display text-xs font-semibold uppercase tracking-[0.18em] text-primary"
                  }
                >
                  {docText(doc, "tagline", d.tagline)}
                </p>
                <h3
                  className={
                    isCoding ? "mt-3 font-mono text-3xl font-bold" : "mt-3 text-3xl font-bold"
                  }
                >
                  {d.name}
                </h3>
                <p className="mt-4 text-sm leading-relaxed opacity-80">
                  {cardText(d.id, docText(doc, "intro", d.intro))}
                </p>
                <ul className="mt-5 flex-1 space-y-2">
                  {d.focusAreas.map((f, i) => (
                    <li key={f} className="flex items-center gap-2.5 text-sm font-medium">
                      <span
                        className={
                          isCoding
                            ? "size-1.5 rounded-full bg-gold"
                            : "size-1.5 rounded-full bg-primary"
                        }
                        aria-hidden="true"
                      />
                      {docText(doc, `focus.${i}.title`, f)}
                    </li>
                  ))}
                </ul>
                <div className="mt-7">
                  <Button asChild size="lg" variant={isCoding ? "gold" : "default"}>
                    <Link to={d.to}>
                      {cardCta(d.id, `Lihat ${d.shortName}`)} <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </Section>

      {/* 3. Featured creations */}
      <Section id="karya" tone="muted">
        <SectionHeading
          eyebrow={docText(home, "featuredCreations.eyebrow", "Karya unggulan")}
          title={docText(home, "featuredCreations.heading", "Karya anggota CCS")}
          description={docText(
            home,
            "featuredCreations.description",
            "Satu karya unggulan dan beberapa karya pendukung pilihan pengelola CCS.",
          )}
        />
        {!featured && supporting.length === 0 ? (
          <EmptyState
            title="Belum ada karya unggulan"
            description="Karya unggulan yang diterbitkan pengelola CCS akan tampil di sini."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            {featured ? (
              <article className="overflow-hidden rounded-3xl border border-border bg-card">
                <ProjectImage
                  src={mediaUrl(featured.media)}
                  alt={featured.title}
                  label={featured.title}
                  fit={featured.mediaFit}
                  posX={featured.mediaPosX}
                  posY={featured.mediaPosY}
                  className="aspect-video border-0 border-b"
                />
                <div className="p-6 sm:p-8">
                  <TempBadge>
                    {featured.division === "coding" ? "Coding" : "Graphic Design"}
                  </TempBadge>
                  <h3 className="mt-3 text-2xl font-bold">{featured.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">
                    {featured.description}
                  </p>
                </div>
              </article>
            ) : null}
            {supporting.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                {supporting.map((w) => (
                  <article
                    key={w.id}
                    className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-col sm:items-stretch lg:flex-row lg:items-center"
                  >
                    <ProjectImage
                      src={mediaUrl(w.media)}
                      alt={w.title}
                      label={w.title}
                      fit={w.mediaFit}
                      posX={w.mediaPosX}
                      posY={w.mediaPosY}
                      className="aspect-square w-24 shrink-0 rounded-xl sm:w-full lg:w-24"
                    />
                    <div className="min-w-0">
                      <h3 className="font-semibold">{w.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{w.description}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        )}
        <div className="mt-8">
          <Button asChild variant="outline" size="lg">
            <Link to="/creations">
              Buka halaman Karya <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Section>

      {/* 4. Activities */}
      <Section id="kegiatan">
        <SectionHeading
          eyebrow={docText(home, "activities.eyebrow", "Kegiatan")}
          title={docText(home, "activities.heading", "Jenis kegiatan di CCS")}
          description={docText(
            home,
            "activities.description",
            "Kegiatan dan program yang dikelola CCS.",
          )}
        />
        {activities.length > 0 ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {activities.map((p, i) => {
              const Icon = ACTIVITY_ICONS[i] ?? Wrench;
              return (
                <li
                  key={p.id}
                  className="flex flex-col rounded-2xl border border-border bg-card p-6"
                >
                  <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {p.description}
                  </p>
                  {p.date ? (
                    <p className="mt-3 font-mono text-xs text-muted-foreground">{p.date}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(activityCategories.length > 0
              ? activityCategories.map((c) => ({ id: c.id, label: c.label }))
              : ACTIVITY_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))
            ).map((c, i) => {
              const Icon = ACTIVITY_ICONS[i] ?? Wrench;
              return (
                <li
                  key={c.id}
                  className="flex flex-col rounded-2xl border border-border bg-card p-6"
                >
                  <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{c.label}</h3>
                  <PendingText className="mt-4" label="Belum ada jadwal">
                    Kegiatan yang sudah diterbitkan pengurus CCS akan tampil di sini.
                  </PendingText>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-8">
          <Button asChild variant="outline" size="lg">
            <Link to="/programs">
              Lihat Program & Kegiatan <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Section>

      {/* 5. About */}
      <Section id="tentang" tone="muted">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-start">
          <div>
            <SectionHeading
              eyebrow={docText(home, "about.eyebrow", "Tentang CCS")}
              title={docText(home, "about.heading", fullName)}
            >
              <p className="mt-4 leading-relaxed text-muted-foreground">
                {docText(
                  home,
                  "about.description",
                  `CCS adalah klub komputer di ${school} dengan dua bidang utama: Coding dan Graphic Design.`,
                )}
              </p>
            </SectionHeading>
            <Button asChild size="lg">
              <Link to="/about">
                {docText(home, "about.ctaLabel", "Selengkapnya tentang CCS")}{" "}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            {[
              {
                label: "Deskripsi",
                value: typeof about.identity === "string" ? about.identity : "",
              },
              { label: "Visi", value: typeof about.vision === "string" ? about.vision : "" },
              { label: "Misi", value: typeof about.mission === "string" ? about.mission : "" },
              {
                label: "Nilai",
                value: Array.isArray(about["values.items"])
                  ? (about["values.items"] as { name?: string }[])
                      .map((v) => v.name)
                      .filter(Boolean)
                      .join(", ")
                  : "",
              },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-2xl border border-border bg-card p-5">
                <dt className="font-display text-lg font-semibold">{label}</dt>
                <dd className="mt-3">
                  {value ? (
                    <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                      {value}
                    </p>
                  ) : (
                    <PendingText>{label} resmi CCS belum diberikan.</PendingText>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      {/* 6. Join */}
      <Section id="gabung" tone="ink" className="relative overflow-hidden">
        <SectionHeading
          eyebrow={docText(home, "join.eyebrow", "Gabung CCS")}
          title={docText(home, "join.heading", "Kenapa bergabung dengan CCS?")}
          description={docText(
            home,
            "join.description",
            "Pendaftaran selalu terbuka untuk siswa yang ingin belajar dan berkarya.",
          )}
        />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b, i) => {
            const Icon = BENEFIT_ICONS[i] ?? Sparkles;
            return (
              <li key={b.title} className="rounded-2xl border border-border bg-ink-raised p-6">
                <Icon className="size-7 text-gold" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-semibold">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{b.text}</p>
              </li>
            );
          })}
        </ul>
        <div className="mt-9 flex flex-wrap gap-3">
          <JoinButton>
            {docText(home, "join.ctaLabel", "Daftar sekarang")} <ArrowRight aria-hidden="true" />
          </JoinButton>
          <Button asChild size="lg" variant="onInk">
            <Link to="/divisions" hash="kuis">
              {docText(home, "join.quizCtaLabel", "Coba kuis minat")}
            </Link>
          </Button>
        </div>
      </Section>
    </>
  );
}
