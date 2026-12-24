import type { DivisionId } from "@/content/divisions";

import { EmptyState, ProjectImage } from "./Placeholder";
import { SlotCard } from "./SlotCard";

export interface ShowcaseItem {
  id: string;
  title: string;
  description: string;
  /** Media Library asset id for the project image (empty when none is linked). */
  media: string;
  mediaFit?: string | undefined;
  mediaPosX?: number | undefined;
  mediaPosY?: number | undefined;
}

/** Featured project + supporting works for one division (completed, published works only). */
export function Showcase({
  division,
  featured,
  supporting,
  mediaUrl = () => "",
}: {
  division: DivisionId;
  featured: ShowcaseItem | null;
  supporting: ShowcaseItem[];
  /** Resolves a public media id to its URL; unknown ids return "". */
  mediaUrl?: (id: string) => string;
}) {
  const name = division === "coding" ? "Coding" : "Graphic Design";

  if (!featured && supporting.length === 0) {
    return (
      <EmptyState
        title="Belum ada karya untuk ditampilkan"
        description={`Karya ${name} yang sudah selesai dan diterbitkan akan muncul di sini.`}
      />
    );
  }

  return (
    <div className="space-y-6">
      {featured ? (
        <article className="grid overflow-hidden rounded-3xl border border-border bg-card md:grid-cols-2">
          <ProjectImage
            src={mediaUrl(featured.media)}
            alt={featured.title}
            label={`Gambar karya unggulan ${name}`}
            fit={featured.mediaFit}
            posX={featured.mediaPosX}
            posY={featured.mediaPosY}
            className="aspect-video w-full border-0 md:aspect-auto md:h-full md:min-h-56"
          />
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              Karya unggulan
            </span>
            <h3 className="mt-3 text-2xl font-bold sm:text-3xl">{featured.title}</h3>
            <p className="mt-3 leading-relaxed text-muted-foreground">{featured.description}</p>
            <p className="mt-4 text-sm text-muted-foreground">
              Karya unggulan dipilih langsung oleh pengelola CCS.
            </p>
          </div>
        </article>
      ) : null}
      {supporting.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {supporting.map((w) => (
            <SlotCard
              key={w.id}
              title={w.title}
              meta="Karya pendukung"
              description={w.description}
              mediaLabel="Thumbnail karya"
              mediaUrl={mediaUrl(w.media)}
              mediaAlt={w.title}
              mediaFit={w.mediaFit}
              mediaPosX={w.mediaPosX}
              mediaPosY={w.mediaPosY}
              headingLevel="h4"
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
