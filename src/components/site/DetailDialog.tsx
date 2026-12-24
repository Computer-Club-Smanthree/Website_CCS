import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { PlaceholderMedia } from "./Placeholder";

export interface DetailField {
  label: string;
  value?: string;
}

/** Detail view for an activity, project, article or gallery slot. Shows the fields the real item will carry. */
export function DetailDialog({
  open,
  onOpenChange,
  kind,
  title,
  fields,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: string;
  title: string;
  fields: readonly DetailField[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-primary">{kind}</span>
          </div>
          <DialogTitle className="text-2xl">{title}</DialogTitle>
          <DialogDescription>Detail item. Data CCS akan mengisi kolom di bawah.</DialogDescription>
        </DialogHeader>
        <PlaceholderMedia label="Media / dokumentasi" className="aspect-video rounded-xl" />
        <dl className="divide-y divide-border rounded-xl border border-border">
          {fields.map((f) => (
            <div
              key={f.label}
              className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-4 py-2.5 text-sm"
            >
              <dt className="font-medium">{f.label}</dt>
              <dd className="text-muted-foreground">{f.value ?? "Menunggu data resmi"}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
