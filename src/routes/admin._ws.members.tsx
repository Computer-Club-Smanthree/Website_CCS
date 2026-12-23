import { createFileRoute } from "@tanstack/react-router";

import { CollectionManager, type FieldDef } from "@/components/admin/CollectionManager";
import { Notice, PageHeader, PublishTag, Tag } from "@/components/admin/ui";
import { useCollection } from "@/hooks/use-admin-data";
import { listSearchSchema, type FilterParam } from "@/lib/admin/filters";
import { DIVISION_OPTIONS, PUBLISH_STATES, labelOf } from "@/lib/admin/labels";
import { adminHead } from "@/lib/admin/route-helpers";
import { structureNodeProblem } from "@/lib/admin/rules";
import type { StructureNodeRecord } from "@/lib/admin/types";

export const Route = createFileRoute("/admin/_ws/members")({
  validateSearch: listSearchSchema,
  head: () => adminHead("Struktur Organisasi"),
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

const DIVISIONS = [{ value: "", label: "Tidak terkait divisi" }, ...DIVISION_OPTIONS];

function fieldsFor(all: StructureNodeRecord[], editingId: string): FieldDef[] {
  const parents = [
    { value: "", label: "Tanpa induk (akar bagan)" },
    ...all
      .filter((n) => n.id !== editingId)
      .map((n) => ({ value: n.id, label: `${n.position}${n.name ? ` — ${n.name}` : ""}` })),
  ];
  return [
    { key: "position", label: "Jabatan / posisi", type: "text", required: true },
    {
      key: "name",
      label: "Nama orang",
      type: "text",
      hint: "Hanya tampil setelah izin publikasi dikonfirmasi. Biarkan kosong bila belum ada izin.",
    },
    { key: "unit", label: "Unit (opsional)", type: "text" },
    { key: "division", label: "Divisi (opsional)", type: "select", options: DIVISIONS },
    { key: "period", label: "Periode (opsional)", type: "text", hint: "Contoh: 2026/2027." },
    {
      key: "sortOrder",
      label: "Urutan tampil",
      type: "text",
      hint: "Angka kecil tampil lebih dulu.",
    },
    { key: "parentId", label: "Induk hierarki", type: "select", options: parents },
    {
      key: "permissionConfirmed",
      label: "Izin publikasi sudah dikonfirmasi",
      type: "switch",
      hint: "Jangan dicentang tanpa persetujuan nyata dari yang bersangkutan.",
    },
    { key: "publish", label: "Status publikasi", type: "select", options: PUBLISH_STATES },
  ];
}

function Page() {
  const { filters, onFilter } = useFilters();
  const nodes = useCollection("structureNodes").data ?? [];
  return (
    <>
      <PageHeader
        title="Struktur Organisasi"
        description="Bagan hierarki jabatan untuk halaman /members (Struktur Organisasi). Tidak ada direktori profil anggota terpisah."
      />
      <Notice tone="warn" title="Privasi sebagai bawaan">
        Node hanya terbit setelah izin publikasi dikonfirmasi. Tidak ada kolom foto atau bio. Jangan
        mengisi nama, jabatan, atau periode karangan.
      </Notice>
      <CollectionManager
        key={nodes.length === 0 ? "empty" : "loaded"}
        collection="structureNodes"
        noun="Jabatan"
        blank={() => ({
          id: "",
          demo: false,
          updatedAt: "",
          position: "",
          name: "",
          unit: "",
          division: "" as const,
          period: "",
          sortOrder: nodes.length + 1,
          parentId: "",
          permissionConfirmed: false,
          publish: "draft" as const,
        })}
        fields={fieldsFor(nodes, "")}
        title={(r) => r.position}
        meta={(r) => (
          <>
            <PublishTag state={r.publish} />
            {r.name ? <Tag>{r.name}</Tag> : null}
            <Tag tone={r.permissionConfirmed ? "good" : "warn"}>
              {r.permissionConfirmed ? "Izin dikonfirmasi" : "Izin belum dikonfirmasi"}
            </Tag>
            {r.parentId ? <Tag>Anak dari node lain</Tag> : null}
          </>
        )}
        validate={structureNodeProblem}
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
      />
    </>
  );
}
