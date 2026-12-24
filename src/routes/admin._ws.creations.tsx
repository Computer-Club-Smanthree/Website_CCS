import { createFileRoute } from "@tanstack/react-router";

import {
  CategoryManager,
  CollectionManager,
  useCategoryOptions,
  type FieldDef,
} from "@/components/admin/CollectionManager";
import { Notice, PageHeader, PublishTag, Tag } from "@/components/admin/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCollection } from "@/hooks/use-admin-data";
import { listSearchSchema, type FilterParam } from "@/lib/admin/filters";
import {
  ACTIVITY_STATUSES,
  DIVISION_OPTIONS,
  MEDIA_KINDS,
  MEMBER_GROUPS,
  PUBLISH_STATES,
  labelOf,
} from "@/lib/admin/labels";
import { adminHead } from "@/lib/admin/route-helpers";
import {
  creationProblem,
  featureCompanions,
  mainProjectCompanions,
  showcasePreview,
} from "@/lib/admin/rules";

export const Route = createFileRoute("/admin/_ws/creations")({
  validateSearch: listSearchSchema,
  head: () => adminHead("Karya & Proyek"),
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
  { key: "title", label: "Judul", type: "text", required: true },
  { key: "division", label: "Divisi", type: "select", options: DIVISION_OPTIONS },
  { key: "description", label: "Deskripsi singkat", type: "textarea" },
  {
    key: "media",
    label: "ID aset Pustaka Media (opsional)",
    type: "media",
    previewAspect: "aspect-video",
    hint: "Unggah berkas di Pustaka Media, salin ID asetnya, lalu pastikan aset sudah disetujui. Kosongkan untuk memakai placeholder.",
  },
  { key: "completed", label: "Karya sudah selesai", type: "switch" },
  { key: "completedAt", label: "Tanggal selesai", type: "date" },
  {
    key: "featured",
    label: "Featured Project divisi",
    type: "switch",
    hint: "Hanya karya selesai. Satu per divisi: memilih yang baru otomatis melepas pilihan sebelumnya.",
  },
  {
    key: "mainProject",
    label: "Jadikan Proyek Utama",
    type: "switch",
    hint: "Tampil sebagai Karya unggulan di halaman Karya. Tepat satu Proyek Utama aktif: memilih proyek ini otomatis melepas pilihan sebelumnya. Harus berstatus Diterbitkan dan tidak bergantung tanggal.",
  },
  { key: "publish", label: "Status publikasi", type: "select", options: PUBLISH_STATES },
];

function Page() {
  const { filters, onFilter } = useFilters();
  const media = useCollection("media").data ?? [];
  return (
    <>
      <PageHeader
        title="Karya & Proyek"
        description="Kelola karya dan proyek. Proyek Utama tampil sebagai karya unggulan halaman Karya; Featured Project per divisi dipakai di showcase halaman divisi; karya unggulan Beranda dipilih di Konten Halaman."
      />
      <Notice>
        Aturan &quot;hanya karya selesai&quot; berlaku untuk showcase divisi saja. Halaman Karya
        &amp; Proyek global menampilkan semua karya yang diterbitkan beserta statusnya. Tepat satu
        Proyek Utama aktif dan pilihan itu tidak mengubah urutan karya lain.
      </Notice>
      <CollectionManager
        collection="creations"
        noun="Karya"
        blank={() => ({
          id: "",
          demo: false,
          updatedAt: "",
          title: "",
          division: "coding",
          description: "",
          media: "",
          mediaFit: "cover",
          mediaPosX: 50,
          mediaPosY: 50,
          completed: false,
          completedAt: "",
          featured: false,
          mainProject: false,
          publish: "draft",
        })}
        fields={FIELDS}
        title={(r) => r.title}
        meta={(r) => {
          const linkedMedia = media.find((m) => m.id === r.media.trim());
          return (
            <>
              {r.media ? (
                linkedMedia?.url ? (
                  <img
                    src={linkedMedia.url}
                    alt={linkedMedia.altText || linkedMedia.label}
                    className="size-10 rounded-md object-cover ring-1 ring-border"
                    loading="lazy"
                  />
                ) : (
                  <Tag tone="warn">Media tidak ditemukan</Tag>
                )
              ) : null}
              <PublishTag state={r.publish} />
              <Tag>{labelOf(DIVISION_OPTIONS, r.division)}</Tag>
              <Tag tone={r.completed ? "good" : "neutral"}>
                {r.completed ? "Selesai" : "Belum selesai"}
              </Tag>
              {r.mainProject ? <Tag tone="good">Proyek Utama</Tag> : null}
              {r.featured ? <Tag tone="good">Featured</Tag> : null}
            </>
          );
        }}
        validate={creationProblem}
        companions={(all, draft) => [
          ...featureCompanions(all, draft),
          ...mainProjectCompanions(all, draft),
        ]}
        filters={filters}
        onFilter={onFilter}
        filterDefs={[
          {
            param: "status",
            label: "Publikasi",
            options: PUBLISH_STATES,
            match: (r, v) => r.publish === v,
          },
          {
            param: "divisi",
            label: "Divisi",
            options: DIVISION_OPTIONS,
            match: (r, v) => r.division === v,
          },
        ]}
        footer={(records) => (
          <section className="mt-8">
            <h2 className="font-display text-lg font-semibold">Pratinjau showcase divisi</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Karya yang selesai dan diterbitkan: Featured pilihan manual, lalu karya selesai
              terbaru. Jumlah karya pendukung mengikuti situs publik.
            </p>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {DIVISION_OPTIONS.map((d) => {
                const { featured, supporting } = showcasePreview(records, d.value);
                return (
                  <div
                    key={d.value}
                    className="rounded-lg border border-border bg-card p-4 text-sm"
                  >
                    <h3 className="font-semibold">{d.label}</h3>
                    <p className="mt-2 text-xs font-semibold uppercase text-muted-foreground">
                      Featured Project
                    </p>
                    <p>
                      {featured ? (
                        featured.title
                      ) : (
                        <span className="italic text-muted-foreground">Belum dipilih</span>
                      )}
                    </p>
                    <p className="mt-2 text-xs font-semibold uppercase text-muted-foreground">
                      Karya pendukung
                    </p>
                    {supporting.length === 0 ? (
                      <p className="italic text-muted-foreground">Belum ada</p>
                    ) : (
                      <ol className="list-decimal pl-5">
                        {supporting.map((w) => (
                          <li key={w.id}>{w.title}</li>
                        ))}
                      </ol>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      />
    </>
  );
}
