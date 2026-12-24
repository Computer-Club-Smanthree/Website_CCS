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

export const Route = createFileRoute("/admin/_ws/programs")({
  validateSearch: listSearchSchema,
  head: () => adminHead("Program & Kegiatan"),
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

function Page() {
  const { filters, onFilter } = useFilters();
  const categories = useCategoryOptions("programCategories");
  const media = useCollection("media").data ?? [];
  const fields: FieldDef[] = [
    { key: "title", label: "Judul", type: "text", required: true },
    { key: "category", label: "Kategori", type: "select", options: categories },
    { key: "date", label: "Tanggal", type: "date", hint: "Kosongkan bila belum ditetapkan." },
    { key: "activityStatus", label: "Status kegiatan", type: "select", options: ACTIVITY_STATUSES },
    { key: "divisions", label: "Divisi terkait", type: "multi", options: DIVISION_OPTIONS },
    { key: "description", label: "Deskripsi", type: "textarea" },
    {
      key: "media",
      label: "ID aset Pustaka Media (opsional)",
      type: "media",
      previewAspect: "aspect-video",
      hint: "Unggah berkas di Pustaka Media, salin ID asetnya, lalu pastikan aset sudah disetujui. Kosongkan untuk memakai placeholder.",
    },
    { key: "publish", label: "Status publikasi", type: "select", options: PUBLISH_STATES },
  ];
  return (
    <>
      <PageHeader
        title="Program & Kegiatan"
        description="Kelola kegiatan dan kategorinya. Hanya kegiatan berstatus Diterbitkan yang tampil di halaman publik."
      />
      <Tabs defaultValue="items">
        <TabsList className="mb-4">
          <TabsTrigger value="items">Kegiatan</TabsTrigger>
          <TabsTrigger value="categories">Kategori</TabsTrigger>
        </TabsList>
        <TabsContent value="items">
          <CollectionManager
            collection="programs"
            noun="Kegiatan"
            blank={() => ({
              id: "",
              demo: false,
              updatedAt: "",
              title: "",
              category: categories[0]?.value ?? "",
              date: "",
              activityStatus: "planned",
              divisions: [],
              description: "",
              media: "",
              mediaFit: "cover",
              mediaPosX: 50,
              mediaPosY: 50,
              publish: "draft",
            })}
            fields={fields}
            title={(r) => r.title}
            meta={(r) => {
              const linked = media.find((m) => m.id === r.media.trim());
              return (
                <>
                  {r.media ? (
                    linked?.url ? (
                      <img
                        src={linked.url}
                        alt={linked.altText || linked.label}
                        className="size-10 rounded-md object-cover ring-1 ring-border"
                        loading="lazy"
                      />
                    ) : (
                      <Tag tone="warn">Media tidak ditemukan</Tag>
                    )
                  ) : null}
                  <PublishTag state={r.publish} />
                  <Tag>{labelOf(ACTIVITY_STATUSES, r.activityStatus)}</Tag>
                  <Tag>{labelOf(categories, r.category)}</Tag>
                </>
              );
            }}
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
                match: (r, v) => r.divisions.some((d) => d === v),
              },
              {
                param: "kategori",
                label: "Kategori",
                options: categories,
                match: (r, v) => r.category === v,
              },
            ]}
          />
        </TabsContent>
        <TabsContent value="categories">
          <CategoryManager collection="programCategories" />
        </TabsContent>
      </Tabs>
    </>
  );
}
