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

export const Route = createFileRoute("/admin/_ws/gallery")({
  validateSearch: listSearchSchema,
  head: () => adminHead("Galeri"),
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

const KINDS = [
  { value: "photo", label: "Foto" },
  { value: "video", label: "Video" },
] as const;

function Page() {
  const { filters, onFilter } = useFilters();
  const categories = useCategoryOptions("galleryCategories");
  const media = useCollection("media").data ?? [];
  const fields: FieldDef[] = [
    { key: "title", label: "Judul", type: "text", required: true },
    { key: "caption", label: "Keterangan (caption)", type: "textarea" },
    { key: "kind", label: "Jenis", type: "select", options: KINDS },
    { key: "category", label: "Kategori", type: "select", options: categories },
    {
      key: "altText",
      label: "Teks alternatif",
      type: "textarea",
      hint: "Wajib sebelum diterbitkan.",
    },
    {
      key: "mediaId",
      label: "ID aset Pustaka Media",
      type: "media",
      previewAspect: "aspect-video",
      hint: "Wajib sebelum diterbitkan. Salin ID dari Pustaka Media dan pastikan aset sudah disetujui. Foto dapat diatur Contain/Cover dan posisinya; video tetap memakai pemutar dengan fullscreen bawaan.",
    },
    {
      key: "permissionConfirmed",
      label: "Izin publikasi sudah dikonfirmasi",
      type: "switch",
      hint: "Wajib bila ada siswa yang dapat dikenali. Jangan dicentang tanpa persetujuan nyata.",
    },
    { key: "publish", label: "Status publikasi", type: "select", options: PUBLISH_STATES },
  ];
  return (
    <>
      <PageHeader
        title="Galeri"
        description="Kelola foto dan video galeri serta kategorinya. Setiap item terhubung ke aset Pustaka Media."
      />
      <Notice tone="warn" title="Izin dan privasi siswa">
        Foto atau video yang menampilkan siswa yang dapat dikenali hanya boleh diterbitkan setelah
        izin dikonfirmasi.
      </Notice>
      <Tabs defaultValue="items">
        <TabsList className="mb-4">
          <TabsTrigger value="items">Media galeri</TabsTrigger>
          <TabsTrigger value="categories">Kategori</TabsTrigger>
        </TabsList>
        <TabsContent value="items">
          <CollectionManager
            collection="gallery"
            noun="Item galeri"
            blank={() => ({
              id: "",
              demo: false,
              updatedAt: "",
              title: "",
              caption: "",
              kind: "photo",
              category: categories[0]?.value ?? "",
              altText: "",
              mediaId: "",
              mediaFit: "cover",
              mediaPosX: 50,
              mediaPosY: 50,
              permissionConfirmed: false,
              publish: "draft",
            })}
            fields={fields}
            title={(r) => r.title}
            meta={(r) => {
              const linked = media.find((m) => m.id === r.mediaId.trim());
              return (
                <>
                  {r.mediaId ? (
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
                  <Tag>{labelOf(KINDS, r.kind)}</Tag>
                  <Tag tone={r.permissionConfirmed ? "good" : "warn"}>
                    {r.permissionConfirmed ? "Izin dikonfirmasi" : "Izin belum dikonfirmasi"}
                  </Tag>
                </>
              );
            }}
            validate={(d) =>
              d.publish !== "published"
                ? null
                : !d.permissionConfirmed
                  ? "Item galeri hanya bisa diterbitkan setelah izin publikasi dikonfirmasi."
                  : d.altText.trim() === ""
                    ? "Isi teks alternatif sebelum menerbitkan."
                    : d.mediaId.trim() === ""
                      ? "Hubungkan item ke aset Pustaka Media sebelum menerbitkan."
                      : null
            }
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
          <CategoryManager collection="galleryCategories" />
        </TabsContent>
      </Tabs>
    </>
  );
}
