import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_RECRUITMENT_BENEFITS,
  DEFAULT_RECRUITMENT_FAQ,
  DEFAULT_RECRUITMENT_TEXT,
  RECRUITMENT_DOC_KEY,
  RECRUITMENT_EDITOR_FIELDS,
  createStableItemId,
  type RecruitmentBenefitItem,
  type RecruitmentDocField,
  type RecruitmentDocumentEnvelope,
  type RecruitmentFaqItem,
  type RecruitmentStepItem,
} from "@/lib/recruitment-cms";
import type { AdminDocument } from "@/lib/admin/types";

import { Notice, PublishTag, Tag } from "./ui";

const API_URL = `/api/admin/documents/${RECRUITMENT_DOC_KEY}`;

async function fetchRecruitmentDocument(): Promise<RecruitmentDocumentEnvelope> {
  const res = await fetch(API_URL, { credentials: "include" });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }
  return (await res.json()) as RecruitmentDocumentEnvelope;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function rawList<T extends { id: string }>(
  value: unknown,
  normalize: (raw: Record<string, unknown>, idx: number) => T,
): T[] {
  if (!Array.isArray(value)) return [];
  return value.map((item, idx) => normalize((item ?? {}) as Record<string, unknown>, idx));
}

function moveItem<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const target = index + dir;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  const a = next[index];
  const b = next[target];
  if (a === undefined || b === undefined) return list;
  next[index] = b;
  next[target] = a;
  return next;
}

function buildInitialDraft(serverData?: AdminDocument): AdminDocument {
  if (serverData && Object.keys(serverData).length > 0) {
    return { ...serverData };
  }
  return {
    ...DEFAULT_RECRUITMENT_TEXT,
    "benefits.items": DEFAULT_RECRUITMENT_BENEFITS.map((item) => ({ ...item })),
    "process.steps": [],
    "faq.items": DEFAULT_RECRUITMENT_FAQ.map((item) => ({ ...item })),
  };
}

function RepeatableListEditor<T extends { id: string }>({
  field,
  items,
  onChange,
  createEmpty,
  addLabel,
  firstLabel,
  secondLabel,
  getFirst,
  getSecond,
  setFirst,
  setSecond,
  secondMultiline = true,
  disabled,
}: {
  field: RecruitmentDocField;
  items: T[];
  onChange: (next: T[]) => void;
  createEmpty: () => T;
  addLabel: string;
  firstLabel: string;
  secondLabel: string;
  getFirst: (item: T) => string;
  getSecond: (item: T) => string;
  setFirst: (item: T, value: string) => T;
  setSecond: (item: T, value: string) => T;
  secondMultiline?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{field.label}</p>
      {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
      {items.length === 0 ? (
        <p className="text-xs italic text-muted-foreground">Belum ada item.</p>
      ) : null}
      <ul className="space-y-3">
        {items.map((item, i) => (
          <li key={item.id} className="rounded-lg border border-border bg-background p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">Item {i + 1}</span>
                <span className="font-mono text-[11px] text-muted-foreground/70">{item.id}</span>
              </div>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Naikkan ${field.label} ${i + 1}`}
                  onClick={() => onChange(moveItem(items, i, -1))}
                  disabled={disabled || i === 0}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Turunkan ${field.label} ${i + 1}`}
                  onClick={() => onChange(moveItem(items, i, 1))}
                  disabled={disabled || i === items.length - 1}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Hapus ${field.label} ${i + 1}`}
                  onClick={() => onChange(items.filter((row) => row.id !== item.id))}
                  disabled={disabled}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </div>
            <div className="mt-2 space-y-2">
              <div className="space-y-1">
                <Label htmlFor={`${field.key}-${item.id}-first`}>{firstLabel}</Label>
                <Input
                  id={`${field.key}-${item.id}-first`}
                  value={getFirst(item)}
                  disabled={disabled}
                  onChange={(e) =>
                    onChange(
                      items.map((row) => (row.id === item.id ? setFirst(row, e.target.value) : row)),
                    )
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${field.key}-${item.id}-second`}>{secondLabel}</Label>
                {secondMultiline ? (
                  <Textarea
                    id={`${field.key}-${item.id}-second`}
                    rows={2}
                    value={getSecond(item)}
                    disabled={disabled}
                    onChange={(e) =>
                      onChange(
                        items.map((row) =>
                          row.id === item.id ? setSecond(row, e.target.value) : row,
                        ),
                      )
                    }
                  />
                ) : (
                  <Input
                    id={`${field.key}-${item.id}-second`}
                    value={getSecond(item)}
                    disabled={disabled}
                    onChange={(e) =>
                      onChange(
                        items.map((row) =>
                          row.id === item.id ? setSecond(row, e.target.value) : row,
                        ),
                      )
                    }
                  />
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => onChange([...items, createEmpty()])}
      >
        <Plus aria-hidden /> {addLabel}
      </Button>
    </div>
  );
}

function RecruitmentEditorForm({
  initial,
  backendReady,
  backendMessage,
}: {
  initial: RecruitmentDocumentEnvelope | null;
  backendReady: boolean;
  backendMessage: string | null;
}) {
  const queryClient = useQueryClient();
  const baseline = buildInitialDraft(initial?.data);
  const [doc, setDoc] = useState<AdminDocument>(baseline);
  const [error, setError] = useState<string | null>(null);

  const dirty = JSON.stringify(doc) !== JSON.stringify(baseline);
  const groups = [...new Set(RECRUITMENT_EDITOR_FIELDS.map((f) => f.group))];

  const save = useMutation({
    mutationFn: async (nextDoc: AdminDocument) => {
      const res = await fetch(API_URL, {
        method: "PUT",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(nextDoc),
      });
      if (!res.ok) {
        let message = `HTTP ${res.status}`;
        try {
          const data = (await res.json()) as { error?: string };
          if (data.error) message = data.error;
        } catch {
          // ignore non-JSON body
        }
        throw new Error(message);
      }
      return (await res.json()) as RecruitmentDocumentEnvelope;
    },
    onSuccess: () => {
      toast.success("Draf konten Rekrutmen disimpan.");
      return queryClient.invalidateQueries({ queryKey: ["admin", "recruitment-doc"] });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Draf gagal disimpan ke server.";
      setError(msg);
      toast.error(msg);
    },
  });

  const setStatus = useMutation({
    mutationFn: async (action: "publish" | "unpublish" | "archive") => {
      const res = await fetch(API_URL, {
        method: "PATCH",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        let message = `HTTP ${res.status}`;
        try {
          const data = (await res.json()) as { error?: string };
          if (data.error) message = data.error;
        } catch {
          // ignore non-JSON body
        }
        throw new Error(message);
      }
      return (await res.json()) as RecruitmentDocumentEnvelope;
    },
    onSuccess: (_, action) => {
      const messages = {
        publish: "Konten Rekrutmen diterbitkan ke situs publik.",
        unpublish: "Publikasi ditarik. Konten kembali menjadi draf.",
        archive: "Konten Rekrutmen diarsipkan.",
      };
      toast.success(messages[action]);
      return queryClient.invalidateQueries({ queryKey: ["admin", "recruitment-doc"] });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Status gagal diubah.";
      setError(msg);
      toast.error(msg);
    },
  });

  const busy = save.isPending || setStatus.isPending;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    save.mutate(doc);
  };

  const handleStatus = (action: "publish" | "unpublish" | "archive") => {
    if (dirty && action === "publish") {
      setError("Simpan draf terlebih dahulu sebelum menerbitkan.");
      return;
    }
    setError(null);
    setStatus.mutate(action);
  };

  const benefits = rawList<RecruitmentBenefitItem>(doc["benefits.items"], (o, idx) => ({
    id: asText(o.id) || `benefit-${idx + 1}`,
    title: asText(o.title ?? o.name),
    text: asText(o.text ?? o.description),
  }));

  const steps = rawList<RecruitmentStepItem>(doc["process.steps"], (o, idx) => ({
    id: asText(o.id) || `step-${idx + 1}`,
    title: asText(o.title ?? o.name),
    description: asText(o.description ?? o.text),
  }));

  const faqs = rawList<RecruitmentFaqItem>(doc["faq.items"], (o, idx) => ({
    id: asText(o.id) || `faq-${idx + 1}`,
    question: asText(o.question ?? o.q),
    answer: asText(o.answer ?? o.a),
  }));

  return (
    <div className="space-y-4">
      {!backendReady ? (
        <Notice tone="warn" title="Menunggu dukungan backend untuk dokumen `recruitment`">
          Backend saat ini belum menyediakan dokumen <code>{RECRUITMENT_DOC_KEY}</code>
          {backendMessage ? ` (${backendMessage})` : ""}. Anda tetap dapat mencoba struktur editor
          dan pratinjau draf secara lokal. Penyimpanan serta publikasi ke server tidak disimulasikan
          sampai Freebuff menyelesaikan endpoint backend.
        </Notice>
      ) : null}

      <Tabs defaultValue="edit">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="edit">Isi</TabsTrigger>
            <TabsTrigger value="preview">Pratinjau draf</TabsTrigger>
          </TabsList>
          <div className="flex flex-wrap items-center gap-2">
            <PublishTag state={initial?.status ?? "draft"} />
            {initial?.publishedAt ? (
              <span className="text-xs text-muted-foreground">
                Terbit {new Date(initial.publishedAt).toLocaleString("id-ID")}
              </span>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!backendReady || busy || dirty || initial?.status === "published"}
              onClick={() => handleStatus("publish")}
            >
              Terbitkan
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!backendReady || busy || initial?.status !== "published"}
              onClick={() => handleStatus("unpublish")}
            >
              Tarik publikasi
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={!backendReady || busy || initial?.status === "archived"}
              onClick={() => handleStatus("archive")}
            >
              Arsipkan
            </Button>
          </div>
        </div>

        <TabsContent value="edit">
          <form onSubmit={onSubmit} noValidate className="space-y-6 pt-2">
            {groups.map((group) => (
              <fieldset key={group} className="rounded-lg border border-border bg-card p-4 sm:p-5">
                <legend className="px-1 font-display text-base font-semibold">{group}</legend>
                <div className="space-y-4">
                  {RECRUITMENT_EDITOR_FIELDS.filter((f) => f.group === group).map((f) => {
                    const id = `${RECRUITMENT_DOC_KEY}-${f.key}`;
                    if (f.type === "benefits") {
                      return (
                        <RepeatableListEditor
                          key={f.key}
                          field={f}
                          items={benefits}
                          disabled={busy}
                          onChange={(next) => {
                            setError(null);
                            setDoc({ ...doc, [f.key]: next });
                          }}
                          createEmpty={() => ({
                            id: createStableItemId("benefit"),
                            title: "",
                            text: "",
                          })}
                          addLabel="Tambah manfaat"
                          firstLabel="Judul manfaat"
                          secondLabel="Penjelasan singkat"
                          getFirst={(item) => item.title}
                          getSecond={(item) => item.text}
                          setFirst={(item, value) => ({ ...item, title: value })}
                          setSecond={(item, value) => ({ ...item, text: value })}
                        />
                      );
                    }
                    if (f.type === "steps") {
                      return (
                        <RepeatableListEditor
                          key={f.key}
                          field={f}
                          items={steps}
                          disabled={busy}
                          onChange={(next) => {
                            setError(null);
                            setDoc({ ...doc, [f.key]: next });
                          }}
                          createEmpty={() => ({
                            id: createStableItemId("step"),
                            title: "",
                            description: "",
                          })}
                          addLabel="Tambah tahapan"
                          firstLabel="Judul tahapan"
                          secondLabel="Penjelasan tahapan"
                          getFirst={(item) => item.title}
                          getSecond={(item) => item.description}
                          setFirst={(item, value) => ({ ...item, title: value })}
                          setSecond={(item, value) => ({ ...item, description: value })}
                        />
                      );
                    }
                    if (f.type === "faq") {
                      return (
                        <RepeatableListEditor
                          key={f.key}
                          field={f}
                          items={faqs}
                          disabled={busy}
                          onChange={(next) => {
                            setError(null);
                            setDoc({ ...doc, [f.key]: next });
                          }}
                          createEmpty={() => ({
                            id: createStableItemId("faq"),
                            question: "",
                            answer: "",
                          })}
                          addLabel="Tambah pertanyaan"
                          firstLabel="Pertanyaan"
                          secondLabel="Jawaban"
                          getFirst={(item) => item.question}
                          getSecond={(item) => item.answer}
                          setFirst={(item, value) => ({ ...item, question: value })}
                          setSecond={(item, value) => ({ ...item, answer: value })}
                        />
                      );
                    }

                    const value = asText(doc[f.key]);
                    const described = f.hint ? { "aria-describedby": `${id}-hint` } : {};
                    const onChange = (v: string) => {
                      setError(null);
                      setDoc({ ...doc, [f.key]: v });
                    };
                    return (
                      <div key={f.key} className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Label htmlFor={id}>{f.label}</Label>
                          {value.trim() === "" ? <Tag>Belum diisi</Tag> : null}
                        </div>
                        {f.type === "textarea" ? (
                          <Textarea
                            id={id}
                            rows={3}
                            value={value}
                            disabled={busy}
                            onChange={(e) => onChange(e.target.value)}
                            {...described}
                          />
                        ) : (
                          <Input
                            id={id}
                            value={value}
                            disabled={busy}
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
                {dirty
                  ? "Ada perubahan yang belum disimpan."
                  : backendReady
                    ? "Tidak ada perubahan."
                    : "Perubahan hanya berada di memori lokal sampai backend tersedia."}
              </p>
              <Button
                type="button"
                variant="outline"
                disabled={!dirty || busy}
                onClick={() => {
                  setError(null);
                  setDoc(baseline);
                }}
              >
                Batalkan perubahan
              </Button>
              <Button type="submit" disabled={!dirty || busy || !backendReady}>
                {save.isPending ? "Menyimpan…" : "Simpan draf"}
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="preview" className="space-y-5 pt-2">
          <p className="text-xs text-muted-foreground">
            Pratinjau draf konten halaman Rekrutmen. Bagian kosong memakai teks bawaan situs di
            halaman publik.
          </p>
          {groups.map((group) => (
            <section key={group} className="rounded-lg border border-border bg-card p-4 sm:p-5">
              <h2 className="font-display text-base font-semibold">{group}</h2>
              <dl className="mt-3 space-y-3">
                {RECRUITMENT_EDITOR_FIELDS.filter((f) => f.group === group).map((f) => (
                  <div key={f.key}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {f.label}
                    </dt>
                    <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm">
                      {f.type === "benefits" ? (
                        benefits.length === 0 ? (
                          <span className="italic text-muted-foreground">Belum ada item</span>
                        ) : (
                          <ul className="list-disc space-y-1 pl-5">
                            {benefits.map((b) => (
                              <li key={b.id}>
                                <span className="font-medium">{b.title || "(tanpa judul)"}</span>
                                {b.text ? (
                                  <span className="text-muted-foreground"> — {b.text}</span>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        )
                      ) : f.type === "steps" ? (
                        steps.length === 0 ? (
                          <span className="italic text-muted-foreground">
                            Belum ada tahapan (bagian disembunyikan di halaman publik)
                          </span>
                        ) : (
                          <ol className="list-decimal space-y-1 pl-5">
                            {steps.map((s) => (
                              <li key={s.id}>
                                <span className="font-medium">{s.title || "(tanpa judul)"}</span>
                                {s.description ? (
                                  <span className="text-muted-foreground"> — {s.description}</span>
                                ) : null}
                              </li>
                            ))}
                          </ol>
                        )
                      ) : f.type === "faq" ? (
                        faqs.length === 0 ? (
                          <span className="italic text-muted-foreground">Belum ada pertanyaan</span>
                        ) : (
                          <ul className="space-y-2">
                            {faqs.map((q) => (
                              <li key={q.id} className="rounded-md border border-border p-2">
                                <p className="font-medium">{q.question || "(tanpa pertanyaan)"}</p>
                                <p className="mt-0.5 text-muted-foreground">
                                  {q.answer || "Menunggu jawaban resmi CCS"}
                                </p>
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
    </div>
  );
}

/**
 * Isolated Recruitment Content Editor (frontend-ready contract for `documents.recruitment`).
 * Does not modify or simulate backend storage/publishing.
 */
export function RecruitmentContentEditor() {
  const query = useQuery<RecruitmentDocumentEnvelope, Error>({
    queryKey: ["admin", "recruitment-doc"],
    queryFn: fetchRecruitmentDocument,
    retry: false,
  });

  if (query.isPending) {
    return (
      <div role="status" aria-live="polite" className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
        Memuat dokumen konten Rekrutmen…
      </div>
    );
  }

  return (
    <RecruitmentEditorForm
      key={query.isSuccess ? `ready-${query.dataUpdatedAt}-${query.data.status}` : "pending-backend"}
      initial={query.isSuccess ? query.data : null}
      backendReady={query.isSuccess}
      backendMessage={query.isError ? query.error.message : null}
    />
  );
}
