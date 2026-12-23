import type { DivisionId } from "@/content/divisions";
import { cn } from "@/lib/utils";

/** Decorative, abstract artwork that gives each division its own character. */
export function DivisionArt({ division, className }: { division: DivisionId; className?: string }) {
  if (division === "coding") {
    const rows = [
      ["w-10 bg-gold", "w-24 bg-ink-foreground/70"],
      ["w-6 bg-transparent", "w-16 bg-primary-glow", "w-12 bg-ink-foreground/40"],
      ["w-6 bg-transparent", "w-28 bg-ink-foreground/70"],
      ["w-12 bg-gold", "w-10 bg-primary-glow"],
      ["w-6 bg-transparent", "w-20 bg-ink-foreground/40", "w-8 bg-gold"],
      ["w-16 bg-ink-foreground/70"],
    ];
    return (
      <div
        aria-hidden="true"
        className={cn(
          "overflow-hidden rounded-2xl border border-ink-foreground/15 bg-ink text-ink-foreground shadow-lift",
          className,
        )}
      >
        <div className="flex items-center gap-1.5 border-b border-ink-foreground/15 bg-ink-raised px-4 py-3">
          <span className="size-2.5 rounded-full bg-gold" />
          <span className="size-2.5 rounded-full bg-ink-foreground/40" />
          <span className="size-2.5 rounded-full bg-ink-foreground/40" />
          <span className="ml-3 font-mono text-[0.7rem] text-ink-muted">coding.division</span>
        </div>
        <div className="space-y-3 p-5">
          {rows.map((row, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-4 font-mono text-[0.65rem] text-ink-muted/70">{i + 1}</span>
              {row.map((bar, j) => (
                <span key={j} className={cn("h-2.5 rounded-full", bar)} />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative aspect-4/3 overflow-hidden rounded-2xl border border-gold-foreground/10 bg-gold-soft shadow-lift",
        className,
      )}
    >
      <span className="absolute -left-6 -top-6 size-32 rounded-full bg-gold" />
      <span className="absolute bottom-0 right-0 size-28 rounded-tl-full bg-primary" />
      <span className="absolute bottom-6 left-8 size-14 rotate-12 rounded-lg border-4 border-foreground" />
      <span className="absolute right-8 top-6 font-display text-6xl font-bold leading-none text-foreground">
        Aa
      </span>
      <span className="absolute left-1/2 top-1/2 h-1 w-24 -translate-x-1/2 bg-foreground" />
    </div>
  );
}
