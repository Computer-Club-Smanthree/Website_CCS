import type { UseQueryResult } from "@tanstack/react-query";
import { AlertTriangle, Inbox, Info } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PUBLISH_STATES, labelOf } from "@/lib/admin/labels";
import { cn } from "@/lib/utils";

const TONES = {
  demo: "bg-gold text-gold-foreground",
  neutral: "bg-muted text-muted-foreground",
  good: "bg-primary/10 text-primary",
  warn: "bg-destructive/10 text-destructive",
} as const;

export function Tag({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Marks where a record came from: seeded demo data, or data saved on the server. */
export function OriginTag({ demo }: { demo: boolean }) {
  return <Tag tone="demo">{demo ? "Demo" : "Tersimpan di server"}</Tag>;
}

export function PublishTag({ state }: { state: string }) {
  return (
    <Tag tone={state === "published" ? "good" : "neutral"}>{labelOf(PUBLISH_STATES, state)}</Tag>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warn";
  title?: string;
  children: ReactNode;
}) {
  const Icon = tone === "warn" ? AlertTriangle : Info;
  return (
    <div
      role="note"
      className={cn(
        "mb-5 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border p-3 text-sm",
        tone === "warn"
          ? "border-gold bg-gold-soft text-gold-foreground"
          : "border-border bg-secondary text-secondary-foreground",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function EmptyBox({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-input bg-card px-6 py-10 text-center">
      <Inbox className="size-8 text-muted-foreground" aria-hidden />
      <p className="mt-3 font-semibold text-foreground">{title}</p>
      {text ? <p className="mt-1 max-w-md text-sm text-muted-foreground">{text}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function LoadingBox() {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">Memuat data…</span>
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-14 w-full" />
    </div>
  );
}

export function ErrorBox({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-lg border border-destructive/40 bg-destructive/5 px-6 py-10 text-center"
    >
      <AlertTriangle className="size-8 text-destructive" aria-hidden />
      <p className="mt-3 font-semibold text-foreground">Data gagal dimuat</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        Terjadi kesalahan saat memuat data dari server. Coba lagi beberapa saat lagi.
      </p>
      <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}

/** Loading, error and data states of one admin query. */
export function QueryState<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <LoadingBox />;
  if (query.isError) return <ErrorBox onRetry={() => void query.refetch()} />;
  return <>{children(query.data)}</>;
}
