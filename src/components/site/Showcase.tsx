import type { DivisionId } from "@/content/divisions";

import { EmptyState, PlaceholderMedia } from "./Placeholder";
import { SlotCard } from "./SlotCard";

export interface ShowcaseItem {
  id: string;
  title: string;
  description: string;
  media: string;
}

/** Featured project + supporting works for one division (completed, published works only). */
export function Showcase({
  division,
  featured,
  supporting,
}: {
  division: DivisionId;
  featured: ShowcaseItem | null;
  supporting: ShowcaseItem[];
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
          <PlaceholderMedia
            label={`Gambar karya unggulan ${name}`}
            className="h-full min-h-56 border-0"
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
              headingLevel="h4"
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
