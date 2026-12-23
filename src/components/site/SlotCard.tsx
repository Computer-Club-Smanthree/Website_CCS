import { ArrowUpRight, type LucideIcon } from "lucide-react";

import { PlaceholderMedia } from "./Placeholder";

/** Card for a placeholder item (work, activity, article, media). */
export function SlotCard({
  title,
  meta,
  description,
  mediaLabel,
  mediaIcon,
  onOpen,
  headingLevel: Heading = "h3",
}: {
  title: string;
  meta?: string;
  description?: string;
  mediaLabel: string;
  mediaIcon?: LucideIcon;
  onOpen?: () => void;
  headingLevel?: "h3" | "h4";
}) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-lift">
      <PlaceholderMedia
        label={mediaLabel}
        className="border-0 border-b"
        {...(mediaIcon ? { icon: mediaIcon } : {})}
      />
      <div className="flex flex-1 flex-col p-5">
        {meta ? (
          <p className="mb-1.5 font-mono text-[0.7rem] font-medium uppercase tracking-wider text-primary">
            {meta}
          </p>
        ) : null}
        <Heading className="text-lg font-semibold">{title}</Heading>
        {description ? (
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="mt-4 inline-flex items-center gap-1 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Lihat detail
            <span className="sr-only">: {title}</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
