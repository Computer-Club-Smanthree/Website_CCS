import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DIVISIONS, type DivisionId } from "@/content/divisions";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { cn } from "@/lib/utils";

import { DivisionArt } from "./DivisionArt";
import { JoinButton } from "./JoinButton";
import { PendingText } from "./Placeholder";
import { Container, Section, SectionHeading } from "./Section";
import { Showcase } from "./Showcase";

function text(doc: Record<string, unknown> | undefined, key: string, fallback: string): string {
  const v = doc?.[key];
  return typeof v === "string" && v.trim() !== "" ? v : fallback;
}

export function DivisionDetail({ id }: { id: DivisionId }) {
  const { data: content } = usePublicContent();
  const division = DIVISIONS[id];
  const other = DIVISIONS[id === "coding" ? "graphic-design" : "coding"];
  const isCoding = id === "coding";
  const doc =
    (isCoding ? content?.documents.divisionCoding : content?.documents.divisionGraphicDesign) ?? {};
  const showcase = isCoding ? content?.showcase.coding : content?.showcase.graphicDesign;

  const name = text(doc, "name", division.name);
  const tagline = text(doc, "tagline", division.tagline);
  const intro = text(doc, "intro", division.intro);
  const shortName = division.shortName;

  usePageMetadata(doc, `${name} | CCS SMAN 3 Kotabumi`, intro);

  const focus = division.focusAreas.map((title, i) => ({
    title: text(doc, `focus.${i}.title`, title),
    description: text(doc, `focus.${i}.description`, ""),
    skills: text(doc, `focus.${i}.skills`, ""),
  }));

  const tools = division.tools.map((tool, i) => ({
    name: text(doc, `tool.${i}.name`, tool.name),
    description: text(doc, `tool.${i}.description`, ""),
    monogram: tool.monogram,
  }));

  const activities = division.activities
    .map((activity, i) => text(doc, `activity.${i}`, activity))
    .filter((a) => a.trim() !== "");
  const extraActivities = Object.keys(doc)
    .filter((k) => /^activity\.\d+$/.test(k) && !division.activities[Number(k.split(".")[1])])
    .sort()
    .map((k) => text(doc, k, ""))
    .filter((a) => a.trim() !== "");
  const allActivities = [...activities, ...extraActivities];

  return (
    <>
      <header
        className={cn(
          "relative overflow-hidden",
          isCoding ? "surface-ink" : "bg-gold-soft text-foreground",
        )}
      >
        {isCoding ? (
          <div className="bg-grid absolute inset-0 opacity-70" aria-hidden="true" />
        ) : (
          <>
            <div
              className="absolute -left-20 -top-24 size-72 rounded-full bg-gold"
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-10 right-1/3 size-24 rotate-12 rounded-2xl border-8 border-primary/20"
              aria-hidden="true"
            />
          </>
        )}
        <Container className="relative grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <Link
              to="/divisions"
              className="inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" /> Semua divisi
            </Link>
            <p
              className={cn(
                "mt-6 text-xs font-semibold uppercase tracking-[0.18em]",
                isCoding ? "font-mono text-gold" : "font-display text-primary",
              )}
            >
              {isCoding ? "> divisi / coding" : "Divisi — Graphic Design"}
            </p>
            <h1
              className={cn(
                "mt-3 text-4xl font-bold text-balance sm:text-5xl lg:text-6xl",
                isCoding && "font-mono tracking-tight",
              )}
            >
              {name}
            </h1>
            <p className={cn("mt-3 text-sm font-medium", isCoding ? "text-gold" : "text-primary")}>
              {tagline}
            </p>
            <p
              className={cn(
                "mt-5 max-w-xl text-base leading-relaxed sm:text-lg",
                isCoding ? "text-ink-muted" : "text-foreground/80",
              )}
            >
              {intro}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <JoinButton
                choice={id}
                variant={isCoding ? "gold" : "default"}
                className="h-auto min-h-11 max-w-full whitespace-normal py-2 text-left"
              >
                {text(doc, "join.ctaLabel", `Gabung CCS · minat ${shortName}`)}{" "}
                <ArrowRight aria-hidden="true" />
              </JoinButton>
              <Button asChild size="lg" variant={isCoding ? "onInk" : "outline"}>
                <a href="#fokus">Lihat fokus divisi</a>
              </Button>
            </div>
            <p className={cn("mt-3 text-xs", isCoding ? "text-ink-muted" : "text-foreground/70")}>
              Anggota CCS belajar di Coding dan Graphic Design. Tombol ini hanya mengisi minat
              utama.
            </p>
          </div>
          <DivisionArt division={id} className="mx-auto w-full max-w-sm" />
        </Container>
      </header>

      <Section id="fokus">
        <SectionHeading
          eyebrow={text(doc, "focus.eyebrow", "Focus Areas & Skills")}
          title={text(doc, "focus.heading", "Area fokus divisi")}
          description={text(
            doc,
            "focus.description",
            "Tiga area yang menjadi arah belajar divisi ini.",
          )}
        />
        <ol className="grid gap-5 md:grid-cols-3">
          {focus.map((area, i) => (
            <li
              key={area.title}
              className="flex flex-col rounded-2xl border border-border bg-card p-6"
            >
              <span
                className={cn(
                  "flex size-11 items-center justify-center text-sm font-bold",
                  isCoding
                    ? "rounded-lg bg-ink font-mono text-gold"
                    : "rounded-full bg-gold font-display text-gold-foreground",
                )}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-xl font-semibold">{area.title}</h3>
              {area.description ? (
                <p className="mt-3 leading-relaxed text-muted-foreground">{area.description}</p>
              ) : null}
              {area.skills ? (
                <p className="mt-2 text-sm text-muted-foreground">{area.skills}</p>
              ) : !area.description ? (
                <PendingText className="mt-4">
                  Penjelasan resmi dan contoh skill untuk area ini belum diberikan oleh CCS.
                </PendingText>
              ) : null}
            </li>
          ))}
        </ol>
      </Section>

      <Section id="tools" tone="muted">
        <SectionHeading
          eyebrow={text(doc, "tools.eyebrow", "Tools & Software")}
          title={text(doc, "tools.heading", "Alat yang diperkenalkan")}
          description={text(
            doc,
            "tools.description",
            "Alat dan perangkat lunak yang diperkenalkan di divisi ini.",
          )}
        />
        <ul className={cn("grid gap-5", tools.length > 1 ? "sm:grid-cols-3" : "max-w-sm")}>
          {tools.map((tool) => (
            <li
              key={tool.name}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5"
            >
              <span
                role="img"
                aria-label={`Logo ${tool.name}`}
                className="flex size-16 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-primary/40 bg-secondary font-mono text-lg font-bold text-primary"
              >
                {tool.monogram}
              </span>
              <span>
                <span className="block font-display text-lg font-semibold">{tool.name}</span>
                {tool.description ? (
                  <span className="block text-sm text-muted-foreground">{tool.description}</span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="kegiatan">
        <SectionHeading
          eyebrow={text(doc, "activities.eyebrow", "Activities & Learning Process")}
          title={text(doc, "activities.heading", "Gambaran kegiatan dan proses belajar")}
          description={text(
            doc,
            "activities.description",
            "Bentuk kegiatan yang akan diperkenalkan dalam profil divisi ini.",
          )}
        />
        <ol className="grid gap-4 sm:grid-cols-2">
          {allActivities.map((activity, i) => (
            <li
              key={`${i}-${activity}`}
              className={cn(
                "flex items-start gap-4 rounded-2xl border border-border bg-card p-5",
                i === allActivities.length - 1 && i % 2 === 0 && "sm:col-span-2",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 text-sm font-bold text-primary",
                  isCoding ? "font-mono" : "font-display",
                )}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-medium leading-relaxed">{activity}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="karya" tone="muted">
        <SectionHeading
          eyebrow={text(doc, "showcase.eyebrow", "Projects & Work Showcase")}
          title={text(doc, "showcase.heading", `Karya ${shortName}`)}
          description={text(
            doc,
            "showcase.description",
            "Satu karya unggulan dan beberapa karya pendukung terbaru. Hanya karya yang sudah selesai yang ditampilkan.",
          )}
        />
        <Showcase
          division={id}
          featured={showcase?.featured ?? null}
          supporting={showcase?.supporting ?? []}
          mediaUrl={(id) => content?.media.find((m) => m.id === id)?.url ?? ""}
        />
      </Section>

      <Section id="gabung">
        <div
          className={cn(
            "rounded-3xl p-8 sm:p-12",
            isCoding ? "surface-ink" : "bg-gold text-gold-foreground",
          )}
        >
          <p
            className={cn(
              "font-mono text-xs font-semibold uppercase tracking-[0.18em]",
              isCoding ? "text-gold" : "text-gold-foreground",
            )}
          >
            Always Open Recruitment
          </p>
          <h2 className="mt-3 max-w-xl text-3xl font-bold text-balance sm:text-4xl">
            {text(doc, "join.heading", `Tertarik dengan ${shortName}? Pendaftaran selalu terbuka.`)}
          </h2>
          <p
            className={cn(
              "mt-4 max-w-xl leading-relaxed",
              isCoding ? "text-ink-muted" : "text-gold-foreground/85",
            )}
          >
            {text(
              doc,
              "join.text",
              `Formulir akan terisi dengan minat utama ${name}. Kamu tetap bisa mengubahnya, dan keanggotaan CCS selalu mencakup Coding dan Graphic Design.`,
            )}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <JoinButton
              choice={id}
              variant={isCoding ? "gold" : "default"}
              className="h-auto min-h-11 max-w-full whitespace-normal py-2 text-left"
            >
              {text(doc, "join.ctaLabel", `Gabung CCS · minat ${shortName}`)}{" "}
              <ArrowRight aria-hidden="true" />
            </JoinButton>
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <Link
            to="/divisions"
            className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:bg-accent"
          >
            <ArrowLeft className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <span className="block text-sm text-muted-foreground">Kembali ke</span>
              <span className="font-display text-lg font-semibold">Ringkasan Divisi</span>
            </span>
          </Link>
          <Link
            to={other.to}
            className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:bg-accent"
          >
            <span>
              <span className="block text-sm text-muted-foreground">Kenali juga</span>
              <span className="font-display text-lg font-semibold">{other.name}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-primary" aria-hidden="true" />
          </Link>
        </div>
      </Section>
    </>
  );
}
