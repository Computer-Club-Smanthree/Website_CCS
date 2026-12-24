import { Maximize2 } from "lucide-react";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { PlaceholderMedia, ProjectImage } from "./Placeholder";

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
  mediaUrl,
  mediaAlt,
  allowFullscreen = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: string;
  title: string;
  fields: readonly DetailField[];
  /** Public media URL for the item image (empty/undefined shows the placeholder). */
  mediaUrl?: string | undefined;
  mediaAlt?: string | undefined;
  /** Fullscreen image viewer; enabled on Karya & Proyek only. */
  allowFullscreen?: boolean;
}) {
  const [fullscreen, setFullscreen] = useState(false);
  const alt = mediaAlt && mediaAlt.trim() !== "" ? mediaAlt : title;
  const hasImage = Boolean(mediaUrl);

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) setFullscreen(false);
          onOpenChange(next);
        }}
      >
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto p-4 sm:w-full sm:max-w-xl sm:p-6">
          <DialogHeader className="pr-12 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-primary">
                {kind}
              </span>
            </div>
            <DialogTitle className="text-2xl">{title}</DialogTitle>
            <DialogDescription>
              Detail item. Data CCS akan mengisi kolom di bawah.
            </DialogDescription>
          </DialogHeader>
          {hasImage && mediaUrl ? (
            <div className="relative">
              <ProjectImage
                src={mediaUrl}
                alt={alt}
                label="Media / dokumentasi"
                fit="contain"
                posX={50}
                posY={50}
                className="aspect-video rounded-xl border border-border"
              />
              {allowFullscreen ? (
                <button
                  type="button"
                  onClick={() => setFullscreen(true)}
                  className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-sm font-semibold text-foreground ring-1 ring-border hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring sm:absolute sm:bottom-3 sm:right-3 sm:mt-0 sm:w-auto sm:bg-background/90 sm:shadow-sm sm:hover:bg-background"
                >
                  <Maximize2 className="size-4" aria-hidden="true" />
                  Perbesar gambar
                </button>
              ) : null}
            </div>
          ) : (
            <PlaceholderMedia label="Media / dokumentasi" className="aspect-video rounded-xl" />
          )}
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

      {allowFullscreen && mediaUrl ? (
        <Dialog open={fullscreen} onOpenChange={setFullscreen}>
          <DialogContent className="flex h-[100dvh] w-screen max-w-none items-center justify-center overflow-hidden rounded-none border-0 bg-black/95 p-3 sm:rounded-none sm:p-4 [&>button]:text-white [&>button]:opacity-90 [&>button]:hover:bg-white/15">
            <DialogTitle className="sr-only">{title}</DialogTitle>
            <DialogDescription className="sr-only">
              Tampilan fullscreen gambar proyek, ditampilkan utuh.
            </DialogDescription>
            <ProjectImage
              src={mediaUrl}
              alt={alt}
              label={title}
              fit="contain"
              posX={50}
              posY={50}
              className="h-full w-full rounded-lg border-0 bg-black/95 object-contain [&>span]:text-white"
            />
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}
