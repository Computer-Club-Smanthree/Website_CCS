import { SITE } from "@/content/site";
import { cn } from "@/lib/utils";

/** Official CCS logo. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img
        src="/ccs-logo.jpg"
        alt={`Logo ${SITE.fullName}`}
        className="size-10 shrink-0 rounded-md object-contain"
      />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="font-display text-base font-bold">{SITE.shortName}</span>
        <span className="truncate text-[0.7rem] text-muted-foreground">{SITE.school}</span>
      </span>
    </span>
  );
}
