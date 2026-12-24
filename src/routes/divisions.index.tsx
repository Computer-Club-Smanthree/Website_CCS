import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Compass, Sparkles } from "lucide-react";

import { DivisionArt } from "@/components/site/DivisionArt";
import { JoinButton } from "@/components/site/JoinButton";
import { PendingText } from "@/components/site/Placeholder";
import { Quiz } from "@/components/site/Quiz";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import { SlotCard } from "@/components/site/SlotCard";
import { Button } from "@/components/ui/button";
import { DIVISION_LIST } from "@/content/divisions";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/divisions/")({
  head: () =>
    pageHead(
      "Divisi",
      "Kenali dua divisi CCS — Coding dan Graphic Design — lalu coba kuis minat untuk menemukan yang cocok.",
    ),
  component: DivisionsPage,
});

function DivisionsPage() {
  const { data: content } = usePublicContent();
  const doc = content?.documents.divisions ?? {};
  const codingDoc = content?.documents.divisionCoding ?? {};
  const designDoc = content?.documents.divisionGraphicDesign ?? {};
  const divisionDocs = { coding: codingDoc, "graphic-design": designDoc } as const;

  usePageMetadata(
    doc,
    "Divisi | CCS SMAN 3 Kotabumi",
    "Kenali dua divisi CCS — Coding dan Graphic Design — lalu coba kuis minat untuk menemukan yang cocok.",
  );

  return (
    <>
      <PageHero
        eyebrow={docText(doc, "hero.eyebrow", "Divisi")}
        title={docText(doc, "hero.title", "Coding dan Graphic Design: dua bidang utama CCS")}
        description={docText(
          doc,
          "hero.description",
          "Setiap divisi punya fokus dan karakter sendiri. Kenali keduanya, lalu temukan minat utama yang paling cocok untukmu.",
        )}
      >
        <Button asChild size="lg" variant="gold">
          <a href="#kuis">{docText(doc, "hero.ctaQuiz", "Temukan minatmu")}</a>
        </Button>
        <Button asChild size="lg" variant="onInk">
          <a href="#gabung">{docText(doc, "hero.ctaJoin", "Daftar ke CCS")}</a>
        </Button>
      </PageHero>

      <Section id="kartu-divisi">
        <SectionHeading
          eyebrow={docText(doc, "cards.eyebrow", "Kartu divisi")}
          title={docText(doc, "cards.heading", "Kenali kedua divisi")}
          description={docText(
            doc,
            "cards.description",
            "Dua divisi yang menjadi tempat belajar dan berkarya semua anggota CCS.",
          )}
        />
        <div className="grid gap-6 md:grid-cols-2">
          {DIVISION_LIST.map((d) => (
            <article
              key={d.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card"
            >
              <div className={d.id === "coding" ? "bg-ink p-6" : "bg-gold-soft p-6"}>
                <DivisionArt division={d.id} className="mx-auto max-w-xs" />
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  {docText(divisionDocs[d.id], "tagline", d.tagline)}
                </p>
                <h3 className="mt-2 text-2xl font-bold">{d.name}</h3>
                <p className="mt-3 flex-1 leading-relaxed text-muted-foreground">
                  {docText(
                    doc,
                    `cards.${d.id}.intro`,
                    docText(divisionDocs[d.id], "intro", d.intro),
                  )}
                </p>
                <div className="mt-6">
                  <Button asChild size="lg">
                    <Link to={d.to}>
                      {docText(doc, `cards.${d.id}.ctaLabel`, `Buka ${d.name}`)}{" "}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section id="skill" tone="muted">
        <SectionHeading
          eyebrow={docText(doc, "skills.eyebrow", "Key Skills Highlights")}
          title={docText(doc, "skills.heading", "Sorotan area fokus")}
          description={docText(doc, "skills.description", "Area fokus tiap divisi.")}
        />
        <div className="grid gap-8 md:grid-cols-2">
          {DIVISION_LIST.map((d) => (
            <div key={d.id}>
              <h3 className="font-display text-xl font-semibold">{d.name}</h3>
              <ul className="mt-4 space-y-3">
                {d.focusAreas.map((f, i) => {
                  const desc = docText(divisionDocs[d.id], `focus.${i}.description`, "");
                  return (
                    <li key={f} className="rounded-2xl border border-border bg-card p-5">
                      <h4 className="font-display text-lg font-semibold">
                        {docText(divisionDocs[d.id], `focus.${i}.title`, f)}
                      </h4>
                      {desc ? (
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{desc}</p>
                      ) : (
                        <PendingText className="mt-3">
                          Penjelasan dan contoh skill resmi belum diberikan.
                        </PendingText>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section id="pratinjau-karya">
        <SectionHeading
          eyebrow={docText(doc, "workPreview.eyebrow", "Pratinjau karya")}
          title={docText(doc, "workPreview.heading", "Karya dari kedua divisi")}
          description={docText(
            doc,
            "workPreview.description",
            "Karya asli anggota akan tampil di sini.",
          )}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          {DIVISION_LIST.map((d) => {
            const showcase =
              d.id === "coding" ? content?.showcase.coding : content?.showcase.graphicDesign;
            const pick = showcase?.featured ?? showcase?.supporting[0] ?? null;
            return (
              <div key={d.id} className="flex flex-col gap-3">
                {pick ? (
                  <SlotCard
                    title={pick.title}
                    meta={d.name}
                    description={pick.description}
                    mediaLabel={`Pratinjau karya ${d.shortName}`}
                  />
                ) : (
                  <SlotCard
                    title={`Karya ${d.shortName} belum tersedia`}
                    meta={d.name}
                    description="Karya yang sudah selesai dan diterbitkan akan tampil di sini."
                    mediaLabel={`Pratinjau karya ${d.shortName}`}
                  />
                )}
                <Link
                  to={d.to}
                  hash="karya"
                  className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Lihat showcase {d.shortName} <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            );
          })}
        </div>
      </Section>

      <Section id="kuis" tone="muted">
        <SectionHeading
          eyebrow={docText(doc, "quiz.eyebrow", "Find Your Interest")}
          title={docText(doc, "quiz.heading", "Temukan minatmu")}
          description={docText(
            doc,
            "quiz.intro",
            "Tiga pertanyaan singkat untuk membantu mengenali minatmu. Ini bukan tes dan tidak menentukan boleh-tidaknya kamu bergabung.",
          )}
          align="center"
        />
        <div className="mx-auto max-w-3xl">
          <Quiz />
        </div>
      </Section>

      <Section id="gabung">
        <SectionHeading
          eyebrow={docText(doc, "join.eyebrow", "Gabung CCS")}
          title={docText(doc, "join.heading", "Siap mulai menjelajah?")}
          description={docText(
            doc,
            "join.description",
            "Pendaftaran selalu terbuka. Kamu bisa memilih minat utama Coding atau Graphic Design; keanggotaan CCS selalu mencakup keduanya.",
          )}
        />
        <div className="grid gap-5 md:grid-cols-3">
          {DIVISION_LIST.map((d) => (
            <div key={d.id} className="flex flex-col rounded-2xl border border-border bg-card p-6">
              <h3 className="text-xl font-semibold">{d.name}</h3>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">
                {docText(divisionDocs[d.id], "tagline", d.tagline)}
              </p>
              <JoinButton choice={d.id} variant="default" className="mt-5 w-full">
                <Sparkles aria-hidden="true" /> Minat {d.shortName}
              </JoinButton>
            </div>
          ))}
          <div className="flex flex-col rounded-2xl bg-primary p-6 text-primary-foreground [--ring:var(--gold)]">
            <h3 className="text-xl font-semibold">Belum yakin?</h3>
            <p className="mt-2 flex-1 text-sm text-primary-foreground/85">
              Coba kuis minat atau langsung daftar tanpa memilih minat utama.
            </p>
            <Button asChild variant="gold" size="default" className="mt-5 min-h-11 w-full">
              <a href="#kuis">
                <Compass aria-hidden="true" /> Coba kuis minat
              </a>
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}
