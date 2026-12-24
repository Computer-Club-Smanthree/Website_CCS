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
import { newsMainCompanions, newsProblem } from "@/lib/admin/rules";

export const Route = createFileRoute("/admin/_ws/news")({
  validateSearch: listSearchSchema,
  head: () => adminHead("Berita & Informasi"),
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
  const categories = useCategoryOptions("newsCategories");
  const media = useCollection("media").data ?? [];
  const fields: FieldDef[] = [
    { key: "title", label: "Judul", type: "text", required: true },
    { key: "category", label: "Kategori", type: "select", options: categories },
    { key: "summary", label: "Ringkasan", type: "textarea" },
    { key: "body", label: "Isi artikel", type: "textarea" },
    {
      key: "publishedDate",
      label: "Tanggal terbit",
      type: "date",
      hint: "Wajib sebelum diterbitkan.",
    },
    {
      key: "author",
      label: "Penulis / atribusi",
      type: "text",
      hint: "Opsional. Isi hanya bila sudah disetujui.",
    },
    {
      key: "coverMediaId",
      label: "ID media sampul",
      type: "media",
      previewAspect: "aspect-video",
      hint: "Salin ID dari Pustaka Media setelah aset diunggah dan disetujui. Opsional.",
    },
    {
      key: "isFeatured",
      label: "Jadikan berita utama",
      type: "switch",
      hint: "Tepat satu berita utama aktif. Menetapkan berita ini melepas pilihan sebelumnya. Tidak mengubah tanggal terbit dan harus berstatus Diterbitkan.",
    },
    {
      key: "publish",
      label: "Status publikasi",
      type: "select",
      options: PUBLISH_STATES,
      hint: "Hanya status Diterbitkan yang tampil di situs publik.",
    },
  ];
  return (
    <>
      <PageHeader
        title="Berita & Informasi"
        description="Kelola artikel dan kategori berita. Hanya artikel berstatus Diterbitkan yang tampil di halaman publik."
      />
      <Tabs defaultValue="items">
        <TabsList className="mb-4">
          <TabsTrigger value="items">Artikel</TabsTrigger>
          <TabsTrigger value="categories">Kategori</TabsTrigger>
        </TabsList>
        <TabsContent value="items">
          <CollectionManager
            collection="news"
            noun="Artikel"
            blank={() => ({
              id: "",
              demo: false,
              updatedAt: "",
              title: "",
              category: categories[0]?.value ?? "",
              summary: "",
              body: "",
              publishedDate: "",
              author: "",
              coverMediaId: "",
              mediaFit: "cover",
              mediaPosX: 50,
              mediaPosY: 50,
              isFeatured: false,
              publish: "draft",
            })}
            fields={fields}
            title={(r) => r.title}
            meta={(r) => {
              const linked = media.find((m) => m.id === r.coverMediaId.trim());
              return (
                <>
                  {r.coverMediaId ? (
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
                  {r.isFeatured ? <Tag tone="good">Berita utama</Tag> : null}
                  <Tag>{labelOf(categories, r.category)}</Tag>
                </>
              );
            }}
            validate={newsProblem}
            companions={newsMainCompanions}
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
                param: "kategori",
                label: "Kategori",
                options: categories,
                match: (r, v) => r.category === v,
              },
            ]}
          />
        </TabsContent>
        <TabsContent value="categories">
          <CategoryManager collection="newsCategories" />
        </TabsContent>
      </Tabs>
    </>
  );
}
