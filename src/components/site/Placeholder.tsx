import { Clock, ImageIcon, Inbox, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

import { mediaObjectStyle, type MediaFit } from "@/lib/media-display";
import { cn } from "@/lib/utils";

/** Marks anything that is not official CCS content yet. */
export function TempBadge({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm bg-gold px-1.5 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-gold-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Stand-in for an image or video that has not been supplied. */
export function PlaceholderMedia({
  label,
  className,
  icon: Icon = ImageIcon,
}: {
  label: string;
  className?: string;
  icon?: LucideIcon;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "bg-stripes relative flex aspect-4/3 w-full flex-col items-center justify-center gap-2 border border-dashed border-current/25 bg-secondary/60 p-4 text-center text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-7 opacity-70" aria-hidden="true" />
      <span className="font-mono text-xs">{label}</span>
    </div>
  );
}

/**
 * Project image from the public media list. Falls back to the placeholder when the
 * project has no usable image or when the browser cannot load the file.
 */
export function ProjectImage({
  src,
  alt,
  label,
  className,
  fit,
  posX,
  posY,
}: {
  src?: string;
  alt?: string;
  label: string;
  className?: string;
  /** How the image fills the frame; stored per content entry. */
  fit?: MediaFit | string | undefined;
  posX?: number | undefined;
  posY?: number | undefined;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src) && failedSrc === src;

  if (!src || failed) {
    return <PlaceholderMedia label={label} {...(className ? { className } : {})} />;
  }

  return (
    <img
      src={src}
      alt={alt && alt.trim() !== "" ? alt : label}
      className={cn("w-full bg-muted", className)}
      style={mediaObjectStyle(fit, posX, posY)}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  );
}

/** Text block for copy that is waiting on official CCS material. */
export function PendingText({
  children,
  label = "Menunggu materi resmi",
  className,
}: {
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-stripes rounded-xl border border-dashed border-current/30 p-4 text-sm leading-relaxed",
        className,
      )}
    >
      <TempBadge>
        <Clock className="size-3" aria-hidden="true" />
        {label}
      </TempBadge>
      <p className="mt-2 text-muted-foreground">{children}</p>
    </div>
  );
}

/** Notes for the Product Owner / reviewers, not for visitors of the final site. */
export function PrototypeNote({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <aside
      className={cn(
        "rounded-xl border-l-4 border-gold bg-gold-soft px-4 py-3 text-sm leading-relaxed text-gold-foreground",
        className,
      )}
    >
      <p>{children}</p>
    </aside>
  );
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  children,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}
