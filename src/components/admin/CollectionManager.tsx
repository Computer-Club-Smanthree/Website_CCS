import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useCollection, useRemoveRecord, useSaveRecords } from "@/hooks/use-admin-data";
import type { FilterParam } from "@/lib/admin/filters";
import type { LooseFilters } from "@/lib/admin/route-helpers";
import type { AdminCollections, CollectionKey } from "@/lib/admin/types";

import { EmptyBox, Notice, QueryState } from "./ui";

export interface Option {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "multi" | "switch" | "date";
  options?: readonly Option[];
  required?: boolean;
  hint?: string;
}

export interface FilterDef<T> {
  param: Exclude<FilterParam, "q">;
  label: string;
  options: readonly Option[];
  match: (record: T, value: string) => boolean;
}

interface Props<K extends CollectionKey> {
  collection: K;
  /** Singular name used in buttons and messages, e.g. "Kegiatan". */
  noun: string;
  blank: () => AdminCollections[K];
  fields: readonly FieldDef[];
  title: (record: AdminCollections[K]) => string;
  meta?: (record: AdminCollections[K]) => ReactNode;
  filterDefs?: readonly FilterDef<AdminCollections[K]>[];
  /** Omit both to hide search and filters (small lists such as categories). */
  filters?: LooseFilters;
  onFilter?: (param: FilterParam, value: string | undefined) => void;
  validate?: (draft: AdminCollections[K], all: AdminCollections[K][]) => string | null;
  /** Other records that must change together with the draft (e.g. un-featuring the previous pick). */
  companions?: (all: AdminCollections[K][], draft: AdminCollections[K]) => AdminCollections[K][];
  notice?: ReactNode;
  toolbarExtra?: ReactNode;
  footer?: (records: AdminCollections[K][]) => ReactNode;
}

const ALL = "__all";
const NONE = "__none";
const read = (record: object, key: string): unknown => (record as Record<string, unknown>)[key];

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const id = `field-${field.key}`;
  const hintId = field.hint ? `${id}-hint` : undefined;
  const hint = field.hint ? (
    <p id={hintId} className="text-xs text-muted-foreground">
      {field.hint}
    </p>
  ) : null;
  const described = hintId ? { "aria-describedby": hintId } : {};

  if (field.type === "switch") {
    return (
      <div className="space-y-1.5 rounded-lg border border-border p-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Label htmlFor={id}>{field.label}</Label>
          <Switch id={id} checked={value === true} onCheckedChange={onChange} {...described} />
        </div>
        {hint}
      </div>
    );
  }
  if (field.type === "multi") {
    const list = Array.isArray(value) ? (value as string[]) : [];
    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{field.label}</legend>
        {(field.options ?? []).map((o) => (
          <div key={o.value} className="flex items-center gap-2">
            <Checkbox
              id={`${id}-${o.value}`}
              checked={list.includes(o.value)}
              onCheckedChange={(on) =>
                onChange(on === true ? [...list, o.value] : list.filter((v) => v !== o.value))
              }
            />
            <Label htmlFor={`${id}-${o.value}`} className="font-normal">
              {o.label}
            </Label>
          </div>
        ))}
        {hint}
      </fieldset>
    );
  }
  const text = typeof value === "string" ? value : "";
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {field.label}
        {field.required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {field.type === "textarea" ? (
        <Textarea
          id={id}
          rows={4}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          {...described}
        />
      ) : field.type === "select" ? (
        <Select
          value={text === "" ? NONE : text}
          onValueChange={(v) => onChange(v === NONE ? "" : v)}
        >
          <SelectTrigger id={id} {...described}>
            <SelectValue placeholder="Pilih…" />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((o) => (
              <SelectItem key={o.value} value={o.value === "" ? NONE : o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          id={id}
          type={field.type === "date" ? "date" : "text"}
          value={text}
          required={field.required === true}
          onChange={(e) => onChange(e.target.value)}
          {...described}
        />
      )}
      {hint}
    </div>
  );
}

function displayValue(field: FieldDef, value: unknown): string {
  if (field.type === "switch") return value === true ? "Ya" : "Tidak";
  const label = (v: string) => field.options?.find((o) => o.value === v)?.label ?? v;
  if (Array.isArray(value)) return value.map((v) => label(String(v))).join(", ");
  return typeof value === "string" && value !== "" ? label(value) : "";
}

function RecordPreview({ fields, draft }: { fields: readonly FieldDef[]; draft: object }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Pratinjau isi data — bukan tampilan halaman publik, dan tidak ada yang diterbitkan dari
        sini.
      </p>
      <dl className="divide-y divide-border rounded-lg border border-border">
        {fields.map((f) => {
          const shown = displayValue(f, read(draft, f.key));
          return (
            <div key={f.key} className="grid gap-1 p-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {f.label}
              </dt>
              <dd className="whitespace-pre-wrap break-words text-sm">
                {shown || <span className="italic text-muted-foreground">Belum diisi</span>}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/** List + search/filter + create/edit/preview/delete for one admin collection. Changes persist on the server. */
export function CollectionManager<K extends CollectionKey>({
  collection,
  noun,
  blank,
  fields,
  title,
  meta,
  filterDefs = [],
  filters,
  onFilter,
  validate,
  companions,
  notice,
  toolbarExtra,
  footer,
}: Props<K>) {
  type T = AdminCollections[K];
  const query = useCollection(collection);
  const save = useSaveRecords(collection);
  const remove = useRemoveRecord(collection);
  const [draft, setDraft] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<T | null>(null);

  const openEditor = (record: T) => {
    setError(null);
    setDraft(record);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const all = query.data ?? [];
    const missing = fields.find(
      (f) => f.required && String(read(draft, f.key) ?? "").trim() === "",
    );
    const problem = missing ? `${missing.label} wajib diisi.` : (validate?.(draft, all) ?? null);
    if (problem) {
      setError(problem);
      return;
    }
    save.mutate(
      {
        records: [...(companions?.(all, draft) ?? []), draft],
        message: `${noun} ${draft.id === "" ? "ditambahkan" : "diperbarui"}.`,
      },
      { onSuccess: () => setDraft(null) },
    );
  };

  const q = (filters?.q ?? "").trim().toLowerCase();
  const visible = (all: T[]) =>
    all.filter(
      (r) =>
        (!q || title(r).toLowerCase().includes(q)) &&
        filterDefs.every((d) => {
          const v = filters?.[d.param];
          return !v || d.match(r, v);
        }),
    );
  const filtering = q !== "" || filterDefs.some((d) => Boolean(filters?.[d.param]));

  return (
    <div>
      {notice}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:flex-wrap">
        {onFilter ? (
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap">
            <div className="relative lg:max-w-xs lg:flex-1">
              <Label htmlFor={`${collection}-q`} className="sr-only">
                Cari {noun.toLowerCase()}
              </Label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                id={`${collection}-q`}
                type="search"
                className="pl-9"
                placeholder={`Cari ${noun.toLowerCase()}…`}
                value={filters?.q ?? ""}
                onChange={(e) => onFilter("q", e.target.value || undefined)}
              />
            </div>
            {filterDefs.map((d) => (
              <Select
                key={d.param}
                value={filters?.[d.param] || ALL}
                onValueChange={(v) => onFilter(d.param, v === ALL ? undefined : v)}
              >
                <SelectTrigger aria-label={d.label} className="lg:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{d.label}: semua</SelectItem>
                  {d.options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}
          </div>
        ) : (
          <div className="flex-1" />
        )}
        <div className="flex flex-wrap gap-2">
          {toolbarExtra}
          <Button onClick={() => openEditor(blank())} disabled={!query.isSuccess}>
            <Plus aria-hidden /> Tambah {noun.toLowerCase()}
          </Button>
        </div>
      </div>

      <QueryState query={query}>
        {(all) => {
          const rows = visible(all);
          if (all.length === 0) {
            return (
              <EmptyBox
                title={`Belum ada ${noun.toLowerCase()}`}
                text="Data yang ditambahkan di sini tersimpan di server. Draf tidak tampil di situs publik."
              />
            );
          }
          return (
            <>
              <p className="mb-2 text-xs text-muted-foreground" aria-live="polite">
                Menampilkan {rows.length} dari {all.length} data.
              </p>
              {rows.length === 0 ? (
                <EmptyBox
                  title="Tidak ada data yang cocok"
                  text="Ubah kata pencarian atau filter."
                  action={
                    filtering && onFilter ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          for (const p of ["q", "status", "divisi", "kategori"] as const)
                            if (filters?.[p]) onFilter(p, undefined);
                        }}
                      >
                        Hapus filter
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                  {rows.map((r) => (
                    <li
                      key={r.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 sm:p-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {title(r) || "(tanpa judul)"}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {meta?.(r)}
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button variant="outline" size="sm" onClick={() => openEditor(r)}>
                          <Pencil aria-hidden /> <span className="hidden sm:inline">Ubah</span>
                          <span className="sr-only sm:hidden">Ubah {title(r)}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Hapus ${title(r)}`}
                          onClick={() => setToDelete(r)}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {footer?.(all)}
            </>
          );
        }}
      </QueryState>

      <Sheet open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>
              {draft?.id === "" ? "Tambah" : "Ubah"} {noun.toLowerCase()}
            </SheetTitle>
            <SheetDescription>
              Perubahan disimpan ke server. Terbitkan record secara terpisah agar tampil di situs
              publik.
            </SheetDescription>
          </SheetHeader>
          {draft ? (
            <Tabs defaultValue="edit" className="mt-4">
              <TabsList>
                <TabsTrigger value="edit">Isi</TabsTrigger>
                <TabsTrigger value="preview">Pratinjau</TabsTrigger>
              </TabsList>
              <TabsContent value="edit">
                <form onSubmit={submit} className="space-y-4 pt-2" noValidate>
                  {fields.map((f) => (
                    <FieldInput
                      key={f.key}
                      field={f}
                      value={read(draft, f.key)}
                      onChange={(v) => {
                        setError(null);
                        setDraft({ ...draft, [f.key]: v } as T);
                      }}
                    />
                  ))}
                  {error ? (
                    <p
                      role="alert"
                      className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive"
                    >
                      {error}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                    <Button type="button" variant="outline" onClick={() => setDraft(null)}>
                      Batal
                    </Button>
                    <Button type="submit" disabled={save.isPending}>
                      {save.isPending ? "Memproses…" : "Simpan"}
                    </Button>
                  </div>
                </form>
              </TabsContent>
              <TabsContent value="preview" className="pt-2">
                <RecordPreview fields={fields} draft={draft} />
              </TabsContent>
            </Tabs>
          ) : null}
        </SheetContent>
      </Sheet>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus {noun.toLowerCase()} ini?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{toDelete ? title(toDelete) || "(tanpa judul)" : ""}&quot; akan dihapus dari
              data server.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toDelete) remove.mutate(toDelete.id);
                setToDelete(null);
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** Editable category list. Categories are provisional until CCS confirms them. */
export function CategoryManager({
  collection,
}: {
  collection: "programCategories" | "newsCategories" | "galleryCategories";
}) {
  return (
    <CollectionManager
      collection={collection}
      noun="Kategori"
      blank={() => ({ id: "", demo: false, updatedAt: "", label: "" })}
      fields={[{ key: "label", label: "Nama kategori", type: "text", required: true }]}
      title={(c) => c.label}
    />
  );
}

/** Category options for selects and filters, read from the active data source. */
export function useCategoryOptions(
  collection: "programCategories" | "newsCategories" | "galleryCategories",
): Option[] {
  return (useCollection(collection).data ?? []).map((c) => ({ value: c.id, label: c.label }));
}
