import { cn } from "@/lib/utils";

/** Category filter. `active` undefined means "all". */
export function FilterChips({
  label,
  items,
  active,
  onSelect,
}: {
  label: string;
  items: readonly { id: string; label: string }[];
  active: string | undefined;
  onSelect: (id: string | undefined) => void;
}) {
  const all = [{ id: undefined as string | undefined, label: "Semua" }, ...items];
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {all.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id ?? "semua"}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(item.id)}
            className={cn(
              "inline-flex min-h-11 items-center justify-center rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              isActive
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
