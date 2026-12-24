import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

import { EmptyBox, Notice, PageHeader, QueryState, Tag } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { useCollection, useSaveRecords } from "@/hooks/use-admin-data";
import { listSearchSchema, type FilterParam } from "@/lib/admin/filters";
import { APPLICANT_STATUSES, DIVISION_OPTIONS, labelOf } from "@/lib/admin/labels";
import { adminHead, cleanFilters, formatDateTime } from "@/lib/admin/route-helpers";
import { filterApplicants } from "@/lib/admin/rules";
import type { Applicant, ApplicantStatus } from "@/lib/admin/types";

export const Route = createFileRoute("/admin/_ws/recruitment")({
  validateSearch: listSearchSchema,
  head: () => adminHead("Rekrutmen"),
  component: RecruitmentPage,
});

const ALL = "__all";

function RecruitmentPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const setFilter = (param: FilterParam, value: string | undefined) =>
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, [param]: value || undefined }),
      replace: true,
    });
  const query = useCollection("applicants");
  const save = useSaveRecords("applicants");
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const selected = (query.data ?? []).find((a) => a.id === openId) ?? null;

  const update = (next: Applicant, message: string) => save.mutate({ records: [next], message });
  const addNote = () => {
    if (!selected || note.trim() === "") return;
    update(
      {
        ...selected,
        notes: [
          { id: crypto.randomUUID(), text: note.trim(), at: new Date().toISOString() },
          ...selected.notes,
        ],
      },
      "Catatan internal ditambahkan.",
    );
    setNote("");
  };

  return (
    <>
      <PageHeader
        title="Rekrutmen"
        description="Data pendaftaran. Setiap pendaftar selalu terdaftar di Coding dan Graphic Design; minat utama disimpan terpisah."
      />
      <Notice tone="warn" title="Data pendaftar bersifat pribadi">
        Jangan menyalin atau membagikan data pendaftar ke luar ruang kerja ini.
      </Notice>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Label htmlFor="applicant-q" className="sr-only">
            Cari nama atau kelas
          </Label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="applicant-q"
            type="search"
            className="pl-9"
            placeholder="Cari nama atau kelas…"
            value={search.q ?? ""}
            onChange={(e) => setFilter("q", e.target.value)}
          />
        </div>
        <Select
          value={search.status || ALL}
          onValueChange={(v) => setFilter("status", v === ALL ? undefined : v)}
        >
          <SelectTrigger aria-label="Filter status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Status: semua</SelectItem>
            {APPLICANT_STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={search.divisi || ALL}
          onValueChange={(v) => setFilter("divisi", v === ALL ? undefined : v)}
        >
          <SelectTrigger aria-label="Filter divisi">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Divisi: semua</SelectItem>
            {DIVISION_OPTIONS.map((d) => (
              <SelectItem key={d.value} value={d.value}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <QueryState query={query}>
        {(all) => {
          const rows = filterApplicants(all, cleanFilters(search));
          if (all.length === 0)
            return (
              <EmptyBox
                title="Belum ada pendaftaran"
                text="Pendaftaran dari formulir publik akan muncul di sini setelah diterima server."
              />
            );
          if (rows.length === 0)
            return (
              <EmptyBox
                title="Tidak ada pendaftaran yang cocok"
                text="Ubah kata pencarian atau filter."
              />
            );
          return (
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {rows.map((a) => (
                <li
                  key={a.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 sm:p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {a.kelas} · {a.divisions.map((d) => labelOf(DIVISION_OPTIONS, d)).join(" + ")}
                      {a.focusPreference
                        ? ` · minat ${labelOf(DIVISION_OPTIONS, a.focusPreference)}`
                        : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Tag tone={a.status === "new" ? "good" : "neutral"}>
                        {labelOf(APPLICANT_STATUSES, a.status)}
                      </Tag>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setOpenId(a.id)}>
                    Detail<span className="sr-only"> {a.name}</span>
                  </Button>
                </li>
              ))}
            </ul>
          );
        }}
      </QueryState>

      <Sheet open={selected !== null} onOpenChange={(open) => !open && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>{selected?.name ?? "Pendaftar"}</SheetTitle>
            <SheetDescription>
              Perubahan status dan catatan tersimpan di server dan tercatat di log aktivitas.
            </SheetDescription>
          </SheetHeader>
          {selected ? (
            <div className="mt-4 space-y-5 text-sm">
              <dl className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase text-muted-foreground">Kelas</dt>
                  <dd>{selected.kelas}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-muted-foreground">
                    Nomor HP/WhatsApp
                  </dt>
                  <dd>{selected.phone || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-muted-foreground">
                    Persetujuan data
                  </dt>
                  <dd>{selected.consentAt ? formatDateTime(selected.consentAt) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-muted-foreground">
                    Keanggotaan
                  </dt>
                  <dd>{selected.divisions.map((d) => labelOf(DIVISION_OPTIONS, d)).join(" + ")}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-muted-foreground">
                    Minat utama
                  </dt>
                  <dd>
                    {selected.focusPreference
                      ? labelOf(DIVISION_OPTIONS, selected.focusPreference)
                      : "Belum ditentukan (opsional)"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-muted-foreground">
                    Diterima
                  </dt>
                  <dd>{formatDateTime(selected.receivedAt)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase text-muted-foreground">
                    Alasan bergabung
                  </dt>
                  <dd>{selected.reason}</dd>
                </div>
              </dl>
              <div className="space-y-1.5">
                <Label htmlFor="applicant-status">Status</Label>
                <Select
                  value={selected.status}
                  onValueChange={(v) =>
                    update(
                      { ...selected, status: v as ApplicantStatus },
                      `Status diubah menjadi ${labelOf(APPLICANT_STATUSES, v)}.`,
                    )
                  }
                >
                  <SelectTrigger id="applicant-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPLICANT_STATUSES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="applicant-note">Catatan internal</Label>
                <Textarea
                  id="applicant-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <Button size="sm" onClick={addNote} disabled={note.trim() === "" || save.isPending}>
                  Tambah catatan
                </Button>
                {selected.notes.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Belum ada catatan.</p>
                ) : (
                  <ul className="space-y-2">
                    {selected.notes.map((n) => (
                      <li key={n.id} className="rounded-md bg-muted p-2">
                        <p className="whitespace-pre-wrap">{n.text}</p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(n.at)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
