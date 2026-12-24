import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { CollectionManager, type FieldDef } from "@/components/admin/CollectionManager";
import { Notice, PageHeader, Tag } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { listSearchSchema, type FilterParam } from "@/lib/admin/filters";
import { MEDIA_KINDS, labelOf } from "@/lib/admin/labels";
import { adminHead } from "@/lib/admin/route-helpers";
import { aspectRatioLabel, mediaQualityWarnings } from "@/lib/media-display";

export const Route = createFileRoute("/admin/_ws/media")({
  validateSearch: listSearchSchema,
  head: () => adminHead("Pustaka Media"),
  component: Page,
});

function useFilters() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const onFilter = (param: FilterParam, value: string | undefined) =>
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, [param]: value || undefined }),
      replace: true,
    });
  return { filters, onFilter };
}

const FIELDS: FieldDef[] = [
  { key: "label", label: "Label", type: "text", required: true },
  { key: "kind", label: "Jenis", type: "select", options: MEDIA_KINDS },
  { key: "altText", label: "Teks alternatif", type: "textarea" },
  {
    key: "approved",
    label: "Disetujui untuk dipakai",
    type: "switch",
    hint: "Tandai hanya bila aset dan izin pakainya sudah disetujui.",
  },
];

function Page() {
  const { filters, onFilter } = useFilters();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("label", file.name);
      form.append("kind", file.type.startsWith("video/") ? "video" : "image");
      form.append("altText", file.name);
      const res = await fetch("/api/media/upload", {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const data = (await res.json()) as {
        error?: string;
        width?: number;
        height?: number;
      };
      if (!res.ok) {
        toast.error(data.error || "Gagal mengunggah berkas.");
        return;
      }
      const sizeLabel = data.width && data.height ? ` (${data.width}×${data.height} px)` : "";
      toast.success(`Berkas "${file.name}" berhasil diunggah${sizeLabel}.`);
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    } catch {
      toast.error("Gagal mengunggah berkas.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <PageHeader
        title="Pustaka Media"
        description="Kelola aset gambar, video, dan logo CCS. Berkas yang belum disetujui tidak tampil di halaman publik."
      />
      <Notice>
        Resolusi sekitar 0,92 megapiksel atau lebih menjadi acuan kualitas umum, bukan syarat
        unggah. Rasio yang sesuai bergantung pada area tujuan. Berkas asli disimpan utuh sebagai
        master; pilih Contain/Cover dan atur crop pada form konten (Karya, Galeri, Berita, Program)
        setelah ID aset dimasukkan.
      </Notice>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml,video/mp4,video/webm"
        className="hidden"
        onChange={(e) => void onUpload(e.target.files?.[0])}
      />
      <CollectionManager
        collection="media"
        noun="Media"
        blank={() => ({
          id: "",
          demo: false,
          updatedAt: "",
          label: "",
          kind: "image",
          altText: "",
          approved: false,
        })}
        fields={FIELDS}
        title={(r) => r.label}
        meta={(r) => (
          <>
            {r.url ? (
              <img
                src={r.url}
                alt={r.altText || r.label}
                className="size-16 rounded-md object-cover ring-1 ring-border"
                loading="lazy"
              />
            ) : (
              <div className="flex size-16 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground ring-1 ring-border">
                Tanpa berkas
              </div>
            )}
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag>{labelOf(MEDIA_KINDS, r.kind)}</Tag>
                <Tag tone={r.approved ? "good" : "neutral"}>
                  {r.approved ? "Disetujui" : "Belum disetujui"}
                </Tag>
              </div>
              {r.filename ? (
                <span className="text-xs text-muted-foreground">
                  {r.filename}
                  {r.sizeBytes ? ` · ${Math.round(r.sizeBytes / 1024)} KB` : ""}
                </span>
              ) : null}
              {r.width && r.height ? (
                <span className="text-xs text-muted-foreground">
                  {r.width} × {r.height} px · rasio {aspectRatioLabel(r.width, r.height)}
                </span>
              ) : null}
              {mediaQualityWarnings(r).map((w) => (
                <Tag key={w} tone="warn">
                  {w}
                </Tag>
              ))}
              <div className="flex items-center gap-1">
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {r.id}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  aria-label="Salin ID media"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(r.id);
                      toast.success("ID media disalin.");
                    } catch {
                      toast.error("Gagal menyalin ID.");
                    }
                  }}
                >
                  <Copy className="size-3.5" aria-hidden />
                </Button>
              </div>
            </div>
          </>
        )}
        toolbarExtra={
          <Button variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
            {uploading ? "Mengunggah..." : "Unggah berkas"}
          </Button>
        }
        filters={filters}
        onFilter={onFilter}
        filterDefs={[
          {
            param: "kategori",
            label: "Jenis",
            options: MEDIA_KINDS,
            match: (r, v) => r.kind === v,
          },
          {
            param: "status",
            label: "Persetujuan",
            options: [
              { value: "approved", label: "Disetujui" },
              { value: "pending", label: "Belum disetujui" },
            ],
            match: (r, v) => r.approved === (v === "approved"),
          },
        ]}
      />
    </>
  );
}
