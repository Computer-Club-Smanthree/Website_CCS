import { createFileRoute } from "@tanstack/react-router";
import { Eye, Flag, Target } from "lucide-react";

import { JoinCta } from "@/components/site/JoinCta";
import { PendingText } from "@/components/site/Placeholder";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import { usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "Tentang CCS",
      "Profil CCS, Computer Club SMAN 3 Kotabumi: identitas, latar belakang, visi dan misi, nilai, serta tujuan.",
    ),
  component: AboutPage,
});

interface Item {
  name: string;
  description: string;
}

function text(doc: Record<string, unknown> | undefined, key: string, fallback = ""): string {
  const v = doc?.[key];
  return typeof v === "string" && v.trim() !== "" ? v : fallback;
}

function items(doc: Record<string, unknown> | undefined, key: string): Item[] {
  const raw = doc?.[key];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => {
      if (typeof r === "string") return { name: r, description: "" };
      if (r && typeof r === "object") {
        const o = r as Record<string, unknown>;
        return { name: String(o.name ?? o.title ?? ""), description: String(o.description ?? "") };
      }
      return { name: "", description: "" };
    })
    .filter((i) => i.name.trim() !== "" || i.description.trim() !== "");
}

function AboutPage() {
  const { data: content } = usePublicContent();
  const about = content?.documents.about ?? {};
  const settings = content?.documents.settings ?? {};
  const fullName = text(settings, "fullName", "Computer Club SMAN 3 Kotabumi");
  const school = text(settings, "school", "SMAN 3 Kotabumi");

  const values = items(about, "values.items");
  const objectives = items(about, "objectives.items");
  const vision = text(about, "vision");
  const mission = text(about, "mission");
  const goal = text(about, "goal");

  usePageMetadata(
    about,
    "Tentang CCS | CCS SMAN 3 Kotabumi",
    "Profil CCS, Computer Club SMAN 3 Kotabumi: identitas, latar belakang, visi dan misi, nilai, serta tujuan.",
  );

  return (
    <>
      <PageHero
        eyebrow={text(about, "hero.eyebrow", "Tentang CCS")}
        title={text(about, "hero.title", "Mengenal Computer Club SMAN 3 Kotabumi")}
        description={text(
          about,
          "hero.description",
          "Profil organisasi CCS: siapa kami, apa yang kami tuju, dan nilai yang kami pegang.",
        )}
      />

      <Section id="identitas">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <SectionHeading
            eyebrow={text(about, "identity.eyebrow", "Identitas")}
            title={text(about, "identity.heading", "Siapa CCS?")}
          />
          <div className="space-y-5">
            <p className="text-lg leading-relaxed">
              CCS ({fullName}) adalah klub komputer di {school} dengan dua divisi utama: Coding dan
              Graphic Design.
            </p>
            {text(about, "identity") ? (
              <p className="text-base leading-relaxed text-muted-foreground">
                {text(about, "identity")}
              </p>
            ) : (
              <PendingText>
                Teks identitas organisasi yang lengkap dan resmi belum diberikan oleh CCS.
              </PendingText>
            )}
          </div>
        </div>
      </Section>

      <Section id="latar-belakang" tone="muted">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <SectionHeading
            eyebrow={text(about, "background.eyebrow", "Latar belakang")}
            title={text(about, "background.heading", "Latar belakang CCS")}
          />
          {text(about, "background") ? (
            <p className="text-base leading-relaxed text-muted-foreground">
              {text(about, "background")}
            </p>
          ) : (
            <PendingText>Uraian latar belakang resmi CCS belum diberikan.</PendingText>
          )}
        </div>
      </Section>

      <Section id="visi-misi">
        <SectionHeading
          eyebrow={text(about, "visionMission.eyebrow", "Visi & Misi")}
          title={text(about, "visionMission.heading", "Visi dan misi")}
        />
        <div className="grid gap-6 md:grid-cols-2">
          {[
            { label: "Visi", body: vision, icon: Eye },
            { label: "Misi", body: mission, icon: Flag },
          ].map(({ label, body, icon: Icon }) => (
            <article key={label} className="rounded-3xl border border-border bg-card p-7 sm:p-9">
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-2xl font-bold">{label}</h3>
              {body ? (
                <p className="mt-4 whitespace-pre-wrap leading-relaxed text-muted-foreground">
                  {body}
                </p>
              ) : (
                <PendingText className="mt-4">{label} resmi CCS belum diberikan.</PendingText>
              )}
            </article>
          ))}
        </div>
      </Section>

      <Section id="nilai" tone="ink">
        <SectionHeading
          eyebrow={text(about, "values.eyebrow", "Nilai inti")}
          title={text(about, "values.heading", "Nilai yang dipegang CCS")}
        />
        {values.length === 0 ? (
          <div className="rounded-2xl border border-border bg-ink-raised p-6">
            <PendingText>Nama dan penjelasan nilai resmi belum diberikan.</PendingText>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-3">
            {values.map((v, i) => (
              <li
                key={`${i}-${v.name}`}
                className="rounded-2xl border border-border bg-ink-raised p-6"
              >
                <p className="font-mono text-sm font-semibold text-gold">{v.name}</p>
                {v.description ? (
                  <p className="mt-3 leading-relaxed text-ink-muted">{v.description}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="tujuan">
        <SectionHeading
          eyebrow={text(about, "objectives.eyebrow", "Tujuan & sasaran")}
          title={text(about, "objectives.heading", "Tujuan dan sasaran")}
        />
        <div className="rounded-3xl border border-border bg-card p-7 sm:p-9">
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-xl bg-gold text-gold-foreground">
              <Target className="size-6" aria-hidden="true" />
            </span>
            <h3 className="text-2xl font-bold">{text(about, "goal.heading", "Tujuan utama")}</h3>
          </div>
          {goal ? (
            <p className="mt-5 whitespace-pre-wrap leading-relaxed text-muted-foreground">{goal}</p>
          ) : (
            <PendingText className="mt-5">Tujuan utama resmi CCS belum diberikan.</PendingText>
          )}
          <h4 className="mt-8 font-display text-lg font-semibold">
            {text(about, "objectives.subtitle", "Sasaran pendukung")}
          </h4>
          {objectives.length === 0 ? (
            <PendingText className="mt-4">Sasaran resmi belum diberikan.</PendingText>
          ) : (
            <ol className="mt-4 grid gap-4 sm:grid-cols-3">
              {objectives.map((o, i) => (
                <li
                  key={`${i}-${o.name}`}
                  className="rounded-2xl border border-border bg-background p-5"
                >
                  <p className="font-semibold">{o.name}</p>
                  {o.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {o.description}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      </Section>

      <JoinCta
        eyebrow={text(about, "join.eyebrow", "Rekrutmen · Always Open")}
        title={text(about, "join.heading", "Pendaftaran CCS selalu terbuka")}
        text={text(
          about,
          "join.description",
          "Tertarik bergabung dengan CCS? Isi formulir pendaftaran dan pengurus CCS akan membantu langkah berikutnya.",
        )}
        buttonLabel={text(about, "join.ctaLabel", "Gabung CCS")}
      />
    </>
  );
}
