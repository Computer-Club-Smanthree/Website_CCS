import { createFileRoute } from "@tanstack/react-router";

import { DocumentEditor } from "@/components/admin/DocumentEditor";
import { Notice, PageHeader, Tag } from "@/components/admin/ui";
import { PAGE_EDITORS } from "@/lib/admin/page-fields";
import { adminHead } from "@/lib/admin/route-helpers";

export const Route = createFileRoute("/admin/_ws/settings")({
  head: () => adminHead("Pengaturan Situs"),
  component: SettingsPage,
});

const ROLES = [
  { name: "Administrator", scope: "Akses penuh ke semua modul." },
  { name: "Content Manager", scope: "Konten, media, dan pengaturan situs." },
  { name: "Recruitment Manager", scope: "Hanya data pendaftaran." },
];

function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Pengaturan Situs"
        description="Konten bersama: identitas, label navigasi, tautan sosial, kontak, lokasi, dan footer. Nilai yang belum diketahui tetap kosong."
      />
      <Notice>
        Perubahan konten bersama tidak mengubah salinan halaman Rekrutmen yang dikelola kode.
      </Notice>
      <DocumentEditor docKey="settings" fields={PAGE_EDITORS.settings!.fields} />
      <section className="mt-8 rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-base font-semibold">Peran pengguna</h2>
          <Tag>Ditegakkan di server</Tag>
        </div>
        <ul className="mt-3 divide-y divide-border text-sm">
          {ROLES.map((r) => (
            <li key={r.name} className="grid gap-1 py-2 sm:grid-cols-[12rem_minmax(0,1fr)]">
              <span className="font-medium">{r.name}</span>
              <span className="text-muted-foreground">{r.scope}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
