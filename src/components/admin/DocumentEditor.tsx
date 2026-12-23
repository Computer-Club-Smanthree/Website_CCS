import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useDocument, useDocumentStatus, useSaveDocument } from "@/hooks/use-admin-data";
import type { AdminDocument, DocumentEnvelope, DocumentKey } from "@/lib/admin/types";

import { PublishTag, QueryState, Tag } from "./ui";

export interface DocField {
  key: string;
  label: string;
  group: string;
  multiline?: boolean;
  hint?: string;
  format?: "url" | "email";
  /** "items" = repeatable list of { name, description } rows (e.g. Core Values). */
  type?: "text" | "textarea" | "items";
}

type ItemRow = { name: string; description: string };

function asText(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : "";
}

function asItems(value: unknown): ItemRow[] {
  if (!Array.isArray(value)) return [];
  return value.map((r) => {
    const o = (r ?? {}) as Record<string, unknown>;
    return { name: asText(o.name ?? o.title), description: asText(o.description ?? o.text) };
  });
}

function problemOf(fields: readonly DocField[], doc: AdminDocument): string | null {
  for (const f of fields) {
    if (f.type === "items") continue;
    const v = asText(doc[f.key]).trim();
    if (!v) continue;
    if (f.format === "url" && !/^https?:\/\/\S+$/.test(v))
      return `${f.label}: gunakan alamat lengkap yang diawali https://`;
    if (f.format === "email" && !/^\S+@\S+\.\S+$/.test(v))
      return `${f.label}: format email tidak valid.`;
  }
  return null;
}

function ItemsEditor({
  field,
  value,
  onChange,
}: {
  field: DocField;
  value: ItemRow[];
  onChange: (next: ItemRow[]) => void;
}) {
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    const a = next[i];
    const b = next[j];
    if (!a || !b) return;
    next[i] = b;
    next[j] = a;
    onChange(next);
  };
  const update = (i: number, patch: Partial<ItemRow>) =>
    onChange(value.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{field.label}</p>
      {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
      {value.length === 0 ? (
        <p className="text-xs italic text-muted-foreground">Belum ada item.</p>
      ) : null}
      <ul className="space-y-3">
        {value.map((row, i) => (
          <li key={i} className="rounded-lg border border-border bg-background p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted-foreground">Item {i + 1}</span>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Naikkan item ${i + 1}`}
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Turunkan item ${i + 1}`}
                  onClick={() => move(i, 1)}
                  disabled={i === value.length - 1}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Hapus item ${i + 1}`}
                  onClick={() => onChange(value.filter((_, idx) => idx !== i))}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </div>
            <div className="mt-2 space-y-2">
              <div className="space-y-1">
                <Label htmlFor={`${field.key}-${i}-name`}>Nama / judul</Label>
                <Input
                  id={`${field.key}-${i}-name`}
                  value={row.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${field.key}-${i}-desc`}>Penjelasan</Label>
                <Textarea
                  id={`${field.key}-${i}-desc`}
                  rows={2}
                  value={row.description}
                  onChange={(e) => update(i, { description: e.target.value })}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...value, { name: "", description: "" }])}
      >
        <Plus aria-hidden /> Tambah item
      </Button>
    </div>
  );
}

function Form({
  docKey,
  initial,
  fields,
}: {
  docKey: DocumentKey;
  initial: DocumentEnvelope;
  fields: readonly DocField[];
}) {
  const [doc, setDoc] = useState<AdminDocument>(initial.data);
  const [error, setError] = useState<string | null>(null);
  const save = useSaveDocument(docKey);
  const status = useDocumentStatus(docKey);
  const dirty = JSON.stringify(doc) !== JSON.stringify(initial.data);
  const groups = [...new Set(fields.map((f) => f.group))];
  const busy = save.isPending || status.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const problem = problemOf(fields, doc);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    save.mutate({ doc, message: "Draf konten disimpan." });
  };

  const setStatus = (action: "publish" | "unpublish" | "archive", message: string) => {
    if (dirty && action === "publish") {
      setError("Simpan draf terlebih dahulu sebelum menerbitkan.");
      return;
    }
    setError(null);
    status.mutate({ action, message });
  };

  return (
    <Tabs defaultValue="edit">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          <TabsTrigger value="edit">Isi</TabsTrigger>
          <TabsTrigger value="preview">Pratinjau</TabsTrigger>
        </TabsList>
        <div className="flex flex-wrap items-center gap-2">
          <PublishTag state={initial.status} />
          {initial.publishedAt ? (
            <span className="text-xs text-muted-foreground">
              Terbit {new Date(initial.publishedAt).toLocaleString("id-ID")}
            </span>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || dirty || initial.status === "published"}
            onClick={() => setStatus("publish", "Konten diterbitkan ke situs publik.")}
          >
            Terbitkan
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || initial.status !== "published"}
            onClick={() =>
              setStatus("unpublish", "Publikasi ditarik. Konten kembali menjadi draf.")
            }
          >
            Tarik publikasi
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy || initial.status === "archived"}
            onClick={() => setStatus("archive", "Konten diarsipkan.")}
          >
            Arsipkan
          </Button>
        </div>
      </div>
      <TabsContent value="edit">
        <form onSubmit={submit} noValidate className="space-y-6 pt-2">
          {groups.map((group) => (
            <fieldset key={group} className="rounded-lg border border-border bg-card p-4 sm:p-5">
              <legend className="px-1 font-display text-base font-semibold">{group}</legend>
              <div className="space-y-4">
                {fields
                  .filter((f) => f.group === group)
                  .map((f) => {
                    const id = `${docKey}-${f.key}`;
                    if (f.type === "items") {
                      return (
                        <ItemsEditor
                          key={f.key}
                          field={f}
                          value={asItems(doc[f.key])}
                          onChange={(next) => {
                            setError(null);
                            setDoc({ ...doc, [f.key]: next });
                          }}
                        />
                      );
                    }
                    const value = asText(doc[f.key]);
                    const described = f.hint ? { "aria-describedby": `${id}-hint` } : {};
                    const onChange = (v: string) => {
                      setError(null);
                      setDoc({ ...doc, [f.key]: v });
                    };
                    const multiline = f.multiline || f.type === "textarea";
                    return (
                      <div key={f.key} className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Label htmlFor={id}>{f.label}</Label>
                          {value.trim() === "" ? <Tag>Belum diisi</Tag> : null}
                        </div>
                        {multiline ? (
                          <Textarea
                            id={id}
                            rows={4}
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            {...described}
                          />
                        ) : (
                          <Input
                            id={id}
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            {...described}
                          />
                        )}
                        {f.hint ? (
                          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
                            {f.hint}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
              </div>
            </fieldset>
          ))}
          {error ? (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive"
            >
              {error}
            </p>
          ) : null}
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t border-border bg-background py-3">
            <p className="mr-auto text-xs text-muted-foreground">
              {dirty ? "Ada perubahan yang belum disimpan." : "Tidak ada perubahan."} Perubahan
              tersimpan sebagai draf sampai diterbitkan.
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={!dirty}
              onClick={() => setDoc(initial.data)}
            >
              Batalkan perubahan
            </Button>
            <Button type="submit" disabled={!dirty || busy}>
              {save.isPending ? "Menyimpan…" : "Simpan draf"}
            </Button>
          </div>
        </form>
      </TabsContent>
      <TabsContent value="preview" className="space-y-5 pt-2">
        <p className="text-xs text-muted-foreground">
          Pratinjau isi konten. Bagian kosong memakai teks bawaan situs sampai materi resmi CCS
          tersedia.
        </p>
        {groups.map((group) => (
          <section key={group} className="rounded-lg border border-border bg-card p-4 sm:p-5">
            <h2 className="font-display text-base font-semibold">{group}</h2>
            <dl className="mt-3 space-y-3">
              {fields
                .filter((f) => f.group === group)
                .map((f) => (
                  <div key={f.key}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {f.label}
                    </dt>
                    <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm">
                      {f.type === "items" ? (
                        asItems(doc[f.key]).length === 0 ? (
                          <span className="italic text-muted-foreground">Belum ada item</span>
                        ) : (
                          <ul className="list-disc space-y-1 pl-5">
                            {asItems(doc[f.key]).map((row, i) => (
                              <li key={i}>
                                <span className="font-medium">{row.name || "(tanpa nama)"}</span>
                                {row.description ? (
                                  <span className="text-muted-foreground">
                                    {" "}
                                    — {row.description}
                                  </span>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        )
                      ) : asText(doc[f.key]).trim() ? (
                        asText(doc[f.key])
                      ) : (
                        <span className="italic text-muted-foreground">
                          Belum diisi — memakai bawaan situs atau menunggu materi resmi
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
            </dl>
          </section>
        ))}
      </TabsContent>
    </Tabs>
  );
}

/** Edit + preview + draft save + publish/unpublish/archive for one page content document. */
export function DocumentEditor({
  docKey,
  fields,
}: {
  docKey: DocumentKey;
  fields: readonly DocField[] | ((doc: AdminDocument) => DocField[]);
}) {
  const query = useDocument(docKey);
  return (
    <QueryState query={query}>
      {(envelope) => (
        <Form
          key={`${docKey}-${query.dataUpdatedAt}-${envelope.status}`}
          docKey={docKey}
          initial={envelope}
          fields={typeof fields === "function" ? fields(envelope.data) : fields}
        />
      )}
    </QueryState>
  );
}
